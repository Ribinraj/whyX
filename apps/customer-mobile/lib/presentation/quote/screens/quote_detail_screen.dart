part of '../../app/customer_app.dart';

class QuoteDetailScreen extends StatefulWidget {
  const QuoteDetailScreen({
    super.key,
    required this.summary,
    required this.session,
    this.api,
  });

  final LiveQuoteSummary summary;
  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<QuoteDetailScreen> createState() => _QuoteDetailScreenState();
}

class _QuoteDetailScreenState extends State<QuoteDetailScreen> {
  static const _slotHours = <int>[8, 10, 12, 14, 16];

  final _information = TextEditingController();
  final _revisionRequest = TextEditingController();
  final _rejectionReason = TextEditingController();
  late final WhyxApi _api;
  late DateTime _visitDate;
  int _slotHour = 10;
  LiveQuoteDetail? _detail;
  QuoteAcceptanceResult? _acceptance;
  bool _loading = true;
  String? _loadError;
  String? _actionError;
  String? _success;
  String? _busyAction;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    _visitDate = DateTime(tomorrow.year, tomorrow.month, tomorrow.day);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _information.dispose();
    _revisionRequest.dispose();
    _rejectionReason.dispose();
    super.dispose();
  }

  String get _quotePath => '/quotes/${Uri.encodeComponent(widget.summary.id)}';

  Future<void> _load() async {
    if (!widget.session.isAuthenticated) {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadError = 'Sign in again to review this protected quotation.';
        });
      }
      return;
    }
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final raw = await _api.get(_quotePath, authenticated: true);
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX returned an unexpected quotation record.',
        );
      }
      if (!mounted) return;
      setState(() => _detail = LiveQuoteDetail.fromApi(raw));
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _loadError = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendInformation() async {
    final message = _information.text.trim();
    if (message.isEmpty) {
      setState(() => _actionError = 'Add the requested information first.');
      return;
    }
    await _runAction('information', () async {
      final raw = await _api.post(
        '$_quotePath/information',
        authenticated: true,
        body: {'message': message},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the updated quotation thread.',
        );
      }
      if (!mounted) return;
      _information.clear();
      widget.session.invalidateQuotes();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success = 'Your information was sent to the WhyX quotation team.';
      });
    });
  }

  Future<void> _pickVisitDate() async {
    final today = DateTime.now();
    final first = DateTime(
      today.year,
      today.month,
      today.day,
    ).add(const Duration(days: 1));
    final picked = await showDatePicker(
      context: context,
      initialDate: _visitDate.isBefore(first) ? first : _visitDate,
      firstDate: first,
      lastDate: first.add(const Duration(days: 29)),
      helpText: 'Choose a service date',
    );
    if (picked != null && mounted) {
      setState(() {
        _visitDate = picked;
        _actionError = null;
      });
    }
  }

  Future<void> _requestRevision() async {
    final message = _revisionRequest.text.trim();
    if (message.length < 10) {
      setState(
        () => _actionError =
            'Describe the requested quotation changes in at least 10 characters.',
      );
      return;
    }
    await _runAction('revision', () async {
      final raw = await _api.post(
        '$_quotePath/revision-request',
        authenticated: true,
        body: {'message': message},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the updated quotation request.',
        );
      }
      if (!mounted) return;
      _revisionRequest.clear();
      widget.session.invalidateQuotes();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success =
            'Your revision request was recorded. The current offer remains in the immutable history while WhyX prepares a new revision.';
      });
    });
  }

  DateTime get _scheduledStartUtc => DateTime.utc(
    _visitDate.year,
    _visitDate.month,
    _visitDate.day,
    _slotHour,
  ).subtract(const Duration(hours: 5, minutes: 30));

  String get _acceptanceKey {
    final subject = widget.session.subject ?? 'customer';
    final safeQuote = widget.summary.id.replaceAll(
      RegExp(r'[^A-Za-z0-9_-]'),
      '-',
    );
    final safeSubject = subject.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '-');
    final seconds = _scheduledStartUtc.millisecondsSinceEpoch ~/ 1000;
    return 'mobile-quote:$safeQuote:$safeSubject:$seconds'.substring(
      0,
      ('mobile-quote:$safeQuote:$safeSubject:$seconds').length.clamp(0, 100),
    );
  }

  Future<void> _accept() async {
    final detail = _detail;
    if (detail == null || detail.currentRevision == null) return;
    await _runAction('accept', () async {
      final raw = await _api.post(
        '$_quotePath/accept',
        authenticated: true,
        headers: {'Idempotency-Key': _acceptanceKey},
        body: {'scheduledStart': _scheduledStartUtc.toIso8601String()},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_ACCEPTANCE_RESPONSE',
          message: 'WhyX did not return the created booking.',
        );
      }
      if (!mounted) return;
      final result = QuoteAcceptanceResult.fromApi(raw);
      widget.session.invalidateQuotes();
      widget.session.invalidateBookings();
      setState(() {
        _acceptance = result;
        _detail = detail.withStatus('ACCEPTED');
        _success =
            'Quotation accepted. Booking ${result.reference} was created.';
      });
    });
  }

  Future<void> _captureDevelopmentPayment() async {
    final result = _acceptance;
    if (result == null || !result.canCaptureDevelopmentPayment) return;
    await _runAction('capture', () async {
      final raw = await _api.post(
        '/payments/${Uri.encodeComponent(result.paymentId!)}'
        '/development/capture',
        authenticated: true,
        headers: {'Idempotency-Key': '$_acceptanceKey-capture'},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_PAYMENT_RESPONSE',
          message: 'WhyX did not confirm the development payment result.',
        );
      }
      if (!mounted) return;
      final linkedBooking = raw['serviceRequest'] is Map<String, dynamic>
          ? raw['serviceRequest'] as Map<String, dynamic>
          : const <String, dynamic>{};
      widget.session.invalidateBookings();
      setState(() {
        _acceptance = result.afterCapture(
          bookingStatus:
              linkedBooking['status']?.toString() ?? 'AWAITING_ASSIGNMENT',
        );
        _success =
            'Development payment captured. No money moved; the booking is ready for assignment.';
      });
    });
  }

  Future<void> _reject() async {
    final reason = _rejectionReason.text.trim();
    if (reason.length < 10) {
      setState(
        () => _actionError =
            'Tell the quotation team why you are declining in at least 10 characters.',
      );
      return;
    }
    await _runAction('reject', () async {
      final raw = await _api.post(
        '$_quotePath/reject',
        authenticated: true,
        body: {'reason': reason},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the declined quotation.',
        );
      }
      if (!mounted) return;
      widget.session.invalidateQuotes();
      _rejectionReason.clear();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success = 'The quotation was declined and your reason was recorded.';
      });
    });
  }

  Future<void> _runAction(
    String action,
    Future<void> Function() operation,
  ) async {
    if (_busyAction != null) return;
    FocusScope.of(context).unfocus();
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
      appBar: AppBar(title: Text(widget.summary.reference)),
      body: _loading && detail == null
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: _LoadingPanel(message: 'Loading quotation record…'),
              ),
            )
          : _loadError != null && detail == null
          ? _RemoteErrorState(message: _loadError!, onRetry: _load)
          : detail == null
          ? const SizedBox.shrink()
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                key: const ValueKey('quote-detail-scroll'),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
                children: [
                  _QuoteDetailHero(detail: detail),
                  if (_success != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _success!, tone: _NoticeTone.success),
                  ],
                  if (_actionError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _actionError!, tone: _NoticeTone.error),
                  ],
                  if (_acceptance != null) ...[
                    const SizedBox(height: 16),
                    _PaymentPendingCard(
                      result: _acceptance!,
                      busy: _busyAction == 'capture',
                      onCapture: _captureDevelopmentPayment,
                    ),
                  ],
                  if (detail.customerRequestedRevision) ...[
                    const SizedBox(height: 20),
                    const _Notice(
                      message:
                          'Revision requested. WhyX is reviewing your requested changes; the previous offer remains visible and immutable.',
                    ),
                  ],
                  if (detail.status == 'MORE_INFO_REQUIRED' &&
                      !detail.customerRequestedRevision) ...[
                    const SizedBox(height: 20),
                    _QuoteInformationReply(
                      controller: _information,
                      busy: _busyAction == 'information',
                      onSend: _sendInformation,
                    ),
                  ],
                  const SizedBox(height: 24),
                  _QuoteThread(messages: detail.messages),
                  const SizedBox(height: 24),
                  _QuoteRevisionLedger(detail: detail),
                  if (detail.status == 'QUOTED' &&
                      detail.currentRevision != null) ...[
                    const SizedBox(height: 24),
                    _QuoteDecisionCard(
                      revision: detail.currentRevision!,
                      visitDate: _visitDate,
                      slotHours: _slotHours,
                      selectedHour: _slotHour,
                      busyAction: _busyAction,
                      revisionController: _revisionRequest,
                      rejectionController: _rejectionReason,
                      onPickDate: _pickVisitDate,
                      onSelectHour: (hour) => setState(() {
                        _slotHour = hour;
                        _actionError = null;
                      }),
                      onAccept: _accept,
                      onRequestRevision: _requestRevision,
                      onReject: _reject,
                    ),
                  ],
                  if (detail.answers.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _QuoteRequestSnapshot(answers: detail.answers),
                  ],
                  const SizedBox(height: 24),
                  _QuoteStatusHistory(events: detail.statusHistory),
                ],
              ),
            ),
    );
  }
}

class LiveQuoteDetail {
  const LiveQuoteDetail({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    required this.messages,
    required this.revisions,
    required this.currentRevisionId,
    required this.answers,
    required this.statusHistory,
    required this.bookingReference,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final List<QuoteThreadMessage> messages;
  final List<QuoteRevisionSnapshot> revisions;
  final String? currentRevisionId;
  final List<QuoteAnswerSnapshot> answers;
  final List<QuoteStatusEvent> statusHistory;
  final String? bookingReference;

  QuoteRevisionSnapshot? get currentRevision {
    for (final revision in revisions) {
      if (revision.id == currentRevisionId) return revision;
    }
    return revisions.firstOrNull;
  }

  bool get customerRequestedRevision =>
      status == 'MORE_INFO_REQUIRED' &&
      statusHistory.lastOrNull?.reason ==
          'Customer requested a quotation revision';

  factory LiveQuoteDetail.fromApi(Map<String, dynamic> raw) {
    final service = raw['service'] is Map<String, dynamic>
        ? raw['service'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final quotationRows = _mapRows(raw['quotations']);
    final revisions = <QuoteRevisionSnapshot>[];
    String? currentRevisionId;
    for (final quotation in quotationRows) {
      final current = quotation['currentRevision'];
      if (current is Map<String, dynamic>) {
        currentRevisionId ??= current['id']?.toString();
      }
      revisions.addAll(
        _mapRows(quotation['revisions']).map(QuoteRevisionSnapshot.fromApi),
      );
    }
    final unique = <String, QuoteRevisionSnapshot>{};
    for (final revision in revisions) {
      unique[revision.id] = revision;
    }
    final ordered = unique.values.toList()
      ..sort((a, b) => b.revisionNumber.compareTo(a.revisionNumber));
    final booking = _mapRows(raw['serviceRequests']).firstOrNull;
    return LiveQuoteDetail(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX quote',
      status: raw['status']?.toString() ?? 'SUBMITTED',
      serviceName: service['name']?.toString() ?? 'Custom home service',
      messages: _mapRows(
        raw['messages'],
      ).map(QuoteThreadMessage.fromApi).toList(growable: false),
      revisions: List.unmodifiable(ordered),
      currentRevisionId: currentRevisionId,
      answers: _mapRows(
        raw['answers'],
      ).map(QuoteAnswerSnapshot.fromApi).toList(growable: false),
      statusHistory: _mapRows(
        raw['statusHistory'],
      ).map(QuoteStatusEvent.fromApi).toList(growable: false),
      bookingReference: booking?['reference']?.toString(),
    );
  }

  LiveQuoteDetail withStatus(String nextStatus) => LiveQuoteDetail(
    id: id,
    reference: reference,
    status: nextStatus,
    serviceName: serviceName,
    messages: messages,
    revisions: revisions,
    currentRevisionId: currentRevisionId,
    answers: answers,
    statusHistory: statusHistory,
    bookingReference: bookingReference,
  );
}

class QuoteThreadMessage {
  const QuoteThreadMessage({
    required this.id,
    required this.actorType,
    required this.actorName,
    required this.message,
    required this.createdAt,
  });

  final String id;
  final String actorType;
  final String actorName;
  final String message;
  final DateTime? createdAt;

  factory QuoteThreadMessage.fromApi(Map<String, dynamic> raw) {
    final actor = raw['actor'] is Map<String, dynamic>
        ? raw['actor'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final actorType = raw['actorType']?.toString() ?? 'SYSTEM_USER';
    return QuoteThreadMessage(
      id: raw['id']?.toString() ?? '',
      actorType: actorType,
      actorName:
          actor['name']?.toString() ??
          (actorType == 'CUSTOMER' ? 'You' : 'WhyX quotation team'),
      message: raw['message']?.toString() ?? '',
      createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
    );
  }
}

class QuoteRevisionSnapshot {
  const QuoteRevisionSnapshot({
    required this.id,
    required this.revisionNumber,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.currency,
    required this.terms,
    required this.validUntil,
    required this.createdAt,
    required this.createdBy,
    required this.items,
  });

  final String id;
  final int revisionNumber;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int totalPaise;
  final String currency;
  final String? terms;
  final DateTime? validUntil;
  final DateTime? createdAt;
  final String createdBy;
  final List<QuoteLineSnapshot> items;

  factory QuoteRevisionSnapshot.fromApi(Map<String, dynamic> raw) {
    final actor = raw['createdBy'] is Map<String, dynamic>
        ? raw['createdBy'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return QuoteRevisionSnapshot(
      id: raw['id']?.toString() ?? '',
      revisionNumber: _asInt(raw['revisionNumber']),
      subtotalPaise: _asInt(raw['subtotalPaise']),
      discountPaise: _asInt(raw['discountPaise']),
      taxPaise: _asInt(raw['taxPaise']),
      totalPaise: _asInt(raw['totalPaise']),
      currency: raw['currency']?.toString() ?? 'INR',
      terms: raw['terms']?.toString(),
      validUntil: DateTime.tryParse(raw['validUntil']?.toString() ?? ''),
      createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
      createdBy: actor['name']?.toString() ?? 'WhyX quotation team',
      items: _mapRows(
        raw['items'],
      ).map(QuoteLineSnapshot.fromApi).toList(growable: false),
    );
  }
}

class QuoteLineSnapshot {
  const QuoteLineSnapshot({
    required this.id,
    required this.description,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineSubtotalPaise,
    required this.lineTaxPaise,
    required this.lineTotalPaise,
  });

  final String id;
  final String description;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineSubtotalPaise;
  final int lineTaxPaise;
  final int lineTotalPaise;

  factory QuoteLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      QuoteLineSnapshot(
        id: raw['id']?.toString() ?? '',
        description: raw['description']?.toString() ?? 'Quoted service',
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineSubtotalPaise: _asInt(raw['lineSubtotalPaise']),
        lineTaxPaise: _asInt(raw['lineTaxPaise']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class QuoteAnswerSnapshot {
  const QuoteAnswerSnapshot({required this.label, required this.value});

  final String label;
  final String value;

  factory QuoteAnswerSnapshot.fromApi(Map<String, dynamic> raw) {
    final field = raw['field'] is Map<String, dynamic>
        ? raw['field'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final value = raw['value'];
    return QuoteAnswerSnapshot(
      label: field['label']?.toString() ?? 'Request detail',
      value: value is List<dynamic>
          ? value.map((item) => item.toString()).join(', ')
          : value?.toString() ??
                (_mapRows(raw['media']).isEmpty
                    ? 'Not provided'
                    : '${_mapRows(raw['media']).length} protected image(s)'),
    );
  }
}

class QuoteStatusEvent {
  const QuoteStatusEvent({
    required this.status,
    required this.reason,
    required this.createdAt,
  });

  final String status;
  final String? reason;
  final DateTime? createdAt;

  factory QuoteStatusEvent.fromApi(Map<String, dynamic> raw) =>
      QuoteStatusEvent(
        status: raw['toStatus']?.toString() ?? 'UPDATED',
        reason: raw['reason']?.toString(),
        createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
      );
}

class QuoteAcceptanceResult {
  const QuoteAcceptanceResult({
    required this.bookingId,
    required this.reference,
    required this.bookingStatus,
    required this.paymentId,
    required this.paymentStatus,
    required this.paymentProvider,
    required this.developmentModeAdvertised,
  });

  final String bookingId;
  final String reference;
  final String bookingStatus;
  final String? paymentId;
  final String? paymentStatus;
  final String? paymentProvider;
  final bool developmentModeAdvertised;

  bool get canCaptureDevelopmentPayment =>
      paymentId?.isNotEmpty == true &&
      paymentProvider == 'development' &&
      developmentModeAdvertised &&
      !{'CAPTURED', 'FAILED'}.contains(paymentStatus);

  factory QuoteAcceptanceResult.fromApi(Map<String, dynamic> raw) {
    final payment = _mapRows(raw['payments']).firstOrNull;
    final metadata = payment?['providerMetadata'] is Map<String, dynamic>
        ? payment!['providerMetadata'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return QuoteAcceptanceResult(
      bookingId: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      bookingStatus: raw['status']?.toString() ?? 'PAYMENT_PENDING',
      paymentId: payment?['id']?.toString(),
      paymentStatus: payment?['status']?.toString(),
      paymentProvider: payment?['provider']?.toString(),
      developmentModeAdvertised: metadata['mode'] == 'development',
    );
  }

  QuoteAcceptanceResult afterCapture({required String bookingStatus}) =>
      QuoteAcceptanceResult(
        bookingId: bookingId,
        reference: reference,
        bookingStatus: bookingStatus,
        paymentId: paymentId,
        paymentStatus: 'CAPTURED',
        paymentProvider: paymentProvider,
        developmentModeAdvertised: developmentModeAdvertised,
      );
}

List<Map<String, dynamic>> _mapRows(Object? value) => value is List<dynamic>
    ? value.whereType<Map<String, dynamic>>().toList(growable: false)
    : const <Map<String, dynamic>>[];

class _QuoteDetailHero extends StatelessWidget {
  const _QuoteDetailHero({required this.detail});

  final LiveQuoteDetail detail;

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
            fontWeight: FontWeight.w700,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          detail.serviceName,
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(color: Colors.white),
        ),
        const SizedBox(height: 12),
        _StatusPill(
          icon: Icons.fact_check_outlined,
          label: _readableStatus(detail.status).toUpperCase(),
          tone: _statusToneFor(detail.status),
        ),
        const SizedBox(height: 14),
        Text(
          'Every message and commercial revision remains attached to this request. Only the current revision can create a booking.',
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.76),
            height: 1.45,
          ),
        ),
        if (detail.bookingReference != null) ...[
          const SizedBox(height: 14),
          Text(
            'Linked booking ${detail.bookingReference}',
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ],
    ),
  );
}

class _QuoteInformationReply extends StatelessWidget {
  const _QuoteInformationReply({
    required this.controller,
    required this.busy,
    required this.onSend,
  });

  final TextEditingController controller;
  final bool busy;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.orangeSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.mark_unread_chat_alt_outlined,
            title: 'Reply needed',
            copy:
                'Add the information requested by the quotation team. Historic revisions will not change.',
          ),
          const SizedBox(height: 16),
          TextField(
            key: const ValueKey('quote-information-reply'),
            controller: controller,
            minLines: 3,
            maxLines: 7,
            maxLength: 4000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Your reply'),
          ),
          const SizedBox(height: 10),
          FilledButton.icon(
            key: const ValueKey('quote-send-information'),
            onPressed: busy ? null : onSend,
            icon: busy
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.send_outlined),
            label: const Text('Send information'),
          ),
        ],
      ),
    ),
  );
}

class _QuoteThread extends StatelessWidget {
  const _QuoteThread({required this.messages});

  final List<QuoteThreadMessage> messages;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.forum_outlined,
        title: 'Scope conversation',
        copy: 'Clarifications from you and the WhyX quotation team.',
      ),
      const SizedBox(height: 14),
      if (messages.isEmpty)
        const _Notice(message: 'No clarification messages yet.')
      else
        ...messages.map((message) {
          final customer = message.actorType == 'CUSTOMER';
          return Align(
            alignment: customer ? Alignment.centerRight : Alignment.centerLeft,
            child: Container(
              constraints: const BoxConstraints(maxWidth: 520),
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: customer ? WhyxColors.blue : WhyxColors.surface,
                border: customer ? null : Border.all(color: WhyxColors.border),
                borderRadius: BorderRadius.circular(WhyxRadii.medium),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    customer ? 'You' : message.actorName,
                    style: TextStyle(
                      color: customer ? Colors.white : WhyxColors.navy,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    message.message,
                    style: TextStyle(
                      color: customer
                          ? Colors.white.withValues(alpha: 0.92)
                          : WhyxColors.text,
                      height: 1.45,
                    ),
                  ),
                  if (message.createdAt != null) ...[
                    const SizedBox(height: 7),
                    Text(
                      _shortDateTime(message.createdAt!),
                      style: TextStyle(
                        color: customer
                            ? Colors.white.withValues(alpha: 0.64)
                            : WhyxColors.textMuted,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          );
        }),
    ],
  );
}

class _QuoteRevisionLedger extends StatelessWidget {
  const _QuoteRevisionLedger({required this.detail});

  final LiveQuoteDetail detail;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.receipt_long_outlined,
        title: 'Immutable revision ledger',
        copy: 'Later offers never overwrite earlier item or paise snapshots.',
      ),
      const SizedBox(height: 14),
      if (detail.revisions.isEmpty)
        const _Notice(
          message:
              'The quotation team is still reviewing the request. A priced revision will appear here.',
        )
      else
        ...detail.revisions.map(
          (revision) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _QuoteRevisionCard(
              revision: revision,
              current: revision.id == detail.currentRevision?.id,
            ),
          ),
        ),
    ],
  );
}

class _QuoteRevisionCard extends StatelessWidget {
  const _QuoteRevisionCard({required this.revision, required this.current});

  final QuoteRevisionSnapshot revision;
  final bool current;

  @override
  Widget build(BuildContext context) => Card(
    key: ValueKey('quote-revision-${revision.revisionNumber}'),
    child: Padding(
      padding: const EdgeInsets.all(17),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Revision ${revision.revisionNumber}${current ? ' · Current' : ''}',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      revision.createdAt == null
                          ? 'Issued by ${revision.createdBy}'
                          : '${_shortDateTime(revision.createdAt!)} · ${revision.createdBy}',
                      style: const TextStyle(
                        color: WhyxColors.textMuted,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Text(
                _rupees(revision.totalPaise),
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(),
          ...revision.items.map(
            (item) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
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
                        const SizedBox(height: 3),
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
                  const SizedBox(width: 12),
                  Text(
                    _rupees(item.lineTotalPaise),
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),
          _MoneyRow(label: 'Subtotal', paise: revision.subtotalPaise),
          _MoneyRow(label: 'Discount', paise: -revision.discountPaise),
          _MoneyRow(label: 'Tax', paise: revision.taxPaise),
          _MoneyRow(label: 'Total', paise: revision.totalPaise, strong: true),
          if (revision.validUntil != null) ...[
            const SizedBox(height: 10),
            Text(
              'Valid until ${_shortDateTime(revision.validUntil!)}',
              style: const TextStyle(color: WhyxColors.textMuted, fontSize: 12),
            ),
          ],
          if (revision.terms?.trim().isNotEmpty == true) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: WhyxColors.canvas,
                borderRadius: BorderRadius.circular(WhyxRadii.small),
              ),
              child: Text(
                revision.terms!,
                style: const TextStyle(height: 1.4, fontSize: 12),
              ),
            ),
          ],
        ],
      ),
    ),
  );
}

class _MoneyRow extends StatelessWidget {
  const _MoneyRow({
    required this.label,
    required this.paise,
    this.strong = false,
  });

  final String label;
  final int paise;
  final bool strong;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 7),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              color: strong ? WhyxColors.navy : WhyxColors.textMuted,
              fontWeight: strong ? FontWeight.w800 : FontWeight.w500,
            ),
          ),
        ),
        Text(
          _rupees(paise),
          style: TextStyle(
            color: WhyxColors.navy,
            fontWeight: strong ? FontWeight.w900 : FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}

class _QuoteDecisionCard extends StatelessWidget {
  const _QuoteDecisionCard({
    required this.revision,
    required this.visitDate,
    required this.slotHours,
    required this.selectedHour,
    required this.busyAction,
    required this.revisionController,
    required this.rejectionController,
    required this.onPickDate,
    required this.onSelectHour,
    required this.onAccept,
    required this.onRequestRevision,
    required this.onReject,
  });

  final QuoteRevisionSnapshot revision;
  final DateTime visitDate;
  final List<int> slotHours;
  final int selectedHour;
  final String? busyAction;
  final TextEditingController revisionController;
  final TextEditingController rejectionController;
  final VoidCallback onPickDate;
  final ValueChanged<int> onSelectHour;
  final VoidCallback onAccept;
  final VoidCallback onRequestRevision;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _FormSectionHeading(
            icon: Icons.event_available_outlined,
            title: 'Accept revision ${revision.revisionNumber}',
            copy:
                'Choose a visit slot in Asia/Kolkata. WhyX validates the schedule and offer again before creating a booking.',
          ),
          const SizedBox(height: 18),
          OutlinedButton.icon(
            key: const ValueKey('quote-date-picker'),
            onPressed: busyAction == null ? onPickDate : null,
            icon: const Icon(Icons.calendar_today_outlined),
            label: Text(_shortDate(visitDate)),
          ),
          const SizedBox(height: 14),
          Semantics(
            label: 'Available two-hour visit windows',
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: slotHours
                  .map(
                    (hour) => ChoiceChip(
                      key: ValueKey('quote-slot-$hour'),
                      label: Text(_slotLabel(hour)),
                      selected: selectedHour == hour,
                      onSelected: busyAction == null
                          ? (selected) {
                              if (selected) onSelectHour(hour);
                            }
                          : null,
                    ),
                  )
                  .toList(growable: false),
            ),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            key: const ValueKey('quote-accept'),
            onPressed: busyAction == null ? onAccept : null,
            icon: busyAction == 'accept'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.check_circle_outline),
            label: Text('Accept ${_rupees(revision.totalPaise)}'),
          ),
          const SizedBox(height: 22),
          const Divider(),
          const SizedBox(height: 18),
          Text(
            'Need the quotation changed?',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 6),
          Text(
            'Describe the exact scope or commercial change. Revision ${revision.revisionNumber} stays in the immutable ledger.',
            style: const TextStyle(
              color: WhyxColors.textMuted,
              fontSize: 12,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 10),
          TextField(
            key: const ValueKey('quote-revision-request'),
            controller: revisionController,
            minLines: 3,
            maxLines: 6,
            maxLength: 4000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Requested changes',
              helperText: 'At least 10 characters.',
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const ValueKey('quote-request-revision'),
            onPressed: busyAction == null ? onRequestRevision : null,
            icon: busyAction == 'revision'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.edit_note_outlined),
            label: const Text('Request a revision'),
          ),
          const SizedBox(height: 22),
          const Divider(),
          const SizedBox(height: 18),
          Text(
            'Decline this quotation',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          TextField(
            key: const ValueKey('quote-rejection-reason'),
            controller: rejectionController,
            minLines: 2,
            maxLines: 5,
            maxLength: 2000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Reason for declining',
              helperText: 'This is saved with the immutable decision record.',
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const ValueKey('quote-reject'),
            onPressed: busyAction == null ? onReject : null,
            style: OutlinedButton.styleFrom(foregroundColor: WhyxColors.danger),
            icon: busyAction == 'reject'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.cancel_outlined),
            label: const Text('Decline quotation'),
          ),
        ],
      ),
    ),
  );
}

class _PaymentPendingCard extends StatelessWidget {
  const _PaymentPendingCard({
    required this.result,
    required this.busy,
    required this.onCapture,
  });

  final QuoteAcceptanceResult result;
  final bool busy;
  final VoidCallback onCapture;

  @override
  Widget build(BuildContext context) {
    final captured = result.paymentStatus == 'CAPTURED';
    return Card(
      color: captured
          ? WhyxColors.success.withValues(alpha: 0.06)
          : WhyxColors.orangeSoft,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _StatusPill(
              icon: captured
                  ? Icons.verified_outlined
                  : Icons.account_balance_wallet_outlined,
              label: captured
                  ? 'PAYMENT CAPTURED'
                  : _readableStatus(result.bookingStatus).toUpperCase(),
              tone: captured ? _StatusTone.success : _StatusTone.warning,
            ),
            const SizedBox(height: 12),
            Text(
              captured
                  ? 'The payment is captured and booking ${result.reference} can move to assignment.'
                  : 'Booking ${result.reference} is created, but online payment is still pending. Assignment cannot begin until the payment provider confirms capture.',
              style: const TextStyle(height: 1.45),
            ),
            if (result.canCaptureDevelopmentPayment) ...[
              const SizedBox(height: 14),
              const Text(
                'The API identified this intent as the development provider. No money moves when you simulate capture.',
                style: TextStyle(
                  color: WhyxColors.textMuted,
                  fontSize: 12,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),
              FilledButton.tonalIcon(
                key: const ValueKey('quote-development-capture'),
                onPressed: busy ? null : onCapture,
                icon: busy
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.science_outlined),
                label: const Text('Simulate development capture'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _QuoteRequestSnapshot extends StatelessWidget {
  const _QuoteRequestSnapshot({required this.answers});

  final List<QuoteAnswerSnapshot> answers;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.fact_check_outlined,
            title: 'Request snapshot',
            copy: 'The scope information submitted with this request.',
          ),
          const SizedBox(height: 14),
          ...answers.map(
            (answer) => Padding(
              padding: const EdgeInsets.only(bottom: 13),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    answer.label,
                    style: const TextStyle(
                      color: WhyxColors.textMuted,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(answer.value),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _QuoteStatusHistory extends StatelessWidget {
  const _QuoteStatusHistory({required this.events});

  final List<QuoteStatusEvent> events;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.history_outlined,
        title: 'Status record',
        copy: 'Server-recorded quotation transitions.',
      ),
      const SizedBox(height: 14),
      if (events.isEmpty)
        const _Notice(message: 'No status transitions were returned.')
      else
        ...events.map(
          (event) => _TimelineEntry(
            entry: BookingTimelineEntry(
              status: event.reason == null
                  ? event.status
                  : '${event.status} · ${event.reason}',
              createdAt: event.createdAt,
            ),
          ),
        ),
    ],
  );
}

String _taxRate(int basisPoints) {
  final whole = basisPoints ~/ 100;
  final remainder = basisPoints.abs() % 100;
  return remainder == 0
      ? '$whole%'
      : '$whole.${remainder.toString().padLeft(2, '0')}%';
}

String _shortDate(DateTime value) =>
    '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';

String _slotLabel(int startHour) {
  String hourLabel(int hour) {
    final normalized = hour % 12 == 0 ? 12 : hour % 12;
    return '$normalized ${hour >= 12 ? 'PM' : 'AM'}';
  }

  return '${hourLabel(startHour)} – ${hourLabel(startHour + 2)}';
}

class _AccountRequiredState extends StatelessWidget {
  const _AccountRequiredState({
    required this.icon,
    required this.title,
    required this.copy,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String copy;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 76,
            height: 76,
            decoration: const BoxDecoration(
              color: WhyxColors.blueSoft,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 36, color: WhyxColors.blue),
          ),
          const SizedBox(height: 18),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(
              context,
            ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          Text(
            copy,
            textAlign: TextAlign.center,
            style: const TextStyle(color: WhyxColors.textMuted, height: 1.5),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onAction,
              icon: const Icon(Icons.sms_outlined),
              label: Text(actionLabel!),
            ),
          ],
        ],
      ),
    ),
  );
}

class _RemoteErrorState extends StatelessWidget {
  const _RemoteErrorState({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(28),
      child: _Notice(
        message: message,
        tone: _NoticeTone.error,
        actionLabel: 'Try again',
        onAction: onRetry,
      ),
    ),
  );
}

String _readableStatus(String value) => value
    .toLowerCase()
    .split('_')
    .map(
      (word) =>
          word.isEmpty ? word : '${word[0].toUpperCase()}${word.substring(1)}',
    )
    .join(' ');

_StatusTone _statusToneFor(String value) {
  final normalized = value.toUpperCase();
  if (normalized.contains('CANCEL') ||
      normalized.contains('FAIL') ||
      normalized.contains('REJECT')) {
    return _StatusTone.danger;
  }
  if (normalized.contains('COMPLETE') ||
      normalized.contains('PAID') ||
      normalized.contains('ACCEPT') ||
      normalized.contains('CAPTURE')) {
    return _StatusTone.success;
  }
  if (normalized.contains('PENDING') ||
      normalized.contains('AWAIT') ||
      normalized.contains('NOT_ISSUED')) {
    return _StatusTone.warning;
  }
  return _StatusTone.blue;
}

String _shortDateTime(DateTime value) {
  final indiaTime = value.toUtc().add(const Duration(hours: 5, minutes: 30));
  final hour = indiaTime.hour % 12 == 0 ? 12 : indiaTime.hour % 12;
  final minute = indiaTime.minute.toString().padLeft(2, '0');
  final suffix = indiaTime.hour >= 12 ? 'PM' : 'AM';
  return '${indiaTime.day.toString().padLeft(2, '0')}/${indiaTime.month.toString().padLeft(2, '0')}/${indiaTime.year} · $hour:$minute $suffix IST';
}

String _rupees(int paise) {
  final absolute = paise.abs();
  final rupees = absolute ~/ 100;
  final remainder = (absolute % 100).toString().padLeft(2, '0');
  return '${paise < 0 ? '-' : ''}₹$rupees.$remainder';
}

int _asInt(Object? value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}
