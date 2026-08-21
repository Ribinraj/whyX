part of '../../app/employee_app.dart';

class EmployeeRegistrationScreen extends StatefulWidget {
  const EmployeeRegistrationScreen({super.key, required this.authSession});

  final EmployeeAuthSession authSession;

  @override
  State<EmployeeRegistrationScreen> createState() =>
      _EmployeeRegistrationScreenState();
}

class _EmployeeRegistrationScreenState
    extends State<EmployeeRegistrationScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _mobile = TextEditingController();
  final _email = TextEditingController();
  late final RegisterEmployee _register;
  var _cities = <_RegistrationChoice>[];
  var _pincodes = <_PincodeChoice>[];
  var _services = <_RegistrationChoice>[];
  var _selectedServices = <String>{};
  String? _cityId;
  String? _pincodeId;
  var _loadingChoices = true;
  var _loadingServices = false;
  var _submitting = false;
  String? _error;
  String? _success;

  @override
  void initState() {
    super.initState();
    _register = RegisterEmployee(SessionAuthRepository(widget.authSession));
    unawaited(_loadChoices());
  }

  @override
  void dispose() {
    _name.dispose();
    _mobile.dispose();
    _email.dispose();
    super.dispose();
  }

  Future<void> _loadChoices() async {
    setState(() {
      _loadingChoices = true;
      _error = null;
    });
    try {
      final citiesData = await widget.authSession.getPublic(
        '/locations/cities',
      );
      final pincodesData = await widget.authSession.getPublic(
        '/locations/pincodes',
      );
      if (!mounted) return;
      setState(() {
        _cities = _choices(citiesData);
        _pincodes = _pincodeChoices(pincodesData);
        _loadingChoices = false;
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.message;
        _loadingChoices = false;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _error = 'Registration choices could not be loaded.';
        _loadingChoices = false;
      });
    }
  }

  Future<void> _loadServicesForPincode(String pincode) async {
    setState(() {
      _loadingServices = true;
      _services = [];
      _selectedServices = {};
    });
    try {
      final data = await widget.authSession.getPublic(
        '/services?pincode=$pincode',
      );
      if (!mounted) return;
      setState(() {
        _services = _serviceChoices(data);
        _loadingServices = false;
      });
    } on Object {
      if (!mounted) return;
      setState(() => _loadingServices = false);
    }
  }

  Future<void> _submit() async {
    if (_submitting || !_form.currentState!.validate()) return;
    setState(() {
      _submitting = true;
      _error = null;
      _success = null;
    });
    try {
      await _register(
        EmployeeRegistrationInput(
          name: _name.text,
          mobile: _mobile.text,
          email: _email.text,
          cityId: _cityId,
          pincodeId: _pincodeId,
          serviceIds: _selectedServices.toList(growable: false),
        ),
      );
      if (!mounted) return;
      setState(() {
        _success =
            'Registration submitted. You can sign in after WhyX approves your profile.';
        _submitting = false;
      });
      _form.currentState!.reset();
      _name.clear();
      _mobile.clear();
      _email.clear();
      _selectedServices = {};
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = error.message;
        _submitting = false;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _error = 'Registration could not be submitted. Try again.';
        _submitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Employee registration')),
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(24, 18, 24, 32),
              children: [
                Row(
                  children: [
                    const _Eyebrow('WORKFORCE ACCESS'),
                    const Spacer(),
                    TextButton(
                      onPressed: _submitting
                          ? null
                          : () => Navigator.of(context).maybePop(),
                      child: const Text('Back to sign in'),
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                Text(
                  'Request employee access',
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 10),
                Text(
                  'Submit your profile for WhyX workforce approval. OTP sign-in is enabled only after approval.',
                  style: Theme.of(
                    context,
                  ).textTheme.bodyLarge?.copyWith(color: WhyxColors.textMuted),
                ),
                const SizedBox(height: 24),
                if (_success != null) ...[
                  _InlineNotice(
                    message: _success!,
                    icon: Icons.check_circle_outline_rounded,
                  ),
                  const SizedBox(height: 16),
                ],
                if (_error != null) ...[
                  _ErrorNotice(message: _error!),
                  const SizedBox(height: 16),
                ],
                Form(
                  key: _form,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextFormField(
                        controller: _name,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Full name / team name',
                          prefixIcon: Icon(Icons.badge_outlined),
                        ),
                        validator: (value) => (value?.trim().length ?? 0) >= 2
                            ? null
                            : 'Enter your name.',
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _mobile,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.next,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                          LengthLimitingTextInputFormatter(10),
                        ],
                        decoration: const InputDecoration(
                          labelText: 'Mobile number',
                          prefixText: '+91  ',
                          prefixIcon: Icon(Icons.phone_android_rounded),
                          counterText: '',
                        ),
                        validator: (value) =>
                            RegExp(
                              r'^[6-9]\d{9}$',
                            ).hasMatch(value?.trim() ?? '')
                            ? null
                            : 'Enter a valid 10-digit Indian mobile number.',
                      ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _email,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Email address',
                          prefixIcon: Icon(Icons.alternate_email_rounded),
                        ),
                        validator: (value) {
                          final text = value?.trim() ?? '';
                          if (text.isEmpty) return null;
                          return RegExp(r'^\S+@\S+\.\S+$').hasMatch(text)
                              ? null
                              : 'Enter a valid email address.';
                        },
                      ),
                      const SizedBox(height: 14),
                      DropdownButtonFormField<String>(
                        initialValue: _cityId,
                        isExpanded: true,
                        decoration: InputDecoration(
                          labelText: 'Coverage city',
                          prefixIcon: const Icon(Icons.location_city_rounded),
                          suffixIcon: _loadingChoices
                              ? const Padding(
                                  padding: EdgeInsets.all(12),
                                  child: SizedBox.square(
                                    dimension: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  ),
                                )
                              : null,
                        ),
                        items: _cities
                            .map(
                              (choice) => DropdownMenuItem(
                                value: choice.id,
                                child: Text(
                                  choice.label,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            )
                            .toList(growable: false),
                        onChanged: _submitting
                            ? null
                            : (value) => setState(() => _cityId = value),
                      ),
                      const SizedBox(height: 14),
                      DropdownButtonFormField<String>(
                        initialValue: _pincodeId,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Primary pincode',
                          prefixIcon: Icon(Icons.pin_drop_rounded),
                        ),
                        items: _pincodes
                            .map(
                              (choice) => DropdownMenuItem(
                                value: choice.id,
                                child: Text(
                                  choice.label,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            )
                            .toList(growable: false),
                        onChanged: _submitting
                            ? null
                            : (value) {
                                _PincodeChoice? next;
                                for (final item in _pincodes) {
                                  if (item.id == value) {
                                    next = item;
                                    break;
                                  }
                                }
                                setState(() => _pincodeId = value);
                                if (next != null) {
                                  unawaited(_loadServicesForPincode(next.code));
                                }
                              },
                      ),
                      const SizedBox(height: 18),
                      _ServicePicker(
                        loading: _loadingServices,
                        services: _services,
                        selected: _selectedServices,
                        onChanged: (next) =>
                            setState(() => _selectedServices = next),
                      ),
                      const SizedBox(height: 22),
                      _LoadingFilledButton(
                        loading: _submitting,
                        onPressed: _submit,
                        icon: Icons.how_to_reg_rounded,
                        label: 'Submit registration',
                        loadingLabel: 'Submitting request...',
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  List<_RegistrationChoice> _choices(dynamic data) {
    if (data is! List<dynamic>) return [];
    return data
        .whereType<Map<String, dynamic>>()
        .map((row) {
          final id = row['id']?.toString() ?? '';
          final name = row['name']?.toString() ?? '';
          return _RegistrationChoice(id, name);
        })
        .where((choice) => choice.id.isNotEmpty && choice.label.isNotEmpty)
        .toList(growable: false);
  }

  List<_PincodeChoice> _pincodeChoices(dynamic data) {
    if (data is! List<dynamic>) return [];
    return data
        .whereType<Map<String, dynamic>>()
        .map((row) {
          final id = row['id']?.toString() ?? '';
          final code = row['code']?.toString() ?? '';
          final locality = row['locality']?.toString();
          final label = locality?.isNotEmpty == true
              ? '$code · $locality'
              : code;
          return _PincodeChoice(id: id, code: code, label: label);
        })
        .where((choice) => choice.id.isNotEmpty && choice.code.isNotEmpty)
        .toList(growable: false);
  }

  List<_RegistrationChoice> _serviceChoices(dynamic data) {
    if (data is! List<dynamic>) return [];
    return data
        .whereType<Map<String, dynamic>>()
        .map((row) {
          final id = row['id']?.toString() ?? '';
          final name = row['name']?.toString() ?? '';
          return _RegistrationChoice(id, name);
        })
        .where((choice) => choice.id.isNotEmpty && choice.label.isNotEmpty)
        .toList(growable: false);
  }
}

class _ServicePicker extends StatelessWidget {
  const _ServicePicker({
    required this.loading,
    required this.services,
    required this.selected,
    required this.onChanged,
  });

  final bool loading;
  final List<_RegistrationChoice> services;
  final Set<String> selected;
  final ValueChanged<Set<String>> onChanged;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        border: Border.all(color: WhyxColors.border),
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const Icon(Icons.home_repair_service_outlined),
                const SizedBox(width: 10),
                Text(
                  'Qualified services',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                if (loading) ...[
                  const Spacer(),
                  const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 8),
            if (!loading && services.isEmpty)
              Text(
                'Choose a pincode to load available services. You can still submit now and WhyX can assign services during approval.',
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(color: WhyxColors.textMuted),
              )
            else
              ...services.map(
                (service) => CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  value: selected.contains(service.id),
                  title: Text(service.label),
                  controlAffinity: ListTileControlAffinity.leading,
                  onChanged: (checked) {
                    final next = {...selected};
                    if (checked == true) {
                      next.add(service.id);
                    } else {
                      next.remove(service.id);
                    }
                    onChanged(next);
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _RegistrationChoice {
  const _RegistrationChoice(this.id, this.label);

  final String id;
  final String label;
}

class _PincodeChoice extends _RegistrationChoice {
  const _PincodeChoice({
    required String id,
    required this.code,
    required String label,
  }) : super(id, label);

  final String code;
}
