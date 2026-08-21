import 'dart:convert';

import 'package:dio/dio.dart';

import '../error/api_failure.dart';

Object? decodeWhyxEnvelope(Response<Object?> response) {
  final decoded = decodedResponseData(response.data);
  if (decoded is! Map<String, dynamic>) {
    throw ApiFailure(
      code: 'INVALID_RESPONSE',
      statusCode: response.statusCode,
      message: 'WhyX returned an unexpected response. Please try again.',
    );
  }
  final success = decoded['success'] == true;
  final statusCode = response.statusCode ?? 0;
  if (statusCode < 200 || statusCode >= 300 || !success) {
    final error = decoded['error'];
    final errorMap = error is Map<String, dynamic>
        ? error
        : const <String, dynamic>{};
    throw ApiFailure(
      statusCode: statusCode,
      code: errorMap['code']?.toString() ?? 'REQUEST_FAILED',
      message:
          errorMap['message']?.toString() ??
          'WhyX could not complete this request. Please try again.',
    );
  }
  return decoded['data'];
}

Object? decodedResponseData(Object? data) {
  if (data is String) return jsonDecode(data);
  return data;
}

Map<String, dynamic> asMap(Object? value, String source) {
  if (value is Map<String, dynamic>) return value;
  throw ApiFailure(
    code: 'INVALID_RESPONSE',
    message: 'WhyX returned an unexpected $source response. Please try again.',
  );
}

int asPositiveInt(Object? value) {
  final parsed = value is int ? value : int.tryParse(value?.toString() ?? '');
  return parsed != null && parsed > 0 ? parsed : 900;
}

ApiFailure sessionExpiredFailure() => const ApiFailure(
  code: 'SESSION_EXPIRED',
  statusCode: 401,
  message: 'Your session has expired. Sign in again to continue.',
);

ApiFailure networkFailure(
  DioException error, {
  bool refresh = false,
  bool upload = false,
}) {
  final timeout =
      error.type == DioExceptionType.connectionTimeout ||
      error.type == DioExceptionType.receiveTimeout ||
      error.type == DioExceptionType.sendTimeout;
  if (timeout) {
    return ApiFailure(
      code: upload ? 'UPLOAD_TIMEOUT' : 'NETWORK_TIMEOUT',
      message: upload
          ? 'The photo upload timed out. Check your connection and retry.'
          : refresh
          ? 'WhyX took too long to refresh your session. Check your connection and try again.'
          : 'WhyX took too long to respond. Check your connection and try again.',
    );
  }
  return ApiFailure(
    code: 'NETWORK_UNAVAILABLE',
    message: upload
        ? 'WhyX could not upload the photo. Check your connection and retry.'
        : 'WhyX could not reach the server. Check your connection and try again.',
  );
}
