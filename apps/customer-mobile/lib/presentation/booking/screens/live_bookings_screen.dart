part of '../../app/customer_app.dart';

class LiveBookingsScreen extends StatefulWidget {
  const LiveBookingsScreen({super.key, required this.session, this.api});

  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<LiveBookingsScreen> createState() => _LiveBookingsScreenState();
}

class _LiveBookingsScreenState extends State<LiveBookingsScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  bool _reloadRequested = false;
  late bool _wasAuthenticated;
  late int _observedRevision;
  String? _error;
  List<LiveBooking> _bookings = const [];

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _wasAuthenticated = widget.session.isAuthenticated;
    _observedRevision = widget.session.bookingsRevision;
    widget.session.addListener(_sessionChanged);
    unawaited(_load());
  }

  @override
  void dispose() {
    widget.session.removeListener(_sessionChanged);
    super.dispose();
  }

  void _sessionChanged() {
    if (!mounted) return;
    final authenticated = widget.session.isAuthenticated;
    final revision = widget.session.bookingsRevision;
    final shouldReload =
        authenticated && (!_wasAuthenticated || revision != _observedRevision);
    _wasAuthenticated = authenticated;
    _observedRevision = revision;
    if (!authenticated) {
      _reloadRequested = false;
      setState(() {
        _bookings = const [];
        _error = null;
      });
    } else if (shouldReload) {
      _load();
    }
  }

  Future<void> _load() async {
    if (!widget.session.isAuthenticated) return;
    if (_loading) {
      _reloadRequested = true;
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/bookings',
        query: const {'page': '1', 'pageSize': '50'},
        authenticated: true,
      );
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_BOOKING_RESPONSE',
          message: 'WhyX returned an unexpected booking list.',
        );
      }
      if (!mounted || !widget.session.isAuthenticated) return;
      setState(() {
        _bookings = raw
            .whereType<Map<String, dynamic>>()
            .map(LiveBooking.fromApi)
            .toList(growable: false);
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) {
        final reload = _reloadRequested && widget.session.isAuthenticated;
        _reloadRequested = false;
        setState(() => _loading = false);
        if (reload) unawaited(_load());
      }
    }
  }

  Future<void> _signIn() async {
    await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to view your bookings',
      description:
          'Your booking history and live visit updates are protected with a secure mobile OTP.',
      completionLabel: 'Verify and view bookings',
      initialMobile: widget.session.mobile,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your bookings'),
        actions: [
          IconButton(
            onPressed: _loading || !widget.session.isAuthenticated
                ? null
                : _load,
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh live bookings',
          ),
        ],
      ),
      body: !widget.session.isAuthenticated
          ? _AccountRequiredState(
              icon: Icons.calendar_month_outlined,
              title: 'Sign in to see bookings',
              copy:
                  'Track confirmed visits, live status updates and totals from your secure WhyX account.',
              actionLabel: 'Sign in with OTP',
              onAction: _signIn,
            )
          : _loading && _bookings.isEmpty
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(message: 'Loading your bookings…'),
              ),
            )
          : _error != null && _bookings.isEmpty
          ? _RemoteErrorState(message: _error!, onRetry: _load)
          : _bookings.isEmpty
          ? const _AccountRequiredState(
              icon: Icons.event_available_outlined,
              title: 'No live bookings yet',
              copy:
                  'Your API-confirmed bookings will appear here after checkout succeeds.',
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                itemCount: _bookings.length + (_error == null ? 0 : 1),
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (_, index) {
                  if (_error != null && index == 0) {
                    return _Notice(
                      message: _error!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _load,
                    );
                  }
                  final booking = _bookings[index - (_error == null ? 0 : 1)];
                  return _BookingCard(
                    booking: booking,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => BookingDetailScreen(
                          session: widget.session,
                          booking: booking,
                          api: _api,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}

class BookingDetailScreen extends StatefulWidget {
  const BookingDetailScreen({
    super.key,
    required this.session,
    required this.booking,
    this.api,
  });

  final CustomerSession session;
  final LiveBooking booking;
  final WhyxApi? api;

  @override
  State<BookingDetailScreen> createState() => _BookingDetailScreenState();
}

class _BookingDetailScreenState extends State<BookingDetailScreen> {
  final _reviewText = TextEditingController();
  late final WhyxApi _api;
  bool _loading = true;
  String? _loadError;
  String? _artifactError;
  String? _actionError;
  String? _success;
  String? _busyAction;
  BookingDetailRecord? _detail;
  BookingInvoiceSnapshot? _invoice;
  BookingReviewSnapshot? _review;
  int _overallRating = 5;
  int _professionalismRating = 5;
  int _qualityRating = 5;
  int _punctualityRating = 5;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _reviewText.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _loadError = null;
      _artifactError = null;
    });
    try {
      final raw = await _api.get(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}',
        authenticated: true,
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_BOOKING_RESPONSE',
          message: 'WhyX returned an unexpected booking record.',
        );
      }
      if (!mounted) return;
      final detail = BookingDetailRecord.fromApi(raw);
      setState(() => _detail = detail);
      if (detail.status == 'COMPLETED') await _loadCompletedArtifacts(detail);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _loadError = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadCompletedArtifacts(BookingDetailRecord detail) async {
    BookingInvoiceSnapshot? invoice = detail.invoice;
    BookingReviewSnapshot? review;
    String? artifactError;
    try {
      final invoiceRaw = await _api.get(
        '/bookings/${Uri.encodeComponent(detail.id)}/invoice',
        authenticated: true,
      );
      if (invoiceRaw is Map<String, dynamic>) {
        invoice = BookingInvoiceSnapshot.fromApi(invoiceRaw);
      }
    } on ApiFailure catch (error) {
      if (error.code != 'INVOICE_NOT_AVAILABLE') {
        artifactError = 'Invoice: ${error.message}';
      }
    }
    try {
      final reviewRaw = await _api.get(
        '/bookings/${Uri.encodeComponent(detail.id)}/review',
        authenticated: true,
      );
      if (reviewRaw is Map<String, dynamic>) {
        review = BookingReviewSnapshot.fromApi(reviewRaw);
      }
    } on ApiFailure catch (error) {
      if (error.code != 'REVIEW_NOT_FOUND') {
        artifactError = [?artifactError, 'Review: ${error.message}'].join('\n');
      }
    }
    if (!mounted) return;
    setState(() {
      _invoice = invoice;
      _review = review;
      _artifactError = artifactError;
    });
  }

  Future<void> _confirmCompletion() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm service completion?'),
        content: const Text(
          'Confirm only after you have reviewed the completed work. WhyX will close the booking and issue the final invoice.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Not yet'),
          ),
          FilledButton(
            key: const ValueKey('booking-confirm-completion-dialog'),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirm completed'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await _runAction('complete', () async {
      await _api.post(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}/status',
        authenticated: true,
        body: {'status': 'COMPLETED'},
      );
      widget.session.invalidateBookings();
      if (mounted) {
        setState(() => _success = 'Service completion confirmed.');
      }
      await _load();
    });
  }

  Future<void> _decideAdditionalWork(
    AdditionalWorkSnapshot proposal,
    bool approved,
  ) async {
    final reason = TextEditingController();
    final proceed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(approved ? 'Approve additional work?' : 'Reject proposal?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              approved
                  ? 'The booking total will increase by ${_rupees(proposal.totalPaise)}.'
                  : 'The proposal will be declined and the booking total will not change.',
            ),
            const SizedBox(height: 16),
            TextField(
              key: const ValueKey('additional-work-reason'),
              controller: reason,
              maxLength: 1000,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Reason or note (optional)',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const ValueKey('additional-work-confirm-decision'),
            onPressed: () => Navigator.pop(context, true),
            child: Text(approved ? 'Approve' : 'Reject'),
          ),
        ],
      ),
    );
    final note = reason.text.trim();
    reason.dispose();
    if (proceed != true || !mounted) return;
    await _runAction('additional-${proposal.id}', () async {
      await _api.post(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}'
        '/additional-work/${Uri.encodeComponent(proposal.id)}/decision',
        authenticated: true,
        body: {'approved': approved, if (note.isNotEmpty) 'reason': note},
      );
      widget.session.invalidateBookings();
      if (mounted) {
        setState(
          () => _success = approved
              ? 'Additional work approved. The live booking total was refreshed.'
              : 'Additional work declined.',
        );
      }
      await _load();
    });
  }

  Future<void> _submitReview() async {
    final ratings = [
      _overallRating,
      _professionalismRating,
      _qualityRating,
      _punctualityRating,
    ];
    if (ratings.any((rating) => rating < 1 || rating > 5)) {
      setState(
        () => _actionError = 'Choose a rating from 1 to 5 for every category.',
      );
      return;
    }
    await _runAction('review', () async {
      try {
        final raw = await _api.post(
          '/bookings/${Uri.encodeComponent(widget.booking.id)}/review',
          authenticated: true,
          body: {
            'overallRating': _overallRating,
            'professionalismRating': _professionalismRating,
            'qualityRating': _qualityRating,
            'punctualityRating': _punctualityRating,
            if (_reviewText.text.trim().isNotEmpty)
              'reviewText': _reviewText.text.trim(),
          },
        );
        if (raw is! Map<String, dynamic>) {
          throw const ApiFailure(
            code: 'INVALID_REVIEW_RESPONSE',
            message: 'WhyX did not return the saved review.',
          );
        }
        if (!mounted) return;
        setState(() {
          _review = BookingReviewSnapshot.fromApi(raw);
          _success = 'Thank you. Your review was saved once for this booking.';
        });
      } on ApiFailure catch (error) {
        if (error.code != 'REVIEW_ALREADY_EXISTS') rethrow;
        final existing = await _api.get(
          '/bookings/${Uri.encodeComponent(widget.booking.id)}/review',
          authenticated: true,
        );
        if (existing is! Map<String, dynamic>) rethrow;
        if (!mounted) return;
        setState(() {
          _review = BookingReviewSnapshot.fromApi(existing);
          _success =
              'Your existing review is shown below; no duplicate was created.';
        });
      }
    });
  }

  Future<void> _runAction(
    String action,
    Future<void> Function() operation,
  ) async {
    if (_busyAction != null) return;
    setState(() {
      _busyAction = action;
      _actionError = null;
      _success = null;
    });
    try {
      await operation();
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _actionError = error.message);
    } finally {
      if (mounted) setState(() => _busyAction = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = _detail;
    return Scaffold(
      appBar: AppBar(title: Text(widget.booking.reference)),
      body: _loading && detail == null
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(
                  message: 'Loading complete booking record…',
                ),
              ),
            )
          : _loadError != null && detail == null
          ? _RemoteErrorState(message: _loadError!, onRetry: _load)
          : detail == null
          ? const SizedBox.shrink()
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                key: const ValueKey('booking-detail-scroll'),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
                children: [
                  _BookingDetailHero(detail: detail),
                  if (_success != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _success!, tone: _NoticeTone.success),
                  ],
                  if (_actionError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _actionError!, tone: _NoticeTone.error),
                  ],
                  if (_artifactError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(
                      message: _artifactError!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _load,
                    ),
                  ],
                  if (detail.status == 'CUSTOMER_CONFIRMATION_PENDING') ...[
                    const SizedBox(height: 20),
                    _BookingCompletionCard(
                      busy: _busyAction == 'complete',
                      onConfirm: _confirmCompletion,
                    ),
                  ],
                  ...detail.additionalWork
                      .where((proposal) => proposal.status == 'PROPOSED')
                      .map(
                        (proposal) => Padding(
                          padding: const EdgeInsets.only(top: 20),
                          child: _AdditionalWorkDecisionCard(
                            proposal: proposal,
                            busy: _busyAction == 'additional-${proposal.id}',
                            onApprove: () =>
                                _decideAdditionalWork(proposal, true),
                            onReject: () =>
                                _decideAdditionalWork(proposal, false),
                          ),
                        ),
                      ),
                  const SizedBox(height: 24),
                  _BookingAddressCard(address: detail.address),
                  const SizedBox(height: 20),
                  _BookingProfessionalCard(assignment: detail.assignment),
                  const SizedBox(height: 20),
                  _BookingCommercialCard(detail: detail),
                  const SizedBox(height: 20),
                  _BookingPaymentCard(payment: detail.latestPayment),
                  if (detail.status == 'COMPLETED') ...[
                    const SizedBox(height: 20),
                    _BookingInvoiceCard(invoice: _invoice),
                    const SizedBox(height: 20),
                    _BookingReviewCard(
                      review: _review,
                      reviewText: _reviewText,
                      overallRating: _overallRating,
                      professionalismRating: _professionalismRating,
                      qualityRating: _qualityRating,
                      punctualityRating: _punctualityRating,
                      busy: _busyAction == 'review',
                      onOverallChanged: (value) =>
                          setState(() => _overallRating = value),
                      onProfessionalismChanged: (value) =>
                          setState(() => _professionalismRating = value),
                      onQualityChanged: (value) =>
                          setState(() => _qualityRating = value),
                      onPunctualityChanged: (value) =>
                          setState(() => _punctualityRating = value),
                      onSubmit: _submitReview,
                    ),
                  ],
                  const SizedBox(height: 24),
                  const _FormSectionHeading(
                    icon: Icons.history_outlined,
                    title: 'Live status timeline',
                    copy:
                        'Server-recorded booking transitions in chronological order.',
                  ),
                  const SizedBox(height: 14),
                  if (detail.timeline.isEmpty)
                    const _Notice(
                      message:
                          'WhyX has not recorded a status transition for this booking yet.',
                    )
                  else
                    ...detail.timeline.map(
                      (entry) => _TimelineEntry(entry: entry),
                    ),
                ],
              ),
            ),
    );
  }
}

class BookingDetailRecord {
  const BookingDetailRecord({
    required this.id,
    required this.reference,
    required this.status,
    required this.scheduledStart,
    required this.scheduledEnd,
    required this.address,
    required this.items,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.additionalWorkPaise,
    required this.grandTotalPaise,
    required this.amountPaidPaise,
    required this.currency,
    required this.latestPayment,
    required this.assignment,
    required this.timeline,
    required this.additionalWork,
    required this.invoice,
  });

  final String id;
  final String reference;
  final String status;
  final DateTime? scheduledStart;
  final DateTime? scheduledEnd;
  final BookingAddressSnapshot address;
  final List<BookingLineSnapshot> items;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int additionalWorkPaise;
  final int grandTotalPaise;
  final int amountPaidPaise;
  final String currency;
  final BookingPaymentSnapshot? latestPayment;
  final BookingAssignmentSnapshot? assignment;
  final List<BookingTimelineEntry> timeline;
  final List<AdditionalWorkSnapshot> additionalWork;
  final BookingInvoiceSnapshot? invoice;

  factory BookingDetailRecord.fromApi(Map<String, dynamic> raw) {
    final address = raw['addressSnapshot'] is Map<String, dynamic>
        ? raw['addressSnapshot'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final payment = _mapRows(raw['payments']).firstOrNull;
    final assignment = _mapRows(raw['assignments']).firstOrNull;
    final invoice = raw['invoice'];
    return BookingDetailRecord(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      status: raw['status']?.toString() ?? 'CREATED',
      scheduledStart: DateTime.tryParse(
        raw['scheduledStart']?.toString() ?? '',
      ),
      scheduledEnd: DateTime.tryParse(raw['scheduledEnd']?.toString() ?? ''),
      address: BookingAddressSnapshot.fromApi(address),
      items: _mapRows(
        raw['items'],
      ).map(BookingLineSnapshot.fromApi).toList(growable: false),
      subtotalPaise: _asInt(raw['subtotalPaise']),
      discountPaise: _asInt(raw['discountPaise']),
      taxPaise: _asInt(raw['taxPaise']),
      additionalWorkPaise: _asInt(raw['additionalWorkPaise']),
      grandTotalPaise: _asInt(raw['grandTotalPaise']),
      amountPaidPaise: _asInt(raw['amountPaidPaise']),
      currency: raw['currency']?.toString() ?? 'INR',
      latestPayment: payment == null
          ? null
          : BookingPaymentSnapshot.fromApi(payment),
      assignment: assignment == null
          ? null
          : BookingAssignmentSnapshot.fromApi(assignment),
      timeline: _mapRows(
        raw['statusHistory'],
      ).map(BookingTimelineEntry.fromApi).toList(growable: false),
      additionalWork: _mapRows(
        raw['additionalWork'],
      ).map(AdditionalWorkSnapshot.fromApi).toList(growable: false),
      invoice: invoice is Map<String, dynamic>
          ? BookingInvoiceSnapshot.fromApi(invoice)
          : null,
    );
  }
}

class BookingAddressSnapshot {
  const BookingAddressSnapshot({
    required this.recipientName,
    required this.mobile,
    required this.lines,
  });

  final String recipientName;
  final String mobile;
  final List<String> lines;

  factory BookingAddressSnapshot.fromApi(Map<String, dynamic> raw) {
    final addressLines = <String>[
      [raw['houseBuilding'], raw['street']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(', '),
      raw['landmark']?.toString().trim() ?? '',
      [raw['locality'], raw['city']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(', '),
      [raw['state'], raw['pincode']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(' '),
    ].where((line) => line.isNotEmpty).toList(growable: false);
    return BookingAddressSnapshot(
      recipientName: raw['recipientName']?.toString() ?? 'Customer',
      mobile: raw['mobile']?.toString() ?? '',
      lines: addressLines,
    );
  }
}

class BookingLineSnapshot {
  const BookingLineSnapshot({
    required this.name,
    required this.variantName,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineSubtotalPaise,
    required this.lineTaxPaise,
    required this.lineTotalPaise,
  });

  final String name;
  final String? variantName;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineSubtotalPaise;
  final int lineTaxPaise;
  final int lineTotalPaise;

  factory BookingLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingLineSnapshot(
        name: raw['serviceName']?.toString() ?? 'Home service',
        variantName: raw['variantName']?.toString(),
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineSubtotalPaise: _asInt(raw['lineSubtotalPaise']),
        lineTaxPaise: _asInt(raw['lineTaxPaise']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class BookingPaymentSnapshot {
  const BookingPaymentSnapshot({
    required this.reference,
    required this.status,
    required this.method,
    required this.provider,
    required this.amountPaise,
  });

  final String reference;
  final String status;
  final String method;
  final String provider;
  final int amountPaise;

  factory BookingPaymentSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingPaymentSnapshot(
        reference: raw['reference']?.toString() ?? 'Payment',
        status: raw['status']?.toString() ?? 'PENDING',
        method: raw['method']?.toString() ?? 'ONLINE_GATEWAY',
        provider: raw['provider']?.toString() ?? 'Payment provider',
        amountPaise: _asInt(raw['amountPaise']),
      );
}

class BookingAssignmentSnapshot {
  const BookingAssignmentSnapshot({
    required this.professionalName,
    required this.employeeCode,
    required this.employmentType,
    required this.status,
  });

  final String professionalName;
  final String employeeCode;
  final String employmentType;
  final String status;

  factory BookingAssignmentSnapshot.fromApi(Map<String, dynamic> raw) {
    final employee = raw['employee'] is Map<String, dynamic>
        ? raw['employee'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final user = employee['systemUser'] is Map<String, dynamic>
        ? employee['systemUser'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return BookingAssignmentSnapshot(
      professionalName: user['name']?.toString() ?? 'WhyX professional',
      employeeCode: employee['employeeCode']?.toString() ?? '',
      employmentType: employee['employmentType']?.toString() ?? '',
      status: raw['status']?.toString() ?? 'ASSIGNED',
    );
  }
}

class AdditionalWorkSnapshot {
  const AdditionalWorkSnapshot({
    required this.id,
    required this.description,
    required this.status,
    required this.subtotalPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.items,
  });

  final String id;
  final String description;
  final String status;
  final int subtotalPaise;
  final int taxPaise;
  final int totalPaise;
  final List<AdditionalWorkLineSnapshot> items;

  factory AdditionalWorkSnapshot.fromApi(Map<String, dynamic> raw) =>
      AdditionalWorkSnapshot(
        id: raw['id']?.toString() ?? '',
        description:
            raw['description']?.toString() ?? 'Additional work proposal',
        status: raw['status']?.toString() ?? 'PROPOSED',
        subtotalPaise: _asInt(raw['subtotalPaise']),
        taxPaise: _asInt(raw['taxPaise']),
        totalPaise: _asInt(raw['totalPaise']),
        items: _mapRows(
          raw['items'],
        ).map(AdditionalWorkLineSnapshot.fromApi).toList(growable: false),
      );
}

class AdditionalWorkLineSnapshot {
  const AdditionalWorkLineSnapshot({
    required this.description,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineTotalPaise,
  });

  final String description;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineTotalPaise;

  factory AdditionalWorkLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      AdditionalWorkLineSnapshot(
        description: raw['description']?.toString() ?? 'Additional work',
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class BookingInvoiceSnapshot {
  const BookingInvoiceSnapshot({
    required this.invoiceNumber,
    required this.status,
    required this.lineItems,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.amountPaidPaise,
    required this.outstandingPaise,
    required this.issueDate,
  });

  final String invoiceNumber;
  final String status;
  final List<InvoiceLineSnapshot> lineItems;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int totalPaise;
  final int amountPaidPaise;
  final int outstandingPaise;
  final DateTime? issueDate;

  factory BookingInvoiceSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingInvoiceSnapshot(
        invoiceNumber: raw['invoiceNumber']?.toString() ?? 'WhyX invoice',
        status: raw['status']?.toString() ?? 'UNPAID',
        lineItems: _mapRows(
          raw['lineItems'],
        ).map(InvoiceLineSnapshot.fromApi).toList(growable: false),
        subtotalPaise: _asInt(raw['subtotalPaise']),
        discountPaise: _asInt(raw['discountPaise']),
        taxPaise: _asInt(raw['taxPaise']),
        totalPaise: _asInt(raw['totalPaise']),
        amountPaidPaise: _asInt(raw['amountPaidPaise']),
        outstandingPaise: _asInt(raw['outstandingPaise']),
        issueDate: DateTime.tryParse(raw['issueDate']?.toString() ?? ''),
      );
}

class InvoiceLineSnapshot {
  const InvoiceLineSnapshot({required this.label, required this.totalPaise});

  final String label;
  final int totalPaise;

  factory InvoiceLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      InvoiceLineSnapshot(
        label:
            raw['description']?.toString() ??
            raw['serviceName']?.toString() ??
            'Home service',
        totalPaise: _asInt(
          raw['lineTotalPaise'] ?? raw['totalPaise'] ?? raw['amountPaise'],
        ),
      );
}

class BookingReviewSnapshot {
  const BookingReviewSnapshot({
    required this.overallRating,
    required this.professionalismRating,
    required this.qualityRating,
    required this.punctualityRating,
    required this.reviewText,
  });

  final int overallRating;
  final int? professionalismRating;
  final int? qualityRating;
  final int? punctualityRating;
  final String? reviewText;

  factory BookingReviewSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingReviewSnapshot(
        overallRating: _asInt(raw['overallRating']),
        professionalismRating: raw['professionalismRating'] == null
            ? null
            : _asInt(raw['professionalismRating']),
        qualityRating: raw['qualityRating'] == null
            ? null
            : _asInt(raw['qualityRating']),
        punctualityRating: raw['punctualityRating'] == null
            ? null
            : _asInt(raw['punctualityRating']),
        reviewText: raw['reviewText']?.toString(),
      );
}

class _BookingDetailHero extends StatelessWidget {
  const _BookingDetailHero({required this.detail});

  final BookingDetailRecord detail;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(22),
    decoration: BoxDecoration(
      color: WhyxColors.navy,
      borderRadius: BorderRadius.circular(WhyxRadii.large),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          detail.reference,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.64),
            fontSize: 12,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          detail.items.firstOrNull?.name ?? 'WhyX home service',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(color: Colors.white),
        ),
        const SizedBox(height: 12),
        _StatusPill(
          icon: Icons.home_repair_service_outlined,
          label: _readableStatus(detail.status).toUpperCase(),
          tone: _statusToneFor(detail.status),
        ),
        if (detail.scheduledStart != null) ...[
          const SizedBox(height: 14),
          Text(
            _shortDateTime(detail.scheduledStart!),
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ],
    ),
  );
}

class _BookingCompletionCard extends StatelessWidget {
  const _BookingCompletionCard({required this.busy, required this.onConfirm});

  final bool busy;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.blueSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.task_alt_outlined,
            title: 'Review the finished work',
            copy:
                'The professional has marked the visit complete. Your confirmation closes the booking and issues the invoice.',
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            key: const ValueKey('booking-confirm-completion'),
            onPressed: busy ? null : onConfirm,
            icon: busy
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.verified_outlined),
            label: const Text('Confirm service completed'),
          ),
        ],
      ),
    ),
  );
}

class _BookingAddressCard extends StatelessWidget {
  const _BookingAddressCard({required this.address});

  final BookingAddressSnapshot address;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.location_on_outlined,
    title: 'Service address',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          address.recipientName,
          style: const TextStyle(fontWeight: FontWeight.w800),
        ),
        if (address.mobile.isNotEmpty) Text(address.mobile),
        ...address.lines.map(Text.new),
      ],
    ),
  );
}

class _BookingProfessionalCard extends StatelessWidget {
  const _BookingProfessionalCard({required this.assignment});

  final BookingAssignmentSnapshot? assignment;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.badge_outlined,
    title: 'Assigned professional',
    child: assignment == null
        ? const Text(
            'WhyX has not assigned a professional yet. This record updates automatically after assignment.',
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                assignment!.professionalName,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              if (assignment!.employeeCode.isNotEmpty)
                Text('Professional ID ${assignment!.employeeCode}'),
              if (assignment!.employmentType.isNotEmpty)
                Text(_readableStatus(assignment!.employmentType)),
              const SizedBox(height: 8),
              _StatusPill(
                icon: Icons.assignment_ind_outlined,
                label: _readableStatus(assignment!.status).toUpperCase(),
                tone: _statusToneFor(assignment!.status),
              ),
            ],
          ),
  );
}

class _BookingCommercialCard extends StatelessWidget {
  const _BookingCommercialCard({required this.detail});

  final BookingDetailRecord detail;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.receipt_long_outlined,
    title: 'Commercial snapshot',
    child: Column(
      children: [
        ...detail.items.map(
          (item) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.name,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      if (item.variantName?.isNotEmpty == true)
                        Text(
                          item.variantName!,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      Text(
                        '${item.quantity} × ${_rupees(item.unitPricePaise)} · ${_taxRate(item.taxRateBps)} tax',
                        style: const TextStyle(
                          color: WhyxColors.textMuted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  _rupees(item.lineTotalPaise),
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
        ),
        const Divider(),
        _MoneyRow(label: 'Subtotal', paise: detail.subtotalPaise),
        _MoneyRow(label: 'Discount', paise: -detail.discountPaise),
        _MoneyRow(label: 'Tax', paise: detail.taxPaise),
        if (detail.additionalWorkPaise != 0)
          _MoneyRow(
            label: 'Approved additional work',
            paise: detail.additionalWorkPaise,
          ),
        _MoneyRow(
          label: 'Confirmed total',
          paise: detail.grandTotalPaise,
          strong: true,
        ),
        _MoneyRow(label: 'Amount paid', paise: detail.amountPaidPaise),
      ],
    ),
  );
}

class _BookingPaymentCard extends StatelessWidget {
  const _BookingPaymentCard({required this.payment});

  final BookingPaymentSnapshot? payment;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.account_balance_wallet_outlined,
    title: 'Payment',
    child: payment == null
        ? const Text('No payment record was returned for this booking.')
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      _readableStatus(payment!.method),
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                  Text(
                    _rupees(payment!.amountPaise),
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                '${payment!.reference} · ${_readableStatus(payment!.provider)}',
                style: const TextStyle(
                  color: WhyxColors.textMuted,
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 10),
              _StatusPill(
                icon: Icons.payments_outlined,
                label: _readableStatus(payment!.status).toUpperCase(),
                tone: _statusToneFor(payment!.status),
              ),
            ],
          ),
  );
}

class _AdditionalWorkDecisionCard extends StatelessWidget {
  const _AdditionalWorkDecisionCard({
    required this.proposal,
    required this.busy,
    required this.onApprove,
    required this.onReject,
  });

  final AdditionalWorkSnapshot proposal;
  final bool busy;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.orangeSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.construction_outlined,
            title: 'Additional work approval',
            copy:
                'Review the itemized proposal. Only approval can add this amount to the booking total.',
          ),
          const SizedBox(height: 14),
          Text(proposal.description),
          const SizedBox(height: 12),
          ...proposal.items.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.description,
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        Text(
                          '${item.quantity} × ${_rupees(item.unitPricePaise)} · ${_taxRate(item.taxRateBps)} tax',
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    _rupees(item.lineTotalPaise),
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),
          _MoneyRow(label: 'Subtotal', paise: proposal.subtotalPaise),
          _MoneyRow(label: 'Tax', paise: proposal.taxPaise),
          _MoneyRow(
            label: 'Proposal total',
            paise: proposal.totalPaise,
            strong: true,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  key: ValueKey('additional-work-reject-${proposal.id}'),
                  onPressed: busy ? null : onReject,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: WhyxColors.danger,
                  ),
                  child: const Text('Reject'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton(
                  key: ValueKey('additional-work-approve-${proposal.id}'),
                  onPressed: busy ? null : onApprove,
                  child: Text(busy ? 'Saving…' : 'Approve'),
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _BookingInvoiceCard extends StatelessWidget {
  const _BookingInvoiceCard({required this.invoice});

  final BookingInvoiceSnapshot? invoice;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.description_outlined,
    title: 'Final invoice',
    child: invoice == null
        ? const Text(
            'The final invoice is still being prepared. Pull to refresh this completed booking.',
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      invoice!.invoiceNumber,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                  ),
                  _StatusPill(
                    icon: Icons.receipt_outlined,
                    label: _readableStatus(invoice!.status).toUpperCase(),
                    tone: _statusToneFor(invoice!.status),
                  ),
                ],
              ),
              if (invoice!.issueDate != null) ...[
                const SizedBox(height: 7),
                Text(
                  'Issued ${_shortDateTime(invoice!.issueDate!)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ],
              const SizedBox(height: 14),
              ...invoice!.lineItems.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Expanded(child: Text(item.label)),
                      Text(
                        _rupees(item.totalPaise),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
              ),
              const Divider(),
              _MoneyRow(label: 'Subtotal', paise: invoice!.subtotalPaise),
              _MoneyRow(label: 'Discount', paise: -invoice!.discountPaise),
              _MoneyRow(label: 'Tax', paise: invoice!.taxPaise),
              _MoneyRow(
                label: 'Invoice total',
                paise: invoice!.totalPaise,
                strong: true,
              ),
              _MoneyRow(label: 'Paid', paise: invoice!.amountPaidPaise),
              _MoneyRow(label: 'Outstanding', paise: invoice!.outstandingPaise),
            ],
          ),
  );
}

class _BookingReviewCard extends StatelessWidget {
  const _BookingReviewCard({
    required this.review,
    required this.reviewText,
    required this.overallRating,
    required this.professionalismRating,
    required this.qualityRating,
    required this.punctualityRating,
    required this.busy,
    required this.onOverallChanged,
    required this.onProfessionalismChanged,
    required this.onQualityChanged,
    required this.onPunctualityChanged,
    required this.onSubmit,
  });

  final BookingReviewSnapshot? review;
  final TextEditingController reviewText;
  final int overallRating;
  final int professionalismRating;
  final int qualityRating;
  final int punctualityRating;
  final bool busy;
  final ValueChanged<int> onOverallChanged;
  final ValueChanged<int> onProfessionalismChanged;
  final ValueChanged<int> onQualityChanged;
  final ValueChanged<int> onPunctualityChanged;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.star_outline_rounded,
    title: review == null ? 'Review this service' : 'Your review',
    child: review == null
        ? Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _RatingSelector(
                label: 'Overall',
                value: overallRating,
                onChanged: onOverallChanged,
              ),
              _RatingSelector(
                label: 'Professionalism',
                value: professionalismRating,
                onChanged: onProfessionalismChanged,
              ),
              _RatingSelector(
                label: 'Quality',
                value: qualityRating,
                onChanged: onQualityChanged,
              ),
              _RatingSelector(
                label: 'Punctuality',
                value: punctualityRating,
                onChanged: onPunctualityChanged,
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('booking-review-text'),
                controller: reviewText,
                minLines: 3,
                maxLines: 6,
                maxLength: 2000,
                textCapitalization: TextCapitalization.sentences,
                decoration: const InputDecoration(
                  labelText: 'Tell us more (optional)',
                ),
              ),
              const SizedBox(height: 10),
              FilledButton.icon(
                key: const ValueKey('booking-submit-review'),
                onPressed: busy ? null : onSubmit,
                icon: busy
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.rate_review_outlined),
                label: const Text('Submit review'),
              ),
            ],
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _ReviewScore(label: 'Overall', value: review!.overallRating),
              if (review!.professionalismRating != null)
                _ReviewScore(
                  label: 'Professionalism',
                  value: review!.professionalismRating!,
                ),
              if (review!.qualityRating != null)
                _ReviewScore(label: 'Quality', value: review!.qualityRating!),
              if (review!.punctualityRating != null)
                _ReviewScore(
                  label: 'Punctuality',
                  value: review!.punctualityRating!,
                ),
              if (review!.reviewText?.trim().isNotEmpty == true) ...[
                const SizedBox(height: 10),
                Text(review!.reviewText!),
              ],
              const SizedBox(height: 10),
              const Text(
                'Reviews are saved once per completed booking.',
                style: TextStyle(color: WhyxColors.textMuted, fontSize: 12),
              ),
            ],
          ),
  );
}

class _RatingSelector extends StatelessWidget {
  const _RatingSelector({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final int value;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 7),
        Wrap(
          spacing: 6,
          children: List.generate(5, (index) {
            final rating = index + 1;
            return ChoiceChip(
              key: ValueKey('review-${label.toLowerCase()}-$rating'),
              label: Text('$rating'),
              avatar: const Icon(Icons.star_rounded, size: 16),
              selected: value == rating,
              onSelected: (selected) {
                if (selected) onChanged(rating);
              },
            );
          }),
        ),
      ],
    ),
  );
}

class _ReviewScore extends StatelessWidget {
  const _ReviewScore({required this.label, required this.value});

  final String label;
  final int value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 7),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        Text(
          '$value / 5',
          style: const TextStyle(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w900,
          ),
        ),
      ],
    ),
  );
}

class _DetailCard extends StatelessWidget {
  const _DetailCard({
    required this.icon,
    required this.title,
    required this.child,
  });

  final IconData icon;
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(icon, color: WhyxColors.blue, size: 21),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    ),
  );
}
