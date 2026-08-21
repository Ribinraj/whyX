import '../../domain/repositories/auth_repository.dart';
import 'customer_session.dart';

class SessionCustomerAuthRepository implements CustomerAuthRepository {
  const SessionCustomerAuthRepository(this.session);

  final CustomerSession session;

  @override
  Future<bool> hasUsableSession() async {
    if (!session.isAuthenticated) return false;
    if (!session.accessTokenExpired) return true;
    return session.refresh();
  }

  @override
  Future<void> restoreSession() => session.restore();

  @override
  Future<bool> logout() => session.logout();
}
