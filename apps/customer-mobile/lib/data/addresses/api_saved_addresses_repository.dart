import '../../core/error/api_failure.dart';
import '../../domain/entities/saved_address.dart';
import '../../domain/repositories/saved_addresses_repository.dart';
import '../network/whyx_api.dart';

class ApiSavedAddressesRepository implements SavedAddressesRepository {
  const ApiSavedAddressesRepository(this.api);

  final WhyxApi api;

  @override
  Future<List<SavedAddress>> list() async {
    final raw = await api.get('/customers/me/addresses', authenticated: true);
    if (raw is! List) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX returned an unexpected saved-address list.',
      );
    }
    return raw.map(SavedAddress.fromJson).toList(growable: false);
  }

  @override
  Future<SavedAddress> create(Map<String, Object?> body) async =>
      SavedAddress.fromJson(
        await api.post(
          '/customers/me/addresses',
          authenticated: true,
          body: body,
        ),
      );

  @override
  Future<SavedAddress> update(String id, Map<String, Object?> body) async {
    final path = '/customers/me/addresses/${Uri.encodeComponent(id)}';
    return SavedAddress.fromJson(
      await api.patch(path, authenticated: true, body: body),
    );
  }

  @override
  Future<void> delete(String id) async {
    final path = '/customers/me/addresses/${Uri.encodeComponent(id)}';
    final raw = await api.delete(path, authenticated: true);
    if (raw is! Map<String, dynamic> || raw['deleted'] != true) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX did not confirm that the address was deleted.',
      );
    }
  }
}
