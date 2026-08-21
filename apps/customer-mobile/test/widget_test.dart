import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:whyx_customer/core/storage/session_storage.dart';
import 'package:whyx_customer/data/auth/customer_session.dart';
import 'package:whyx_customer/data/network/whyx_api.dart';
import 'package:whyx_customer/main.dart';

import 'dio_mock.dart';

CustomerSession testSession() => CustomerSession(
  storage: MemorySessionStorage(),
  baseUrl: 'http://127.0.0.1:1/api/v1',
);

void main() {
  testWidgets('shows the animated WhyX splash first', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();

    await tester.pumpWidget(
      WhyxCustomerApp(preferences: preferences, session: testSession()),
    );

    expect(find.byType(Image), findsOneWidget);
    expect(find.text('Trusted help. Right where you live.'), findsOneWidget);
  });

  testWidgets('onboarding has three skippable slides', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();

    await tester.pumpWidget(
      MaterialApp(
        home: OnboardingScreen(
          preferences: preferences,
          session: testSession(),
        ),
      ),
    );

    expect(find.text('Help that reaches your home'), findsOneWidget);
    expect(find.text('Skip'), findsOneWidget);
    expect(find.text('Continue'), findsOneWidget);

    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();
    expect(find.text('Book clearly, quote honestly'), findsOneWidget);
  });

  testWidgets('home exposes a location alternative before services', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(session: testSession(), preferences: preferences),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Search city or area'), findsOneWidget);
    expect(find.text('Use current location'), findsOneWidget);
    expect(find.text('Area pincode'), findsOneWidget);
    expect(find.text('Show services here'), findsOneWidget);
  });

  testWidgets('home search types and deletes service examples in the hint', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(session: testSession(), preferences: preferences),
        ),
      ),
    );

    expect(find.text("Search for 'Kitchen cleaning'"), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 1520));

    expect(find.text("Search for 'Kitchen cleanin'"), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 2800));

    expect(find.text("Search for 'Electrical services'"), findsOneWidget);
  });

  testWidgets('home promo alternates offer text and artwork', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: HomeScreen(session: testSession(), preferences: preferences),
        ),
      ),
    );

    expect(find.text('Kitchen deep cleaning'), findsOneWidget);
    expect(find.text('Flat 20% off'), findsOneWidget);
    expect(find.text('home care'), findsNothing);
    expect(find.text('handled'), findsNothing);

    await tester.pump(const Duration(milliseconds: 6200));
    await tester.pump(const Duration(milliseconds: 1100));

    expect(find.text('Electrical services'), findsOneWidget);
    expect(find.text('Visit from Rs199'), findsOneWidget);
  });

  testWidgets('manual location rejects a blank pincode', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: LocationPickerSheet(api: WhyxApi(session: testSession())),
        ),
      ),
    );

    await tester.scrollUntilVisible(
      find.text('Show services here'),
      250,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Show services here'));
    await tester.pump();

    expect(find.text('Enter your 6-digit pincode.'), findsOneWidget);
  });

  testWidgets('area search shows live autocomplete suggestions', (
    tester,
  ) async {
    final client = MockClient((request) async {
      expect(request.url.path, endsWith('/locations/autocomplete'));
      expect(request.url.queryParameters['input'], 'Vijayanagar');
      return http.Response(
        jsonEncode({
          'success': true,
          'data': [
            {
              'placeId': 'place_vijayanagar_123',
              'label': 'Vijayanagar, Mysuru, Karnataka, India',
              'primaryText': 'Vijayanagar',
              'secondaryText': 'Mysuru, Karnataka, India',
            },
          ],
          'meta': {},
        }),
        200,
      );
    });
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: LocationPickerSheet(
            api: WhyxApi(session: session, dio: dioForMockClient(client)),
          ),
        ),
      ),
    );

    await tester.enterText(find.byType(TextField).first, 'Vijayanagar');
    await tester.pump(const Duration(milliseconds: 360));
    await tester.pumpAndSettle();

    expect(find.widgetWithText(ListTile, 'Vijayanagar'), findsOneWidget);
    expect(find.text('Mysuru, Karnataka, India'), findsOneWidget);
  });

  testWidgets('preview service card remains browsable without live location', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SizedBox(
            width: 220,
            height: 280,
            child: ServiceCard(
              category: const ServiceCategory(
                name: 'Plumbing',
                slug: 'plumbing',
                description: 'Preview plumbing service',
                image: 'assets/services/plumbing.webp',
                priceLabel: 'Visits from ₹199',
              ),
              location: const ResolvedLocation(
                label: 'Choose your location',
                city: '',
                pincode: '',
              ),
              availabilityVerified: false,
              session: testSession(),
            ),
          ),
        ),
      ),
    );

    expect(find.text('Stop leaks before they spread'), findsOneWidget);
    await tester.tap(find.text('Plumbing'));
    await tester.pumpAndSettle();
    expect(find.byType(ServiceDetailScreen), findsOneWidget);
    expect(
      find.text('Choose a verified service location to see live options.'),
      findsOneWidget,
    );
  });

  testWidgets('guest can open and browse fixed service options', (
    tester,
  ) async {
    final requests = <String>[];
    final client = MockClient((request) async {
      requests.add(request.url.path);
      expect(request.headers['authorization'], isNull);
      expect(request.url.path, endsWith('/services'));
      return http.Response(
        jsonEncode({
          'success': true,
          'data': [
            {
              'id': 'cleaning-basic',
              'name': 'Essential home cleaning',
              'pricingType': 'FIXED',
              'basePricePaise': 69900,
              'variants': <Object>[],
              'addOns': <Object>[],
            },
          ],
          'meta': {},
        }),
        200,
      );
    });
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: ServiceDetailScreen(
          category: const ServiceCategory(
            name: 'Home Cleaning',
            slug: 'home-cleaning',
            description: 'Professional home cleaning.',
            image: 'assets/services/home-cleaning.webp',
            priceLabel: 'Packages from ₹699',
          ),
          location: const ResolvedLocation(
            label: 'Vijayanagar, Mysuru',
            city: 'Mysuru',
            pincode: '570017',
          ),
          session: session,
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );

    expect(
      find.text('Browse freely — OTP is only needed when you submit.'),
      findsOneWidget,
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Choose service options'));
    await tester.pumpAndSettle();

    expect(find.byType(NativeBookingSheet), findsOneWidget);
    expect(find.text('Essential home cleaning'), findsOneWidget);
    expect(
      find.textContaining('available to browse as a guest'),
      findsOneWidget,
    );
    expect(find.byType(CheckoutAuthSheet), findsNothing);
    expect(requests, ['/api/v1/services']);
  });

  testWidgets('fixed checkout asks for OTP only after guest configuration', (
    tester,
  ) async {
    final requests = <String>[];
    final client = MockClient((request) async {
      requests.add(request.url.path);
      expect(request.headers['authorization'], isNull);
      return http.Response(
        jsonEncode({
          'success': true,
          'data': [
            {
              'id': 'plumbing-visit',
              'name': 'Plumbing visit',
              'pricingType': 'FIXED',
              'basePricePaise': 19900,
              'variants': <Object>[],
              'addOns': <Object>[],
            },
          ],
          'meta': {},
        }),
        200,
      );
    });
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );
    final api = WhyxApi(session: session, dio: dioForMockClient(client));

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NativeBookingSheet(
            category: const ServiceCategory(
              name: 'Plumbing',
              slug: 'plumbing',
              description: 'Plumbing visit',
              image: 'assets/services/plumbing.webp',
              priceLabel: 'Visits from ₹199',
            ),
            location: const ResolvedLocation(
              label: 'Vijayanagar, Mysuru',
              city: 'Mysuru',
              pincode: '570017',
            ),
            session: session,
            api: api,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(CheckoutAuthSheet), findsNothing);
    await tester.enterText(
      find.byKey(const ValueKey('booking-recipient-name')),
      'Anand Jain',
    );
    await tester.enterText(
      find.byKey(const ValueKey('booking-contact-mobile')),
      '9876543210',
    );
    await tester.enterText(
      find.byKey(const ValueKey('booking-house-building')),
      '42',
    );
    await tester.enterText(
      find.byKey(const ValueKey('booking-locality')),
      'Vijayanagar',
    );
    await tester.ensureVisible(find.text('Continue to checkout'));
    await tester.tap(find.text('Continue to checkout'));
    await tester.pumpAndSettle();

    expect(find.byType(CheckoutAuthSheet), findsOneWidget);
    expect(
      find.text('Your selections are saved while you sign in.'),
      findsOneWidget,
    );
    expect(requests, ['/api/v1/services']);

    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.byType(CheckoutAuthSheet), findsNothing);
    final recipientField = find.descendant(
      of: find.byKey(const ValueKey('booking-recipient-name')),
      matching: find.byType(EditableText),
    );
    expect(
      tester.widget<EditableText>(recipientField).controller.text,
      'Anand Jain',
    );
  });

  testWidgets('guest can prepare a custom quote before OTP', (tester) async {
    final requests = <String>[];
    final client = MockClient((request) async {
      requests.add(request.url.path);
      expect(request.headers['authorization'], isNull);
      if (request.url.path.endsWith('/services')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {
                'id': 'custom-furniture-repair',
                'slug': 'custom-furniture-repair',
                'name': 'Custom furniture repair',
                'pricingType': 'CUSTOM_QUOTE',
                'variants': <Object>[],
                'addOns': <Object>[],
              },
            ],
            'meta': {},
          }),
          200,
        );
      }
      expect(request.url.path, endsWith('/services/custom-furniture-repair'));
      return http.Response(
        jsonEncode({
          'success': true,
          'data': {
            'id': 'custom-furniture-repair',
            'pricingType': 'CUSTOM_QUOTE',
            'customFields': [
              {
                'id': 'repair-description',
                'fieldKey': 'repair_description',
                'fieldType': 'TEXTAREA',
                'label': 'What needs repair?',
                'required': true,
              },
              {
                'id': 'damage-photos',
                'fieldKey': 'damage_photos',
                'fieldType': 'MULTIPLE_IMAGE_UPLOAD',
                'label': 'Damage photos',
                'required': true,
              },
            ],
          },
          'meta': {},
        }),
        200,
      );
    });
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: ServiceDetailScreen(
          category: const ServiceCategory(
            name: 'Furniture Repairs',
            slug: 'furniture-repair',
            description: 'Condition-led furniture repair.',
            image: 'assets/services/furniture-repairs.webp',
            priceLabel: 'Custom quote',
          ),
          location: const ResolvedLocation(
            label: 'Vijayanagar, Mysuru',
            city: 'Mysuru',
            pincode: '570017',
          ),
          session: session,
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );

    await tester.pumpAndSettle();
    await tester.tap(find.text('Start quote request'));
    await tester.pumpAndSettle();

    expect(find.byType(NativeQuoteSheet), findsOneWidget);
    expect(find.text('Add damage photos (required)'), findsOneWidget);
    expect(find.byType(CheckoutAuthSheet), findsNothing);
    expect(requests, [
      '/api/v1/services',
      '/api/v1/services/custom-furniture-repair',
    ]);
  });

  testWidgets(
    'live mixed catalogue exposes every service and routes the selected custom slug',
    (tester) async {
      final requests = <String>[];
      final client = MockClient((request) async {
        requests.add(request.url.path);
        if (request.url.path.endsWith('/services')) {
          return http.Response(
            jsonEncode({
              'success': true,
              'data': [
                {
                  'id': 'admin-fixed',
                  'slug': 'admin-fixed-inspection',
                  'name': 'Admin-created inspection',
                  'shortDescription': 'A newly published fixed service.',
                  'pricingType': 'FIXED',
                  'basePricePaise': 24900,
                  'variants': [
                    {
                      'id': 'variant-detailed',
                      'name': 'Detailed visit',
                      'pricePaise': 39900,
                    },
                  ],
                  'addOns': [
                    {
                      'id': 'addon-report',
                      'name': 'Written report',
                      'pricePaise': 9900,
                    },
                  ],
                },
                {
                  'id': 'custom-antique',
                  'slug': 'antique-polish-assessment',
                  'name': 'Antique polish assessment',
                  'pricingType': 'CUSTOM_QUOTE',
                  'variants': <Object>[],
                  'addOns': <Object>[],
                },
                {
                  'id': 'custom-wardrobe',
                  'slug': 'wardrobe-restoration-live',
                  'name': 'Wardrobe restoration',
                  'pricingType': 'CUSTOM_QUOTE',
                  'variants': <Object>[],
                  'addOns': <Object>[],
                },
              ],
              'meta': <String, Object?>{},
            }),
            200,
          );
        }
        expect(
          request.url.path,
          endsWith('/services/wardrobe-restoration-live'),
        );
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'id': 'custom-wardrobe',
              'pricingType': 'CUSTOM_QUOTE',
              'customFields': [
                {
                  'id': 'wardrobe-notes',
                  'fieldKey': 'wardrobe_notes',
                  'fieldType': 'TEXT',
                  'label': 'Wardrobe condition',
                  'required': true,
                  'options': <Object>[],
                },
              ],
            },
            'meta': <String, Object?>{},
          }),
          200,
        );
      });
      final session = CustomerSession(
        storage: MemorySessionStorage(),
        dio: dioForMockClient(client),
        baseUrl: 'https://api.example.test/api/v1',
      );

      await tester.pumpWidget(
        MaterialApp(
          home: ServiceDetailScreen(
            category: const ServiceCategory(
              name: 'Repairs',
              slug: 'repairs',
              description: 'Live repair choices.',
              image: 'assets/services/furniture-repairs.webp',
              priceLabel: 'Browse live services',
            ),
            location: const ResolvedLocation(
              label: 'Vijayanagar, Mysuru',
              city: 'Mysuru',
              pincode: '570017',
            ),
            session: session,
            api: WhyxApi(session: session, dio: dioForMockClient(client)),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Choose a live service'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.byKey(const ValueKey('open-service-admin-fixed')),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Detailed visit · ₹399.00'), findsOneWidget);
      expect(find.text('Written report · ₹99.00'), findsOneWidget);

      await tester.tap(find.text('Choose a live service'));
      await tester.pumpAndSettle();
      expect(find.text('Admin-created inspection'), findsWidgets);
      expect(find.text('Antique polish assessment'), findsWidgets);
      expect(find.text('Wardrobe restoration'), findsWidgets);
      await tester.tap(
        find.byKey(const ValueKey('pick-service-custom-wardrobe')),
      );
      await tester.pumpAndSettle();

      expect(find.byType(NativeQuoteSheet), findsOneWidget);
      expect(find.text('Wardrobe condition *'), findsOneWidget);
      expect(requests, [
        '/api/v1/services',
        '/api/v1/services/wardrobe-restoration-live',
      ]);
    },
  );

  testWidgets(
    'dynamic required text and dropdown fields serialize configured values',
    (tester) async {
      Map<String, dynamic>? submittedQuote;
      final client = MockClient((request) async {
        if (request.method == 'GET' &&
            request.url.path.endsWith('/services/dynamic-upholstery')) {
          return http.Response(
            jsonEncode({
              'success': true,
              'data': {
                'id': 'service-dynamic',
                'pricingType': 'CUSTOM_QUOTE',
                'customFields': [
                  {
                    'id': 'field-notes',
                    'fieldKey': 'site_notes',
                    'fieldType': 'TEXT',
                    'label': 'Site notes',
                    'placeholder': 'Describe access and condition',
                    'helpText': 'Include lift or stair access.',
                    'required': true,
                    'validation': {'minLength': 5, 'maxLength': 40},
                    'options': <Object>[],
                  },
                  {
                    'id': 'field-material',
                    'fieldKey': 'material_choice',
                    'fieldType': 'DROPDOWN',
                    'label': 'Preferred material',
                    'required': true,
                    'options': [
                      {'id': 'option-teak', 'label': 'Teak', 'value': 'teak'},
                      {'id': 'option-oak', 'label': 'Oak', 'value': 'oak'},
                    ],
                  },
                ],
              },
              'meta': <String, Object?>{},
            }),
            200,
          );
        }
        if (request.method == 'POST' &&
            request.url.path.endsWith('/customers/me/addresses')) {
          return http.Response(
            jsonEncode({
              'success': true,
              'data': {'id': 'address-dynamic'},
              'meta': <String, Object?>{},
            }),
            201,
          );
        }
        if (request.method == 'POST' && request.url.path.endsWith('/quotes')) {
          submittedQuote = jsonDecode(request.body) as Map<String, dynamic>;
          return http.Response(
            jsonEncode({
              'success': true,
              'data': {'id': 'quote-dynamic', 'reference': 'WHYX-QR-DYNAMIC'},
              'meta': <String, Object?>{},
            }),
            201,
          );
        }
        throw StateError('Unexpected request ${request.method} ${request.url}');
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

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) => Center(
                child: FilledButton(
                  onPressed: () => showModalBottomSheet<void>(
                    context: context,
                    isScrollControlled: true,
                    useSafeArea: true,
                    builder: (_) => NativeQuoteSheet(
                      category: const ServiceCategory(
                        name: 'Dynamic upholstery',
                        slug: 'upholstery',
                        description: 'Configured at runtime.',
                        image: 'assets/services/furniture-repairs.webp',
                        priceLabel: 'Custom quote',
                      ),
                      serviceSlug: 'dynamic-upholstery',
                      location: const ResolvedLocation(
                        label: 'Vijayanagar, Mysuru',
                        city: 'Mysuru',
                        pincode: '570017',
                      ),
                      session: session,
                      api: api,
                    ),
                  ),
                  child: const Text('Open quote'),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('Open quote'));
      await tester.pumpAndSettle();

      expect(find.text('Site notes *'), findsOneWidget);
      expect(find.text('Include lift or stair access.'), findsOneWidget);
      expect(find.text('Preferred material *'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('quote-field-site_notes')),
        'Third floor stair access',
      );
      await tester.tap(
        find.byKey(const ValueKey('quote-field-material_choice')),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Teak').last);
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('quote-recipient-name')),
        'Anand Jain',
      );
      await tester.enterText(
        find.byKey(const ValueKey('quote-contact-mobile')),
        '9876543210',
      );
      await tester.enterText(
        find.byKey(const ValueKey('quote-house-building')),
        '42',
      );
      await tester.enterText(
        find.byKey(const ValueKey('quote-locality')),
        'Vijayanagar',
      );
      await tester.scrollUntilVisible(
        find.text('Submit quote request'),
        500,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.tap(find.text('Submit quote request'));
      await tester.pumpAndSettle();

      expect(submittedQuote, isNotNull);
      expect(submittedQuote!['serviceId'], 'service-dynamic');
      expect(submittedQuote!['addressId'], 'address-dynamic');
      expect(submittedQuote!['answers'], [
        {'fieldId': 'field-notes', 'value': 'Third floor stair access'},
        {'fieldId': 'field-material', 'value': 'teak'},
      ]);
      expect(session.quotesRevision, 1);
      expect(find.byType(CheckoutAuthSheet), findsNothing);
    },
  );

  testWidgets('booking invalidation queues a reload behind an in-flight load', (
    tester,
  ) async {
    final firstResponse = Completer<http.Response>();
    var bookingCalls = 0;
    final client = MockClient((request) async {
      expectSync(request.url.path, endsWith('/bookings'));
      bookingCalls++;
      if (bookingCalls == 1) return firstResponse.future;
      return http.Response(
        jsonEncode({
          'success': true,
          'data': [
            {
              'id': 'booking-new',
              'reference': 'WHYX-SR-NEW',
              'status': 'AWAITING_ASSIGNMENT',
              'scheduledStart': '2026-08-20T04:30:00.000Z',
              'grandTotalPaise': 69900,
              'items': [
                {'serviceName': 'Fresh home cleaning'},
              ],
            },
          ],
          'meta': {},
        }),
        200,
      );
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

    await tester.pumpWidget(
      MaterialApp(
        home: LiveBookingsScreen(
          session: session,
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );
    await tester.pump();
    await tester.idle();
    await tester.runAsync(() async {
      final deadline = DateTime.now().add(const Duration(seconds: 1));
      while (bookingCalls == 0 && DateTime.now().isBefore(deadline)) {
        await Future<void>.delayed(const Duration(milliseconds: 1));
      }
    });
    await tester.pump();
    expect(bookingCalls, 1);

    session.invalidateBookings();
    firstResponse.complete(
      http.Response(
        jsonEncode({'success': true, 'data': <Object>[], 'meta': {}}),
        200,
      ),
    );
    await tester.pumpAndSettle();

    expect(bookingCalls, 2);
    expect(find.text('Fresh home cleaning'), findsOneWidget);
    expect(find.text('WHYX-SR-NEW'), findsOneWidget);
  });

  testWidgets('quote invalidation refreshes a pre-instantiated quote screen', (
    tester,
  ) async {
    var quoteCalls = 0;
    final client = MockClient((request) async {
      expectSync(request.url.path, endsWith('/quotes'));
      quoteCalls++;
      return http.Response(
        jsonEncode({
          'success': true,
          'data': quoteCalls == 1
              ? <Object>[]
              : [
                  {
                    'id': 'quote-new',
                    'reference': 'WHYX-QR-NEW',
                    'status': 'SUBMITTED',
                    'service': {'name': 'Fresh furniture repair'},
                    'quotations': <Object>[],
                    'serviceRequests': <Object>[],
                  },
                ],
          'meta': {},
        }),
        200,
      );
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

    await tester.pumpWidget(
      MaterialApp(
        home: LiveQuotesScreen(
          session: session,
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('No live quote requests yet'), findsOneWidget);

    session.invalidateQuotes();
    await tester.pumpAndSettle();

    expect(quoteCalls, 2);
    expect(find.text('Fresh furniture repair'), findsOneWidget);
    expect(find.text('WHYX-QR-NEW'), findsOneWidget);
  });

  testWidgets('signed-in booking and quote forms can select a saved address', (
    tester,
  ) async {
    final client = MockClient((request) async {
      if (request.url.path.endsWith('/customers/me/addresses')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {
                'id': 'address-home',
                'label': 'Home',
                'recipientName': 'Anand Jain',
                'mobile': '9876543210',
                'houseBuilding': '42',
                'street': 'Service Road',
                'landmark': 'Near the park',
                'locality': 'Vijayanagar',
                'city': 'Mysuru',
                'state': 'Karnataka',
                'pincode': '570017',
                'isDefault': true,
              },
            ],
            'meta': <String, Object?>{},
          }),
          200,
        );
      }
      if (request.url.path.endsWith('/services/custom-furniture-repair')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'id': 'custom-furniture-repair',
              'pricingType': 'CUSTOM_QUOTE',
              'customFields': [
                {
                  'id': 'repair-description',
                  'fieldKey': 'repair_description',
                  'fieldType': 'TEXTAREA',
                  'label': 'What needs repair?',
                  'required': true,
                },
              ],
            },
            'meta': <String, Object?>{},
          }),
          200,
        );
      }
      if (request.url.path.endsWith('/services')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {
                'id': 'cleaning-basic',
                'name': 'Essential home cleaning',
                'pricingType': 'FIXED',
                'basePricePaise': 69900,
                'variants': <Object>[],
                'addOns': <Object>[],
              },
            ],
            'meta': <String, Object?>{},
          }),
          200,
        );
      }
      throw StateError('Unexpected request ${request.method} ${request.url}');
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
    const location = ResolvedLocation(
      label: 'Vijayanagar, Mysuru',
      city: 'Mysuru',
      pincode: '570017',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NativeBookingSheet(
            category: const ServiceCategory(
              name: 'Home Cleaning',
              slug: 'home-cleaning',
              description: 'Professional cleaning.',
              image: 'assets/services/home-cleaning.webp',
              priceLabel: 'From ₹699',
            ),
            location: location,
            session: session,
            api: api,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('booking-use-saved-address')),
      500,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.byKey(const ValueKey('booking-use-saved-address')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('select-address-address-home')));
    await tester.pumpAndSettle();
    final bookingName = tester.widget<EditableText>(
      find.descendant(
        of: find.byKey(const ValueKey('booking-recipient-name')),
        matching: find.byType(EditableText),
      ),
    );
    expect(bookingName.controller.text, 'Anand Jain');

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NativeQuoteSheet(
            category: const ServiceCategory(
              name: 'Furniture Repairs',
              slug: 'furniture-repair',
              description: 'Furniture repair.',
              image: 'assets/services/furniture-repairs.webp',
              priceLabel: 'Custom quote',
            ),
            serviceSlug: 'custom-furniture-repair',
            location: location,
            session: session,
            api: api,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('quote-use-saved-address')),
      500,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.byKey(const ValueKey('quote-use-saved-address')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('select-address-address-home')));
    await tester.pumpAndSettle();
    final quoteName = tester.widget<EditableText>(
      find.descendant(
        of: find.byKey(const ValueKey('quote-recipient-name')),
        matching: find.byType(EditableText),
      ),
    );
    expect(quoteName.controller.text, 'Anand Jain');
  });

  testWidgets('service detail explains fixed and custom pricing paths', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    final client = MockClient(
      (_) async => http.Response(
        jsonEncode({
          'success': true,
          'data': [
            {
              'id': 'cleaning-basic',
              'slug': 'cleaning-basic',
              'name': 'Essential home cleaning',
              'pricingType': 'FIXED',
              'basePricePaise': 69900,
              'variants': <Object>[],
              'addOns': <Object>[],
            },
          ],
          'meta': <String, Object?>{},
        }),
        200,
      ),
    );
    final session = CustomerSession(
      storage: MemorySessionStorage(),
      dio: dioForMockClient(client),
      baseUrl: 'https://api.example.test/api/v1',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: ServiceDetailScreen(
          category: const ServiceCategory(
            name: 'Home Cleaning',
            slug: 'home-cleaning',
            description: 'Professional home cleaning at a time that suits you.',
            image: 'assets/services/home-cleaning.webp',
            priceLabel: 'Packages from ₹699',
          ),
          location: const ResolvedLocation(
            label: 'Vijayanagar, Mysuru',
            city: 'Mysuru',
            pincode: '570017',
          ),
          session: session,
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.text('The right path for every job'),
      250,
      scrollable: find.byType(Scrollable).first,
    );

    expect(find.text('The right path for every job'), findsOneWidget);
    expect(
      find.text(
        'Choose fixed-price work for an upfront total or a custom quotation when the scope needs assessment.',
      ),
      findsOneWidget,
    );
    expect(
      find.bySemanticsLabel(
        'The right path for every job. Choose fixed-price work for an upfront total or a custom quotation when the scope needs assessment.',
      ),
      findsOneWidget,
    );
    expect(
      find.textContaining('Fixed-price booking uses the live WhyX catalogue'),
      findsNothing,
    );
    expect(find.byIcon(Icons.fact_check_outlined), findsWidgets);
    expect(find.byIcon(Icons.info_outline), findsNothing);
    semantics.dispose();
  });

  testWidgets('bookings and quotes require a live signed-in account', (
    tester,
  ) async {
    final session = testSession();
    await tester.pumpWidget(
      MaterialApp(home: LiveBookingsScreen(session: session)),
    );
    expect(find.text('Sign in to see bookings'), findsOneWidget);
    expect(find.text('Sign in with OTP'), findsOneWidget);

    await tester.pumpWidget(
      MaterialApp(home: LiveQuotesScreen(session: session)),
    );
    expect(find.text('Sign in to see quotes'), findsOneWidget);
    expect(find.text('Sign in with OTP'), findsOneWidget);
  });
}
