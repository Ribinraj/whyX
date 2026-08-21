import '../repositories/auth_repository.dart';

class RestoreCustomerSession {
  const RestoreCustomerSession(this.repository);

  final CustomerAuthRepository repository;

  Future<void> call() => repository.restoreSession();
}

class LogoutCustomer {
  const LogoutCustomer(this.repository);

  final CustomerAuthRepository repository;

  Future<bool> call() => repository.logout();
}
