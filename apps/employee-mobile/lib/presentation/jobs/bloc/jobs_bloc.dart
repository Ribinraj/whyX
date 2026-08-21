import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/error/api_failure.dart';
import '../../../domain/entities/employee_models.dart';
import '../../../domain/usecases/jobs_usecases.dart';

sealed class JobsEvent {
  const JobsEvent();
}

class JobsRequested extends JobsEvent {
  const JobsRequested();
}

class JobsState {
  const JobsState({
    this.loading = false,
    this.sessionExpired = false,
    this.errorMessage,
    this.jobs = const [],
    this.unavailableJobs = const [],
  });

  final bool loading;
  final bool sessionExpired;
  final String? errorMessage;
  final List<FieldJob> jobs;
  final List<UnavailableFieldJob> unavailableJobs;

  JobsState copyWith({
    bool? loading,
    bool? sessionExpired,
    Object? errorMessage = _unchanged,
    List<FieldJob>? jobs,
    List<UnavailableFieldJob>? unavailableJobs,
  }) {
    return JobsState(
      loading: loading ?? this.loading,
      sessionExpired: sessionExpired ?? this.sessionExpired,
      errorMessage: errorMessage == _unchanged
          ? this.errorMessage
          : errorMessage as String?,
      jobs: jobs ?? this.jobs,
      unavailableJobs: unavailableJobs ?? this.unavailableJobs,
    );
  }
}

const _unchanged = Object();

class JobsBloc extends Bloc<JobsEvent, JobsState> {
  JobsBloc({required this.getAssignedJobs}) : super(const JobsState()) {
    on<JobsRequested>(_load);
  }

  final GetAssignedJobs getAssignedJobs;

  Future<void> _load(JobsRequested event, Emitter<JobsState> emit) async {
    emit(
      state.copyWith(loading: true, sessionExpired: false, errorMessage: null),
    );
    try {
      final payload = await getAssignedJobs();
      emit(
        state.copyWith(
          loading: false,
          jobs: payload.jobs,
          unavailableJobs: payload.unavailableJobs,
          errorMessage: null,
        ),
      );
    } on SessionExpired catch (error) {
      emit(
        state.copyWith(
          loading: false,
          sessionExpired: true,
          jobs: const [],
          unavailableJobs: const [],
          errorMessage: error.message,
        ),
      );
    } on ApiFailure catch (error) {
      emit(
        state.copyWith(
          loading: false,
          jobs: const [],
          unavailableJobs: const [],
          errorMessage: error.message,
        ),
      );
    } on FormatException {
      emit(
        state.copyWith(
          loading: false,
          jobs: const [],
          unavailableJobs: const [],
          errorMessage:
              'The assigned-work response could not be validated. No unverified job data is shown.',
        ),
      );
    } on Object {
      emit(
        state.copyWith(
          loading: false,
          jobs: const [],
          unavailableJobs: const [],
          errorMessage: 'Assigned jobs are unavailable. Try again in a moment.',
        ),
      );
    }
  }
}
