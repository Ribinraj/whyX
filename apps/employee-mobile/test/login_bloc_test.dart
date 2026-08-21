import 'package:flutter_test/flutter_test.dart';
import 'package:whyx_employee/core/error/api_failure.dart';
import 'package:whyx_employee/domain/repositories/auth_repository.dart';
import 'package:whyx_employee/domain/usecases/auth_usecases.dart';
import 'package:whyx_employee/presentation/auth/bloc/login_bloc.dart';

class FakeAuthRepository implements AuthRepository {
  FakeAuthRepository({this.rejectOtp = false});

  final bool rejectOtp;
  final verified = <String, String>{};
  var loggedOut = false;

  @override
  Future<bool> hasUsableSession() async => false;

  @override
  Future<void> logout() async {
    loggedOut = true;
  }

  @override
  Future<String?> requestOtp(String mobile) async {
    if (rejectOtp) {
      throw const ApiFailure(message: 'OTP rejected.', code: 'OTP_INVALID');
    }
    return '123456';
  }

  @override
  Future<void> register(EmployeeRegistrationInput input) async {}

  @override
  Future<void> verifyOtp({required String mobile, required String otp}) async {
    verified[mobile] = otp;
  }
}

LoginBloc blocFor(AuthRepository repository) => LoginBloc(
  requestOtp: RequestEmployeeOtp(repository),
  verifyOtp: VerifyEmployeeOtp(repository),
);

void main() {
  test('requests an OTP and exposes development OTP state', () async {
    final bloc = blocFor(FakeAuthRepository());
    addTearDown(bloc.close);

    bloc.add(const LoginOtpRequested('9000000003'));

    await expectLater(
      bloc.stream,
      emitsInOrder([
        isA<LoginState>().having((state) => state.isSubmitting, 'busy', true),
        isA<LoginState>()
            .having((state) => state.isOtpStep, 'otp step', true)
            .having((state) => state.developmentOtp, 'dev otp', '123456'),
      ]),
    );
  });

  test('verifies OTP through the domain use case', () async {
    final repository = FakeAuthRepository();
    final bloc = blocFor(repository);
    addTearDown(bloc.close);

    bloc.add(const LoginOtpVerified(mobile: '9000000003', otp: '123456'));

    await expectLater(
      bloc.stream,
      emitsInOrder([
        isA<LoginState>().having((state) => state.isSubmitting, 'busy', true),
        isA<LoginState>().having(
          (state) => state.isAuthenticated,
          'authenticated',
          true,
        ),
      ]),
    );
    expect(repository.verified['9000000003'], '123456');
  });

  test('surfaces API failure messages without leaving the user busy', () async {
    final bloc = blocFor(FakeAuthRepository(rejectOtp: true));
    addTearDown(bloc.close);

    bloc.add(const LoginOtpRequested('9000000003'));

    await expectLater(
      bloc.stream,
      emitsInOrder([
        isA<LoginState>().having((state) => state.isSubmitting, 'busy', true),
        isA<LoginState>()
            .having((state) => state.isSubmitting, 'busy', false)
            .having((state) => state.errorMessage, 'error', 'OTP rejected.'),
      ]),
    );
  });
}
