import 'package:flutter_test/flutter_test.dart';
import 'package:whyx_employee/main.dart';

Map<String, dynamic> rawJob({String status = 'ARRIVED'}) => {
  'id': 'job-1',
  'reference': 'WHYX-SR-2026-000001',
  'status': status,
  'scheduledStart': '2026-08-14T05:00:00.000Z',
  'scheduledEnd': '2026-08-14T07:00:00.000Z',
  'grandTotalPaise': 82550,
  'amountPaidPaise': 70000,
  'addressSnapshot': {
    'recipientName': 'Meera Rao',
    'mobile': '9000000000',
    'houseBuilding': '12/A',
    'street': 'Temple Road',
    'locality': 'Lakshmipuram',
    'city': 'Mysuru',
    'state': 'Karnataka',
    'pincode': '570004',
    'latitude': 12.2971,
    'longitude': 76.6399,
  },
  'items': [
    {'serviceName': 'Full Home Cleaning'},
    {'serviceName': 'Sofa Cleaning'},
  ],
  'photos': [
    {'photoType': 'BEFORE', 'storageKey': 'jobs/job-1/before-1.jpg'},
    {'photoType': 'DURING', 'storageKey': 'jobs/job-1/during-1.jpg'},
  ],
  'statusHistory': [
    {
      'fromStatus': 'EN_ROUTE',
      'toStatus': 'ARRIVED',
      'actorType': 'SYSTEM_USER',
      'reason': 'Reached customer location',
      'createdAt': '2026-08-14T05:02:00.000Z',
    },
  ],
};

void main() {
  test('maps the nested employee jobs endpoint response', () {
    final job = FieldJob.fromJson(rawJob());

    expect(job.service, 'Full Home Cleaning +1 more');
    expect(job.customer, 'Meera Rao');
    expect(job.address, contains('Lakshmipuram'));
    expect(job.slot, '14 Aug · 10:30 AM – 12:30 PM');
    expect(job.status, JobStatus.arrived);
    expect(job.hasBeforeEvidence, isTrue);
    expect(job.duringEvidenceCount, 1);
    expect(job.hasAfterEvidence, isFalse);
    expect(job.outstandingPaise, 12550);
    expect(job.statusHistory, hasLength(1));
    expect(job.statusHistory.single.toStatus, JobStatus.arrived);
    expect(job.statusHistory.single.reason, 'Reached customer location');
  });

  test(
    'rejects an unknown server status instead of treating it as assigned',
    () {
      expect(
        () => FieldJob.fromJson(rawJob(status: 'SOMETHING_NEW')),
        throwsFormatException,
      );
    },
  );

  test('converts decimal rupees to authoritative integer paise', () {
    expect(rupeesToPaise('499'), 49900);
    expect(rupeesToPaise('499.5'), 49950);
    expect(rupeesToPaise('499.05'), 49905);
    expect(rupeesToPaise('499.005'), isNull);
    expect(rupeesToPaise('-1'), isNull);
  });

  test('includes every employee transition state from the API graph', () {
    expect(JobStatus.serviceStarted.apiValue, 'SERVICE_STARTED');
    expect(
      JobStatus.serviceCompletedByEmployee.apiValue,
      'SERVICE_COMPLETED_BY_EMPLOYEE',
    );
    expect(
      JobStatus.additionalWorkApprovalPending.apiValue,
      'ADDITIONAL_WORK_APPROVAL_PENDING',
    );
  });

  test('keeps valid assignments visible when one record is malformed', () {
    final malformed = Map<String, dynamic>.from(rawJob())
      ..['status'] = 'UNKNOWN_SERVER_STATUS';

    final payload = EmployeeJobsPayload.fromApiData([rawJob(), malformed]);

    expect(payload.jobs, hasLength(1));
    expect(payload.jobs.single.reference, 'WHYX-SR-2026-000001');
    expect(payload.unavailableJobs, hasLength(1));
    expect(payload.unavailableJobs.single.reference, 'WHYX-SR-2026-000001');
    expect(payload.unavailableJobs.single.rawStatus, 'UNKNOWN_SERVER_STATUS');
  });

  test('maps live auth profile data for the professional profile', () {
    final profile = EmployeeProfile.fromJson({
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
    });

    expect(profile.initials, 'RI');
    expect(profile.employmentLabel, 'In-house professional');
    expect(profile.available, isTrue);
  });
}
