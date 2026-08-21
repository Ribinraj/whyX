part of '../../app/customer_app.dart';

class LiveQuotesScreen extends StatefulWidget {
  const LiveQuotesScreen({super.key, required this.session, this.api});

  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<LiveQuotesScreen> createState() => _LiveQuotesScreenState();
}

class _LiveQuotesScreenState extends State<LiveQuotesScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  bool _reloadRequested = false;
  late bool _wasAuthenticated;
  late int _observedRevision;
  String? _error;
  List<LiveQuoteSummary> _quotes = const [];

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _wasAuthenticated = widget.session.isAuthenticated;
    _observedRevision = widget.session.quotesRevision;
    widget.session.addListener(_sessionChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    widget.session.removeListener(_sessionChanged);
    super.dispose();
  }

  void _sessionChanged() {
    if (!mounted) return;
    final authenticated = widget.session.isAuthenticated;
    final revision = widget.session.quotesRevision;
    final shouldReload =
        authenticated && (!_wasAuthenticated || revision != _observedRevision);
    _wasAuthenticated = authenticated;
    _observedRevision = revision;
    if (!authenticated) {
      _reloadRequested = false;
      setState(() {
        _quotes = const [];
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
      final raw = await _api.get('/quotes', authenticated: true);
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_RESPONSE',
          message: 'WhyX returned an unexpected quote list.',
        );
      }
      if (!mounted || !widget.session.isAuthenticated) return;
      setState(() {
        _quotes = raw
            .whereType<Map<String, dynamic>>()
            .map(LiveQuoteSummary.fromApi)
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
      title: 'Sign in to view your quotes',
      description:
          'Your repair details, quotation status and related booking references are protected with a secure mobile OTP.',
      completionLabel: 'Verify and view quotes',
      initialMobile: widget.session.mobile,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your quote requests'),
        actions: [
          IconButton(
            onPressed: _loading || !widget.session.isAuthenticated
                ? null
                : _load,
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh live quotes',
          ),
        ],
      ),
      body: !widget.session.isAuthenticated
          ? _AccountRequiredState(
              icon: Icons.request_quote_outlined,
              title: 'Sign in to see quotes',
              copy:
                  'Follow custom requests and quotations from your secure WhyX account.',
              actionLabel: 'Sign in with OTP',
              onAction: _signIn,
            )
          : _loading && _quotes.isEmpty
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(message: 'Loading your quote requests…'),
              ),
            )
          : _error != null && _quotes.isEmpty
          ? _RemoteErrorState(message: _error!, onRetry: _load)
          : _quotes.isEmpty
          ? const _AccountRequiredState(
              icon: Icons.request_quote_outlined,
              title: 'No live quote requests yet',
              copy:
                  'API-confirmed custom repair requests and their quotations will appear here.',
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                itemCount: _quotes.length + (_error == null ? 0 : 1),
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
                  final quote = _quotes[index - (_error == null ? 0 : 1)];
                  return _QuoteCard(
                    quote: quote,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => QuoteDetailScreen(
                          summary: quote,
                          session: widget.session,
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

class LiveBooking {
  const LiveBooking({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    required this.scheduledStart,
    required this.grandTotalPaise,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final DateTime? scheduledStart;
  final int grandTotalPaise;

  factory LiveBooking.fromApi(Map<String, dynamic> raw) {
    final items = raw['items'] is List<dynamic>
        ? raw['items'] as List<dynamic>
        : const <dynamic>[];
    final firstItem = items.whereType<Map<String, dynamic>>().firstOrNull;
    return LiveBooking(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      status: raw['status']?.toString() ?? 'CREATED',
      serviceName: firstItem?['serviceName']?.toString() ?? 'Home service',
      scheduledStart: DateTime.tryParse(
        raw['scheduledStart']?.toString() ?? '',
      )?.toLocal(),
      grandTotalPaise: _asInt(raw['grandTotalPaise']),
    );
  }
}

class BookingTimelineEntry {
  const BookingTimelineEntry({required this.status, required this.createdAt});

  final String status;
  final DateTime? createdAt;

  factory BookingTimelineEntry.fromApi(Map<String, dynamic> raw) =>
      BookingTimelineEntry(
        status: raw['toStatus']?.toString() ?? 'UPDATED',
        createdAt: DateTime.tryParse(
          raw['createdAt']?.toString() ?? '',
        )?.toLocal(),
      );
}

class LiveQuoteSummary {
  const LiveQuoteSummary({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    this.quotationStatus,
    this.bookingReference,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final String? quotationStatus;
  final String? bookingReference;

  factory LiveQuoteSummary.fromApi(Map<String, dynamic> raw) {
    final service = raw['service'] is Map<String, dynamic>
        ? raw['service'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final quotations = raw['quotations'] is List<dynamic>
        ? raw['quotations'] as List<dynamic>
        : const <dynamic>[];
    final booking = raw['serviceRequests'] is List<dynamic>
        ? (raw['serviceRequests'] as List<dynamic>)
              .whereType<Map<String, dynamic>>()
              .firstOrNull
        : null;
    return LiveQuoteSummary(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX quote',
      status: raw['status']?.toString() ?? 'SUBMITTED',
      serviceName: service['name']?.toString() ?? 'Custom service',
      quotationStatus: quotations
          .whereType<Map<String, dynamic>>()
          .firstOrNull?['status']
          ?.toString(),
      bookingReference: booking?['reference']?.toString(),
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({required this.booking, this.onTap});

  final LiveBooking booking;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: onTap != null,
    label:
        '${booking.serviceName}, ${booking.reference}, ${_readableStatus(booking.status)}, ${_rupees(booking.grandTotalPaise)}',
    excludeSemantics: true,
    child: Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(
                      Icons.home_repair_service_outlined,
                      color: WhyxColors.blue,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          booking.serviceName,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          booking.reference,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (onTap != null)
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: WhyxColors.textMuted,
                    ),
                ],
              ),
              const SizedBox(height: 14),
              _StatusPill(
                icon: Icons.timelapse_outlined,
                label: _readableStatus(booking.status).toUpperCase(),
                tone: _statusToneFor(booking.status),
              ),
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 12),
              if (booking.scheduledStart != null) ...[
                Row(
                  children: [
                    const Icon(
                      Icons.calendar_today_outlined,
                      size: 18,
                      color: WhyxColors.textMuted,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _shortDateTime(booking.scheduledStart!),
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
              ],
              Row(
                children: [
                  const Icon(
                    Icons.receipt_long_outlined,
                    size: 18,
                    color: WhyxColors.textMuted,
                  ),
                  const SizedBox(width: 8),
                  const Expanded(
                    child: Text(
                      'Confirmed total',
                      style: TextStyle(color: WhyxColors.textMuted),
                    ),
                  ),
                  Text(
                    _rupees(booking.grandTotalPaise),
                    style: const TextStyle(
                      color: WhyxColors.navy,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _QuoteCard extends StatelessWidget {
  const _QuoteCard({required this.quote, required this.onTap});

  final LiveQuoteSummary quote;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final quotationLabel = quote.quotationStatus == null
        ? 'Not issued yet'
        : _readableStatus(quote.quotationStatus!);
    return Semantics(
      button: true,
      label:
          '${quote.serviceName}, ${quote.reference}, request ${_readableStatus(quote.status)}, quotation $quotationLabel',
      excludeSemantics: true,
      child: Card(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: WhyxColors.orangeSoft,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(
                        Icons.request_quote_outlined,
                        color: WhyxColors.orange,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            quote.serviceName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 3),
                          Text(
                            quote.reference,
                            style: const TextStyle(
                              color: WhyxColors.textMuted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: WhyxColors.textMuted,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _StatusPill(
                      icon: Icons.description_outlined,
                      label: _readableStatus(quote.status).toUpperCase(),
                      tone: _statusToneFor(quote.status),
                    ),
                    _StatusPill(
                      icon: Icons.price_check_outlined,
                      label: quotationLabel.toUpperCase(),
                      tone: quote.quotationStatus == null
                          ? _StatusTone.warning
                          : _statusToneFor(quote.quotationStatus!),
                    ),
                  ],
                ),
                if (quote.bookingReference != null) ...[
                  const SizedBox(height: 14),
                  const Divider(),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Icon(
                        Icons.event_available_outlined,
                        size: 18,
                        color: WhyxColors.success,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Booking ${quote.bookingReference}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TimelineEntry extends StatelessWidget {
  const _TimelineEntry({required this.entry});

  final BookingTimelineEntry entry;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 14),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(Icons.check_circle, color: WhyxColors.blue, size: 20),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _readableStatus(entry.status),
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              if (entry.createdAt != null)
                Text(
                  _shortDateTime(entry.createdAt!),
                  style: const TextStyle(color: WhyxColors.textMuted),
                ),
            ],
          ),
        ),
      ],
    ),
  );
}
