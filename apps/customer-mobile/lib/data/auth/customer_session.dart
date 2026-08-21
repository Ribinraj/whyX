// ignore_for_file: prefer_initializing_formals

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../../core/config/api_config.dart';
import '../../core/error/api_failure.dart';
import '../../core/network/whyx_dio.dart';
import '../../core/network/whyx_envelope.dart';
import '../../core/storage/session_storage.dart';

class CustomerSession extends ChangeNotifier {
  CustomerSession({required SessionStorage storage, Dio? dio, String? baseUrl})
    : _storage = storage,
      baseUrl = resolveApiBaseUrl(baseUrl, dio?.options.baseUrl),
      _dio = _configureDio(
        dio,
        resolveApiBaseUrl(baseUrl, dio?.options.baseUrl),
      );

  static const _accessKey = 'whyx.customer.accessToken';
  static const _refreshKey = 'whyx.customer.refreshToken';
  static const _expiresKey = 'whyx.customer.accessExpiresAt';
  static const _mobileKey = 'whyx.customer.mobile';
  static const _subjectKey = 'whyx.customer.subject';

  final SessionStorage _storage;
  final Dio _dio;
  final String baseUrl;

  String? _accessToken;
  String? _refreshToken;
  DateTime? _accessExpiresAt;
  String? _mobile;
  String? _subject;
  int _bookingsRevision = 0;
  int _quotesRevision = 0;
  Future<bool>? _refreshInFlight;

  bool get isAuthenticated =>
      _accessToken?.isNotEmpty == true && _refreshToken?.isNotEmpty == true;
  String? get accessToken => _accessToken;
  String? get mobile => _mobile;
  String? get subject => _subject;
  int get bookingsRevision => _bookingsRevision;
  int get quotesRevision => _quotesRevision;
  bool get accessTokenExpired =>
      _accessExpiresAt == null ||
      !_accessExpiresAt!.isAfter(
        DateTime.now().add(const Duration(seconds: 15)),
      );

  void invalidateBookings() {
    _bookingsRevision++;
    notifyListeners();
  }

  void invalidateQuotes() {
    _quotesRevision++;
    notifyListeners();
  }

  Future<void> restore() async {
    try {
      final values = await Future.wait([
        _storage.read(_accessKey),
        _storage.read(_refreshKey),
        _storage.read(_expiresKey),
        _storage.read(_mobileKey),
        _storage.read(_subjectKey),
      ]);
      final access = values[0];
      final refresh = values[1];
      if (access?.isNotEmpty != true || refresh?.isNotEmpty != true) {
        _resetInMemory();
        try {
          await _deleteStoredSession();
        } catch (_) {}
        return;
      }
      _accessToken = access;
      _refreshToken = refresh;
      _accessExpiresAt = DateTime.tryParse(values[2] ?? '')?.toUtc();
      _mobile = values[3];
      _subject = values[4];
    } catch (_) {
      _resetInMemory();
      try {
        await _deleteStoredSession();
      } catch (_) {}
    }
  }

  Future<void> establishFromVerification(Object? payload) async {
    final data = asMap(payload, 'OTP verification');
    final tokens = asMap(data['tokens'], 'OTP verification tokens');
    final principal = asMap(data['principal'], 'OTP verification principal');
    final access = tokens['accessToken']?.toString() ?? '';
    final refresh = tokens['refreshToken']?.toString() ?? '';
    final expiresIn = asPositiveInt(tokens['expiresInSeconds']);
    final mobile = principal['mobile']?.toString() ?? '';
    final subject = principal['subject']?.toString() ?? '';
    if (access.isEmpty ||
        refresh.isEmpty ||
        mobile.isEmpty ||
        subject.isEmpty) {
      throw const ApiFailure(
        code: 'INVALID_AUTH_RESPONSE',
        message:
            'WhyX returned an incomplete sign-in response. Please try again.',
      );
    }
    await _setTokens(
      access: access,
      refresh: refresh,
      expiresInSeconds: expiresIn,
      mobile: mobile,
      subject: subject,
    );
    notifyListeners();
  }

  Future<bool> refresh() {
    final existing = _refreshInFlight;
    if (existing != null) return existing;
    final operation = _performRefresh();
    _refreshInFlight = operation;
    return operation.whenComplete(() {
      if (identical(_refreshInFlight, operation)) _refreshInFlight = null;
    });
  }

  Future<bool> _performRefresh() async {
    final refresh = _refreshToken;
    if (refresh == null || refresh.isEmpty) {
      await clear();
      return false;
    }
    try {
      final response = await _dio.post<Object?>(
        '/auth/refresh',
        data: {'refreshToken': refresh},
      );
      final data = decodeWhyxEnvelope(response);
      final tokens = asMap(data, 'session refresh');
      final access = tokens['accessToken']?.toString() ?? '';
      final rotatedRefresh = tokens['refreshToken']?.toString() ?? '';
      if (access.isEmpty || rotatedRefresh.isEmpty) {
        throw const ApiFailure(
          code: 'INVALID_AUTH_RESPONSE',
          message: 'WhyX returned an incomplete session response.',
        );
      }
      await _setTokens(
        access: access,
        refresh: rotatedRefresh,
        expiresInSeconds: asPositiveInt(tokens['expiresInSeconds']),
        mobile: _mobile,
        subject: _subject,
      );
      notifyListeners();
      return true;
    } on ApiFailure catch (error) {
      if (error.statusCode == 400 ||
          error.statusCode == 401 ||
          error.statusCode == 403) {
        await clear();
        return false;
      }
      rethrow;
    } on DioException catch (error) {
      throw networkFailure(error, refresh: true);
    }
  }

  Future<bool> logout() async {
    var revokedRemotely = false;
    final refresh = _refreshToken;
    if (refresh != null && refresh.isNotEmpty) {
      try {
        final response = await _dio.post<Object?>(
          '/auth/logout',
          data: {'refreshToken': refresh},
        );
        decodeWhyxEnvelope(response);
        revokedRemotely = true;
      } catch (_) {
        // Local sign-out must remain available while offline.
      }
    }
    await clear();
    return revokedRemotely;
  }

  Future<void> clear({bool notify = true}) async {
    _resetInMemory();
    await _deleteStoredSession();
    if (notify) notifyListeners();
  }

  void _resetInMemory() {
    _accessToken = null;
    _refreshToken = null;
    _accessExpiresAt = null;
    _mobile = null;
    _subject = null;
  }

  Future<void> _deleteStoredSession() => Future.wait([
    _storage.delete(_accessKey),
    _storage.delete(_refreshKey),
    _storage.delete(_expiresKey),
    _storage.delete(_mobileKey),
    _storage.delete(_subjectKey),
  ]);

  Future<void> _setTokens({
    required String access,
    required String refresh,
    required int expiresInSeconds,
    required String? mobile,
    required String? subject,
  }) async {
    final expiresAt = DateTime.now().toUtc().add(
      Duration(seconds: expiresInSeconds),
    );
    try {
      await Future.wait([
        _storage.write(_accessKey, access),
        _storage.write(_refreshKey, refresh),
        _storage.write(_expiresKey, expiresAt.toIso8601String()),
        if (mobile?.isNotEmpty == true) _storage.write(_mobileKey, mobile!),
        if (subject?.isNotEmpty == true) _storage.write(_subjectKey, subject!),
      ]);
    } catch (_) {
      _resetInMemory();
      try {
        await _deleteStoredSession();
      } catch (_) {}
      throw const ApiFailure(
        code: 'SECURE_STORAGE_UNAVAILABLE',
        message:
            'WhyX could not save this secure session on the device. Check the device security settings and try again.',
      );
    }
    _accessToken = access;
    _refreshToken = refresh;
    _accessExpiresAt = expiresAt;
    _mobile = mobile;
    _subject = subject;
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
