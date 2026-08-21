class ApiFailure implements Exception {
  const ApiFailure({
    required this.message,
    this.code = 'REQUEST_FAILED',
    this.statusCode,
  });

  final String code;
  final String message;
  final int? statusCode;

  bool get isAuthenticationFailure =>
      statusCode == 401 || code == 'AUTHENTICATION_REQUIRED';

  @override
  String toString() => message;
}

class SessionExpired extends ApiFailure {
  const SessionExpired()
    : super(
        message: 'Your session has expired. Sign in again to continue.',
        code: 'AUTHENTICATION_REQUIRED',
        statusCode: 401,
      );
}
