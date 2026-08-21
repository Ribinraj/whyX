// ignore_for_file: prefer_initializing_formals

import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../core/error/api_failure.dart';
import '../../../domain/entities/saved_address.dart';
import '../../../domain/usecases/saved_addresses_usecases.dart';

sealed class SavedAddressesEvent {
  const SavedAddressesEvent();
}

final class SavedAddressesLoadRequested extends SavedAddressesEvent {
  const SavedAddressesLoadRequested({this.showSpinner = true});

  final bool showSpinner;
}

final class SavedAddressCreateRequested extends SavedAddressesEvent {
  const SavedAddressCreateRequested(this.body);

  final Map<String, Object?> body;
}

final class SavedAddressUpdateRequested extends SavedAddressesEvent {
  const SavedAddressUpdateRequested(this.id, this.body);

  final String id;
  final Map<String, Object?> body;
}

final class SavedAddressDeleteRequested extends SavedAddressesEvent {
  const SavedAddressDeleteRequested(this.id);

  final String id;
}

class SavedAddressesState {
  const SavedAddressesState({
    this.addresses = const [],
    this.loading = false,
    this.error,
    this.busyAddressId,
    this.feedback,
    this.feedbackIsError = false,
    this.feedbackSerial = 0,
  });

  final List<SavedAddress> addresses;
  final bool loading;
  final String? error;
  final String? busyAddressId;
  final String? feedback;
  final bool feedbackIsError;
  final int feedbackSerial;

  SavedAddressesState copyWith({
    List<SavedAddress>? addresses,
    bool? loading,
    Object? error = _unchanged,
    Object? busyAddressId = _unchanged,
    Object? feedback = _unchanged,
    bool? feedbackIsError,
    int? feedbackSerial,
  }) => SavedAddressesState(
    addresses: addresses ?? this.addresses,
    loading: loading ?? this.loading,
    error: identical(error, _unchanged) ? this.error : error as String?,
    busyAddressId: identical(busyAddressId, _unchanged)
        ? this.busyAddressId
        : busyAddressId as String?,
    feedback: identical(feedback, _unchanged)
        ? this.feedback
        : feedback as String?,
    feedbackIsError: feedbackIsError ?? this.feedbackIsError,
    feedbackSerial: feedbackSerial ?? this.feedbackSerial,
  );

  static const _unchanged = Object();
}

class SavedAddressesBloc
    extends Bloc<SavedAddressesEvent, SavedAddressesState> {
  SavedAddressesBloc({
    required ListSavedAddresses listSavedAddresses,
    required CreateSavedAddress createSavedAddress,
    required UpdateSavedAddress updateSavedAddress,
    required DeleteSavedAddress deleteSavedAddress,
  }) : _listSavedAddresses = listSavedAddresses,
       _createSavedAddress = createSavedAddress,
       _updateSavedAddress = updateSavedAddress,
       _deleteSavedAddress = deleteSavedAddress,
       super(const SavedAddressesState()) {
    on<SavedAddressesLoadRequested>(_onLoadRequested);
    on<SavedAddressCreateRequested>(_onCreateRequested);
    on<SavedAddressUpdateRequested>(_onUpdateRequested);
    on<SavedAddressDeleteRequested>(_onDeleteRequested);
  }

  final ListSavedAddresses _listSavedAddresses;
  final CreateSavedAddress _createSavedAddress;
  final UpdateSavedAddress _updateSavedAddress;
  final DeleteSavedAddress _deleteSavedAddress;

  Future<void> _onLoadRequested(
    SavedAddressesLoadRequested event,
    Emitter<SavedAddressesState> emit,
  ) async {
    emit(
      state.copyWith(loading: event.showSpinner, error: null, feedback: null),
    );
    try {
      emit(
        state.copyWith(
          addresses: _sort(await _listSavedAddresses()),
          loading: false,
          error: null,
        ),
      );
    } on Object catch (error) {
      emit(state.copyWith(loading: false, error: _messageFor(error)));
    }
  }

  Future<void> _onCreateRequested(
    SavedAddressCreateRequested event,
    Emitter<SavedAddressesState> emit,
  ) async {
    emit(state.copyWith(busyAddressId: 'new', feedback: null));
    try {
      final created = await _createSavedAddress(event.body);
      emit(
        state.copyWith(
          addresses: _withSavedAddress(state.addresses, created),
          busyAddressId: null,
          error: null,
          feedback: 'Address saved.',
          feedbackIsError: false,
          feedbackSerial: state.feedbackSerial + 1,
        ),
      );
    } on Object catch (error) {
      emit(_failureState(error));
    }
  }

  Future<void> _onUpdateRequested(
    SavedAddressUpdateRequested event,
    Emitter<SavedAddressesState> emit,
  ) async {
    emit(state.copyWith(busyAddressId: event.id, feedback: null));
    try {
      final updated = await _updateSavedAddress(event.id, event.body);
      final defaultOnlyChange =
          event.body.length == 1 && event.body['isDefault'] == true;
      final message = defaultOnlyChange
          ? '${updated.label} is now your default address.'
          : 'Address updated.';
      emit(
        state.copyWith(
          addresses: _withSavedAddress(state.addresses, updated),
          busyAddressId: null,
          feedback: message,
          feedbackIsError: false,
          feedbackSerial: state.feedbackSerial + 1,
        ),
      );
    } on Object catch (error) {
      emit(_failureState(error));
    }
  }

  Future<void> _onDeleteRequested(
    SavedAddressDeleteRequested event,
    Emitter<SavedAddressesState> emit,
  ) async {
    emit(state.copyWith(busyAddressId: event.id, feedback: null));
    try {
      SavedAddress? deleted;
      for (final address in state.addresses) {
        if (address.id == event.id) {
          deleted = address;
          break;
        }
      }
      await _deleteSavedAddress(event.id);
      emit(
        state.copyWith(
          addresses: state.addresses
              .where((address) => address.id != event.id)
              .toList(growable: false),
          busyAddressId: null,
          feedback: '${deleted?.label ?? 'Address'} deleted.',
          feedbackIsError: false,
          feedbackSerial: state.feedbackSerial + 1,
        ),
      );
      add(const SavedAddressesLoadRequested(showSpinner: false));
    } on Object catch (error) {
      emit(_failureState(error));
    }
  }

  SavedAddressesState _failureState(Object error) => state.copyWith(
    busyAddressId: null,
    feedback: _messageFor(error),
    feedbackIsError: true,
    feedbackSerial: state.feedbackSerial + 1,
  );

  static List<SavedAddress> _withSavedAddress(
    List<SavedAddress> current,
    SavedAddress saved,
  ) {
    final next = <SavedAddress>[
      saved,
      for (final address in current)
        if (address.id != saved.id)
          saved.isDefault && address.isDefault
              ? address.copyWith(isDefault: false)
              : address,
    ];
    return _sort(next);
  }

  static List<SavedAddress> _sort(List<SavedAddress> addresses) {
    final next = [...addresses];
    next.sort((a, b) {
      if (a.isDefault != b.isDefault) return a.isDefault ? -1 : 1;
      final aDate = a.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      final bDate = b.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      return bDate.compareTo(aDate);
    });
    return next;
  }

  static String _messageFor(Object error) => switch (error) {
    ApiFailure failure => failure.message,
    _ => 'WhyX could not update your addresses. Please try again.',
  };
}
