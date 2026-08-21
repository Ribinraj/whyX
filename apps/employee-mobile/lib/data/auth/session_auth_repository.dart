import '../../core/error/api_failure.dart';
import '../../domain/repositories/auth_repository.dart';
import 'employee_auth_session.dart';

class SessionAuthRepository implements AuthRepository {
  const SessionAuthRepository(this.session);

  final EmployeeAuthSession session;

  @override
  Future<bool> hasUsableSession() => session.hasUsableSession();

  @override
  Future<void> logout() => session.logout();

  @override
  Future<String?> requestOtp(String mobile) async {
    final data = await session.postPublic('/auth/otp/request', {
      'mobile': mobile,
      'actorType': 'SYSTEM_USER',
      'purpose': 'LOGIN',
    });
    return data?['developmentOtp']?.toString();
  }

  @override
  Future<void> verifyOtp({required String mobile, required String otp}) async {
    final data = await session.postPublic('/auth/otp/verify', {
      'mobile': mobile,
      'actorType': 'SYSTEM_USER',
      'otp': otp,
      'purpose': 'LOGIN',
    });
    final tokens = data?['tokens'];
    if (tokens is! Map<String, dynamic>) {
      throw const ApiFailure(
        message: 'The sign-in response was incomplete. Please try again.',
        code: 'INVALID_AUTH_RESPONSE',
      );
    }
    await session.saveTokens(tokens);
  }

  @override
  Future<void> register(EmployeeRegistrationInput input) async {
    await session.postPublic('/employees/registrations', {
      'name': input.name.trim(),
      'mobile': input.mobile.replaceAll(RegExp(r'\D'), ''),
      if (input.email?.trim().isNotEmpty == true) 'email': input.email!.trim(),
      if (input.cityId?.isNotEmpty == true) 'cityId': input.cityId,
      if (input.pincodeId?.isNotEmpty == true) 'pincodeId': input.pincodeId,
      if (input.serviceIds.isNotEmpty) 'serviceIds': input.serviceIds,
    });
  }
}
