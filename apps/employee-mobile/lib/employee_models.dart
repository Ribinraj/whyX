import 'package:flutter/material.dart';

enum JobStatus {
  created,
  paymentPending,
  confirmed,
  awaitingAssignment,
  assigned,
  acknowledged,
  visitScheduled,
  enRoute,
  arrived,
  serviceStarted,
  workInProgress,
  additionalWorkApprovalPending,
  serviceCompletedByEmployee,
  customerConfirmationPending,
  completed,
  cancelled,
  refundPending,
  refunded,
  onHold,
}

extension JobStatusText on JobStatus {
  String get label => switch (this) {
    JobStatus.created => 'Created',
    JobStatus.paymentPending => 'Payment pending',
    JobStatus.confirmed => 'Confirmed',
    JobStatus.awaitingAssignment => 'Awaiting assignment',
    JobStatus.assigned => 'Assigned',
    JobStatus.acknowledged => 'Accepted',
    JobStatus.visitScheduled => 'Visit scheduled',
    JobStatus.enRoute => 'En route',
    JobStatus.arrived => 'Arrived',
    JobStatus.serviceStarted => 'Service started',
    JobStatus.workInProgress => 'Work in progress',
    JobStatus.additionalWorkApprovalPending => 'Approval pending',
    JobStatus.serviceCompletedByEmployee => 'Service completed',
    JobStatus.customerConfirmationPending => 'Customer sign-off',
    JobStatus.completed => 'Closed',
    JobStatus.cancelled => 'Cancelled',
    JobStatus.refundPending => 'Refund pending',
    JobStatus.refunded => 'Refunded',
    JobStatus.onHold => 'On hold',
  };

  String get apiValue => switch (this) {
    JobStatus.created => 'CREATED',
    JobStatus.paymentPending => 'PAYMENT_PENDING',
    JobStatus.confirmed => 'CONFIRMED',
    JobStatus.awaitingAssignment => 'AWAITING_ASSIGNMENT',
    JobStatus.assigned => 'ASSIGNED',
    JobStatus.acknowledged => 'EMPLOYEE_ACKNOWLEDGED',
    JobStatus.visitScheduled => 'VISIT_SCHEDULED',
    JobStatus.enRoute => 'EN_ROUTE',
    JobStatus.arrived => 'ARRIVED',
    JobStatus.serviceStarted => 'SERVICE_STARTED',
    JobStatus.workInProgress => 'WORK_IN_PROGRESS',
    JobStatus.additionalWorkApprovalPending =>
      'ADDITIONAL_WORK_APPROVAL_PENDING',
    JobStatus.serviceCompletedByEmployee => 'SERVICE_COMPLETED_BY_EMPLOYEE',
    JobStatus.customerConfirmationPending => 'CUSTOMER_CONFIRMATION_PENDING',
    JobStatus.completed => 'COMPLETED',
    JobStatus.cancelled => 'CANCELLED',
    JobStatus.refundPending => 'REFUND_PENDING',
    JobStatus.refunded => 'REFUNDED',
    JobStatus.onHold => 'ON_HOLD',
  };

  String get waitingLabel => switch (this) {
    JobStatus.additionalWorkApprovalPending => 'Waiting for customer approval',
    JobStatus.customerConfirmationPending => 'Waiting for customer sign-off',
    JobStatus.completed => 'Job closed',
    JobStatus.cancelled => 'Job cancelled',
    JobStatus.onHold => 'Job is on hold',
    JobStatus.refundPending || JobStatus.refunded => 'No field action',
    _ => 'No field action available',
  };

  IconData get waitingIcon => switch (this) {
    JobStatus.additionalWorkApprovalPending ||
    JobStatus.customerConfirmationPending => Icons.hourglass_top_rounded,
    JobStatus.completed => Icons.verified_rounded,
    JobStatus.cancelled => Icons.cancel_outlined,
    JobStatus.onHold => Icons.pause_circle_outline_rounded,
    _ => Icons.info_outline_rounded,
  };

  bool get isActiveWork => switch (this) {
    JobStatus.enRoute ||
    JobStatus.arrived ||
    JobStatus.serviceStarted ||
    JobStatus.workInProgress ||
    JobStatus.additionalWorkApprovalPending ||
    JobStatus.serviceCompletedByEmployee ||
    JobStatus.customerConfirmationPending => true,
    _ => false,
  };

  bool get isTerminal => switch (this) {
    JobStatus.completed || JobStatus.cancelled || JobStatus.refunded => true,
    _ => false,
  };

  bool get isAttentionRequired => switch (this) {
    JobStatus.assigned ||
    JobStatus.enRoute ||
    JobStatus.arrived ||
    JobStatus.serviceStarted ||
    JobStatus.workInProgress => true,
    _ => false,
  };

  static JobStatus fromApi(String value) => JobStatus.values.firstWhere(
    (status) => status.apiValue == value,
    orElse: () => throw FormatException('Unknown job status: $value'),
  );
}

class JobStatusEvent {
  const JobStatusEvent({
    required this.toStatus,
    required this.createdAtUtc,
    this.fromStatus,
    this.reason,
    this.actorType,
  });

  final JobStatus? fromStatus;
  final JobStatus toStatus;
  final DateTime createdAtUtc;
  final String? reason;
  final String? actorType;

  factory JobStatusEvent.fromJson(Map<String, dynamic> json) {
    final createdAt = DateTime.tryParse(_requiredText(json, 'createdAt'));
    if (createdAt == null) {
      throw const FormatException('Invalid status history timestamp');
    }
    final fromValue = json['fromStatus']?.toString();
    return JobStatusEvent(
      fromStatus: fromValue == null || fromValue.isEmpty
          ? null
          : JobStatusText.fromApi(fromValue),
      toStatus: JobStatusText.fromApi(_requiredText(json, 'toStatus')),
      createdAtUtc: createdAt.toUtc(),
      reason: _optionalText(json['reason']),
      actorType: _optionalText(json['actorType']),
    );
  }
}

class FieldJob {
  const FieldJob({
    required this.id,
    required this.reference,
    required this.service,
    required this.customer,
    required this.mobile,
    required this.address,
    required this.scheduledStartUtc,
    required this.scheduledEndUtc,
    required this.status,
    required this.latitude,
    required this.longitude,
    required this.beforeEvidenceCount,
    required this.afterEvidenceCount,
    required this.grandTotalPaise,
    required this.amountPaidPaise,
    this.duringEvidenceCount = 0,
    this.statusHistory = const [],
  });

  final String id;
  final String reference;
  final String service;
  final String customer;
  final String mobile;
  final String address;
  final DateTime scheduledStartUtc;
  final DateTime scheduledEndUtc;
  final JobStatus status;
  final double? latitude;
  final double? longitude;
  final int beforeEvidenceCount;
  final int duringEvidenceCount;
  final int afterEvidenceCount;
  final int grandTotalPaise;
  final int amountPaidPaise;
  final List<JobStatusEvent> statusHistory;

  String get statusLabel => status.label;
  String get slot => formatIndiaSlot(scheduledStartUtc, scheduledEndUtc);
  bool get hasCoordinates => latitude != null && longitude != null;
  bool get hasBeforeEvidence => beforeEvidenceCount > 0;
  bool get hasAfterEvidence => afterEvidenceCount > 0;
  int get outstandingPaise =>
      grandTotalPaise > amountPaidPaise ? grandTotalPaise - amountPaidPaise : 0;

  bool get isScheduledTodayInIndia {
    final visit = indiaWallTime(scheduledStartUtc);
    final today = indiaWallTime(DateTime.now().toUtc());
    return visit.year == today.year &&
        visit.month == today.month &&
        visit.day == today.day;
  }

  factory FieldJob.fromJson(Map<String, dynamic> json) {
    final address = json['addressSnapshot'];
    final items = json['items'];
    final photos = json['photos'];
    if (address is! Map<String, dynamic> ||
        items is! List<dynamic> ||
        photos is! List<dynamic>) {
      throw const FormatException('Missing job relations');
    }

    final itemNames = items
        .map((item) {
          if (item is! Map<String, dynamic>) {
            throw const FormatException('Invalid job item');
          }
          final serviceName = _requiredText(item, 'serviceName');
          final variant = _optionalText(item['variantName']);
          return variant == null ? serviceName : '$serviceName · $variant';
        })
        .toList(growable: false);
    if (itemNames.isEmpty) throw const FormatException('Missing service item');

    final photoTypes = photos
        .map((photo) {
          if (photo is! Map<String, dynamic>) {
            throw const FormatException('Invalid service photo');
          }
          return photo['photoType']?.toString() ?? '';
        })
        .toList(growable: false);

    final scheduledStart = DateTime.tryParse(
      _requiredText(json, 'scheduledStart'),
    );
    final scheduledEnd = DateTime.tryParse(_requiredText(json, 'scheduledEnd'));
    if (scheduledStart == null || scheduledEnd == null) {
      throw const FormatException('Invalid visit schedule');
    }
    if (!scheduledEnd.isAfter(scheduledStart)) {
      throw const FormatException('Invalid visit duration');
    }

    final history = <JobStatusEvent>[];
    final rawHistory = json['statusHistory'];
    if (rawHistory is List<dynamic>) {
      for (final rawEvent in rawHistory) {
        if (rawEvent is! Map<String, dynamic>) continue;
        try {
          history.add(JobStatusEvent.fromJson(rawEvent));
        } on FormatException {
          // A malformed historic entry must not hide the assigned job itself.
        }
      }
      history.sort(
        (first, second) => first.createdAtUtc.compareTo(second.createdAtUtc),
      );
    }

    return FieldJob(
      id: _requiredText(json, 'id'),
      reference: _requiredText(json, 'reference'),
      service: itemNames.length == 1
          ? itemNames.first
          : '${itemNames.first} +${itemNames.length - 1} more',
      customer: _requiredText(address, 'recipientName'),
      mobile: _optionalText(address['mobile']) ?? '',
      address: _formatAddress(address),
      scheduledStartUtc: scheduledStart.toUtc(),
      scheduledEndUtc: scheduledEnd.toUtc(),
      status: JobStatusText.fromApi(_requiredText(json, 'status')),
      latitude: _asDouble(address['latitude']),
      longitude: _asDouble(address['longitude']),
      beforeEvidenceCount: photoTypes.where((type) => type == 'BEFORE').length,
      duringEvidenceCount: photoTypes.where((type) => type == 'DURING').length,
      afterEvidenceCount: photoTypes.where((type) => type == 'AFTER').length,
      grandTotalPaise: _asNonNegativeInt(json['grandTotalPaise']),
      amountPaidPaise: _asNonNegativeInt(json['amountPaidPaise']),
      statusHistory: List.unmodifiable(history),
    );
  }
}

class UnavailableFieldJob {
  const UnavailableFieldJob({required this.reference, required this.rawStatus});

  final String reference;
  final String? rawStatus;

  factory UnavailableFieldJob.fromRaw(Map<String, dynamic>? raw, int index) =>
      UnavailableFieldJob(
        reference:
            _optionalText(raw?['reference']) ?? 'Assignment ${index + 1}',
        rawStatus: _optionalText(raw?['status']),
      );
}

class EmployeeJobsPayload {
  const EmployeeJobsPayload({
    required this.jobs,
    required this.unavailableJobs,
  });

  final List<FieldJob> jobs;
  final List<UnavailableFieldJob> unavailableJobs;

  factory EmployeeJobsPayload.fromApiData(dynamic data) {
    if (data is! List<dynamic>) {
      throw const FormatException('Expected a job list');
    }
    final jobs = <FieldJob>[];
    final unavailable = <UnavailableFieldJob>[];
    for (var index = 0; index < data.length; index += 1) {
      final raw = data[index];
      if (raw is! Map<String, dynamic>) {
        unavailable.add(UnavailableFieldJob.fromRaw(null, index));
        continue;
      }
      try {
        jobs.add(FieldJob.fromJson(raw));
      } on FormatException {
        unavailable.add(UnavailableFieldJob.fromRaw(raw, index));
      }
    }
    jobs.sort(
      (first, second) =>
          first.scheduledStartUtc.compareTo(second.scheduledStartUtc),
    );
    return EmployeeJobsPayload(
      jobs: List.unmodifiable(jobs),
      unavailableJobs: List.unmodifiable(unavailable),
    );
  }
}

class EmployeeProfile {
  const EmployeeProfile({
    required this.name,
    required this.mobile,
    required this.email,
    required this.roles,
    required this.employeeCode,
    required this.employmentType,
    required this.available,
  });

  final String name;
  final String mobile;
  final String? email;
  final List<String> roles;
  final String employeeCode;
  final String employmentType;
  final bool available;

  String get initials {
    final words = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((word) => word.isNotEmpty)
        .take(2);
    final value = words.map((word) => word[0].toUpperCase()).join();
    return value.isEmpty ? 'WX' : value;
  }

  String get employmentLabel => switch (employmentType) {
    'IN_HOUSE' => 'In-house professional',
    'THIRD_PARTY' => 'Service partner',
    _ => 'WhyX professional',
  };

  factory EmployeeProfile.fromJson(Map<String, dynamic> json) {
    if (json['actorType']?.toString() != 'SYSTEM_USER') {
      throw const FormatException('Employee account required');
    }
    final employee = json['employee'];
    final rawRoles = json['roles'];
    if (employee is! Map<String, dynamic> || rawRoles is! List<dynamic>) {
      throw const FormatException('Missing employee profile');
    }
    final available = employee['available'];
    if (available is! bool) {
      throw const FormatException('Invalid availability');
    }
    return EmployeeProfile(
      name: _requiredText(json, 'name'),
      mobile: _requiredText(json, 'mobile'),
      email: _optionalText(json['email']),
      roles: List.unmodifiable(
        rawRoles
            .map((role) => role.toString())
            .where((role) => role.isNotEmpty),
      ),
      employeeCode: _requiredText(employee, 'employeeCode'),
      employmentType: _requiredText(employee, 'employmentType'),
      available: available,
    );
  }
}

DateTime indiaWallTime(DateTime utc) =>
    utc.toUtc().add(const Duration(hours: 5, minutes: 30));

String scheduleDateLabel(DateTime scheduledStartUtc) {
  final date = indiaWallTime(scheduledStartUtc);
  final today = indiaWallTime(DateTime.now().toUtc());
  final todayDate = DateTime(today.year, today.month, today.day);
  final scheduledDate = DateTime(date.year, date.month, date.day);
  final difference = scheduledDate.difference(todayDate).inDays;
  if (difference == 0) return 'Today';
  if (difference == 1) return 'Tomorrow';
  if (difference == -1) return 'Yesterday';
  return '${_weekdays[date.weekday - 1]}, ${date.day} ${_months[date.month - 1]}';
}

String formatIndiaSlot(DateTime startUtc, DateTime endUtc) {
  final start = indiaWallTime(startUtc);
  final end = indiaWallTime(endUtc);
  return '${start.day} ${_months[start.month - 1]} · ${_clock(start)} – ${_clock(end)}';
}

String formatIndiaDateTime(DateTime valueUtc) {
  final value = indiaWallTime(valueUtc);
  return '${value.day} ${_months[value.month - 1]}, ${_clock(value)}';
}

int? rupeesToPaise(String raw) {
  final normalized = raw.trim().replaceAll(',', '');
  if (!RegExp(r'^\d+(?:\.\d{1,2})?$').hasMatch(normalized)) return null;
  final parts = normalized.split('.');
  final rupees = int.tryParse(parts.first);
  if (rupees == null || rupees > 1000000) return null;
  final fraction = parts.length == 1 ? 0 : int.parse(parts[1].padRight(2, '0'));
  return rupees * 100 + fraction;
}

String formatPaise(int paise) {
  final rupees = paise ~/ 100;
  final fraction = paise % 100;
  return fraction == 0
      ? '₹$rupees'
      : '₹$rupees.${fraction.toString().padLeft(2, '0')}';
}

const _months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

String _clock(DateTime value) {
  final hour = value.hour % 12 == 0 ? 12 : value.hour % 12;
  final minute = value.minute.toString().padLeft(2, '0');
  return '$hour:$minute ${value.hour < 12 ? 'AM' : 'PM'}';
}

String _requiredText(Map<String, dynamic> json, String key) {
  final value = _optionalText(json[key]);
  if (value == null) throw FormatException('Missing $key');
  return value;
}

String? _optionalText(dynamic raw) {
  final value = raw?.toString().trim() ?? '';
  return value.isEmpty ? null : value;
}

int _asNonNegativeInt(dynamic value) {
  final parsed = value is int ? value : int.tryParse(value?.toString() ?? '');
  if (parsed == null || parsed < 0) {
    throw const FormatException('Invalid money value');
  }
  return parsed;
}

double? _asDouble(dynamic value) =>
    value is num ? value.toDouble() : double.tryParse(value?.toString() ?? '');

String _formatAddress(Map<String, dynamic> snapshot) {
  final parts = <String>[
    'houseBuilding',
    'street',
    'landmark',
    'locality',
    'city',
    'state',
    'pincode',
  ].map((key) => _optionalText(snapshot[key])).whereType<String>();
  final value = parts.join(', ');
  if (value.isEmpty) throw const FormatException('Missing address');
  return value;
}
