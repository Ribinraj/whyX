import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:http_parser/http_parser.dart';

import '../../core/config/api_config.dart';
import '../../core/error/api_failure.dart';
import '../../core/network/whyx_dio.dart';
import '../../core/storage/token_vault.dart';

class EmployeeAuthSession {
  EmployeeAuthSession({TokenVault? vault, Dio? dio, String? baseUrl})
    : _vault = vault ?? SecureTokenVault(),
      baseUrl = _resolveBaseUrl(dio, baseUrl),
      _dio = _configureDio(dio, _resolveBaseUrl(dio, baseUrl));

  static const _accessTokenKey = 'whyx.employee.access_token';
  static const _refreshTokenKey = 'whyx.employee.refresh_token';
  static const _accessExpiryKey = 'whyx.employee.access_expiry_utc';

  final TokenVault _vault;
  final Dio _dio;
  final String baseUrl;

  Future<bool> hasUsableSession() async {
    try {
      await _accessToken();
      return true;
    } on ApiFailure {
      return false;
    } on Object {
      return false;
    }
  }

  Future<Map<String, dynamic>?> postPublic(
    String path,
    Map<String, dynamic> body,
  ) async {
    final response = await _network(() => _dio.post<Object?>(path, data: body));
    return _mapData(response);
  }

  Future<dynamic> getPublic(String path) async {
    final response = await _network(() => _dio.get<Object?>(path));
    return _data(response);
  }

  Future<dynamic> get(String path) async {
    final response = await _authenticated(
      (accessToken) => _dio.get<Object?>(
        path,
        options: Options(headers: {'authorization': 'Bearer $accessToken'}),
      ),
    );
    return _data(response);
  }

  Future<dynamic> post(
    String path, {
    Map<String, dynamic> body = const {},
  }) async {
    final response = await _authenticated(
      (accessToken) => _dio.post<Object?>(
        path,
        data: body,
        options: Options(headers: {'authorization': 'Bearer $accessToken'}),
      ),
    );
    return _data(response);
  }

  Future<Map<String, dynamic>> uploadMedia({
    required String filePath,
    required String purpose,
  }) async {
    const allowedPurposes = {
      'SERVICE_BEFORE',
      'SERVICE_DURING',
      'SERVICE_AFTER',
    };
    if (!allowedPurposes.contains(purpose)) {
      throw const ApiFailure(
        message: 'This evidence type is not supported.',
        code: 'INVALID_MEDIA_PURPOSE',
      );
    }

    final file = File(filePath);
    int sizeBytes;
    try {
      sizeBytes = await file.length();
    } on FileSystemException {
      throw const ApiFailure(
        message: 'The captured photo could not be read. Please take it again.',
        code: 'MEDIA_FILE_UNREADABLE',
      );
    }
    if (sizeBytes <= 0 || sizeBytes > 10 * 1024 * 1024) {
      throw const ApiFailure(
        message: 'Choose a JPG, PNG or WebP photo no larger than 10 MiB.',
        code: 'MEDIA_FILE_SIZE_INVALID',
      );
    }

    final extension = filePath.split('.').last.toLowerCase();
    final mediaType = switch (extension) {
      'jpg' || 'jpeg' => MediaType('image', 'jpeg'),
      'png' => MediaType('image', 'png'),
      'webp' => MediaType('image', 'webp'),
      _ => throw const ApiFailure(
        message: 'Only JPG, PNG and WebP photos can be uploaded.',
        code: 'MEDIA_TYPE_NOT_ALLOWED',
      ),
    };

    final formData = FormData.fromMap({
      'purpose': purpose,
      'file': await MultipartFile.fromFile(filePath, contentType: mediaType),
    });
    final response = await _authenticated(
      (accessToken) => _dio.post<Object?>(
        '/media/uploads',
        data: formData,
        options: Options(headers: {'authorization': 'Bearer $accessToken'}),
      ),
    );
    final data = _mapData(response);
    if (data == null ||
        data['storageKey']?.toString().isEmpty != false ||
        data['purpose']?.toString() != purpose ||
        !data['mimeType'].toString().startsWith('image/')) {
      throw const ApiFailure(
        message: 'The media service did not confirm the photo upload.',
        code: 'MEDIA_UPLOAD_CONFIRMATION_MISSING',
      );
    }
    return data;
  }

  Future<void> saveTokens(Map<String, dynamic> tokens) async {
    final accessToken = tokens['accessToken']?.toString();
    final refreshToken = tokens['refreshToken']?.toString();
    final expiresInSeconds = _asPositiveInt(tokens['expiresInSeconds']);
    if (accessToken == null ||
        accessToken.isEmpty ||
        refreshToken == null ||
        refreshToken.isEmpty ||
        expiresInSeconds == null) {
      throw const ApiFailure(
        message: 'The sign-in response was incomplete. Please try again.',
        code: 'INVALID_AUTH_RESPONSE',
      );
    }

    final expiresAt = DateTime.now().toUtc().add(
      Duration(seconds: expiresInSeconds),
    );
    await _vault.write(_accessTokenKey, accessToken);
    await _vault.write(_refreshTokenKey, refreshToken);
    await _vault.write(_accessExpiryKey, expiresAt.toIso8601String());
  }

  Future<void> logout() async {
    final refreshToken = await _vault.read(_refreshTokenKey);
    try {
      if (refreshToken != null && refreshToken.isNotEmpty) {
        await _network(
          () => _dio.post<Object?>(
            '/auth/logout',
            data: {'refreshToken': refreshToken},
          ),
        );
      }
    } on Object {
      // Local sign-out is authoritative even when remote revocation is offline.
    } finally {
      await clear();
    }
  }

  Future<void> clear() async {
    await _vault.delete(_accessTokenKey);
    await _vault.delete(_refreshTokenKey);
    await _vault.delete(_accessExpiryKey);
  }

  Future<Response<Object?>> _authenticated(
    Future<Response<Object?>> Function(String accessToken) request,
  ) async {
    var accessToken = await _accessToken();
    var response = await _network(() => request(accessToken));
    if (response.statusCode != 401) {
      _throwForFailure(response);
      return response;
    }

    accessToken = await _refresh(force: true);
    response = await _network(() => request(accessToken));
    if (response.statusCode == 401) {
      await clear();
      throw const SessionExpired();
    }
    _throwForFailure(response);
    return response;
  }

  Future<String> _accessToken() async {
    final accessToken = await _vault.read(_accessTokenKey);
    final expiryText = await _vault.read(_accessExpiryKey);
    final expiry = expiryText == null ? null : DateTime.tryParse(expiryText);
    if (accessToken != null &&
        accessToken.isNotEmpty &&
        expiry != null &&
        expiry.isAfter(
          DateTime.now().toUtc().add(const Duration(seconds: 30)),
        )) {
      return accessToken;
    }
    return _refresh();
  }

  Future<String> _refresh({bool force = false}) async {
    final refreshToken = await _vault.read(_refreshTokenKey);
    if (refreshToken == null || refreshToken.isEmpty) {
      await clear();
      throw const SessionExpired();
    }

    final response = await _network(
      () => _dio.post<Object?>(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      ),
    );
    if (response.statusCode == 401) {
      await clear();
      throw const SessionExpired();
    }
    _throwForFailure(response);
    final tokens = _mapData(response);
    if (tokens == null) {
      if (force) await clear();
      throw const ApiFailure(
        message: 'The session refresh response was incomplete.',
        code: 'INVALID_AUTH_RESPONSE',
      );
    }
    await saveTokens(tokens);
    return (await _vault.read(_accessTokenKey))!;
  }

  Future<Response<Object?>> _network(
    Future<Response<Object?>> Function() request,
  ) async {
    try {
      return await request().timeout(whyxRequestTimeout);
    } on TimeoutException {
      throw const ApiFailure(
        message: 'The request timed out. Check your connection and try again.',
        code: 'REQUEST_TIMEOUT',
      );
    } on DioException catch (error) {
      if (error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.receiveTimeout ||
          error.type == DioExceptionType.sendTimeout) {
        throw const ApiFailure(
          message:
              'The request timed out. Check your connection and try again.',
          code: 'REQUEST_TIMEOUT',
        );
      }
      throw const ApiFailure(
        message:
            'The WhyX service is unavailable. Check your connection and try again.',
        code: 'NETWORK_UNAVAILABLE',
      );
    }
  }

  dynamic _data(Response<Object?> response) {
    final envelope = _envelope(response);
    return envelope['data'];
  }

  Map<String, dynamic>? _mapData(Response<Object?> response) {
    final data = _data(response);
    return data is Map<String, dynamic> ? data : null;
  }

  Map<String, dynamic> _envelope(Response<Object?> response) {
    _throwForFailure(response);
    try {
      final decoded = _decodedResponseData(response.data);
      if (decoded is! Map<String, dynamic> || decoded['success'] != true) {
        throw const FormatException('Invalid API envelope');
      }
      return decoded;
    } on FormatException {
      throw const ApiFailure(
        message: 'The WhyX service returned an unreadable response.',
        code: 'INVALID_API_RESPONSE',
      );
    }
  }

  void _throwForFailure(Response<Object?> response) {
    final statusCode = response.statusCode ?? 0;
    if (statusCode < 400) return;
    var code = 'REQUEST_FAILED';
    var message = 'The request could not be completed. Please try again.';
    var hasWhyxErrorEnvelope = false;
    try {
      final decoded = _decodedResponseData(response.data);
      if (decoded is Map<String, dynamic>) {
        final error = decoded['error'];
        if (error is Map<String, dynamic>) {
          hasWhyxErrorEnvelope = true;
          code = error['code']?.toString() ?? code;
          message = error['message']?.toString() ?? message;
        }
      }
    } on FormatException {
      // Preserve the safe generic error for non-JSON provider responses.
    }
    if (statusCode == 404 && !hasWhyxErrorEnvelope) {
      code = 'API_ENDPOINT_NOT_FOUND';
      message =
          'The WhyX API endpoint was not found. Check API_BASE_URL and make sure it ends with /api/v1.';
    }
    throw ApiFailure(message: message, code: code, statusCode: statusCode);
  }

  Object? _decodedResponseData(Object? data) {
    if (data is String) return jsonDecode(data);
    return data;
  }

  int? _asPositiveInt(dynamic value) {
    final parsed = value is int ? value : int.tryParse(value?.toString() ?? '');
    return parsed != null && parsed > 0 ? parsed : null;
  }

  static String _resolveBaseUrl(Dio? dio, String? baseUrl) {
    final configured = baseUrl?.trim();
    if (configured?.isNotEmpty == true) return normalizeBaseUrl(configured!);
    final dioBaseUrl = dio?.options.baseUrl.trim();
    if (dioBaseUrl?.isNotEmpty == true) return normalizeBaseUrl(dioBaseUrl!);
    return normalizeBaseUrl(employeeApiBaseUrl);
  }

  static Dio _configureDio(Dio? dio, String baseUrl) {
    final client = dio ?? createWhyxDio(baseUrl: baseUrl);
    client.options
      ..baseUrl = normalizeBaseUrl(baseUrl)
      ..connectTimeout ??= whyxRequestTimeout
      ..receiveTimeout ??= whyxRequestTimeout
      ..sendTimeout ??= whyxRequestTimeout
      ..responseType = ResponseType.json
      ..validateStatus = (_) => true;
    return client;
  }
}
