part of '../../app/customer_app.dart';

class NativeQuoteSheet extends StatefulWidget {
  const NativeQuoteSheet({
    super.key,
    required this.category,
    required this.serviceSlug,
    required this.location,
    required this.session,
    this.api,
  });

  final ServiceCategory category;
  final String serviceSlug;
  final ResolvedLocation location;
  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<NativeQuoteSheet> createState() => _NativeQuoteSheetState();
}

class _NativeQuoteSheetState extends State<NativeQuoteSheet> {
  final _formKey = GlobalKey<FormState>();
  final _recipientName = TextEditingController();
  final _mobile = TextEditingController();
  final _houseBuilding = TextEditingController();
  final _street = TextEditingController();
  final _landmark = TextEditingController();
  final _locality = TextEditingController();
  final _picker = ImagePicker();
  final Map<String, TextEditingController> _fieldControllers = {};
  final Map<String, Object?> _fieldValues = {};
  final Map<String, List<XFile>> _fieldPhotos = {};
  late final WhyxApi _api;
  bool _loading = true;
  bool _submitting = false;
  String? _error;
  LiveQuoteService? _service;
  String? _savedAddressId;
  String? _savedAddressLabel;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _mobile.text = widget.session.mobile ?? '';
    _loadService();
  }

  @override
  void dispose() {
    _recipientName.dispose();
    _mobile.dispose();
    _houseBuilding.dispose();
    _street.dispose();
    _landmark.dispose();
    _locality.dispose();
    for (final controller in _fieldControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _loadService() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/services/${Uri.encodeComponent(widget.serviceSlug)}',
        query: {'pincode': widget.location.pincode},
      );
      final service = LiveQuoteService.fromApi(raw);
      if (service.pricingType != 'CUSTOM_QUOTE') {
        throw const ApiFailure(
          code: 'NOT_CUSTOM_QUOTE',
          message: 'This service is not configured for a custom quote.',
        );
      }
      if (!mounted) return;
      setState(() {
        _service = service;
        _initializeFieldState(service.fields);
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _initializeFieldState(List<LiveQuoteField> fields) {
    final activeIds = fields.map((field) => field.id).toSet();
    for (final entry in _fieldControllers.entries.toList()) {
      if (!activeIds.contains(entry.key)) {
        entry.value.dispose();
        _fieldControllers.remove(entry.key);
      }
    }
    _fieldValues.removeWhere((key, _) => !activeIds.contains(key));
    _fieldPhotos.removeWhere((key, _) => !activeIds.contains(key));
    for (final field in fields) {
      if (field.usesTextController) {
        _fieldControllers.putIfAbsent(field.id, TextEditingController.new);
      } else if (field.fieldType == 'CHECKBOX' && field.options.isNotEmpty) {
        _fieldValues.putIfAbsent(field.id, () => <String>{});
      } else if (field.fieldType == 'CHECKBOX') {
        _fieldValues.putIfAbsent(field.id, () => false);
      }
      if (field.isMedia) {
        _fieldPhotos.putIfAbsent(field.id, () => const <XFile>[]);
      }
    }
  }

  Future<void> _choosePhotos(LiveQuoteField field) async {
    if (_submitting) return;
    try {
      final limit =
          field.maximumFiles ?? (field.fieldType == 'IMAGE_UPLOAD' ? 1 : 5);
      final List<XFile> photos;
      if (field.fieldType == 'IMAGE_UPLOAD') {
        final photo = await _picker.pickImage(
          source: ImageSource.gallery,
          imageQuality: 85,
        );
        photos = photo == null ? const [] : [photo];
      } else {
        photos = await _picker.pickMultiImage(
          imageQuality: 85,
          limit: limit.clamp(1, 20),
        );
      }
      if (!mounted || photos.isEmpty) return;
      setState(() {
        _fieldPhotos[field.id] = photos.take(limit).toList(growable: false);
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX could not open your photo library. Check photo permission in app settings and try again.';
      });
    }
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
            '${address.label} is in ${address.pincode}. Choose an address in ${widget.location.pincode} for this quote.';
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

  Future<Map<String, dynamic>> _createQuoteAddress() async {
    final raw = await _api.post(
      '/customers/me/addresses',
      authenticated: true,
      body: {
        'label': 'Quote address',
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
    final configurationIssue = service.fields
        .map((field) => field.configurationIssue)
        .whereType<String>()
        .firstOrNull;
    if (configurationIssue != null) {
      setState(() => _error = configurationIssue);
      return;
    }
    for (final field in service.fields) {
      if (field.isMedia) {
        final count = _fieldPhotos[field.id]?.length ?? 0;
        if (count < field.minimumFiles ||
            (field.maximumFiles != null && count > field.maximumFiles!)) {
          setState(() => _error = field.mediaCountMessage);
          return;
        }
      }
      if (field.fieldType == 'CHECKBOX' && field.required) {
        final value = _fieldValues[field.id];
        final answered = value is Set<String>
            ? value.isNotEmpty
            : value == true;
        if (!answered) {
          setState(() => _error = 'Complete ${field.label}.');
          return;
        }
      }
    }
    final authenticated = await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to submit your request',
      description:
          'We use a secure mobile OTP before uploading your selected photos and sending the request to WhyX.',
      completionLabel: 'Verify and submit',
      initialMobile: _mobile.text,
      initialName: _recipientName.text,
    );
    if (!mounted || !authenticated) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final uploadedByField = <String, List<String>>{};
      for (final field in service.fields.where((field) => field.isMedia)) {
        final keys = <String>[];
        for (final photo in _fieldPhotos[field.id] ?? const <XFile>[]) {
          keys.add(await _uploadQuotePhoto(photo));
        }
        uploadedByField[field.id] = keys;
      }

      final addressId =
          _savedAddressId ??
          await _createQuoteAddress().then(
            (address) => address['id'].toString(),
          );

      final answers = <Map<String, Object?>>[];
      for (final field in service.fields) {
        final value = _answerFor(field, uploadedByField[field.id] ?? const []);
        if (_isEmptyQuoteAnswer(value) && !field.required) continue;
        if (value == null && field.required) {
          throw ApiFailure(
            code: 'REQUIRED_QUOTE_FIELD',
            message: '${field.label} is required.',
          );
        }
        if (value != null) answers.add({'fieldId': field.id, 'value': value});
      }
      final quoteRaw = await _api.post(
        '/quotes',
        authenticated: true,
        body: {
          'serviceId': service.id,
          'addressId': addressId,
          'answers': answers,
        },
      );
      if (quoteRaw is! Map<String, dynamic> ||
          quoteRaw['id']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_RESPONSE',
          message: 'WhyX did not confirm the quote request.',
        );
      }
      widget.session.invalidateQuotes();
      if (!mounted) return;
      final reference = quoteRaw['reference']?.toString();
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            reference?.isNotEmpty == true
                ? 'Quote request $reference was submitted successfully.'
                : 'Your live quote request was submitted successfully.',
          ),
        ),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX took too long to read or upload a selected photo. Check the file and try again.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'The quote request could not be submitted. Check the details and try again.';
      });
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<String> _uploadQuotePhoto(XFile photo) async {
    final extension = photo.name.split('.').last.toLowerCase();
    if (!const {'jpg', 'jpeg', 'png', 'webp'}.contains(extension)) {
      throw const ApiFailure(
        code: 'UNSUPPORTED_PHOTO',
        message: 'Quote photos must be JPG, PNG or WEBP files.',
      );
    }
    final sizeBytes = await photo.length().timeout(const Duration(seconds: 3));
    if (sizeBytes > 10 * 1024 * 1024) {
      throw ApiFailure(
        code: 'PHOTO_TOO_LARGE',
        message: '${photo.name} is larger than the 10 MiB upload limit.',
      );
    }
    final bytes = await photo.readAsBytes().timeout(const Duration(seconds: 5));
    final uploaded = await _api.uploadFileBytes(
      bytes,
      filename: photo.name,
      purpose: 'QUOTE',
    );
    if (uploaded is! Map<String, dynamic> ||
        uploaded['storageKey']?.toString().isEmpty != false) {
      throw const ApiFailure(
        code: 'INVALID_UPLOAD_RESPONSE',
        message: 'WhyX did not confirm a quote photo upload.',
      );
    }
    return uploaded['storageKey'].toString();
  }

  Object? _answerFor(LiveQuoteField field, List<String> uploadedKeys) {
    if (field.usesTextController) {
      final text = _fieldControllers[field.id]?.text.trim() ?? '';
      if (field.fieldType == 'NUMBER') {
        if (text.isEmpty) return null;
        final parsed = num.tryParse(text);
        return parsed is double && parsed == parsed.roundToDouble()
            ? parsed.toInt()
            : parsed;
      }
      return text;
    }
    if (field.fieldType == 'IMAGE_UPLOAD') {
      return uploadedKeys.firstOrNull;
    }
    if (field.fieldType == 'MULTIPLE_IMAGE_UPLOAD') return uploadedKeys;
    final value = _fieldValues[field.id];
    if (value is Set<String>) {
      final values = value.toList(growable: false)..sort();
      return values;
    }
    return value;
  }

  bool _isEmptyQuoteAnswer(Object? value) =>
      value == null ||
      value == '' ||
      value == false ||
      (value is List && value.isEmpty);

  String? _requiredText(String? value, String label) {
    if ((value?.trim().length ?? 0) < 2) return 'Enter $label.';
    return null;
  }

  String? _validateConfiguredText(LiveQuoteField field, String? raw) {
    final value = raw?.trim() ?? '';
    if (field.required && value.isEmpty) return '${field.label} is required.';
    if (value.isEmpty) return null;
    final minimum = field.minimumLength;
    if (minimum != null && value.length < minimum) {
      return 'Enter at least $minimum characters.';
    }
    final maximum = field.maximumLength;
    if (maximum != null && value.length > maximum) {
      return 'Use no more than $maximum characters.';
    }
    final pattern = field.pattern;
    if (pattern != null) {
      try {
        if (!RegExp(pattern).hasMatch(value)) {
          return field.validationMessage ?? 'Enter a valid ${field.label}.';
        }
      } on FormatException {
        return 'This field has invalid validation settings. Refresh or contact WhyX support.';
      }
    }
    if (field.fieldType == 'NUMBER') {
      final number = num.tryParse(value);
      if (number == null) return 'Enter a valid number.';
      if (field.minimumNumber != null && number < field.minimumNumber!) {
        return 'Enter ${field.minimumNumber} or more.';
      }
      if (field.maximumNumber != null && number > field.maximumNumber!) {
        return 'Enter ${field.maximumNumber} or less.';
      }
    }
    return null;
  }

  Widget _buildConfiguredField(LiveQuoteField field) {
    switch (field.fieldType) {
      case 'TEXT':
      case 'TEXTAREA':
      case 'DIMENSIONS':
      case 'NUMBER':
        return TextFormField(
          key: ValueKey('quote-field-${field.fieldKey}'),
          controller: _fieldControllers[field.id],
          minLines: field.fieldType == 'TEXTAREA' ? 3 : 1,
          maxLines: field.fieldType == 'TEXTAREA' ? 5 : 1,
          maxLength: field.maximumLength,
          keyboardType: field.fieldType == 'NUMBER'
              ? const TextInputType.numberWithOptions(
                  decimal: true,
                  signed: true,
                )
              : TextInputType.text,
          validator: (value) => _validateConfiguredText(field, value),
          decoration: InputDecoration(
            labelText: '${field.label}${field.required ? ' *' : ''}',
            hintText: field.placeholder,
            helperText: field.helpText,
            alignLabelWithHint: field.fieldType == 'TEXTAREA',
          ),
        );
      case 'DROPDOWN':
      case 'RADIO':
        return DropdownButtonFormField<String>(
          key: ValueKey('quote-field-${field.fieldKey}'),
          initialValue: _fieldValues[field.id] as String?,
          isExpanded: true,
          decoration: InputDecoration(
            labelText: '${field.label}${field.required ? ' *' : ''}',
            helperText: field.helpText,
          ),
          items: field.options
              .map(
                (option) => DropdownMenuItem<String>(
                  value: option.value,
                  child: Text(option.label),
                ),
              )
              .toList(growable: false),
          validator: (value) => field.required && value == null
              ? '${field.label} is required.'
              : null,
          onChanged: _submitting
              ? null
              : (value) => setState(() => _fieldValues[field.id] = value),
        );
      case 'CHECKBOX':
        if (field.options.isEmpty) {
          return FormField<bool>(
            key: ValueKey('quote-field-${field.fieldKey}'),
            initialValue: _fieldValues[field.id] == true,
            validator: (value) => field.required && value != true
                ? 'Confirm ${field.label}.'
                : null,
            builder: (state) => Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: WhyxColors.blue,
                  value: state.value ?? false,
                  title: Text('${field.label}${field.required ? ' *' : ''}'),
                  subtitle: field.helpText == null
                      ? null
                      : Text(field.helpText!),
                  onChanged: _submitting
                      ? null
                      : (value) {
                          state.didChange(value ?? false);
                          setState(
                            () => _fieldValues[field.id] = value ?? false,
                          );
                        },
                ),
                if (state.hasError)
                  Text(
                    state.errorText!,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                      fontSize: 12,
                    ),
                  ),
              ],
            ),
          );
        }
        final selected = (_fieldValues[field.id] as Set<String>? ?? <String>{});
        return FormField<Set<String>>(
          key: ValueKey('quote-field-${field.fieldKey}'),
          initialValue: selected,
          validator: (value) =>
              field.required && (value == null || value.isEmpty)
              ? 'Choose at least one ${field.label.toLowerCase()} option.'
              : null,
          builder: (state) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${field.label}${field.required ? ' *' : ''}',
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              if (field.helpText != null)
                Padding(
                  padding: const EdgeInsets.only(top: 3),
                  child: Text(
                    field.helpText!,
                    style: const TextStyle(
                      color: WhyxColors.textMuted,
                      fontSize: 12,
                    ),
                  ),
                ),
              ...field.options.map(
                (option) => CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: WhyxColors.blue,
                  value: selected.contains(option.value),
                  title: Text(option.label),
                  onChanged: _submitting
                      ? null
                      : (checked) {
                          setState(() {
                            if (checked == true) {
                              selected.add(option.value);
                            } else {
                              selected.remove(option.value);
                            }
                            _fieldValues[field.id] = selected;
                            state.didChange({...selected});
                          });
                        },
                ),
              ),
              if (state.hasError)
                Text(
                  state.errorText!,
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.error,
                    fontSize: 12,
                  ),
                ),
            ],
          ),
        );
      case 'IMAGE_UPLOAD':
      case 'MULTIPLE_IMAGE_UPLOAD':
        return _buildMediaField(field);
      default:
        return _Notice(
          message:
              '${field.label} uses unsupported field type ${field.fieldType}. Refresh the form after updating the app, choose another service, or contact WhyX support.',
          tone: _NoticeTone.error,
          actionLabel: 'Refresh',
          onAction: _loadService,
        );
    }
  }

  Widget _buildMediaField(LiveQuoteField field) {
    final photos = _fieldPhotos[field.id] ?? const <XFile>[];
    return Column(
      key: ValueKey('quote-field-${field.fieldKey}'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        OutlinedButton.icon(
          onPressed: _submitting ? null : () => _choosePhotos(field),
          icon: const Icon(Icons.add_photo_alternate_outlined),
          label: Text(
            photos.isEmpty
                ? 'Add ${field.label.toLowerCase()}${field.required ? ' (required)' : ' (optional)'}'
                : '${photos.length} photo${photos.length == 1 ? '' : 's'} selected — change',
          ),
        ),
        if (field.helpText != null) ...[
          const SizedBox(height: 5),
          Text(
            field.helpText!,
            style: const TextStyle(color: WhyxColors.textMuted, fontSize: 12),
          ),
        ],
        if (photos.isNotEmpty) ...[
          const SizedBox(height: 10),
          Semantics(
            label:
                '${photos.length} photo${photos.length == 1 ? '' : 's'} selected locally for ${field.label}',
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: photos
                  .map(
                    (photo) => Chip(
                      avatar: const Icon(Icons.image_outlined, size: 17),
                      label: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 150),
                        child: Text(
                          photo.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                  )
                  .toList(growable: false),
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Selected on this device. Upload starts only after OTP verification and submission.',
            style: TextStyle(color: WhyxColors.textMuted, fontSize: 12),
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final unsupported =
        _service?.fields.any((field) => field.configurationIssue != null) ??
        false;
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
                child: _LoadingPanel(
                  message: 'Preparing your quote questions…',
                ),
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
                      icon: Icons.edit_note_outlined,
                      title: 'Tell us what needs attention',
                      copy:
                          '${widget.category.name} in ${widget.location.pincode}. Build the full request as a guest; nothing is uploaded yet.',
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      _Notice(
                        message: _error!,
                        tone: _NoticeTone.error,
                        actionLabel: _service == null ? 'Retry' : null,
                        onAction: _service == null ? _loadService : null,
                      ),
                    ],
                    if (_service != null) ...[
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.fact_check_outlined,
                        title: 'Describe the job',
                        copy:
                            'These live questions come from the selected service configuration.',
                      ),
                      const SizedBox(height: 14),
                      if (_service!.fields.isEmpty)
                        const _Notice(
                          message:
                              'This custom service has no live intake questions. Refresh the form or contact WhyX support before submitting.',
                          tone: _NoticeTone.error,
                        )
                      else
                        ..._service!.fields.expand(
                          (field) => [
                            _buildConfiguredField(field),
                            const SizedBox(height: 12),
                          ],
                        ),
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.location_on_outlined,
                        title: 'Where is the repair?',
                        copy:
                            'Your address remains on this form until secure submission.',
                      ),
                      const SizedBox(height: 14),
                      if (widget.session.isAuthenticated) ...[
                        OutlinedButton.icon(
                          key: const ValueKey('quote-use-saved-address'),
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
                        key: const ValueKey('quote-recipient-name'),
                        controller: _recipientName,
                        onChanged: _addressChanged,
                        validator: (value) =>
                            _requiredText(value, 'the recipient name'),
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Recipient name',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        key: const ValueKey('quote-contact-mobile'),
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
                        key: const ValueKey('quote-house-building'),
                        controller: _houseBuilding,
                        onChanged: _addressChanged,
                        validator: (value) =>
                            _requiredText(value, 'house or building'),
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'House / building',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        key: const ValueKey('quote-street'),
                        controller: _street,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Street (optional)',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        key: const ValueKey('quote-landmark'),
                        controller: _landmark,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Landmark (optional)',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        key: const ValueKey('quote-locality'),
                        controller: _locality,
                        onChanged: _addressChanged,
                        validator: (value) =>
                            _requiredText(value, 'the locality'),
                        decoration: InputDecoration(
                          labelText: 'Locality',
                          helperText:
                              '${widget.location.city.isEmpty ? 'Mysuru' : widget.location.city}, Karnataka ${widget.location.pincode}',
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
                                  ? 'Ready to submit securely. Selected photos will be validated before upload.'
                                  : 'No account needed to prepare this request. A mobile OTP is requested only when you submit.',
                              tone: widget.session.isAuthenticated
                                  ? _NoticeTone.success
                                  : _NoticeTone.info,
                            ),
                            const SizedBox(height: 14),
                            FilledButton.icon(
                              onPressed:
                                  _submitting ||
                                      unsupported ||
                                      _service!.fields.isEmpty
                                  ? null
                                  : _submit,
                              icon: _submitting
                                  ? const SizedBox.square(
                                      dimension: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Icon(Icons.send_outlined),
                              label: Text(
                                _submitting
                                    ? 'Submitting live request…'
                                    : 'Submit quote request',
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

class LiveQuoteField {
  const LiveQuoteField({
    required this.id,
    required this.fieldKey,
    required this.fieldType,
    required this.label,
    required this.required,
    required this.placeholder,
    required this.helpText,
    required this.validation,
    required this.options,
  });

  static const supportedTypes = {
    'TEXT',
    'TEXTAREA',
    'NUMBER',
    'DROPDOWN',
    'RADIO',
    'CHECKBOX',
    'DIMENSIONS',
    'IMAGE_UPLOAD',
    'MULTIPLE_IMAGE_UPLOAD',
  };

  final String id;
  final String fieldKey;
  final String fieldType;
  final String label;
  final bool required;
  final String? placeholder;
  final String? helpText;
  final Map<String, Object?> validation;
  final List<LiveQuoteOption> options;

  bool get usesTextController =>
      const {'TEXT', 'TEXTAREA', 'NUMBER', 'DIMENSIONS'}.contains(fieldType);

  bool get isMedia =>
      const {'IMAGE_UPLOAD', 'MULTIPLE_IMAGE_UPLOAD'}.contains(fieldType);

  int? get minimumLength => _validationInt(const ['minLength']);
  int? get maximumLength => _validationInt(const ['maxLength']);
  num? get minimumNumber =>
      _validationNumber(const ['minimum', 'min', 'minValue']);
  num? get maximumNumber =>
      _validationNumber(const ['maximum', 'max', 'maxValue']);
  String? get pattern => _validationString(const ['pattern', 'regex']);
  String? get validationMessage =>
      _validationString(const ['message', 'validationMessage']);

  int get minimumFiles {
    final exact = _validationInt(const ['count', 'fileCount']);
    if (exact != null) return exact;
    final configured =
        _validationInt(const ['minItems', 'minCount', 'minFiles']) ?? 0;
    return configured > (required ? 1 : 0) ? configured : (required ? 1 : 0);
  }

  int? get maximumFiles {
    final exact = _validationInt(const ['count', 'fileCount']);
    if (exact != null) return exact;
    return _validationInt(const ['maxItems', 'maxCount', 'maxFiles']) ??
        (fieldType == 'IMAGE_UPLOAD' ? 1 : null);
  }

  String? get configurationIssue {
    if (!supportedTypes.contains(fieldType)) {
      return '$label uses unsupported field type $fieldType. Refresh after updating the app, choose another service, or contact WhyX support.';
    }
    if ((fieldType == 'DROPDOWN' || fieldType == 'RADIO') && options.isEmpty) {
      return '$label has no selectable options. Refresh the form or contact WhyX support.';
    }
    if (isMedia && maximumFiles != null && maximumFiles! < minimumFiles) {
      return '$label has invalid photo-count settings. Refresh the form or contact WhyX support.';
    }
    final configuredPattern = pattern;
    if (configuredPattern != null) {
      try {
        RegExp(configuredPattern);
      } on FormatException {
        return '$label has invalid validation settings. Refresh the form or contact WhyX support.';
      }
    }
    return null;
  }

  String get mediaCountMessage {
    final min = minimumFiles;
    final max = maximumFiles;
    if (max != null && max == min) {
      return 'Add exactly $min photo${min == 1 ? '' : 's'} for $label.';
    }
    if (max != null) {
      return 'Add between $min and $max photos for $label.';
    }
    return 'Add at least $min photo${min == 1 ? '' : 's'} for $label.';
  }

  int? _validationInt(List<String> keys) {
    for (final key in keys) {
      final value = validation[key];
      if (value is num && value.isFinite && value >= 0 && value % 1 == 0) {
        return value.toInt();
      }
    }
    return null;
  }

  num? _validationNumber(List<String> keys) {
    for (final key in keys) {
      final value = validation[key];
      if (value is num && value.isFinite) return value;
    }
    return null;
  }

  String? _validationString(List<String> keys) {
    for (final key in keys) {
      final value = validation[key];
      if (value is String && value.trim().isNotEmpty) return value.trim();
    }
    return null;
  }
}

class LiveQuoteOption {
  const LiveQuoteOption({
    required this.id,
    required this.label,
    required this.value,
  });

  final String id;
  final String label;
  final String value;
}

class LiveQuoteService {
  const LiveQuoteService({
    required this.id,
    required this.pricingType,
    required this.fields,
  });

  final String id;
  final String pricingType;
  final List<LiveQuoteField> fields;

  factory LiveQuoteService.fromApi(Object? raw) {
    if (raw is! Map<String, dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_SERVICE_RESPONSE',
        message: 'WhyX returned an unexpected service response.',
      );
    }
    final id = raw['id']?.toString() ?? '';
    final pricingType = raw['pricingType']?.toString() ?? '';
    final fieldsRaw = raw['customFields'];
    if (id.isEmpty || fieldsRaw is! List<dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_SERVICE_RESPONSE',
        message: 'WhyX returned incomplete quote form configuration.',
      );
    }
    final fields = fieldsRaw
        .whereType<Map<String, dynamic>>()
        .map((field) {
          return LiveQuoteField(
            id: field['id']?.toString() ?? '',
            fieldKey: field['fieldKey']?.toString() ?? '',
            fieldType: field['fieldType']?.toString().toUpperCase() ?? '',
            label: field['label']?.toString() ?? 'Required information',
            required: field['required'] == true,
            placeholder:
                field['placeholder']?.toString().trim().isEmpty == false
                ? field['placeholder'].toString().trim()
                : null,
            helpText: field['helpText']?.toString().trim().isEmpty == false
                ? field['helpText'].toString().trim()
                : null,
            validation: field['validation'] is Map<String, dynamic>
                ? Map<String, Object?>.from(
                    field['validation'] as Map<String, dynamic>,
                  )
                : const {},
            options: field['options'] is List<dynamic>
                ? (field['options'] as List<dynamic>)
                      .whereType<Map<String, dynamic>>()
                      .map(
                        (option) => LiveQuoteOption(
                          id: option['id']?.toString() ?? '',
                          label: option['label']?.toString() ?? 'Option',
                          value: option['value']?.toString() ?? '',
                        ),
                      )
                      .where((option) => option.value.isNotEmpty)
                      .toList(growable: false)
                : const [],
          );
        })
        .where((field) => field.id.isNotEmpty)
        .toList(growable: false);
    return LiveQuoteService(id: id, pricingType: pricingType, fields: fields);
  }
}
