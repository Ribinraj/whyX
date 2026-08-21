import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/error/api_failure.dart';
import '../../../domain/usecases/auth_usecases.dart';

enum LoginStep { mobile, otp }

enum LoginSubmissionStatus { idle, submitting, authenticated }

sealed class LoginEvent {
  const LoginEvent();
}

class LoginOtpRequested extends LoginEvent {
  const LoginOtpRequested(this.mobile);

  final String mobile;
}

class LoginOtpVerified extends LoginEvent {
  const LoginOtpVerified({required this.mobile, required this.otp});

  final String mobile;
  final String otp;
}

class LoginMobileChanged extends LoginEvent {
  const LoginMobileChanged();
}

class LoginState {
  const LoginState({
    this.step = LoginStep.mobile,
    this.status = LoginSubmissionStatus.idle,
    this.developmentOtp,
    this.errorMessage,
  });

  final LoginStep step;
  final LoginSubmissionStatus status;
  final String? developmentOtp;
  final String? errorMessage;

  bool get isSubmitting => status == LoginSubmissionStatus.submitting;
  bool get isOtpStep => step == LoginStep.otp;
  bool get isAuthenticated => status == LoginSubmissionStatus.authenticated;

  LoginState copyWith({
    LoginStep? step,
    LoginSubmissionStatus? status,
    Object? developmentOtp = _unchanged,
    Object? errorMessage = _unchanged,
  }) {
    return LoginState(
      step: step ?? this.step,
      status: status ?? this.status,
      developmentOtp: developmentOtp == _unchanged
          ? this.developmentOtp
          : developmentOtp as String?,
      errorMessage: errorMessage == _unchanged
          ? this.errorMessage
          : errorMessage as String?,
    );
  }
}

const _unchanged = Object();

class LoginBloc extends Bloc<LoginEvent, LoginState> {
  LoginBloc({required this.requestOtp, required this.verifyOtp})
    : super(const LoginState()) {
    on<LoginOtpRequested>(_requestOtp);
    on<LoginOtpVerified>(_verifyOtp);
    on<LoginMobileChanged>(_changeMobile);
  }

  final RequestEmployeeOtp requestOtp;
  final VerifyEmployeeOtp verifyOtp;

  Future<void> _requestOtp(
    LoginOtpRequested event,
    Emitter<LoginState> emit,
  ) async {
    emit(
      state.copyWith(
        status: LoginSubmissionStatus.submitting,
        errorMessage: null,
      ),
    );
    try {
      final developmentOtp = await requestOtp(event.mobile);
      emit(
        state.copyWith(
          step: LoginStep.otp,
          status: LoginSubmissionStatus.idle,
          developmentOtp: developmentOtp,
          errorMessage: null,
        ),
      );
    } on ApiFailure catch (error) {
      emit(
        state.copyWith(
          status: LoginSubmissionStatus.idle,
          errorMessage: error.message,
        ),
      );
    } on Object {
      emit(
        state.copyWith(
          status: LoginSubmissionStatus.idle,
          errorMessage:
              'The WhyX service is unavailable. Check your connection and try again.',
        ),
      );
    }
  }

  Future<void> _verifyOtp(
    LoginOtpVerified event,
    Emitter<LoginState> emit,
  ) async {
    emit(
      state.copyWith(
        status: LoginSubmissionStatus.submitting,
        errorMessage: null,
      ),
    );
    try {
      await verifyOtp(mobile: event.mobile, otp: event.otp);
      emit(
        state.copyWith(
          status: LoginSubmissionStatus.authenticated,
          errorMessage: null,
        ),
      );
    } on ApiFailure catch (error) {
      emit(
        state.copyWith(
          status: LoginSubmissionStatus.idle,
          errorMessage: error.message,
        ),
      );
    } on Object {
      emit(
        state.copyWith(
          status: LoginSubmissionStatus.idle,
          errorMessage:
              'OTP verification failed. Check the code and employee account status.',
        ),
      );
    }
  }

  void _changeMobile(LoginMobileChanged event, Emitter<LoginState> emit) {
    emit(const LoginState());
  }
}
