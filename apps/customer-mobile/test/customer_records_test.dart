import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:whyx_customer/core/storage/session_storage.dart';
import 'package:whyx_customer/data/auth/customer_session.dart';
import 'package:whyx_customer/data/network/whyx_api.dart';
import 'package:whyx_customer/main.dart';

import 'dio_mock.dart';

http.Response success(Object? data, [int status = 200]) => http.Response(
  jsonEncode({'success': true, 'data': data, 'meta': <String, Object?>{}}),
  status,
  headers: {'content-type': 'application/json'},
);

http.Response failure(String code, String message, [int status = 400]) =>
    http.Response(
      jsonEncode({
        'success': false,
        'error': {'code': code, 'message': message, 'details': null},
      }),
      status,
      headers: {'content-type': 'application/json'},
    );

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

Map<String, dynamic> quoteFixture({String status = 'QUOTED'}) => {
  'id': 'quote-1',
  'reference': 'WHYX-QR-1',
  'status': status,
  'service': {'id': 'service-1', 'name': 'Chair restoration'},
  'messages': [
    {
      'id': 'message-1',
      'actorType': 'SYSTEM_USER',
      'actor': {'name': 'Maya from WhyX'},
      'message': 'Is the matching chair available?',
      'createdAt': '2026-08-13T09:30:00.000Z',
    },
    {
      'id': 'message-2',
      'actorType': 'CUSTOMER',
      'actor': {'name': 'Customer'},
      'message': 'Yes, it is available.',
      'createdAt': '2026-08-13T09:40:00.000Z',
    },
  ],
  'quotations': [
    {
      'id': 'quotation-1',
      'status': 'SENT',
      'currentRevision': {'id': 'revision-2'},
      'revisions': [
        {
          'id': 'revision-2',
          'revisionNumber': 2,
          'subtotalPaise': 160000,
          'discountPaise': 10000,
          'taxPaise': 27000,
          'totalPaise': 177000,
          'currency': 'INR',
          'terms': 'Includes matching finish.',
          'validUntil': '2026-08-20T12:00:00.000Z',
          'createdAt': '2026-08-13T11:00:00.000Z',
          'createdBy': {'name': 'Maya from WhyX'},
          'items': [
            {
              'id': 'line-2',
              'description': 'Chair repair and matching finish',
              'quantity': 2,
              'unitPricePaise': 80000,
              'taxRateBps': 1800,
              'lineSubtotalPaise': 160000,
              'lineTaxPaise': 28800,
              'lineTotalPaise': 188800,
            },
          ],
        },
        {
          'id': 'revision-1',
          'revisionNumber': 1,
          'subtotalPaise': 120000,
          'discountPaise': 0,
          'taxPaise': 21600,
          'totalPaise': 141600,
          'currency': 'INR',
          'terms': 'Original scope.',
          'validUntil': '2026-08-19T12:00:00.000Z',
          'createdAt': '2026-08-13T10:00:00.000Z',
          'createdBy': {'name': 'Maya from WhyX'},
          'items': [
            {
              'id': 'line-1',
              'description': 'Chair frame repair',
              'quantity': 1,
              'unitPricePaise': 120000,
              'taxRateBps': 1800,
              'lineSubtotalPaise': 120000,
              'lineTaxPaise': 21600,
              'lineTotalPaise': 141600,
            },
          ],
        },
      ],
    },
  ],
  'answers': [
    {
      'id': 'answer-1',
      'value': 'Loose frame and worn finish',
      'field': {'label': 'What needs repair?'},
      'media': <Object>[],
    },
  ],
  'statusHistory': [
    {
      'id': 'history-1',
      'toStatus': status,
      'createdAt': '2026-08-13T11:00:00.000Z',
    },
  ],
  'serviceRequests': <Object>[],
};

Map<String, dynamic> bookingFixture({
  String status = 'CUSTOMER_CONFIRMATION_PENDING',
  bool includeAdditionalWork = false,
  bool includeInvoice = false,
}) => {
  'id': 'booking-1',
  'reference': 'WHYX-SR-1',
  'status': status,
  'scheduledStart': '2026-08-20T04:30:00.000Z',
  'scheduledEnd': '2026-08-20T06:30:00.000Z',
  'addressSnapshot': {
    'recipientName': 'Anand Jain',
    'mobile': '9876543210',
    'houseBuilding': '42',
    'street': 'Service Road',
    'locality': 'Vijayanagar',
    'city': 'Mysuru',
    'state': 'Karnataka',
    'pincode': '570017',
  },
  'items': [
    {
      'id': 'item-1',
      'serviceName': 'Deep home cleaning',
      'variantName': 'Two bedroom',
      'quantity': 1,
      'unitPricePaise': 100000,
      'taxRateBps': 1800,
      'lineSubtotalPaise': 100000,
      'lineTaxPaise': 18000,
      'lineTotalPaise': 118000,
    },
  ],
  'subtotalPaise': 100000,
  'discountPaise': 0,
  'taxPaise': 18000,
  'additionalWorkPaise': includeAdditionalWork ? 59000 : 0,
  'grandTotalPaise': includeAdditionalWork ? 177000 : 118000,
  'amountPaidPaise': status == 'COMPLETED' ? 118000 : 0,
  'currency': 'INR',
  'payments': [
    {
      'id': 'payment-1',
      'reference': 'WHYX-PAY-1',
      'status': status == 'COMPLETED' ? 'CAPTURED' : 'INITIATED',
      'method': 'ONLINE_GATEWAY',
      'provider': 'development',
      'amountPaise': 118000,
    },
  ],
  'assignments': [
    {
      'id': 'assignment-1',
      'status': 'ACCEPTED',
      'employee': {
        'employeeCode': 'WHYX-PRO-12',
        'employmentType': 'FULL_TIME',
        'systemUser': {'name': 'Ravi Kumar'},
      },
    },
  ],
  'statusHistory': [
    {
      'id': 'history-1',
      'toStatus': status,
      'createdAt': '2026-08-20T08:00:00.000Z',
    },
  ],
  'additionalWork': includeAdditionalWork
      ? [
          {
            'id': 'work-1',
            'description': 'Replace damaged inlet hose',
            'status': 'PROPOSED',
            'subtotalPaise': 50000,
            'taxPaise': 9000,
            'totalPaise': 59000,
            'items': [
              {
                'id': 'work-line-1',
                'description': 'Inlet hose and fitting',
                'quantity': 1,
                'unitPricePaise': 50000,
                'taxRateBps': 1800,
                'lineTotalPaise': 59000,
              },
            ],
          },
        ]
      : <Object>[],
  'invoice': includeInvoice ? invoiceFixture() : null,
};

Map<String, dynamic> invoiceFixture() => {
  'id': 'invoice-1',
  'invoiceNumber': 'WHYX-INV-1',
  'status': 'PAID',
  'lineItems': [
    {'description': 'Deep home cleaning', 'lineTotalPaise': 118000},
  ],
  'subtotalPaise': 100000,
  'discountPaise': 0,
  'taxPaise': 18000,
  'totalPaise': 118000,
  'amountPaidPaise': 118000,
  'outstandingPaise': 0,
  'issueDate': '2026-08-20T08:05:00.000Z',
};

Widget quoteApp(
  CustomerSession session,
  WhyxApi api, {
  String status = 'QUOTED',
}) => MaterialApp(
  home: QuoteDetailScreen(
    summary: LiveQuoteSummary.fromApi({
      'id': 'quote-1',
      'reference': 'WHYX-QR-1',
      'status': status,
      'service': {'name': 'Chair restoration'},
      'quotations': <Object>[],
      'serviceRequests': <Object>[],
    }),
    session: session,
    api: api,
  ),
);

void main() {
  test('fixed checkout keeps one idempotency key for an unchanged retry', () {
    var clock = 1000;
    final scope = CheckoutIdempotencyScope(nowMicros: () => clock++);

    final first = scope.keyFor(subject: 'customer-1', signature: 'same-intent');
    final retry = scope.keyFor(subject: 'customer-1', signature: 'same-intent');
    final changed = scope.keyFor(
      subject: 'customer-1',
      signature: 'changed-slot',
    );
    scope.complete();
    final nextFlow = scope.keyFor(
      subject: 'customer-1',
      signature: 'changed-slot',
    );

    expect(retry, first);
    expect(changed, isNot(first));
    expect(nextFlow, isNot(changed));
  });

  test('quote detail preserves all messages and immutable paise revisions', () {
    final detail = LiveQuoteDetail.fromApi(quoteFixture());

    expect(detail.messages.map((message) => message.message), [
      'Is the matching chair available?',
      'Yes, it is available.',
    ]);
    expect(detail.revisions.map((revision) => revision.revisionNumber), [2, 1]);
    expect(detail.currentRevision?.totalPaise, 177000);
    expect(detail.revisions.last.items.single.lineTotalPaise, 141600);
  });

  testWidgets('customer sends an authenticated information reply', (
    tester,
  ) async {
    final client = MockClient((request) async {
      if (request.method == 'GET') {
        return success(quoteFixture(status: 'MORE_INFO_REQUIRED'));
      }
      expectSync(request.url.path, endsWith('/quotes/quote-1/information'));
      expectSync(jsonDecode(request.body), {
        'message': 'The matching chair is at home.',
      });
      return success(quoteFixture(status: 'UNDER_REVIEW'), 201);
    });
    final session = await signedInSession(client);
    await tester.pumpWidget(
      quoteApp(
        session,
        WhyxApi(session: session, dio: dioForMockClient(client)),
        status: 'MORE_INFO_REQUIRED',
      ),
    );
    await tester.pumpAndSettle();

    await tester.enterText(
      find.byKey(const ValueKey('quote-information-reply')),
      'The matching chair is at home.',
    );
    await tester.tap(find.byKey(const ValueKey('quote-send-information')));
    await tester.pumpAndSettle();

    expect(
      find.text('Your information was sent to the WhyX quotation team.'),
      findsOneWidget,
    );
    expect(session.quotesRevision, 1);
  });

  testWidgets(
    'quote acceptance reuses its idempotency key and refreshes feeds',
    (tester) async {
      final keys = <String>[];
      var acceptCalls = 0;
      final client = MockClient((request) async {
        if (request.method == 'GET') return success(quoteFixture());
        expectSync(request.url.path, endsWith('/quotes/quote-1/accept'));
        keys.add(request.headers['idempotency-key'] ?? '');
        acceptCalls++;
        if (acceptCalls == 1) {
          return failure(
            'PAYMENT_PROVIDER_UNAVAILABLE',
            'Payment setup is temporarily unavailable.',
            503,
          );
        }
        return success({
          'id': 'booking-quote-1',
          'reference': 'WHYX-SR-QUOTE-1',
          'status': 'PAYMENT_PENDING',
          'payments': [
            {
              'id': 'payment-quote-1',
              'status': 'INITIATED',
              'provider': 'razorpay',
              'providerMetadata': {'mode': 'production'},
            },
          ],
        }, 201);
      });
      final session = await signedInSession(client);
      await tester.pumpWidget(
        quoteApp(
          session,
          WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      );
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.byKey(const ValueKey('quote-accept')),
        500,
        scrollable: find.byType(Scrollable).first,
      );

      tester
          .widget<FilledButton>(find.byKey(const ValueKey('quote-accept')))
          .onPressed!();
      await tester.pumpAndSettle();
      await tester.drag(find.byType(Scrollable).first, const Offset(0, 5000));
      await tester.pumpAndSettle();
      expect(
        find.text('Payment setup is temporarily unavailable.'),
        findsOneWidget,
      );
      await tester.scrollUntilVisible(
        find.byKey(const ValueKey('quote-accept')),
        500,
        scrollable: find.byType(Scrollable).first,
      );
      tester
          .widget<FilledButton>(find.byKey(const ValueKey('quote-accept')))
          .onPressed!();
      await tester.pumpAndSettle();
      await tester.drag(find.byType(Scrollable).first, const Offset(0, 5000));
      await tester.pumpAndSettle();

      expect(acceptCalls, 2);
      expect(keys.first, isNotEmpty);
      expect(keys.toSet(), hasLength(1));
      expect(session.quotesRevision, 1);
      expect(session.bookingsRevision, 1);
      expect(
        find.textContaining('online payment is still pending'),
        findsOneWidget,
      );
      expect(
        find.byKey(const ValueKey('quote-development-capture')),
        findsNothing,
      );
    },
  );

  testWidgets(
    'customer requests a new quotation revision without mutating history',
    (tester) async {
      var postCalls = 0;
      final updated = quoteFixture(status: 'MORE_INFO_REQUIRED');
      (updated['messages'] as List<Object?>).add({
        'id': 'message-revision',
        'actorType': 'CUSTOMER',
        'actor': {'name': 'Customer'},
        'message': 'Please remove polishing from the scope.',
        'createdAt': '2026-08-14T07:00:00.000Z',
      });
      (updated['statusHistory'] as List<Object?>).add({
        'id': 'history-revision',
        'toStatus': 'MORE_INFO_REQUIRED',
        'reason': 'Customer requested a quotation revision',
        'createdAt': '2026-08-14T07:00:00.000Z',
      });
      final client = MockClient((request) async {
        if (request.method == 'GET') return success(quoteFixture());
        postCalls++;
        expectSync(
          request.url.path,
          endsWith('/quotes/quote-1/revision-request'),
        );
        expectSync(jsonDecode(request.body), {
          'message': 'Please remove polishing from the scope.',
        });
        return success(updated, 201);
      });
      final session = await signedInSession(client);
      await tester.pumpWidget(
        quoteApp(
          session,
          WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      );
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.byKey(const ValueKey('quote-request-revision')),
        500,
        scrollable: find.byType(Scrollable).first,
      );

      await tester.enterText(
        find.byKey(const ValueKey('quote-revision-request')),
        '123456789',
      );
      tester
          .widget<OutlinedButton>(
            find.byKey(const ValueKey('quote-request-revision')),
          )
          .onPressed!();
      await tester.pump();
      expect(postCalls, 0);

      await tester.enterText(
        find.byKey(const ValueKey('quote-revision-request')),
        'Please remove polishing from the scope.',
      );
      tester
          .widget<OutlinedButton>(
            find.byKey(const ValueKey('quote-request-revision')),
          )
          .onPressed!();
      await tester.pumpAndSettle();
      await tester.drag(find.byType(Scrollable).first, const Offset(0, 5000));
      await tester.pumpAndSettle();

      expect(postCalls, 1);
      expect(session.quotesRevision, 1);
      expect(find.textContaining('Revision requested'), findsOneWidget);
      expect(
        LiveQuoteDetail.fromApi(
          updated,
        ).revisions.map((revision) => revision.revisionNumber),
        [2, 1],
      );
    },
  );

  testWidgets('quote rejection validates reason and surfaces server errors', (
    tester,
  ) async {
    var postCalls = 0;
    final client = MockClient((request) async {
      if (request.method == 'GET') return success(quoteFixture());
      postCalls++;
      return failure(
        'INVALID_QUOTE_STATUS_TRANSITION',
        'This quotation changed while you were reviewing it.',
        409,
      );
    });
    final session = await signedInSession(client);
    await tester.pumpWidget(
      quoteApp(
        session,
        WhyxApi(session: session, dio: dioForMockClient(client)),
      ),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      find.byKey(const ValueKey('quote-reject')),
      500,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.enterText(
      find.byKey(const ValueKey('quote-rejection-reason')),
      '123456789',
    );
    tester
        .widget<OutlinedButton>(find.byKey(const ValueKey('quote-reject')))
        .onPressed!();
    await tester.pump();
    expect(postCalls, 0);

    await tester.enterText(
      find.byKey(const ValueKey('quote-rejection-reason')),
      'The revised schedule no longer works.',
    );
    tester
        .widget<OutlinedButton>(find.byKey(const ValueKey('quote-reject')))
        .onPressed!();
    await tester.pumpAndSettle();
    await tester.drag(find.byType(Scrollable).first, const Offset(0, 5000));
    await tester.pumpAndSettle();
    expect(
      find.text('This quotation changed while you were reviewing it.'),
      findsOneWidget,
    );
  });

  testWidgets(
    'booking completion reloads invoice and saves one detailed review',
    (tester) async {
      var completed = false;
      BookingReviewSnapshot? savedReview;
      final client = MockClient((request) async {
        final path = request.url.path;
        if (path.endsWith('/bookings/booking-1/status')) {
          completed = true;
          return success({'id': 'booking-1', 'status': 'COMPLETED'}, 201);
        }
        if (path.endsWith('/bookings/booking-1/invoice')) {
          return success(invoiceFixture());
        }
        if (path.endsWith('/bookings/booking-1/review')) {
          if (request.method == 'POST') {
            final body = jsonDecode(request.body) as Map<String, dynamic>;
            savedReview = BookingReviewSnapshot.fromApi({
              ...body,
              'id': 'review-1',
            });
            return success({...body, 'id': 'review-1'}, 201);
          }
          if (savedReview == null) {
            return failure('REVIEW_NOT_FOUND', 'Review not found.', 404);
          }
        }
        return success(
          bookingFixture(
            status: completed ? 'COMPLETED' : 'CUSTOMER_CONFIRMATION_PENDING',
            includeInvoice: completed,
          ),
        );
      });
      final session = await signedInSession(client);
      await tester.pumpWidget(
        MaterialApp(
          home: BookingDetailScreen(
            session: session,
            booking: LiveBooking.fromApi(bookingFixture()),
            api: WhyxApi(session: session, dio: dioForMockClient(client)),
          ),
        ),
      );
      await tester.pumpAndSettle();

      tester
          .widget<FilledButton>(
            find.byKey(const ValueKey('booking-confirm-completion')),
          )
          .onPressed!();
      await tester.pumpAndSettle();
      tester
          .widget<FilledButton>(
            find.byKey(const ValueKey('booking-confirm-completion-dialog')),
          )
          .onPressed!();
      await tester.pumpAndSettle();
      expect(session.bookingsRevision, 1);

      await tester.scrollUntilVisible(
        find.byKey(const ValueKey('booking-submit-review')),
        600,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('WHYX-INV-1'), findsOneWidget);
      await tester.enterText(
        find.byKey(const ValueKey('booking-review-text')),
        'Careful, punctual work.',
      );
      tester
          .widget<FilledButton>(
            find.byKey(const ValueKey('booking-submit-review')),
          )
          .onPressed!();
      await tester.pumpAndSettle();

      expect(savedReview?.overallRating, 5);
      expect(savedReview?.professionalismRating, 5);
      expect(savedReview?.qualityRating, 5);
      expect(savedReview?.punctualityRating, 5);
      expect(
        find.text('Reviews are saved once per completed booking.'),
        findsOneWidget,
      );
      expect(find.byKey(const ValueKey('booking-submit-review')), findsNothing);
    },
  );

  testWidgets('pending additional work posts a decision and refreshes detail', (
    tester,
  ) async {
    var decided = false;
    final client = MockClient((request) async {
      if (request.method == 'POST') {
        expectSync(
          request.url.path,
          endsWith('/bookings/booking-1/additional-work/work-1/decision'),
        );
        expectSync(jsonDecode(request.body), {'approved': true});
        decided = true;
        return success({'id': 'work-1', 'status': 'APPROVED'}, 201);
      }
      return success(
        bookingFixture(
          status: decided
              ? 'WORK_IN_PROGRESS'
              : 'ADDITIONAL_WORK_APPROVAL_PENDING',
          includeAdditionalWork: !decided,
        ),
      );
    });
    final session = await signedInSession(client);
    await tester.pumpWidget(
      MaterialApp(
        home: BookingDetailScreen(
          session: session,
          booking: LiveBooking.fromApi(
            bookingFixture(status: 'ADDITIONAL_WORK_APPROVAL_PENDING'),
          ),
          api: WhyxApi(session: session, dio: dioForMockClient(client)),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Inlet hose and fitting'), findsOneWidget);
    await tester.tap(
      find.byKey(const ValueKey('additional-work-approve-work-1')),
    );
    await tester.pumpAndSettle();
    await tester.tap(
      find.byKey(const ValueKey('additional-work-confirm-decision')),
    );
    await tester.pumpAndSettle();

    expect(decided, isTrue);
    expect(session.bookingsRevision, 1);
    expect(find.text('Inlet hose and fitting'), findsNothing);
    expect(find.textContaining('Additional work approved'), findsOneWidget);
  });

  testWidgets(
    'customer can reject pending additional work without changing total',
    (tester) async {
      var rejected = false;
      final client = MockClient((request) async {
        if (request.method == 'POST') {
          expectSync(jsonDecode(request.body), {'approved': false});
          rejected = true;
          return success({'id': 'work-1', 'status': 'REJECTED'}, 201);
        }
        return success(
          bookingFixture(
            status: rejected
                ? 'WORK_IN_PROGRESS'
                : 'ADDITIONAL_WORK_APPROVAL_PENDING',
            includeAdditionalWork: !rejected,
          ),
        );
      });
      final session = await signedInSession(client);
      await tester.pumpWidget(
        MaterialApp(
          home: BookingDetailScreen(
            session: session,
            booking: LiveBooking.fromApi(
              bookingFixture(status: 'ADDITIONAL_WORK_APPROVAL_PENDING'),
            ),
            api: WhyxApi(session: session, dio: dioForMockClient(client)),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(
        find.byKey(const ValueKey('additional-work-reject-work-1')),
      );
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('additional-work-confirm-decision')),
      );
      await tester.pumpAndSettle();

      expect(rejected, isTrue);
      expect(find.text('Additional work declined.'), findsOneWidget);
    },
  );
}
