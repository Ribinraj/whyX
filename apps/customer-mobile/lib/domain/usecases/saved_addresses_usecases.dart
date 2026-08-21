import '../entities/saved_address.dart';
import '../repositories/saved_addresses_repository.dart';

class ListSavedAddresses {
  const ListSavedAddresses(this.repository);

  final SavedAddressesRepository repository;

  Future<List<SavedAddress>> call() => repository.list();
}

class CreateSavedAddress {
  const CreateSavedAddress(this.repository);

  final SavedAddressesRepository repository;

  Future<SavedAddress> call(Map<String, Object?> body) =>
      repository.create(body);
}

class UpdateSavedAddress {
  const UpdateSavedAddress(this.repository);

  final SavedAddressesRepository repository;

  Future<SavedAddress> call(String id, Map<String, Object?> body) =>
      repository.update(id, body);
}

class DeleteSavedAddress {
  const DeleteSavedAddress(this.repository);

  final SavedAddressesRepository repository;

  Future<void> call(String id) => repository.delete(id);
}
