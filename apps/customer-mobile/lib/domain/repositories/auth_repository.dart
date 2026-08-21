abstract interface class CustomerAuthRepository {
  Future<bool> hasUsableSession();
  Future<void> restoreSession();
  Future<bool> logout();
}
