import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/error/api_failure.dart';
import '../../../domain/entities/employee_models.dart';
import '../../../domain/usecases/auth_usecases.dart';
import '../../../domain/usecases/profile_usecases.dart';

sealed class ProfileEvent {
  const ProfileEvent();
}

class ProfileRequested extends ProfileEvent {
  const ProfileRequested();
}

class ProfileSignOutRequested extends ProfileEvent {
  const ProfileSignOutRequested();
}

class ProfileState {
  const ProfileState({
    this.loading = false,
    this.signingOut = false,
    this.sessionExpired = false,
    this.errorMessage,
    this.profile,
    this.signedOut = false,
  });

  final bool loading;
  final bool signingOut;
  final bool sessionExpired;
  final String? errorMessage;
  final EmployeeProfile? profile;
  final bool signedOut;

  ProfileState copyWith({
    bool? loading,
    bool? signingOut,
    bool? sessionExpired,
    Object? errorMessage = _unchanged,
    Object? profile = _unchanged,
    bool? signedOut,
  }) {
    return ProfileState(
      loading: loading ?? this.loading,
      signingOut: signingOut ?? this.signingOut,
      sessionExpired: sessionExpired ?? this.sessionExpired,
      errorMessage: errorMessage == _unchanged
          ? this.errorMessage
          : errorMessage as String?,
      profile: profile == _unchanged
          ? this.profile
          : profile as EmployeeProfile?,
      signedOut: signedOut ?? this.signedOut,
    );
  }
}

const _unchanged = Object();

class ProfileBloc extends Bloc<ProfileEvent, ProfileState> {
  ProfileBloc({required this.getProfile, required this.logoutEmployee})
    : super(const ProfileState()) {
    on<ProfileRequested>(_load);
    on<ProfileSignOutRequested>(_signOut);
  }

  final GetEmployeeProfile getProfile;
  final LogoutEmployee logoutEmployee;

  Future<void> _load(ProfileRequested event, Emitter<ProfileState> emit) async {
    emit(
      state.copyWith(loading: true, sessionExpired: false, errorMessage: null),
    );
    try {
      final profile = await getProfile();
      emit(
        state.copyWith(loading: false, profile: profile, errorMessage: null),
      );
    } on SessionExpired catch (error) {
      emit(
        state.copyWith(
          loading: false,
          profile: null,
          sessionExpired: true,
          errorMessage: error.message,
        ),
      );
    } on ApiFailure catch (error) {
      emit(state.copyWith(loading: false, errorMessage: error.message));
    } on FormatException {
      emit(
        state.copyWith(
          loading: false,
          errorMessage:
              'The professional profile response could not be validated.',
        ),
      );
    } on Object {
      emit(
        state.copyWith(
          loading: false,
          errorMessage: 'Professional profile is unavailable.',
        ),
      );
    }
  }

  Future<void> _signOut(
    ProfileSignOutRequested event,
    Emitter<ProfileState> emit,
  ) async {
    emit(state.copyWith(signingOut: true));
    await logoutEmployee();
    emit(state.copyWith(signingOut: false, signedOut: true));
  }
}
