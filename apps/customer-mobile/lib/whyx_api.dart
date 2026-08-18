import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';

const whyxApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:4000/api/v1',
  ),
);

const _requestTimeout = Duration(seconds: 8);

class ApiFailure implements Exception {
  const ApiFailure({
    required this.message,
    this.code = 'REQUEST_FAILED',
    this.statusCode,
  });

  final String message;
  final String code;
  final int? statusCode;

  bool get isUnauthorized => statusCode == 401;

  @override
  String toString() => message;
}

abstract interface class SessionStorage {
  Future<String?> read(String key);

  Future<void> write(String key, String value);

  Future<void> delete(String key);
}

class SecureSessionStorage implements SessionStorage {
  const SecureSessionStorage({FlutterSecureStorage? storage})
    : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  @override
  Future<String?> read(String key) => _storage.read(key: key);

  @override
  Future<void> write(String key, String value) =>
      _storage.write(key: key, value: value);

  @override
  Future<void> delete(String key) => _storage.delete(key: key);
}

/// A deterministic storage implementation used by widget and unit tests.
class MemorySessionStorage implements SessionStorage {
  MemorySessionStorage([Map<String, String>? values]) : _values = {...?values};

  final Map<String, String> _values;

  @override
  Future<String?> read(String key) async => _values[key];

  @override
  Future<void> write(String key, String value) async {
    _values[key] = value;
  }

  @override
  Future<void> delete(String key) async {
    _values.remove(key);
  }
}

class CustomerSession extends ChangeNotifier {
  factory CustomerSession({
    required SessionStorage storage,
    http.Client? client,
    String baseUrl = whyxApiBaseUrl,
  }) => CustomerSession._(storage, client ?? http.Client(), baseUrl);

  CustomerSession._(this._storage, this._client, this.baseUrl);

  static const _accessKey = 'whyx.customer.accessToken';
  static const _refreshKey = 'whyx.customer.refreshToken';
  static const _expiresKey = 'whyx.customer.accessExpiresAt';
  static const _mobileKey = 'whyx.customer.mobile';
  static const _subjectKey = 'whyx.customer.subject';

  final SessionStorage _storage;
  final http.Client _client;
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

  /// Marks remote booking data stale without mutating the authenticated
  /// principal. Listening booking screens reload, including when a prior load
  /// is still in flight.
  void invalidateBookings() {
    _bookingsRevision++;
    notifyListeners();
  }

  /// Marks remote quotation data stale without mutating the authenticated
  /// principal.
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
      // A device keystore can be reset independently of app data. In that case,
      // start signed out instead of trapping the customer on launch.
      _resetInMemory();
      try {
        await _deleteStoredSession();
      } catch (_) {}
    }
  }

  Future<void> establishFromVerification(Object? payload) async {
    final data = _asMap(payload, 'OTP verification');
    final tokens = _asMap(data['tokens'], 'OTP verification tokens');
    final principal = _asMap(data['principal'], 'OTP verification principal');
    final access = tokens['accessToken']?.toString() ?? '';
    final refresh = tokens['refreshToken']?.toString() ?? '';
    final expiresIn = _asPositiveInt(tokens['expiresInSeconds']);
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
      final response = await _client
          .post(
            _uri(baseUrl, '/auth/refresh'),
            headers: const {'content-type': 'application/json'},
            body: jsonEncode({'refreshToken': refresh}),
          )
          .timeout(_requestTimeout);
      final data = decodeWhyxEnvelope(response);
      final tokens = _asMap(data, 'session refresh');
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
        expiresInSeconds: _asPositiveInt(tokens['expiresInSeconds']),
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
    } on TimeoutException {
      throw const ApiFailure(
        code: 'NETWORK_TIMEOUT',
        message:
            'WhyX took too long to refresh your session. Check your connection and try again.',
      );
    } on http.ClientException {
      throw const ApiFailure(
        code: 'NETWORK_UNAVAILABLE',
        message:
            'WhyX could not reach the server. Check your connection and try again.',
      );
    }
  }

  /// Revokes the refresh token when the API is reachable and always clears the
  /// local secure session. The return value indicates remote revocation only.
  Future<bool> logout() async {
    var revokedRemotely = false;
    final refresh = _refreshToken;
    if (refresh != null && refresh.isNotEmpty) {
      try {
        final response = await _client
            .post(
              _uri(baseUrl, '/auth/logout'),
              headers: const {'content-type': 'application/json'},
              body: jsonEncode({'refreshToken': refresh}),
            )
            .timeout(_requestTimeout);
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
}

class WhyxApi {
  WhyxApi({required this.session, http.Client? client, String? baseUrl})
    : _client = client ?? http.Client(),
      baseUrl = baseUrl ?? session.baseUrl;

  final CustomerSession session;
  final http.Client _client;
  final String baseUrl;

  Future<Object?> get(
    String path, {
    Map<String, String>? query,
    Map<String, String>? headers,
    bool authenticated = false,
  }) => _request(
    'GET',
    path,
    query: query,
    headers: headers,
    authenticated: authenticated,
  );

  Future<Object?> post(
    String path, {
    Map<String, Object?>? body,
    Map<String, String>? headers,
    bool authenticated = false,
  }) => _request(
    'POST',
    path,
    body: body,
    headers: headers,
    authenticated: authenticated,
  );

  Future<Object?> put(
    String path, {
    Map<String, Object?>? body,
    Map<String, String>? headers,
    bool authenticated = false,
  }) => _request(
    'PUT',
    path,
    body: body,
    headers: headers,
    authenticated: authenticated,
  );

  Future<Object?> patch(
    String path, {
    Map<String, Object?>? body,
    Map<String, String>? headers,
    bool authenticated = false,
  }) => _request(
    'PATCH',
    path,
    body: body,
    headers: headers,
    authenticated: authenticated,
  );

  Future<Object?> delete(
    String path, {
    Map<String, String>? headers,
    bool authenticated = false,
  }) =>
      _request('DELETE', path, headers: headers, authenticated: authenticated);

  Future<Object?> uploadFileBytes(
    List<int> bytes, {
    required String filename,
    required String purpose,
  }) => _uploadFileBytes(
    bytes,
    filename: filename,
    purpose: purpose,
    mayRefresh: true,
  );

  Future<Object?> _uploadFileBytes(
    List<int> bytes, {
    required String filename,
    required String purpose,
    required bool mayRefresh,
  }) async {
    if (session.accessTokenExpired) {
      final refreshed = await session.refresh();
      if (!refreshed) {
        throw const ApiFailure(
          code: 'SESSION_EXPIRED',
          statusCode: 401,
          message: 'Your session has expired. Sign in again to continue.',
        );
      }
    }
    final access = session.accessToken;
    if (access == null || access.isEmpty) {
      throw const ApiFailure(
        code: 'AUTH_REQUIRED',
        statusCode: 401,
        message: 'Sign in to upload repair photos.',
      );
    }
    try {
      final request =
          http.MultipartRequest('POST', _uri(baseUrl, '/media/uploads'))
            ..headers['accept'] = 'application/json'
            ..headers['authorization'] = 'Bearer $access'
            ..fields['purpose'] = purpose
            ..files.add(
              http.MultipartFile.fromBytes(
                'file',
                bytes,
                filename: filename,
                contentType: _imageContentType(filename),
              ),
            );
      final streamed = await _client.send(request).timeout(_requestTimeout);
      final response = await http.Response.fromStream(
        streamed,
      ).timeout(_requestTimeout);
      return decodeWhyxEnvelope(response);
    } on ApiFailure catch (error) {
      if (mayRefresh && error.isUnauthorized) {
        final refreshed = await session.refresh();
        if (refreshed) {
          return _uploadFileBytes(
            bytes,
            filename: filename,
            purpose: purpose,
            mayRefresh: false,
          );
        }
        throw const ApiFailure(
          code: 'SESSION_EXPIRED',
          statusCode: 401,
          message: 'Your session has expired. Sign in again to continue.',
        );
      }
      rethrow;
    } on TimeoutException {
      throw const ApiFailure(
        code: 'UPLOAD_TIMEOUT',
        message: 'The photo upload timed out. Check your connection and retry.',
      );
    } on http.ClientException {
      throw const ApiFailure(
        code: 'NETWORK_UNAVAILABLE',
        message:
            'WhyX could not upload the photo. Check your connection and retry.',
      );
    }
  }

  Future<Object?> _request(
    String method,
    String path, {
    Map<String, String>? query,
    Map<String, Object?>? body,
    Map<String, String>? headers,
    required bool authenticated,
    bool mayRefresh = true,
  }) async {
    if (authenticated && session.accessTokenExpired) {
      final refreshed = await session.refresh();
      if (!refreshed) {
        throw const ApiFailure(
          code: 'SESSION_EXPIRED',
          statusCode: 401,
          message: 'Your session has expired. Sign in again to continue.',
        );
      }
    }

    try {
      final requestHeaders = <String, String>{
        'accept': 'application/json',
        ...?headers,
      };
      if (body != null) requestHeaders['content-type'] = 'application/json';
      if (authenticated) {
        final access = session.accessToken;
        if (access == null || access.isEmpty) {
          throw const ApiFailure(
            code: 'AUTH_REQUIRED',
            statusCode: 401,
            message: 'Sign in to continue.',
          );
        }
        requestHeaders['authorization'] = 'Bearer $access';
      }
      final uri = _uri(baseUrl, path, query);
      final response = switch (method) {
        'GET' =>
          await _client
              .get(uri, headers: requestHeaders)
              .timeout(_requestTimeout),
        'POST' =>
          await _client
              .post(
                uri,
                headers: requestHeaders,
                body: jsonEncode(body ?? const {}),
              )
              .timeout(_requestTimeout),
        'PUT' =>
          await _client
              .put(
                uri,
                headers: requestHeaders,
                body: jsonEncode(body ?? const {}),
              )
              .timeout(_requestTimeout),
        'PATCH' =>
          await _client
              .patch(
                uri,
                headers: requestHeaders,
                body: jsonEncode(body ?? const {}),
              )
              .timeout(_requestTimeout),
        'DELETE' =>
          await _client
              .delete(uri, headers: requestHeaders)
              .timeout(_requestTimeout),
        _ => throw ArgumentError.value(method, 'method'),
      };
      return decodeWhyxEnvelope(response);
    } on ApiFailure catch (error) {
      if (authenticated && mayRefresh && error.isUnauthorized) {
        final refreshed = await session.refresh();
        if (refreshed) {
          return _request(
            method,
            path,
            query: query,
            body: body,
            headers: headers,
            authenticated: true,
            mayRefresh: false,
          );
        }
        throw const ApiFailure(
          code: 'SESSION_EXPIRED',
          statusCode: 401,
          message: 'Your session has expired. Sign in again to continue.',
        );
      }
      rethrow;
    } on TimeoutException {
      throw const ApiFailure(
        code: 'NETWORK_TIMEOUT',
        message:
            'WhyX took too long to respond. Check your connection and try again.',
      );
    } on http.ClientException {
      throw const ApiFailure(
        code: 'NETWORK_UNAVAILABLE',
        message:
            'WhyX could not reach the server. Check your connection and try again.',
      );
    } on FormatException {
      throw const ApiFailure(
        code: 'INVALID_RESPONSE',
        message: 'WhyX returned an unreadable response. Please try again.',
      );
    }
  }
}

Object? decodeWhyxEnvelope(http.Response response) {
  Object? decoded;
  try {
    decoded = jsonDecode(response.body);
  } on FormatException {
    throw ApiFailure(
      code: 'INVALID_RESPONSE',
      statusCode: response.statusCode,
      message: 'WhyX returned an unreadable response. Please try again.',
    );
  }
  if (decoded is! Map<String, dynamic>) {
    throw ApiFailure(
      code: 'INVALID_RESPONSE',
      statusCode: response.statusCode,
      message: 'WhyX returned an unexpected response. Please try again.',
    );
  }
  final success = decoded['success'] == true;
  if (response.statusCode < 200 || response.statusCode >= 300 || !success) {
    final error = decoded['error'];
    final errorMap = error is Map<String, dynamic>
        ? error
        : const <String, dynamic>{};
    throw ApiFailure(
      statusCode: response.statusCode,
      code: errorMap['code']?.toString() ?? 'REQUEST_FAILED',
      message:
          errorMap['message']?.toString() ??
          'WhyX could not complete this request. Please try again.',
    );
  }
  return decoded['data'];
}

Map<String, dynamic> _asMap(Object? value, String source) {
  if (value is Map<String, dynamic>) return value;
  throw ApiFailure(
    code: 'INVALID_RESPONSE',
    message: 'WhyX returned an unexpected $source response. Please try again.',
  );
}

int _asPositiveInt(Object? value) {
  final parsed = value is int ? value : int.tryParse(value?.toString() ?? '');
  return parsed != null && parsed > 0 ? parsed : 900;
}

Uri _uri(String baseUrl, String path, [Map<String, String>? query]) {
  final normalizedBase = baseUrl.endsWith('/')
      ? baseUrl.substring(0, baseUrl.length - 1)
      : baseUrl;
  final normalizedPath = path.startsWith('/') ? path : '/$path';
  return Uri.parse(
    '$normalizedBase$normalizedPath',
  ).replace(queryParameters: query?.isEmpty == true ? null : query);
}

MediaType _imageContentType(String path) {
  final extension = path.split('.').last.toLowerCase();
  return switch (extension) {
    'png' => MediaType('image', 'png'),
    'webp' => MediaType('image', 'webp'),
    _ => MediaType('image', 'jpeg'),
  };
}
