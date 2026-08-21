import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:whyx_customer/domain/entities/saved_address.dart';
import 'package:whyx_customer/presentation/addresses/screens/saved_addresses_screen.dart';
import 'package:whyx_customer/core/error/api_failure.dart';
import 'package:whyx_customer/core/storage/session_storage.dart';
import 'package:whyx_customer/data/auth/customer_session.dart';
import 'package:whyx_customer/data/network/whyx_api.dart';

import 'dio_mock.dart';

Map<String, Object?> addressJson({
  required String id,
  required String label,
  required bool isDefault,
  String houseBuilding = '42, Lake View',
  String locality = 'Vijayanagar',
  String pincode = '570017',
}) => {
  'id': id,
  'customerId': 'customer-1',
  'label': label,
  'recipientName': 'Anand Jain',
  'mobile': '9876543210',
  'houseBuilding': houseBuilding,
  'street': '2nd Main Road',
  'landmark': 'Water tank',
  'locality': locality,
  'city': 'Mysuru',
  'state': 'Karnataka',
  'pincode': pincode,
  'latitude': '12.3250000',
  'longitude': '76.6130000',
  'isDefault': isDefault,
  'createdAt': id == 'address-home'
      ? '2026-08-10T08:00:00.000Z'
      : '2026-08-11T08:00:00.000Z',
  'updatedAt': '2026-08-11T08:00:00.000Z',
};

http.Response envelope(Object? data, {int status = 200}) => http.Response(
  jsonEncode({'success': true, 'data': data, 'meta': {}}),
  status,
  headers: {'content-type': 'application/json'},
);

class AddressBackend {
  AddressBackend(List<Map<String, Object?>> initial)
    : addresses = initial.map((item) => {...item}).toList() {
    client = MockClient(_handle);
  }

  final List<Map<String, Object?>> addresses;
  late final MockClient client;
  ApiFailure? listFailure;
  Map<String, Object?>? lastCreatedBody;
  Map<String, Object?>? lastPatchedBody;
  String? deletedId;

  Future<http.Response> _handle(http.Request request) async {
    expect(request.headers['authorization'], 'Bearer access-token');
    final path = request.url.path;
    if (request.method == 'GET' && path.endsWith('/customers/me/addresses')) {
      final failure = listFailure;
      if (failure != null) {
        return http.Response(
          jsonEncode({
            'success': false,
            'error': {'code': failure.code, 'message': failure.message},
          }),
          failure.statusCode ?? 503,
        );
      }
      return envelope(addresses);
    }
    if (request.method == 'POST' && path.endsWith('/customers/me/addresses')) {
      final body = (jsonDecode(request.body) as Map).cast<String, Object?>();
      lastCreatedBody = body;
      final created = <String, Object?>{
        'id': 'address-created',
        'customerId': 'customer-1',
        ...body,
        'isDefault': body['isDefault'] == true || addresses.isEmpty,
        'createdAt': '2026-08-13T08:00:00.000Z',
        'updatedAt': '2026-08-13T08:00:00.000Z',
      };
      if (created['isDefault'] == true) {
        for (final address in addresses) {
          address['isDefault'] = false;
        }
      }
      addresses.insert(0, created);
      return envelope(created, status: 201);
    }
    if (request.method == 'PATCH' &&
        path.contains('/customers/me/addresses/')) {
      final id = path.split('/').last;
      final body = (jsonDecode(request.body) as Map).cast<String, Object?>();
      lastPatchedBody = body;
      final index = addresses.indexWhere((item) => item['id'] == id);
      if (index < 0) throw StateError('Unknown address: $id');
      if (body['isDefault'] == true) {
        for (final address in addresses) {
          address['isDefault'] = false;
        }
      }
      addresses[index] = {
        ...addresses[index],
        ...body,
        'updatedAt': '2026-08-13T09:00:00.000Z',
      };
      return envelope(addresses[index]);
    }
    if (request.method == 'DELETE' &&
        path.contains('/customers/me/addresses/')) {
      deletedId = path.split('/').last;
      final deletedWasDefault =
          addresses.firstWhere(
            (item) => item['id'] == deletedId,
          )['isDefault'] ==
          true;
      addresses.removeWhere((item) => item['id'] == deletedId);
      if (deletedWasDefault && addresses.isNotEmpty) {
        addresses.first['isDefault'] = true;
      }
      return envelope({'deleted': true});
    }
    throw StateError('Unexpected request: ${request.method} $path');
  }
}

Future<CustomerSession> signedInSession(http.Client client) async {
  final session = CustomerSession(
    storage: MemorySessionStorage(),
    dio: dioForMockClient(client),
    baseUrl: 'https://api.example.test/api/v1',
  );
  await session.establishFromVerification({
    'principal': {'subject': 'customer-1', 'mobile': '9876543210'},
    'tokens': {
      'accessToken': 'access-token',
      'refreshToken': 'refresh-token-that-is-long-enough-for-the-api',
      'expiresInSeconds': 900,
    },
  });
  return session;
}

Future<void> pumpScreen(
  WidgetTester tester,
  AddressBackend backend, {
  ValueChanged<SavedAddress>? onSelect,
}) async {
  final session = await signedInSession(backend.client);
  await tester.pumpWidget(
    MaterialApp(
      home: SavedAddressesScreen(
        session: session,
        api: WhyxApi(session: session, dio: dioForMockClient(backend.client)),
        onSelect: onSelect,
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> fillRequiredAddressFields(WidgetTester tester) async {
  await tester.enterText(
    find.byKey(const Key('address-recipient-field')),
    'Priya Rao',
  );
  await tester.enterText(
    find.byKey(const Key('address-house-field')),
    '18, Green Court',
  );
  await tester.enterText(
    find.byKey(const Key('address-locality-field')),
    'Kuvempu Nagar',
  );
  await tester.enterText(
    find.byKey(const Key('address-pincode-field')),
    '570023',
  );
}

void main() {
  testWidgets('lists saved addresses and exposes optional selection', (
    tester,
  ) async {
    final backend = AddressBackend([
      addressJson(id: 'address-home', label: 'Home', isDefault: true),
      addressJson(id: 'address-work', label: 'Work', isDefault: false),
    ]);
    SavedAddress? selected;

    await pumpScreen(tester, backend, onSelect: (value) => selected = value);

    expect(find.text('Saved addresses'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Work'), findsOneWidget);
    expect(find.text('DEFAULT'), findsOneWidget);
    expect(
      find.text('42, Lake View, 2nd Main Road, Vijayanagar'),
      findsNWidgets(2),
    );

    await tester.tap(find.byKey(const Key('select-address-address-home')));
    expect(selected?.id, 'address-home');
  });

  testWidgets('creates and edits an address with the exact DTO fields', (
    tester,
  ) async {
    final backend = AddressBackend([]);
    await pumpScreen(tester, backend);

    expect(find.byKey(const Key('saved-addresses-empty')), findsOneWidget);
    await tester.tap(find.byKey(const Key('empty-add-address')));
    await tester.pumpAndSettle();
    await fillRequiredAddressFields(tester);
    await tester.ensureVisible(find.byKey(const Key('save-address-button')));
    await tester.tap(find.byKey(const Key('save-address-button')));
    await tester.pumpAndSettle();

    expect(backend.lastCreatedBody, containsPair('label', 'Home'));
    expect(backend.lastCreatedBody, containsPair('mobile', '9876543210'));
    expect(backend.lastCreatedBody, containsPair('pincode', '570023'));
    expect(find.text('Priya Rao'), findsOneWidget);
    expect(find.text('Address saved.'), findsOneWidget);

    await tester.tap(find.byKey(const Key('edit-address-address-created')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const Key('address-label-field')),
      'Parents',
    );
    await tester.ensureVisible(find.byKey(const Key('save-address-button')));
    await tester.tap(find.byKey(const Key('save-address-button')));
    await tester.pumpAndSettle();

    expect(backend.lastPatchedBody, containsPair('label', 'Parents'));
    expect(backend.lastPatchedBody, containsPair('locality', 'Kuvempu Nagar'));
    expect(find.text('Parents'), findsOneWidget);
    expect(find.text('Address updated.'), findsOneWidget);
  });

  testWidgets('sets one default address and moves it first', (tester) async {
    final backend = AddressBackend([
      addressJson(id: 'address-home', label: 'Home', isDefault: true),
      addressJson(id: 'address-work', label: 'Work', isDefault: false),
    ]);
    await pumpScreen(tester, backend);

    await tester.tap(find.byKey(const Key('default-address-address-work')));
    await tester.pumpAndSettle();

    expect(backend.lastPatchedBody, {'isDefault': true});
    expect(find.text('Work is now your default address.'), findsOneWidget);
    final workCard = find.byKey(const Key('address-card-address-work'));
    final homeCard = find.byKey(const Key('address-card-address-home'));
    expect(
      tester.getTopLeft(workCard).dy,
      lessThan(tester.getTopLeft(homeCard).dy),
    );
    expect(
      find.descendant(of: workCard, matching: find.text('DEFAULT')),
      findsOneWidget,
    );
    expect(
      find.descendant(of: homeCard, matching: find.text('DEFAULT')),
      findsNothing,
    );
  });

  testWidgets('requires confirmation before deleting and refreshes the list', (
    tester,
  ) async {
    final backend = AddressBackend([
      addressJson(id: 'address-home', label: 'Home', isDefault: true),
      addressJson(id: 'address-work', label: 'Work', isDefault: false),
    ]);
    await pumpScreen(tester, backend);

    await tester.tap(find.byKey(const Key('delete-address-address-work')));
    await tester.pumpAndSettle();
    expect(find.text('Delete Work?'), findsOneWidget);
    expect(backend.deletedId, isNull);
    await tester.tap(find.text('Keep address'));
    await tester.pumpAndSettle();
    expect(find.text('Work'), findsOneWidget);

    await tester.tap(find.byKey(const Key('delete-address-address-work')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('confirm-delete-address')));
    await tester.pumpAndSettle();

    expect(backend.deletedId, 'address-work');
    expect(find.text('Work'), findsNothing);
    expect(find.text('Home'), findsOneWidget);
  });

  testWidgets('shows a recoverable API error and retries', (tester) async {
    final backend =
        AddressBackend([
            addressJson(id: 'address-home', label: 'Home', isDefault: true),
          ])
          ..listFailure = const ApiFailure(
            code: 'ADDRESSES_UNAVAILABLE',
            statusCode: 503,
            message: 'Saved addresses are temporarily unavailable.',
          );

    await pumpScreen(tester, backend);

    expect(find.byKey(const Key('saved-addresses-error')), findsOneWidget);
    expect(
      find.text('Saved addresses are temporarily unavailable.'),
      findsOneWidget,
    );

    backend.listFailure = null;
    await tester.tap(find.byKey(const Key('retry-addresses')));
    await tester.pumpAndSettle();

    expect(find.text('Home'), findsOneWidget);
    expect(find.byKey(const Key('saved-addresses-error')), findsNothing);
  });

  testWidgets('does not call the API while signed out', (tester) async {
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      baseUrl: 'https://api.example.test/api/v1',
    );

    await tester.pumpWidget(
      MaterialApp(home: SavedAddressesScreen(session: session)),
    );

    expect(find.byKey(const Key('saved-addresses-signed-out')), findsOneWidget);
    expect(find.text('Sign in to see your addresses'), findsOneWidget);
  });
}
