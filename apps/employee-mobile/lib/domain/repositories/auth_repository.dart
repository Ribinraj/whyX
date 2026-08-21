class EmployeeRegistrationInput {
  const EmployeeRegistrationInput({
    required this.name,
    required this.mobile,
    this.email,
    this.cityId,
    this.pincodeId,
    this.serviceIds = const [],
  });

  final String name;
  final String mobile;
  final String? email;
  final String? cityId;
  final String? pincodeId;
  final List<String> serviceIds;
}

abstract interface class AuthRepository {
  Future<String?> requestOtp(String mobile);
  Future<void> verifyOtp({required String mobile, required String otp});
  Future<void> register(EmployeeRegistrationInput input);
  Future<bool> hasUsableSession();
  Future<void> logout();
}
