import '../entities/saved_address.dart';

abstract interface class SavedAddressesRepository {
  Future<List<SavedAddress>> list();
  Future<SavedAddress> create(Map<String, Object?> body);
  Future<SavedAddress> update(String id, Map<String, Object?> body);
  Future<void> delete(String id);
}
