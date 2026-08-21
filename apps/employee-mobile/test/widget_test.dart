import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:whyx_employee/core/error/api_failure.dart';
import 'package:whyx_employee/data/auth/employee_auth_session.dart';
import 'package:whyx_employee/main.dart';

class RejectingStatusSession extends EmployeeAuthSession {
  @override
  Future<dynamic> post(
    String path, {
    Map<String, dynamic> body = const {},
  }) async {
    throw const ApiFailure(message: 'Server rejected the status change.');
  }
}

class RecordingStatusSession extends EmployeeAuthSession {
  String? requestedPath;

  @override
  Future<dynamic> post(
    String path, {
    Map<String, dynamic> body = const {},
  }) async {
    requestedPath = path;
    return {
      'status': path.endsWith('/acknowledge')
          ? 'EMPLOYEE_ACKNOWLEDGED'
          : path.split('/').last,
      'updatedAt': '2026-08-14T04:45:00.000Z',
    };
  }
}

class LiveScheduleSession extends EmployeeAuthSession {
  String? requestedPath;

  @override
  Future<dynamic> get(String path) async {
    requestedPath = path;
    final indiaNow = DateTime.now().toUtc().add(
      const Duration(hours: 5, minutes: 30),
    );
    final tomorrowIndia = DateTime(
      indiaNow.year,
      indiaNow.month,
      indiaNow.day + 1,
      10,
    );
    final startUtc = tomorrowIndia.subtract(
      const Duration(hours: 5, minutes: 30),
    );
    return [
      {
        'id': 'schedule-job-1',
        'reference': 'WHYX-SR-SCHEDULE-1',
        'status': 'VISIT_SCHEDULED',
        'scheduledStart': startUtc.toUtc().toIso8601String(),
        'scheduledEnd': startUtc
            .add(const Duration(hours: 2))
            .toUtc()
            .toIso8601String(),
        'grandTotalPaise': 49900,
        'amountPaidPaise': 49900,
        'addressSnapshot': {
          'recipientName': 'Schedule Customer',
          'mobile': '9000000000',
          'locality': 'Lakshmipuram',
          'city': 'Mysuru',
          'pincode': '570004',
          'latitude': 12.2971,
          'longitude': 76.6399,
        },
        'items': [
          {'serviceName': 'Home Cleaning'},
        ],
        'photos': <Map<String, dynamic>>[],
      },
    ];
  }
}

class RecordingAdditionalWorkSession extends EmployeeAuthSession {
  String? requestedPath;
  Map<String, dynamic>? requestedBody;

  @override
  Future<dynamic> post(
    String path, {
    Map<String, dynamic> body = const {},
  }) async {
    requestedPath = path;
    requestedBody = body;
    return {'id': 'proposal-1', 'status': 'PROPOSED'};
  }
}

class LiveProfileSession extends EmployeeAuthSession {
  @override
  Future<dynamic> get(String path) async => {
    'actorType': 'SYSTEM_USER',
    'name': 'Ravi In-house',
    'mobile': '9000000003',
    'email': 'ravi@example.test',
    'roles': ['EMPLOYEE'],
    'employee': {
      'employeeCode': 'WHYX-E-001',
      'employmentType': 'IN_HOUSE',
      'available': true,
    },
  };
}

FieldJob fixtureJob({
  JobStatus status = JobStatus.acknowledged,
  int beforeEvidenceCount = 0,
  int afterEvidenceCount = 0,
  List<JobStatusEvent> statusHistory = const [],
}) => FieldJob(
  id: 'fixture-1',
  reference: 'WHYX-SR-TEST-000001',
  service: 'Home Cleaning',
  customer: 'Test Customer',
  mobile: '9000000000',
  address: 'Test Area, Mysuru 570004',
  scheduledStartUtc: DateTime.utc(2026, 8, 14, 5),
  scheduledEndUtc: DateTime.utc(2026, 8, 14, 7),
  status: status,
  latitude: 12.2971,
  longitude: 76.6399,
  beforeEvidenceCount: beforeEvidenceCount,
  afterEvidenceCount: afterEvidenceCount,
  grandTotalPaise: 69900,
  amountPaidPaise: 69900,
  statusHistory: statusHistory,
);

void main() {
  testWidgets('employee app opens with WhyX branded splash', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(WhyxEmployeeApp(preferences: preferences));
    expect(find.byType(Image), findsOneWidget);
    expect(find.text('Professional'), findsOneWidget);
  });

  testWidgets('login explains manager-created mobile account', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(home: LoginScreen(preferences: preferences)),
    );
    expect(find.text('Start your field day'), findsOneWidget);
    expect(find.text('Send OTP'), findsOneWidget);
    expect(find.byType(TextFormField), findsOneWidget);
    expect(
      find.textContaining('registered by your WhyX operations manager'),
      findsOneWidget,
    );
  });

  testWidgets('job detail gates work behind evidence', (tester) async {
    final job = fixtureJob();
    await tester.pumpWidget(MaterialApp(home: JobDetailScreen(job: job)));

    expect(find.text('Confirm visit schedule'), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, -500));
    await tester.pumpAndSettle();

    expect(find.text('Service evidence'), findsOneWidget);
    expect(find.text('Before work'), findsOneWidget);
    expect(find.text('Confirm visit schedule'), findsOneWidget);
  });

  testWidgets('assigned job uses the acknowledge endpoint before work starts', (
    tester,
  ) async {
    final session = RecordingStatusSession();
    final job = fixtureJob(status: JobStatus.assigned);
    await tester.pumpWidget(
      MaterialApp(
        home: JobDetailScreen(job: job, authSession: session),
      ),
    );

    await tester.tap(find.text('Accept assignment'));
    await tester.pump();

    expect(session.requestedPath, '/employees/me/jobs/${job.id}/acknowledge');
    expect(find.text('Confirm visit schedule'), findsOneWidget);
  });

  testWidgets('accepted job confirms its visit before navigation', (
    tester,
  ) async {
    final session = RecordingStatusSession();
    final job = fixtureJob();
    await tester.pumpWidget(
      MaterialApp(
        home: JobDetailScreen(job: job, authSession: session),
      ),
    );

    await tester.tap(find.text('Confirm visit schedule'));
    await tester.pump();

    expect(
      session.requestedPath,
      '/employees/me/jobs/${job.id}/status/VISIT_SCHEDULED',
    );
    expect(find.text('Start navigation'), findsOneWidget);
  });

  testWidgets('failed status request does not optimistically advance', (
    tester,
  ) async {
    final job = fixtureJob();
    await tester.pumpWidget(
      MaterialApp(
        home: JobDetailScreen(job: job, authSession: RejectingStatusSession()),
      ),
    );

    await tester.tap(find.text('Confirm visit schedule'));
    await tester.pump();

    expect(find.text('Confirm visit schedule'), findsOneWidget);
    expect(find.text('Server rejected the status change.'), findsWidgets);
  });

  testWidgets('schedule renders upcoming jobs from the live jobs endpoint', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    final session = LiveScheduleSession();
    await tester.pumpWidget(
      MaterialApp(
        home: ScheduleScreen(preferences: preferences, authSession: session),
      ),
    );
    await tester.pumpAndSettle();

    expect(session.requestedPath, '/employees/me/jobs');
    expect(find.text('Tomorrow'), findsOneWidget);
    expect(find.text('Home Cleaning'), findsOneWidget);
  });

  testWidgets('field desk remains usable with large accessibility text', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(
            context,
          ).copyWith(textScaler: const TextScaler.linear(1.6)),
          child: child!,
        ),
        home: JobsDashboard(
          preferences: preferences,
          authSession: LiveScheduleSession(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Field desk'), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, -900));
    await tester.pumpAndSettle();
    expect(find.text('Home Cleaning'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('earnings is explicitly unavailable and read-only', (
    tester,
  ) async {
    await tester.pumpWidget(const MaterialApp(home: EarningsScreen()));

    expect(find.text('Earnings unavailable'), findsOneWidget);
    expect(
      find.textContaining('shows no estimated or demo amounts'),
      findsOneWidget,
    );
  });

  testWidgets('profile renders authoritative auth/me employee data', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    await tester.pumpWidget(
      MaterialApp(
        home: EmployeeProfileScreen(
          preferences: preferences,
          authSession: LiveProfileSession(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Ravi In-house'), findsOneWidget);
    expect(find.text('WHYX-E-001'), findsOneWidget);
    expect(find.text('Available for assignments'), findsOneWidget);
  });

  testWidgets('additional work accepts one amount and sends integer paise', (
    tester,
  ) async {
    final session = RecordingAdditionalWorkSession();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: AdditionalWorkSheet(
            jobId: 'job-1',
            reference: 'WHYX-SR-1',
            authSession: session,
          ),
        ),
      ),
    );

    await tester.enterText(
      find.widgetWithText(TextFormField, 'Work needed'),
      'Replace damaged connector',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Labour before tax'),
      '499.50',
    );
    await tester.tap(find.text('Request customer approval'));
    await tester.pumpAndSettle();

    expect(session.requestedPath, '/employees/me/jobs/job-1/additional-work');
    final items = session.requestedBody?['items'] as List<dynamic>;
    expect(items, hasLength(1));
    expect((items.single as Map<String, dynamic>)['unitPricePaise'], 49950);
  });

  testWidgets('status history shows server-recorded lifecycle events', (
    tester,
  ) async {
    final job = fixtureJob(
      status: JobStatus.arrived,
      statusHistory: [
        JobStatusEvent(
          fromStatus: JobStatus.enRoute,
          toStatus: JobStatus.arrived,
          createdAtUtc: DateTime.utc(2026, 8, 14, 5),
          reason: 'Reached customer location',
        ),
      ],
    );
    await tester.pumpWidget(MaterialApp(home: JobDetailScreen(job: job)));

    await tester.drag(find.byType(ListView), const Offset(0, -1800));
    await tester.pumpAndSettle();

    expect(find.text('Status history'), findsOneWidget);
    expect(find.text('Reached customer location'), findsOneWidget);
  });
}
