import '../../domain/entities/employee_models.dart';
import '../../domain/repositories/profile_repository.dart';
import '../auth/employee_auth_session.dart';

class SessionProfileRepository implements ProfileRepository {
  const SessionProfileRepository(this.session);

  final EmployeeAuthSession session;

  @override
  Future<EmployeeProfile> getProfile() async {
    final data = await session.get('/auth/me');
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid employee profile response');
    }
    return EmployeeProfile.fromJson(data);
  }
}
