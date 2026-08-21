part of '../../app/employee_app.dart';

extension _JobStatusPresentationIcon on JobStatus {
  IconData get waitingIcon => switch (this) {
    JobStatus.additionalWorkApprovalPending ||
    JobStatus.customerConfirmationPending => Icons.hourglass_top_rounded,
    JobStatus.completed => Icons.verified_rounded,
    JobStatus.cancelled => Icons.cancel_outlined,
    JobStatus.onHold => Icons.pause_circle_outline_rounded,
    _ => Icons.info_outline_rounded,
  };
}

class JobDetailScreen extends StatefulWidget {
  const JobDetailScreen({
    super.key,
    required this.job,
    this.preferences,
    this.authSession,
  });

  final FieldJob job;
  final SharedPreferences? preferences;
  final EmployeeAuthSession? authSession;

  @override
  State<JobDetailScreen> createState() => _JobDetailScreenState();
}

class _JobDetailScreenState extends State<JobDetailScreen> {
  late FieldJob _job = widget.job;
  late JobStatus _status = widget.job.status;
  late int _beforeEvidenceCount = widget.job.beforeEvidenceCount;
  late int _duringEvidenceCount = widget.job.duringEvidenceCount;
  late int _afterEvidenceCount = widget.job.afterEvidenceCount;
  late List<JobStatusEvent> _history = [...widget.job.statusHistory];
  final Map<String, String> _pendingEvidenceRegistrations = {};
  bool _transitioning = false;
  bool _refreshing = false;
  String? _uploadingPhotoType;
  String? _transitionError;
  String? _syncNotice;

  EmployeeAuthSession get _authSession =>
      widget.authSession ?? _defaultAuthSession;

  Future<void> _refresh() async {
    if (_refreshing) return;
    setState(() {
      _refreshing = true;
      _syncNotice = null;
    });
    try {
      final data = await _authSession.get('/bookings/${_job.id}');
      if (data is! Map<String, dynamic>) {
        throw const FormatException('Invalid work order detail');
      }
      final refreshed = FieldJob.fromJson(data);
      if (!mounted) return;
      setState(() {
        _job = refreshed;
        _status = refreshed.status;
        _beforeEvidenceCount = refreshed.beforeEvidenceCount;
        _duringEvidenceCount = refreshed.duringEvidenceCount;
        _afterEvidenceCount = refreshed.afterEvidenceCount;
        _history = [...refreshed.statusHistory];
      });
    } on SessionExpired catch (error) {
      if (!mounted) return;
      _showMessage(error.message);
      _returnToLogin();
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _syncNotice = error.message);
    } on FormatException {
      if (mounted) {
        setState(
          () => _syncNotice =
              'The latest work order response could not be validated. The previous verified snapshot remains visible.',
        );
      }
    } on Object {
      if (mounted) {
        setState(
          () => _syncNotice =
              'Could not refresh this work order. Pull down to try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  Future<void> _navigate() async {
    if (!_job.hasCoordinates) {
      _showMessage('Navigation coordinates are not available for this job.');
      return;
    }
    final destination = '${_job.latitude},${_job.longitude}';
    final google = Uri.parse('google.navigation:q=$destination&mode=d');
    final web = Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=$destination',
    );
    try {
      if (await canLaunchUrl(google).timeout(const Duration(seconds: 5))) {
        await launchUrl(google).timeout(const Duration(seconds: 5));
      } else {
        final opened = await launchUrl(
          web,
          mode: LaunchMode.externalApplication,
        ).timeout(const Duration(seconds: 5));
        if (!opened) _showMessage('Maps could not be opened on this device.');
      }
    } on Object {
      _showMessage('Maps could not be opened on this device.');
    }
  }

  Future<void> _callCustomer() async {
    if (_job.mobile.isEmpty) return;
    try {
      final opened = await launchUrl(
        Uri.parse('tel:${_job.mobile}'),
      ).timeout(const Duration(seconds: 5));
      if (!opened) _showMessage('Calling is unavailable on this device.');
    } on Object {
      _showMessage('Calling is unavailable on this device.');
    }
  }

  Future<void> _transition(JobStatus next) async {
    if (_transitioning) return;
    if (next == JobStatus.serviceStarted && _beforeEvidenceCount == 0) {
      _showMessage(
        'Capture and upload a before-work photo before starting service.',
      );
      return;
    }
    if (next == JobStatus.serviceCompletedByEmployee &&
        _afterEvidenceCount == 0) {
      _showMessage(
        'Capture and upload an after-work photo before completing service.',
      );
      return;
    }
    setState(() {
      _transitioning = true;
      _transitionError = null;
    });
    try {
      final path = next == JobStatus.acknowledged
          ? '/employees/me/jobs/${_job.id}/acknowledge'
          : '/employees/me/jobs/${_job.id}/status/${next.apiValue}';
      final data = await _authSession.post(path);
      if (data is! Map<String, dynamic> ||
          data['status']?.toString() != next.apiValue) {
        throw const ApiFailure(
          message: 'The server did not confirm the requested status change.',
          code: 'STATUS_CONFIRMATION_MISSING',
        );
      }
      final changedAt = DateTime.tryParse(data['updatedAt']?.toString() ?? '');
      if (!mounted) return;
      setState(() {
        final previous = _status;
        _status = next;
        _history = [
          ..._history,
          JobStatusEvent(
            fromStatus: previous,
            toStatus: next,
            createdAtUtc: (changedAt ?? DateTime.now()).toUtc(),
            actorType: 'SYSTEM_USER',
          ),
        ];
      });
      _showMessage('${next.label} confirmed by WhyX.');
    } on SessionExpired catch (error) {
      if (!mounted) return;
      setState(() => _transitionError = error.message);
      _showMessage(error.message);
      _returnToLogin();
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _transitionError = error.message);
      _showMessage(error.message);
    } on Object {
      if (!mounted) return;
      const message = 'The job status was not changed. Please retry.';
      setState(() => _transitionError = message);
      _showMessage(message);
    } finally {
      if (mounted) setState(() => _transitioning = false);
    }
  }

  Future<void> _captureEvidence({
    required String photoType,
    required String purpose,
  }) async {
    if (_uploadingPhotoType != null) return;
    XFile? file;
    try {
      file = await ImagePicker().pickImage(
        source: ImageSource.camera,
        imageQuality: 85,
        maxWidth: 2400,
      );
    } on Object {
      _showMessage(
        'The camera could not be opened. Check camera permission and try again.',
      );
      return;
    }
    if (file == null || !mounted) return;

    setState(() => _uploadingPhotoType = photoType);
    try {
      final upload = await _authSession.uploadMedia(
        filePath: file.path,
        purpose: purpose,
      );
      final storageKey = upload['storageKey']!.toString();
      _pendingEvidenceRegistrations[photoType] = storageKey;
      await _registerEvidence(photoType, storageKey);
    } on SessionExpired catch (error) {
      if (!mounted) return;
      _showMessage(error.message);
      _returnToLogin();
    } on ApiFailure catch (error) {
      if (mounted) _showMessage(error.message);
    } on Object {
      if (mounted) {
        _showMessage('The photo was not uploaded. Please try again.');
      }
    } finally {
      if (mounted) setState(() => _uploadingPhotoType = null);
    }
  }

  Future<void> _retryEvidenceRegistration(String photoType) async {
    final storageKey = _pendingEvidenceRegistrations[photoType];
    if (storageKey == null || _uploadingPhotoType != null) return;
    setState(() => _uploadingPhotoType = photoType);
    try {
      await _registerEvidence(photoType, storageKey);
    } on SessionExpired catch (error) {
      if (!mounted) return;
      _showMessage(error.message);
      _returnToLogin();
    } on ApiFailure catch (error) {
      if (mounted) _showMessage(error.message);
    } on Object {
      if (mounted) {
        _showMessage('The uploaded photo could not be registered. Retry.');
      }
    } finally {
      if (mounted) setState(() => _uploadingPhotoType = null);
    }
  }

  Future<void> _registerEvidence(String photoType, String storageKey) async {
    try {
      final data = await _authSession.post(
        '/employees/me/jobs/${_job.id}/photos',
        body: {'photoType': photoType, 'storageKey': storageKey},
      );
      if (data is! Map<String, dynamic> ||
          data['storageKey']?.toString() != storageKey ||
          data['photoType']?.toString() != photoType) {
        throw const ApiFailure(
          message: 'The server did not confirm evidence registration.',
          code: 'EVIDENCE_CONFIRMATION_MISSING',
        );
      }
      if (!mounted) return;
      setState(() {
        _pendingEvidenceRegistrations.remove(photoType);
        switch (photoType) {
          case 'BEFORE':
            _beforeEvidenceCount += 1;
          case 'DURING':
            _duringEvidenceCount += 1;
          case 'AFTER':
            _afterEvidenceCount += 1;
        }
      });
      _showMessage('Photo uploaded and registered as job evidence.');
    } on Object {
      if (mounted) {
        setState(() => _pendingEvidenceRegistrations[photoType] = storageKey);
      }
      rethrow;
    }
  }

  void _showMessage(String message) {
    if (!mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  void _returnToLogin() {
    final preferences = widget.preferences;
    if (!mounted || preferences == null) return;
    _replaceWithLogin(
      context,
      preferences: preferences,
      authSession: _authSession,
    );
  }

  Future<void> _proposeAdditionalWork() async {
    if (_status != JobStatus.workInProgress) return;
    final result = await showModalBottomSheet<_AdditionalWorkResult>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => AdditionalWorkSheet(
        jobId: _job.id,
        reference: _job.reference,
        authSession: _authSession,
      ),
    );
    if (!mounted) return;
    if (result == _AdditionalWorkResult.sessionExpired) {
      _returnToLogin();
      return;
    }
    if (result != _AdditionalWorkResult.created) return;
    setState(() {
      final previous = _status;
      _status = JobStatus.additionalWorkApprovalPending;
      _history = [
        ..._history,
        JobStatusEvent(
          fromStatus: previous,
          toStatus: JobStatus.additionalWorkApprovalPending,
          createdAtUtc: DateTime.now().toUtc(),
          actorType: 'SYSTEM_USER',
          reason: 'Additional work approval requested',
        ),
      ];
    });
    _showMessage(
      'Proposal sent for customer approval. It is not chargeable until approved.',
    );
  }

  @override
  Widget build(BuildContext context) {
    final canCaptureDuring = switch (_status) {
      JobStatus.serviceStarted ||
      JobStatus.workInProgress ||
      JobStatus.additionalWorkApprovalPending => true,
      _ => false,
    };
    final canCaptureAfter = switch (_status) {
      JobStatus.workInProgress ||
      JobStatus.additionalWorkApprovalPending ||
      JobStatus.serviceCompletedByEmployee ||
      JobStatus.customerConfirmationPending => true,
      _ => false,
    };

    return Scaffold(
      appBar: AppBar(
        title: const Text('Work order'),
        actions: [
          IconButton(
            onPressed: _refreshing ? null : _refresh,
            icon: _refreshing
                ? const SizedBox.square(
                    dimension: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh work order',
          ),
          const SizedBox(width: 6),
        ],
      ),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          color: WhyxColors.surface,
          border: Border(top: BorderSide(color: WhyxColors.border)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            child: _PrimaryJobAction(
              status: _status,
              transitioning: _transitioning,
              hasBeforeEvidence: _beforeEvidenceCount > 0,
              hasAfterEvidence: _afterEvidenceCount > 0,
              onTransition: _transition,
            ),
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        color: WhyxColors.blue,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 4, 18, 30),
          children: [
            _JobHero(
              job: _job,
              status: _status,
              onNavigate: _job.hasCoordinates ? _navigate : null,
              onCall: _job.mobile.isEmpty ? null : _callCustomer,
            ),
            if (_syncNotice != null) ...[
              const SizedBox(height: 12),
              _InlineNotice(
                message: _syncNotice!,
                icon: Icons.sync_problem_outlined,
              ),
            ],
            const SizedBox(height: 16),
            _SectionCard(
              title: 'Customer & location',
              icon: Icons.person_pin_circle_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _job.customer,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _job.address,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: WhyxColors.textMuted,
                    ),
                  ),
                  if (_job.mobile.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    _IconText(
                      icon: Icons.phone_outlined,
                      text: '+91 ${_job.mobile}',
                    ),
                  ],
                ],
              ),
            ),
            _SectionCard(
              title: 'Service evidence',
              icon: Icons.photo_camera_back_outlined,
              subtitle:
                  'Each photo counts only after secure upload and job registration both succeed.',
              child: Column(
                children: [
                  _PhotoEvidence(
                    title: 'Before work',
                    description: 'Required before service can start.',
                    registeredCount: _beforeEvidenceCount,
                    uploading: _uploadingPhotoType == 'BEFORE',
                    hasPendingRegistration: _pendingEvidenceRegistrations
                        .containsKey('BEFORE'),
                    enabled: !_status.isTerminal,
                    onAdd: () => _captureEvidence(
                      photoType: 'BEFORE',
                      purpose: 'SERVICE_BEFORE',
                    ),
                    onRetryRegistration: () =>
                        _retryEvidenceRegistration('BEFORE'),
                  ),
                  const SizedBox(height: 10),
                  _PhotoEvidence(
                    title: 'During work',
                    description:
                        'Optional progress proof while work is active.',
                    registeredCount: _duringEvidenceCount,
                    uploading: _uploadingPhotoType == 'DURING',
                    hasPendingRegistration: _pendingEvidenceRegistrations
                        .containsKey('DURING'),
                    enabled: canCaptureDuring,
                    disabledMessage: 'Available after service starts.',
                    onAdd: () => _captureEvidence(
                      photoType: 'DURING',
                      purpose: 'SERVICE_DURING',
                    ),
                    onRetryRegistration: () =>
                        _retryEvidenceRegistration('DURING'),
                  ),
                  const SizedBox(height: 10),
                  _PhotoEvidence(
                    title: 'After work',
                    description: 'Required before service can be completed.',
                    registeredCount: _afterEvidenceCount,
                    uploading: _uploadingPhotoType == 'AFTER',
                    hasPendingRegistration: _pendingEvidenceRegistrations
                        .containsKey('AFTER'),
                    enabled: canCaptureAfter,
                    disabledMessage: 'Available while work is in progress.',
                    onAdd: () => _captureEvidence(
                      photoType: 'AFTER',
                      purpose: 'SERVICE_AFTER',
                    ),
                    onRetryRegistration: () =>
                        _retryEvidenceRegistration('AFTER'),
                  ),
                ],
              ),
            ),
            _SectionCard(
              title: 'Work & approvals',
              icon: Icons.handyman_outlined,
              child: Column(
                children: [
                  _ActionRow(
                    icon: Icons.add_task_rounded,
                    title: 'Propose additional work',
                    subtitle: _status == JobStatus.workInProgress
                        ? 'Send labour and materials for customer approval.'
                        : _status == JobStatus.additionalWorkApprovalPending
                        ? 'Waiting for the customer decision.'
                        : 'Available only while work is in progress.',
                    enabled: _status == JobStatus.workInProgress,
                    trailing: _status == JobStatus.additionalWorkApprovalPending
                        ? const _MiniBadge(label: 'PENDING')
                        : null,
                    onTap: _proposeAdditionalWork,
                  ),
                  const Divider(height: 24),
                  const _ActionRow(
                    icon: Icons.notes_outlined,
                    title: 'Job notes',
                    subtitle:
                        'Managed by operations until the field-notes API is available.',
                    enabled: false,
                    trailing: Icon(Icons.lock_outline_rounded, size: 20),
                  ),
                ],
              ),
            ),
            _SectionCard(
              title: 'Commercial snapshot',
              icon: Icons.receipt_long_outlined,
              subtitle: 'Read-only values captured on this booking.',
              child: Column(
                children: [
                  _KeyValueRow(
                    label: 'Approved service total',
                    value: formatPaise(_job.grandTotalPaise),
                  ),
                  const SizedBox(height: 10),
                  _KeyValueRow(
                    label: 'Amount received',
                    value: formatPaise(_job.amountPaidPaise),
                  ),
                  const Divider(height: 24),
                  _KeyValueRow(
                    label: 'Outstanding',
                    value: formatPaise(_job.outstandingPaise),
                    valueColor: _job.outstandingPaise > 0
                        ? WhyxColors.warning
                        : WhyxColors.success,
                  ),
                ],
              ),
            ),
            _SectionCard(
              title: 'Status history',
              icon: Icons.history_rounded,
              subtitle: 'Server-recorded lifecycle events in India time.',
              child: _StatusHistory(history: _history, currentStatus: _status),
            ),
            if (_transitionError != null) ...[
              const SizedBox(height: 2),
              _ErrorNotice(message: _transitionError!),
            ],
          ],
        ),
      ),
    );
  }
}

enum _AdditionalWorkResult { created, sessionExpired }

class AdditionalWorkSheet extends StatefulWidget {
  const AdditionalWorkSheet({
    super.key,
    required this.jobId,
    required this.reference,
    required this.authSession,
  });

  final String jobId;
  final String reference;
  final EmployeeAuthSession authSession;

  @override
  State<AdditionalWorkSheet> createState() => _AdditionalWorkSheetState();
}

class _AdditionalWorkSheetState extends State<AdditionalWorkSheet> {
  final _form = GlobalKey<FormState>();
  final _description = TextEditingController();
  final _labour = TextEditingController();
  final _material = TextEditingController();
  bool _busy = false;
  String? _error;

  int get _labourPaise => rupeesToPaise(_labour.text.trim()) ?? 0;
  int get _materialPaise => rupeesToPaise(_material.text.trim()) ?? 0;
  int get _subtotalPaise => _labourPaise + _materialPaise;
  int get _estimatedTaxPaise => ((_subtotalPaise * 1800) + 5000) ~/ 10000;
  int get _estimatedTotalPaise => _subtotalPaise + _estimatedTaxPaise;

  @override
  void initState() {
    super.initState();
    _labour.addListener(_updateEstimate);
    _material.addListener(_updateEstimate);
  }

  void _updateEstimate() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _labour.removeListener(_updateEstimate);
    _material.removeListener(_updateEstimate);
    _description.dispose();
    _labour.dispose();
    _material.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    if (_subtotalPaise == 0) {
      setState(() => _error = 'Add a labour or material amount above ₹0.');
      return;
    }

    final description = _description.text.trim();
    final items = <Map<String, dynamic>>[
      if (_labourPaise > 0)
        {
          'description': '$description — Labour',
          'quantity': 1,
          'unitPricePaise': _labourPaise,
          'taxRateBps': 1800,
        },
      if (_materialPaise > 0)
        {
          'description': '$description — Material',
          'quantity': 1,
          'unitPricePaise': _materialPaise,
          'taxRateBps': 1800,
        },
    ];

    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final data = await widget.authSession.post(
        '/employees/me/jobs/${widget.jobId}/additional-work',
        body: {'description': description, 'items': items},
      );
      if (data is! Map<String, dynamic> ||
          data['id']?.toString().isEmpty != false ||
          data['status']?.toString() != 'PROPOSED') {
        throw const ApiFailure(
          message: 'The server did not confirm the additional-work proposal.',
          code: 'PROPOSAL_CONFIRMATION_MISSING',
        );
      }
      if (!mounted) return;
      Navigator.pop(context, _AdditionalWorkResult.created);
    } on SessionExpired {
      if (mounted) {
        Navigator.pop(context, _AdditionalWorkResult.sessionExpired);
      }
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _error = error.message);
    } on Object {
      if (mounted) {
        setState(
          () => _error = 'The proposal was not submitted. Please try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        4,
        20,
        MediaQuery.viewInsetsOf(context).bottom + 20,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: _form,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const _Eyebrow('CUSTOMER APPROVAL'),
              const SizedBox(height: 10),
              Text(
                'Propose additional work',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                widget.reference,
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 10),
              Text(
                'The proposal is not chargeable until the customer approves it.',
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
              ),
              const SizedBox(height: 20),
              TextFormField(
                controller: _description,
                enabled: !_busy,
                minLines: 2,
                maxLines: 4,
                textCapitalization: TextCapitalization.sentences,
                decoration: const InputDecoration(
                  labelText: 'Work needed',
                  hintText: 'Describe the reason and scope clearly',
                  alignLabelWithHint: true,
                  prefixIcon: Padding(
                    padding: EdgeInsets.only(bottom: 44),
                    child: Icon(Icons.edit_note_rounded),
                  ),
                ),
                validator: (value) => value == null || value.trim().length < 8
                    ? 'Describe the work in at least 8 characters.'
                    : null,
              ),
              const SizedBox(height: 12),
              LayoutBuilder(
                builder: (context, constraints) {
                  final stacked = constraints.maxWidth < 360;
                  final labour = TextFormField(
                    controller: _labour,
                    enabled: !_busy,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    inputFormatters: [
                      FilteringTextInputFormatter.allow(RegExp(r'[0-9.]')),
                    ],
                    decoration: const InputDecoration(
                      labelText: 'Labour before tax',
                      prefixText: '₹ ',
                    ),
                    validator: _amountValidator,
                  );
                  final material = TextFormField(
                    controller: _material,
                    enabled: !_busy,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    inputFormatters: [
                      FilteringTextInputFormatter.allow(RegExp(r'[0-9.]')),
                    ],
                    decoration: const InputDecoration(
                      labelText: 'Materials before tax',
                      prefixText: '₹ ',
                    ),
                    validator: _amountValidator,
                  );
                  if (stacked) {
                    return Column(
                      children: [labour, const SizedBox(height: 12), material],
                    );
                  }
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(child: labour),
                      const SizedBox(width: 10),
                      Expanded(child: material),
                    ],
                  );
                },
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(15),
                decoration: BoxDecoration(
                  color: WhyxColors.blueSoft,
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                ),
                child: Column(
                  children: [
                    _KeyValueRow(
                      label: 'Subtotal',
                      value: formatPaise(_subtotalPaise),
                    ),
                    const SizedBox(height: 7),
                    _KeyValueRow(
                      label: 'GST estimate · 18%',
                      value: formatPaise(_estimatedTaxPaise),
                    ),
                    const Divider(height: 20),
                    _KeyValueRow(
                      label: 'Customer approval total',
                      value: formatPaise(_estimatedTotalPaise),
                      valueColor: WhyxColors.blue,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 9),
              Text(
                'Authoritative amounts are sent as integer paise. The API recalculates GST at 1,800 basis points.',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                _ErrorNotice(message: _error!),
              ],
              const SizedBox(height: 18),
              _LoadingFilledButton(
                loading: _busy,
                onPressed: _submit,
                icon: Icons.send_rounded,
                label: 'Request customer approval',
                loadingLabel: 'Sending proposal…',
              ),
            ],
          ),
        ),
      ),
    );
  }

  String? _amountValidator(String? value) {
    final normalized = value?.trim() ?? '';
    if (normalized.isEmpty) return null;
    return rupeesToPaise(normalized) == null
        ? 'Use rupees, up to 2 decimals.'
        : null;
  }
}

class _PrimaryJobAction extends StatelessWidget {
  const _PrimaryJobAction({
    required this.status,
    required this.transitioning,
    required this.hasBeforeEvidence,
    required this.hasAfterEvidence,
    required this.onTransition,
  });

  final JobStatus status;
  final bool transitioning;
  final bool hasBeforeEvidence;
  final bool hasAfterEvidence;
  final ValueChanged<JobStatus> onTransition;

  @override
  Widget build(BuildContext context) {
    final action = switch (status) {
      JobStatus.assigned => (
        next: JobStatus.acknowledged,
        label: 'Accept assignment',
        icon: Icons.task_alt_rounded,
      ),
      JobStatus.acknowledged => (
        next: JobStatus.visitScheduled,
        label: 'Confirm visit schedule',
        icon: Icons.event_available_outlined,
      ),
      JobStatus.visitScheduled => (
        next: JobStatus.enRoute,
        label: 'Start navigation',
        icon: Icons.navigation_rounded,
      ),
      JobStatus.enRoute => (
        next: JobStatus.arrived,
        label: 'Mark arrived',
        icon: Icons.location_on_rounded,
      ),
      JobStatus.arrived => (
        next: JobStatus.serviceStarted,
        label: 'Start service',
        icon: Icons.play_arrow_rounded,
      ),
      JobStatus.serviceStarted => (
        next: JobStatus.workInProgress,
        label: 'Begin work',
        icon: Icons.handyman_rounded,
      ),
      JobStatus.workInProgress => (
        next: JobStatus.serviceCompletedByEmployee,
        label: 'Mark service complete',
        icon: Icons.done_all_rounded,
      ),
      JobStatus.serviceCompletedByEmployee => (
        next: JobStatus.customerConfirmationPending,
        label: 'Request customer sign-off',
        icon: Icons.fact_check_outlined,
      ),
      _ => null,
    };

    if (action == null) {
      return Semantics(
        liveRegion: true,
        child: Container(
          constraints: const BoxConstraints(minHeight: 54),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
          decoration: BoxDecoration(
            color: _statusColor(status).withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            border: Border.all(
              color: _statusColor(status).withValues(alpha: 0.24),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(status.waitingIcon, color: _statusColor(status)),
              const SizedBox(width: 10),
              Flexible(
                child: Text(
                  status.waitingLabel,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: _statusColor(status),
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final missingBefore =
        action.next == JobStatus.serviceStarted && !hasBeforeEvidence;
    final missingAfter =
        action.next == JobStatus.serviceCompletedByEmployee &&
        !hasAfterEvidence;
    final evidenceMessage = missingBefore
        ? 'Add a server-registered before photo to unlock this step.'
        : missingAfter
        ? 'Add a server-registered after photo to unlock completion.'
        : null;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _LoadingFilledButton(
          loading: transitioning,
          onPressed: evidenceMessage == null
              ? () => onTransition(action.next)
              : null,
          icon: action.icon,
          label: action.label,
          loadingLabel: 'Updating work order…',
        ),
        if (evidenceMessage != null) ...[
          const SizedBox(height: 7),
          Semantics(
            label: 'Action locked. $evidenceMessage',
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(
                  Icons.lock_outline_rounded,
                  size: 15,
                  color: WhyxColors.textMuted,
                ),
                const SizedBox(width: 5),
                Flexible(
                  child: Text(
                    evidenceMessage,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _PhotoEvidence extends StatelessWidget {
  const _PhotoEvidence({
    required this.title,
    required this.description,
    required this.registeredCount,
    required this.uploading,
    required this.hasPendingRegistration,
    required this.enabled,
    required this.onAdd,
    required this.onRetryRegistration,
    this.disabledMessage,
  });

  final String title;
  final String description;
  final int registeredCount;
  final bool uploading;
  final bool hasPendingRegistration;
  final bool enabled;
  final String? disabledMessage;
  final VoidCallback onAdd;
  final VoidCallback onRetryRegistration;

  @override
  Widget build(BuildContext context) {
    final registered = registeredCount > 0;
    final actionable = enabled || hasPendingRegistration;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: registered
            ? WhyxColors.success.withValues(alpha: 0.06)
            : WhyxColors.canvas,
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        border: Border.all(
          color: registered
              ? WhyxColors.success.withValues(alpha: 0.28)
              : WhyxColors.border,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: registered
                      ? WhyxColors.success.withValues(alpha: 0.12)
                      : WhyxColors.orangeSoft,
                  borderRadius: BorderRadius.circular(WhyxRadii.small),
                ),
                child: Icon(
                  registered
                      ? Icons.verified_rounded
                      : Icons.add_a_photo_outlined,
                  color: registered ? WhyxColors.success : WhyxColors.warning,
                  size: 21,
                ),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            title,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w800),
                          ),
                        ),
                        _MiniBadge(
                          label: registered ? '$registeredCount SAVED' : 'NONE',
                          color: registered
                              ? WhyxColors.success
                              : WhyxColors.warning,
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      hasPendingRegistration
                          ? 'Secure upload finished, but job registration needs a retry.'
                          : !enabled && !registered
                          ? (disabledMessage ?? description)
                          : description,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: hasPendingRegistration
                            ? WhyxColors.warning
                            : WhyxColors.textMuted,
                        fontWeight: hasPendingRegistration
                            ? FontWeight.w700
                            : FontWeight.w400,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: uploading || !actionable
                ? null
                : hasPendingRegistration
                ? onRetryRegistration
                : onAdd,
            icon: uploading
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : Icon(
                    hasPendingRegistration
                        ? Icons.sync_rounded
                        : Icons.photo_camera_outlined,
                  ),
            label: Text(
              uploading
                  ? 'Uploading securely…'
                  : hasPendingRegistration
                  ? 'Retry job registration'
                  : registered
                  ? 'Add another photo'
                  : 'Capture photo',
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusHistory extends StatelessWidget {
  const _StatusHistory({required this.history, required this.currentStatus});

  final List<JobStatusEvent> history;
  final JobStatus currentStatus;

  @override
  Widget build(BuildContext context) {
    if (history.isEmpty) {
      return _InlineNotice(
        message:
            'Current server status: ${currentStatus.label}. Historic events are not available in this booking snapshot.',
        icon: Icons.history_toggle_off_outlined,
      );
    }
    final events = history.reversed.toList(growable: false);
    return Column(
      children: List.generate(events.length, (index) {
        final event = events[index];
        final isLatest = index == 0;
        final color = _statusColor(event.toStatus);
        return Semantics(
          label:
              '${event.toStatus.label}, ${formatIndiaDateTime(event.createdAtUtc)}${event.reason == null ? '' : ', ${event.reason}'}',
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                children: [
                  Container(
                    width: 25,
                    height: 25,
                    decoration: BoxDecoration(
                      color: isLatest ? color : color.withValues(alpha: 0.11),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      isLatest ? Icons.check_rounded : Icons.circle,
                      size: isLatest ? 16 : 7,
                      color: isLatest ? Colors.white : color,
                    ),
                  ),
                  if (index < events.length - 1)
                    Container(
                      width: 2,
                      height: event.reason == null ? 43 : 58,
                      color: WhyxColors.border,
                    ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(top: 1),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        event.toStatus.label,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          fontWeight: isLatest
                              ? FontWeight.w800
                              : FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        formatIndiaDateTime(event.createdAtUtc),
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      if (event.reason != null) ...[
                        const SizedBox(height: 3),
                        Text(
                          event.reason!,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: WhyxColors.text),
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      }),
    );
  }
}
