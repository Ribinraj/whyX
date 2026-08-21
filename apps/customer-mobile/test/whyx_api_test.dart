import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:whyx_customer/core/error/api_failure.dart';
import 'package:whyx_customer/core/storage/session_storage.dart';
import 'package:whyx_customer/data/auth/customer_session.dart';
import 'package:whyx_customer/data/network/whyx_api.dart';

import 'dio_mock.dart';

http.Response envelope(Object? data, {int status = 200}) => http.Response(
  jsonEncode({'success': true, 'data': data, 'meta': {}}),
  status,
  headers: {'content-type': 'application/json'},
);

void main() {
  test(
    'verification session is persisted and restored from secure abstraction',
    () async {
      final storage = MemorySessionStorage();
      final session = CustomerSession(storage: storage);

      await session.establishFromVerification({
        'principal': {
          'subject': 'customer-1',
          'actorType': 'CUSTOMER',
          'mobile': '9876543210',
          'roles': <String>[],
        },
        'tokens': {
          'accessToken': 'access-token',
          'refreshToken': 'refresh-token-that-is-long-enough-for-the-api',
          'expiresInSeconds': 900,
        },
      });

      final restored = CustomerSession(storage: storage);
      await restored.restore();

      expect(restored.isAuthenticated, isTrue);
      expect(restored.mobile, '9876543210');
      expect(restored.subject, 'customer-1');
    },
  );

  test(
    'authenticated request refreshes once after a 401 and rotates tokens',
    () async {
      var profileCalls = 0;
      final client = MockClient((request) async {
        if (request.url.path.endsWith('/auth/refresh')) {
          expect(
            jsonDecode(request.body),
            containsPair('refreshToken', isNotEmpty),
          );
          return envelope({
            'accessToken': 'new-access-token',
            'refreshToken': 'new-refresh-token-that-is-long-enough-for-the-api',
            'expiresInSeconds': 900,
          });
        }
        if (request.url.path.endsWith('/auth/me')) {
          profileCalls++;
          if (profileCalls == 1) {
            expect(request.headers['authorization'], 'Bearer old-access-token');
            return http.Response(
              jsonEncode({
                'success': false,
                'error': {
                  'code': 'UNAUTHORIZED',
                  'message': 'Expired access token',
                },
              }),
              401,
            );
          }
          expect(request.headers['authorization'], 'Bearer new-access-token');
          return envelope({'name': 'Customer', 'mobile': '9876543210'});
        }
        throw StateError('Unexpected request: ${request.url}');
      });
      final session = CustomerSession(
        storage: MemorySessionStorage(),
        dio: dioForMockClient(client),
        baseUrl: 'https://api.example.test/api/v1',
      );
      await session.establishFromVerification({
        'principal': {'subject': 'customer-1', 'mobile': '9876543210'},
        'tokens': {
          'accessToken': 'old-access-token',
          'refreshToken': 'old-refresh-token-that-is-long-enough-for-the-api',
          'expiresInSeconds': 900,
        },
      });
      final api = WhyxApi(session: session, dio: dioForMockClient(client));

      final profile = await api.get('/auth/me', authenticated: true);

      expect(profile, containsPair('mobile', '9876543210'));
      expect(profileCalls, 2);
      expect(session.isAuthenticated, isTrue);
    },
  );

  test('a 200 response without success true is rejected', () async {
    final client = MockClient(
      (_) async => http.Response(
        jsonEncode({
          'success': false,
          'error': {'code': 'NOT_READY', 'message': 'Not ready'},
        }),
        200,
      ),
    );
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );
    final api = WhyxApi(session: session, dio: dioForMockClient(client));

    await expectLater(
      api.get('/categories', query: {'pincode': '570001'}),
      throwsA(
        isA<ApiFailure>()
            .having((error) => error.code, 'code', 'NOT_READY')
            .having((error) => error.message, 'message', 'Not ready'),
      ),
    );
  });

  test('quote media upload sends an authenticated multipart request', () async {
    final client = MockClient((request) async {
      expect(request.url.path, endsWith('/media/uploads'));
      expect(request.headers['authorization'], 'Bearer access-token');
      expect(
        request.headers['content-type'],
        startsWith('multipart/form-data;'),
      );
      final body = latin1.decode(request.bodyBytes);
      expect(body, contains('name="purpose"'));
      expect(body, contains('QUOTE'));
      expect(body, contains('name="file"'));
      expect(body, contains('filename="damage.jpg"'));
      return envelope({
        'storageKey': 'quotes/customer-1/photo.jpg',
        'purpose': 'QUOTE',
        'mimeType': 'image/jpeg',
      });
    });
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
    final api = WhyxApi(session: session, dio: dioForMockClient(client));

    final uploaded = await api.uploadFileBytes(
      const [0xff, 0xd8, 0xff, 0xd9],
      filename: 'damage.jpg',
      purpose: 'QUOTE',
    );

    expect(uploaded, containsPair('storageKey', 'quotes/customer-1/photo.jpg'));
  });

  test(
    'checkout carries cart and idempotency headers with authentication',
    () async {
      final client = MockClient((request) async {
        expect(request.url.path, endsWith('/checkout'));
        expect(request.headers['authorization'], 'Bearer access-token');
        expect(request.headers['x-cart-token'], 'cart-token-1');
        expect(request.headers['idempotency-key'], 'mobile-customer-1-123456');
        return envelope({
          'id': 'booking-1',
          'reference': 'WHYX-SR-123',
          'status': 'AWAITING_ASSIGNMENT',
        });
      });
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
      final api = WhyxApi(session: session, dio: dioForMockClient(client));

      final booking = await api.post(
        '/checkout',
        authenticated: true,
        headers: const {
          'X-Cart-Token': 'cart-token-1',
          'Idempotency-Key': 'mobile-customer-1-123456',
        },
        body: const {
          'addressId': 'address-1',
          'scheduledStart': '2026-08-20T04:30:00.000Z',
          'paymentMethod': 'CASH',
        },
      );

      expect(booking, containsPair('reference', 'WHYX-SR-123'));
      expect(booking, containsPair('status', 'AWAITING_ASSIGNMENT'));
    },
  );

  test('online-gateway checkout preserves payment-pending contract', () async {
    final client = MockClient((request) async {
      expect(request.url.path, endsWith('/checkout'));
      expect(request.headers['authorization'], 'Bearer access-token');
      expect(
        jsonDecode(request.body),
        containsPair('paymentMethod', 'ONLINE_GATEWAY'),
      );
      return envelope({
        'id': 'booking-2',
        'reference': 'WHYX-SR-124',
        'status': 'PAYMENT_PENDING',
      });
    });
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
    final api = WhyxApi(session: session, dio: dioForMockClient(client));

    final booking = await api.post(
      '/checkout',
      authenticated: true,
      headers: const {
        'X-Cart-Token': 'cart-token-2',
        'Idempotency-Key': 'mobile-customer-1-654321',
      },
      body: const {
        'addressId': 'address-1',
        'scheduledStart': '2026-08-20T04:30:00.000Z',
        'paymentMethod': 'ONLINE_GATEWAY',
      },
    );

    expect(booking, containsPair('status', 'PAYMENT_PENDING'));
  });

  test('cart replacement keeps the selected booking isolated', () async {
    final client = MockClient((request) async {
      expect(request.method, 'PUT');
      expect(request.url.path, endsWith('/cart/items'));
      expect(request.headers['authorization'], 'Bearer access-token');
      expect(request.headers['x-cart-token'], 'cart-token-3');
      final body = jsonDecode(request.body) as Map<String, dynamic>;
      expect(body['pincode'], '570001');
      expect(body['items'], hasLength(1));
      return envelope({'token': 'cart-token-3', 'grandTotalPaise': 125000});
    });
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
    final api = WhyxApi(session: session, dio: dioForMockClient(client));

    final cart = await api.put(
      '/cart/items',
      authenticated: true,
      headers: const {'X-Cart-Token': 'cart-token-3'},
      body: const {
        'pincode': '570001',
        'items': [
          {
            'serviceId': 'service-1',
            'quantity': 1,
            'addOns': <Map<String, Object?>>[],
          },
        ],
      },
    );

    expect(cart, containsPair('grandTotalPaise', 125000));
  });
}
