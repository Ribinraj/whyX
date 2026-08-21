import 'package:dio/dio.dart';
import 'package:http_parser/http_parser.dart';

import '../../core/config/api_config.dart';
import '../../core/error/api_failure.dart';
import '../../core/network/whyx_dio.dart';
import '../../core/network/whyx_envelope.dart';
import '../auth/customer_session.dart';

class WhyxApi {
  WhyxApi({required this.session, Dio? dio, String? baseUrl})
    : baseUrl = resolveApiBaseUrl(
        baseUrl,
        dio?.options.baseUrl,
        session.baseUrl,
      ),
      _dio = _configureDio(
        dio,
        resolveApiBaseUrl(baseUrl, dio?.options.baseUrl, session.baseUrl),
      );

  final CustomerSession session;
  final Dio _dio;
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
      if (!refreshed) throw sessionExpiredFailure();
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
      final response = await _dio.post<Object?>(
        '/media/uploads',
        data: FormData.fromMap({
          'purpose': purpose,
          'file': MultipartFile.fromBytes(
            bytes,
            filename: filename,
            contentType: imageContentType(filename),
          ),
        }),
        options: Options(
          headers: {
            'accept': 'application/json',
            'authorization': 'Bearer $access',
          },
        ),
      );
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
        throw sessionExpiredFailure();
      }
      rethrow;
    } on DioException catch (error) {
      throw networkFailure(error, upload: true);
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
      if (!refreshed) throw sessionExpiredFailure();
    }

    try {
      final requestHeaders = <String, String>{
        'accept': 'application/json',
        ...?headers,
      };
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
      final response = await _dio.request<Object?>(
        path.startsWith('/') ? path : '/$path',
        queryParameters: query,
        data: body ?? (method == 'GET' || method == 'DELETE' ? null : const {}),
        options: Options(method: method, headers: requestHeaders),
      );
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
        throw sessionExpiredFailure();
      }
      rethrow;
    } on DioException catch (error) {
      throw networkFailure(error);
    } on FormatException {
      throw const ApiFailure(
        code: 'INVALID_RESPONSE',
        message: 'WhyX returned an unreadable response. Please try again.',
      );
    }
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

MediaType imageContentType(String path) {
  final extension = path.split('.').last.toLowerCase();
  return switch (extension) {
    'png' => MediaType('image', 'png'),
    'webp' => MediaType('image', 'webp'),
    _ => MediaType('image', 'jpeg'),
  };
}
