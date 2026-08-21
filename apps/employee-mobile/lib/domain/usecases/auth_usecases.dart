import '../repositories/auth_repository.dart';

class RequestEmployeeOtp {
  const RequestEmployeeOtp(this.repository);

  final AuthRepository repository;

  Future<String?> call(String mobile) => repository.requestOtp(mobile);
}

class VerifyEmployeeOtp {
  const VerifyEmployeeOtp(this.repository);

  final AuthRepository repository;

  Future<void> call({required String mobile, required String otp}) =>
      repository.verifyOtp(mobile: mobile, otp: otp);
}

class RegisterEmployee {
  const RegisterEmployee(this.repository);

  final AuthRepository repository;

  Future<void> call(EmployeeRegistrationInput input) =>
      repository.register(input);
}

class CheckEmployeeSession {
  const CheckEmployeeSession(this.repository);

  final AuthRepository repository;

  Future<bool> call() => repository.hasUsableSession();
}

class LogoutEmployee {
  const LogoutEmployee(this.repository);

  final AuthRepository repository;

  Future<void> call() => repository.logout();
}
