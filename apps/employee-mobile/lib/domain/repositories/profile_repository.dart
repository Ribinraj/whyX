import '../entities/employee_models.dart';

abstract interface class ProfileRepository {
  Future<EmployeeProfile> getProfile();
}
