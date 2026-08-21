part of '../../app/customer_app.dart';

class CheckoutIdempotencyScope {
  CheckoutIdempotencyScope({int Function()? nowMicros})
    : _nowMicros = nowMicros ?? (() => DateTime.now().microsecondsSinceEpoch);

  final int Function() _nowMicros;
  String? _signature;
  String? _key;

  String keyFor({required String subject, required String signature}) {
    if (_key == null || _signature != signature) {
      _signature = signature;
      final safeSubject = subject.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '-');
      final candidate = 'mobile:$safeSubject:${_nowMicros()}';
      _key = candidate.length <= 100 ? candidate : candidate.substring(0, 100);
    }
    return _key!;
  }

  void complete() {
    _signature = null;
    _key = null;
  }
}

class NativeBookingSheet extends StatefulWidget {
  const NativeBookingSheet({
    super.key,
    required this.category,
    required this.location,
    required this.session,
    this.api,
    this.initialServices,
    this.initialServiceId,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final CustomerSession session;
  final WhyxApi? api;
  final List<FixedServiceOption>? initialServices;
  final String? initialServiceId;

  @override
  State<NativeBookingSheet> createState() => _NativeBookingSheetState();
}

class _NativeBookingSheetState extends State<NativeBookingSheet> {
  final _formKey = GlobalKey<FormState>();
  final _recipientName = TextEditingController();
  final _mobile = TextEditingController();
  final _houseBuilding = TextEditingController();
  final _street = TextEditingController();
  final _landmark = TextEditingController();
  final _locality = TextEditingController();
  final _instructions = TextEditingController();
  late final WhyxApi _api;
  bool _loading = true;
  bool _submitting = false;
  String? _error;
  List<FixedServiceOption> _services = const [];
  FixedServiceOption? _service;
  String? _variantId;
  Set<String> _addonIds = const {};
  DateTime _date = DateTime.now().add(const Duration(days: 1));
  int _slotHour = 10;
  int _quantity = 1;
  String? _savedAddressId;
  String? _savedAddressLabel;
  final _checkoutAttempt = CheckoutIdempotencyScope();

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _mobile.text = widget.session.mobile ?? '';
    final initial = widget.initialServices;
    if (initial != null) {
      _applyServices(initial);
      _loading = false;
    } else {
      _loadServices();
    }
  }

  @override
  void dispose() {
    _recipientName.dispose();
    _mobile.dispose();
    _houseBuilding.dispose();
    _street.dispose();
    _landmark.dispose();
    _locality.dispose();
    _instructions.dispose();
    super.dispose();
  }

  Future<void> _loadServices() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/services',
        query: {
          'pincode': widget.location.pincode,
          'categorySlug': widget.category.slug,
          'page': '1',
          'pageSize': '50',
        },
      );
      final services = _parseCatalogueServices(raw)
          .where((service) => service.pricingType == 'FIXED')
          .toList(growable: false);
      if (services.isEmpty) {
        throw const ApiFailure(
          code: 'NO_FIXED_SERVICES',
          message:
              'No fixed-price service is enabled for this category and pincode.',
        );
      }
      if (!mounted) return;
      setState(() => _applyServices(services));
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _applyServices(List<FixedServiceOption> rawServices) {
    final services = rawServices
        .where((service) => service.pricingType == 'FIXED')
        .toList(growable: false);
    _services = services;
    if (services.isEmpty) {
      _service = null;
      _variantId = null;
      _addonIds = <String>{};
      _error =
          'No fixed-price service is enabled for this category and pincode.';
      return;
    }
    final requestedId = widget.initialServiceId;
    final selected = requestedId == null
        ? services.first
        : services.where((service) => service.id == requestedId).firstOrNull ??
              services.first;
    _service = selected;
    _variantId = selected.variants.firstOrNull?.id;
    _addonIds = <String>{};
  }

  void _selectService(FixedServiceOption service) {
    setState(() {
      _service = service;
      _variantId = service.variants.firstOrNull?.id;
      _addonIds = <String>{};
    });
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime.now().add(const Duration(days: 1)),
      lastDate: DateTime.now().add(const Duration(days: 60)),
    );
    if (picked != null && mounted) setState(() => _date = picked);
  }

  Future<void> _chooseSavedAddress() async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (pickerContext) => SavedAddressesScreen(
          session: widget.session,
          api: _api,
          onSelect: (address) {
            if (!_applySavedAddress(address)) return;
            Navigator.of(pickerContext).pop();
          },
        ),
      ),
    );
  }

  bool _applySavedAddress(SavedAddress address) {
    if (address.pincode != widget.location.pincode) {
      setState(() {
        _error =
            '${address.label} is in ${address.pincode}. Choose an address in ${widget.location.pincode} for this service.';
      });
      return false;
    }
    setState(() {
      _savedAddressId = address.id;
      _savedAddressLabel = address.label;
      _recipientName.text = address.recipientName;
      _mobile.text = address.mobile;
      _houseBuilding.text = address.houseBuilding;
      _street.text = address.street ?? '';
      _landmark.text = address.landmark ?? '';
      _locality.text = address.locality;
      _error = null;
    });
    return true;
  }

  void _addressChanged(String _) {
    if (_savedAddressId == null) return;
    setState(() {
      _savedAddressId = null;
      _savedAddressLabel = null;
    });
  }

  Future<Map<String, dynamic>> _createBookingAddress() async {
    final raw = await _api.post(
      '/customers/me/addresses',
      authenticated: true,
      body: {
        'label': 'Service address',
        'recipientName': _recipientName.text.trim(),
        'mobile': _mobile.text.trim(),
        'houseBuilding': _houseBuilding.text.trim(),
        if (_street.text.trim().isNotEmpty) 'street': _street.text.trim(),
        if (_landmark.text.trim().isNotEmpty) 'landmark': _landmark.text.trim(),
        'locality': _locality.text.trim(),
        'city': widget.location.city.isEmpty ? 'Mysuru' : widget.location.city,
        'state': 'Karnataka',
        'pincode': widget.location.pincode,
        if (widget.location.latitude != null)
          'latitude': widget.location.latitude,
        if (widget.location.longitude != null)
          'longitude': widget.location.longitude,
      },
    );
    if (raw is! Map<String, dynamic> ||
        raw['id']?.toString().isEmpty != false) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX did not confirm the service address.',
      );
    }
    return raw;
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (_formKey.currentState?.validate() != true || _submitting) return;
    final service = _service;
    if (service == null) return;
    if (service.basePricePaise == null &&
        service.variants.isNotEmpty &&
        _variantId == null) {
      setState(() => _error = 'Select a service option.');
      return;
    }
    final authenticated = await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to review your booking',
      description:
          'We use a secure mobile OTP before saving your address, checking the live total and creating the booking.',
      completionLabel: 'Verify and continue',
      initialMobile: _mobile.text,
      initialName: _recipientName.text,
    );
    if (!mounted || !authenticated) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final addressId =
          _savedAddressId ??
          await _createBookingAddress().then(
            (address) => address['id'].toString(),
          );

      final initialCart = await _api.get('/cart', authenticated: true);
      if (initialCart is! Map<String, dynamic> ||
          initialCart['token']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_CART_RESPONSE',
          message: 'WhyX did not create a secure cart.',
        );
      }
      final cartToken = initialCart['token'].toString();
      // Replace the active cart atomically so an abandoned earlier review or a
      // web cart can never be silently included in this booking.
      final cartRaw = await _api.put(
        '/cart/items',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken},
        body: {
          'pincode': widget.location.pincode,
          'items': [
            {
              'serviceId': service.id,
              if (_variantId != null) 'variantId': _variantId,
              'quantity': _quantity,
              'addOns': _addonIds
                  .map((id) => {'addonId': id, 'quantity': 1})
                  .toList(growable: false),
            },
          ],
        },
      );
      if (cartRaw is! Map<String, dynamic> ||
          cartRaw['token']?.toString().isEmpty != false ||
          cartRaw['grandTotalPaise'] is! num) {
        throw const ApiFailure(
          code: 'INVALID_CART_RESPONSE',
          message: 'WhyX did not return server-priced cart totals.',
        );
      }

      // The selected wall-clock slot is always interpreted in Asia/Kolkata,
      // independently of the phone's configured time zone.
      final scheduledStart = DateTime.utc(
        _date.year,
        _date.month,
        _date.day,
        _slotHour,
      ).subtract(const Duration(hours: 5, minutes: 30)).toIso8601String();
      final checkoutBody = <String, Object?>{
        'addressId': addressId,
        'scheduledStart': scheduledStart,
        'paymentMethod': 'CASH',
        if (_instructions.text.trim().isNotEmpty)
          'customerInstructions': _instructions.text.trim(),
      };
      final previewRaw = await _api.post(
        '/checkout/preview',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken},
        body: checkoutBody,
      );
      if (previewRaw is! Map<String, dynamic> ||
          previewRaw['grandTotalPaise'] is! num) {
        throw const ApiFailure(
          code: 'INVALID_CHECKOUT_PREVIEW',
          message: 'WhyX did not confirm the checkout total and schedule.',
        );
      }

      if (!mounted) return;
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Confirm live booking'),
          content: Text(
            '${service.name}\n${_shortDateTime(DateTime.parse(scheduledStart))}\nServer total: ${_rupees(_asInt(previewRaw['grandTotalPaise']))}\n\nPay cash after service. Once created, the booking will await professional assignment.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Review'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('Confirm booking'),
            ),
          ],
        ),
      );
      if (confirmed != true) return;

      final idempotencyKey = _checkoutAttempt.keyFor(
        subject: widget.session.subject ?? 'customer',
        signature: _checkoutIntentSignature(service),
      );
      final bookingRaw = await _api.post(
        '/checkout',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken, 'Idempotency-Key': idempotencyKey},
        body: checkoutBody,
      );
      if (bookingRaw is! Map<String, dynamic> ||
          bookingRaw['id']?.toString().isEmpty != false ||
          bookingRaw['reference']?.toString().isEmpty != false ||
          bookingRaw['status']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_CHECKOUT_RESPONSE',
          message: 'WhyX did not confirm the booking creation.',
        );
      }
      _checkoutAttempt.complete();
      widget.session.invalidateBookings();
      if (!mounted) return;
      Navigator.of(context).pop();
      await showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          icon: const Icon(
            Icons.check_circle,
            color: WhyxColors.blue,
            size: 46,
          ),
          title: const Text('Booking confirmed'),
          content: Text(
            bookingRaw['status'] == 'AWAITING_ASSIGNMENT'
                ? '${bookingRaw['reference']} is awaiting professional assignment. Pay cash after the service. Open Bookings for the live status timeline.'
                : '${bookingRaw['reference']} was created with status ${_readableStatus(bookingRaw['status'].toString())}. Open Bookings for the live status timeline.',
          ),
          actions: [
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Done'),
            ),
          ],
        ),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  String? _required(String? value, String label) {
    if ((value?.trim().length ?? 0) < 2) return 'Enter $label.';
    return null;
  }

  String _checkoutIntentSignature(FixedServiceOption service) => [
    service.id,
    _variantId ?? '',
    (_addonIds.toList()..sort()).join(','),
    _quantity,
    _date.year,
    _date.month,
    _date.day,
    _slotHour,
    _savedAddressId ?? '',
    _recipientName.text.trim(),
    _mobile.text.trim(),
    _houseBuilding.text.trim(),
    _street.text.trim(),
    _landmark.text.trim(),
    _locality.text.trim(),
    widget.location.city,
    widget.location.pincode,
    _instructions.text.trim(),
    'CASH',
  ].join('|');

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        4,
        20,
        MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
      child: _loading
          ? const SizedBox(
              height: 240,
              child: Center(
                child: _LoadingPanel(message: 'Loading live service options…'),
              ),
            )
          : SingleChildScrollView(
              child: Form(
                key: _formKey,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _SheetHeader(
                      icon: Icons.home_repair_service_outlined,
                      title: 'Build your service visit',
                      copy:
                          'Compare live options for ${widget.location.pincode}. Nothing is saved until checkout.',
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      _Notice(
                        message: _error!,
                        tone: _NoticeTone.error,
                        actionLabel: _services.isEmpty ? 'Retry' : null,
                        onAction: _services.isEmpty ? _loadServices : null,
                      ),
                    ],
                    if (_services.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.tune_outlined,
                        title: 'Choose the work',
                        copy:
                            'Every option and add-on is available to browse as a guest.',
                      ),
                      const SizedBox(height: 14),
                      DropdownButtonFormField<String>(
                        initialValue: _service?.id,
                        decoration: const InputDecoration(labelText: 'Service'),
                        items: _services
                            .map(
                              (service) => DropdownMenuItem(
                                value: service.id,
                                child: Text(service.name),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (id) => _selectService(
                                _services.firstWhere(
                                  (service) => service.id == id,
                                ),
                              ),
                      ),
                      if (_service?.basePricePaise != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          'Base price ${_rupees(_service!.basePricePaise!)}',
                          style: const TextStyle(
                            color: WhyxColors.blue,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                      if ((_service?.reviewCount ?? 0) > 0) ...[
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Icon(
                              Icons.star_rounded,
                              size: 18,
                              color: WhyxColors.warning,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${_service!.rating.toStringAsFixed(1)} (${_service!.reviewCount} reviews)',
                              style: const TextStyle(
                                color: WhyxColors.textMuted,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ],
                      if (_service?.variants.isNotEmpty == true) ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          initialValue: _variantId,
                          decoration: const InputDecoration(
                            labelText: 'Service option',
                          ),
                          items: _service!.variants
                              .map(
                                (variant) => DropdownMenuItem(
                                  value: variant.id,
                                  child: Text(
                                    '${variant.name} · ${_rupees(variant.pricePaise)}',
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: _submitting
                              ? null
                              : (value) => setState(() => _variantId = value),
                        ),
                      ],
                      const SizedBox(height: 12),
                      DropdownButtonFormField<int>(
                        initialValue: _quantity,
                        decoration: const InputDecoration(
                          labelText: 'Quantity',
                        ),
                        items: [1, 2, 3, 4]
                            .map(
                              (value) => DropdownMenuItem(
                                value: value,
                                child: Text('$value'),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (value) => setState(() => _quantity = value ?? 1),
                      ),
                      if (_service?.addOns.isNotEmpty == true) ...[
                        const SizedBox(height: 18),
                        const Text(
                          'Optional add-ons',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        ..._service!.addOns.map(
                          (addon) => CheckboxListTile(
                            contentPadding: EdgeInsets.zero,
                            activeColor: WhyxColors.blue,
                            value: _addonIds.contains(addon.id),
                            title: Text(addon.name),
                            subtitle: Text(_rupees(addon.pricePaise)),
                            onChanged: _submitting
                                ? null
                                : (checked) => setState(() {
                                    final next = {..._addonIds};
                                    if (checked == true) {
                                      next.add(addon.id);
                                    } else {
                                      next.remove(addon.id);
                                    }
                                    _addonIds = next;
                                  }),
                          ),
                        ),
                      ],
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.calendar_month_outlined,
                        title: 'Choose a visit time',
                        copy:
                            'Times are shown in IST and rechecked before confirmation.',
                      ),
                      const SizedBox(height: 14),
                      OutlinedButton.icon(
                        onPressed: _submitting ? null : _pickDate,
                        icon: const Icon(Icons.calendar_month_outlined),
                        label: Text(
                          '${_date.day.toString().padLeft(2, '0')}/${_date.month.toString().padLeft(2, '0')}/${_date.year}',
                        ),
                      ),
                      const SizedBox(height: 10),
                      DropdownButtonFormField<int>(
                        initialValue: _slotHour,
                        decoration: const InputDecoration(
                          labelText: 'Start time',
                        ),
                        items: [9, 10, 12, 14, 16]
                            .map(
                              (hour) => DropdownMenuItem(
                                value: hour,
                                child: Text(
                                  '${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}',
                                ),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (value) =>
                                  setState(() => _slotHour = value ?? 10),
                      ),
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.location_on_outlined,
                        title: 'Where should we visit?',
                        copy:
                            'Your address stays on this screen until secure checkout.',
                      ),
                      const SizedBox(height: 14),
                      if (widget.session.isAuthenticated) ...[
                        OutlinedButton.icon(
                          key: const ValueKey('booking-use-saved-address'),
                          onPressed: _submitting ? null : _chooseSavedAddress,
                          icon: const Icon(Icons.bookmark_outline),
                          label: Text(
                            _savedAddressLabel == null
                                ? 'Use a saved address'
                                : 'Using $_savedAddressLabel · Change',
                          ),
                        ),
                        const SizedBox(height: 12),
                      ],
                      TextFormField(
                        key: const ValueKey('booking-recipient-name'),
                        controller: _recipientName,
                        textCapitalization: TextCapitalization.words,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.name],
                        onChanged: _addressChanged,
                        validator: (value) =>
                            _required(value, 'the recipient name'),
                        decoration: const InputDecoration(
                          labelText: 'Recipient name',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        key: const ValueKey('booking-contact-mobile'),
                        controller: _mobile,
                        keyboardType: TextInputType.phone,
                        maxLength: 10,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [
                          AutofillHints.telephoneNumberNational,
                        ],
                        onChanged: _addressChanged,
                        validator: (value) =>
                            RegExp(
                              r'^[6-9]\d{9}$',
                            ).hasMatch(value?.trim() ?? '')
                            ? null
                            : 'Enter a valid 10-digit Indian mobile number.',
                        decoration: const InputDecoration(
                          labelText: 'Contact mobile',
                          prefixText: '+91 ',
                        ),
                      ),
                      TextFormField(
                        key: const ValueKey('booking-house-building'),
                        controller: _houseBuilding,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        validator: (value) =>
                            _required(value, 'house or building'),
                        decoration: const InputDecoration(
                          labelText: 'House / building',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _street,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Street (optional)',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _landmark,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Landmark (optional)',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        key: const ValueKey('booking-locality'),
                        controller: _locality,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        validator: (value) => _required(value, 'the locality'),
                        decoration: InputDecoration(
                          labelText: 'Locality',
                          helperText:
                              '${widget.location.city.isEmpty ? 'Mysuru' : widget.location.city}, Karnataka ${widget.location.pincode}',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _instructions,
                        maxLength: 500,
                        minLines: 2,
                        maxLines: 3,
                        decoration: const InputDecoration(
                          labelText: 'Instructions (optional)',
                          alignLabelWithHint: true,
                        ),
                      ),
                      const SizedBox(height: 20),
                      AnimatedBuilder(
                        animation: widget.session,
                        builder: (context, _) => Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            _Notice(
                              message: widget.session.isAuthenticated
                                  ? 'Ready for secure checkout. WhyX will calculate the authoritative total before you confirm.'
                                  : 'No account needed to configure. A mobile OTP is requested only after you tap Continue to checkout.',
                              tone: widget.session.isAuthenticated
                                  ? _NoticeTone.success
                                  : _NoticeTone.info,
                            ),
                            const SizedBox(height: 14),
                            FilledButton.icon(
                              onPressed: _submitting ? null : _submit,
                              icon: _submitting
                                  ? const SizedBox.square(
                                      dimension: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Icon(Icons.lock_open_outlined),
                              label: Text(
                                _submitting
                                    ? 'Validating with WhyX…'
                                    : (widget.session.isAuthenticated
                                          ? 'Review live total'
                                          : 'Continue to checkout'),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
    );
  }
}

class FixedServiceOption {
  const FixedServiceOption({
    required this.id,
    required this.slug,
    required this.name,
    required this.description,
    required this.pricingType,
    required this.basePricePaise,
    required this.rating,
    required this.reviewCount,
    required this.reviews,
    required this.variants,
    required this.addOns,
  });

  final String id;
  final String slug;
  final String name;
  final String description;
  final String pricingType;
  final int? basePricePaise;
  final double rating;
  final int reviewCount;
  final List<FixedServiceReview> reviews;
  final List<FixedVariant> variants;
  final List<FixedAddon> addOns;

  factory FixedServiceOption.fromApi(Map<String, dynamic> raw) {
    final ratingSummary = raw['ratingSummary'] is Map<String, dynamic>
        ? raw['ratingSummary'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return FixedServiceOption(
        id: raw['id']?.toString() ?? '',
        slug: raw['slug']?.toString() ?? '',
        name: raw['name']?.toString() ?? 'Home service',
        description: raw['shortDescription']?.toString() ?? '',
        pricingType: raw['pricingType']?.toString() ?? '',
        basePricePaise: raw['basePricePaise'] is num
            ? (raw['basePricePaise'] as num).toInt()
            : null,
        rating: _asDouble(ratingSummary['averageRating']) ?? 0,
        reviewCount: _asInt(ratingSummary['reviewCount']),
        reviews: ratingSummary['comments'] is List<dynamic>
            ? (ratingSummary['comments'] as List<dynamic>)
                  .whereType<Map<String, dynamic>>()
                  .map(FixedServiceReview.fromApi)
                  .where((review) => review.comment.isNotEmpty)
                  .toList(growable: false)
            : const [],
        variants: raw['variants'] is List<dynamic>
            ? (raw['variants'] as List<dynamic>)
                  .whereType<Map<String, dynamic>>()
                  .map(FixedVariant.fromApi)
                  .toList(growable: false)
            : const [],
        addOns: raw['addOns'] is List<dynamic>
            ? (raw['addOns'] as List<dynamic>)
                  .whereType<Map<String, dynamic>>()
                  .map(FixedAddon.fromApi)
                  .toList(growable: false)
            : const [],
      );
  }

  String get customerPriceLabel {
    if (pricingType == 'CUSTOM_QUOTE') return 'Assessment-based quotation';
    if (basePricePaise != null) return 'From ${_rupees(basePricePaise!)}';
    if (variants.isNotEmpty) {
      final minimum = variants
          .map((variant) => variant.pricePaise)
          .reduce((left, right) => left < right ? left : right);
      return 'Options from ${_rupees(minimum)}';
    }
    return 'Live price at checkout';
  }
}

class FixedServiceReview {
  const FixedServiceReview({
    required this.id,
    required this.rating,
    required this.comment,
    required this.customerName,
  });

  final String id;
  final int rating;
  final String comment;
  final String customerName;

  factory FixedServiceReview.fromApi(Map<String, dynamic> raw) =>
      FixedServiceReview(
        id: raw['id']?.toString() ?? '',
        rating: _asInt(raw['rating']),
        comment: raw['comment']?.toString().trim() ?? '',
        customerName: raw['customerName']?.toString().trim().isNotEmpty == true
            ? raw['customerName'].toString().trim()
            : 'WhyX customer',
      );
}

List<FixedServiceOption> _parseCatalogueServices(Object? raw) {
  final serviceList = raw is List<dynamic>
      ? raw
      : (raw is Map<String, dynamic> && raw['items'] is List<dynamic>
            ? raw['items'] as List<dynamic>
            : null);
  if (serviceList == null) {
    throw const ApiFailure(
      code: 'INVALID_SERVICE_RESPONSE',
      message: 'WhyX returned an unexpected live-service list.',
    );
  }
  return serviceList
      .whereType<Map<String, dynamic>>()
      .map(FixedServiceOption.fromApi)
      .where((service) => service.id.isNotEmpty && service.name.isNotEmpty)
      .toList(growable: false);
}

class FixedVariant {
  const FixedVariant({
    required this.id,
    required this.name,
    required this.pricePaise,
  });

  final String id;
  final String name;
  final int pricePaise;

  factory FixedVariant.fromApi(Map<String, dynamic> raw) => FixedVariant(
    id: raw['id']?.toString() ?? '',
    name: raw['name']?.toString() ?? 'Option',
    pricePaise: _asInt(raw['pricePaise']),
  );
}

class FixedAddon {
  const FixedAddon({
    required this.id,
    required this.name,
    required this.pricePaise,
  });

  final String id;
  final String name;
  final int pricePaise;

  factory FixedAddon.fromApi(Map<String, dynamic> raw) => FixedAddon(
    id: raw['id']?.toString() ?? '',
    name: raw['name']?.toString() ?? 'Add-on',
    pricePaise: _asInt(raw['pricePaise']),
  );
}
