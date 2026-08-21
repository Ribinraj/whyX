import '../entities/employee_models.dart';
import '../repositories/profile_repository.dart';

class GetEmployeeProfile {
  const GetEmployeeProfile(this.repository);

  final ProfileRepository repository;

  Future<EmployeeProfile> call() => repository.getProfile();
}
