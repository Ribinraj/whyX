import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'whyx_api.dart';
import 'whyx_tokens.dart';

/// The customer-address representation returned by
/// `GET /customers/me/addresses`.
@immutable
class SavedAddress {
  const SavedAddress({
    required this.id,
    required this.label,
    required this.recipientName,
    required this.mobile,
    required this.houseBuilding,
    required this.locality,
    required this.city,
    required this.state,
    required this.pincode,
    required this.isDefault,
    this.customerId,
    this.street,
    this.landmark,
    this.latitude,
    this.longitude,
    this.createdAt,
    this.updatedAt,
  });

  factory SavedAddress.fromJson(Object? value) {
    if (value is! Map<String, dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX returned an unexpected saved address.',
      );
    }

    String requiredString(String key) {
      final result = value[key]?.toString().trim() ?? '';
      if (result.isEmpty) {
        throw const ApiFailure(
          code: 'INVALID_ADDRESS_RESPONSE',
          message: 'WhyX returned an incomplete saved address.',
        );
      }
      return result;
    }

    String? optionalString(String key) {
      final result = value[key]?.toString().trim();
      return result == null || result.isEmpty ? null : result;
    }

    double? optionalDouble(String key) {
      final raw = value[key];
      return raw is num
          ? raw.toDouble()
          : double.tryParse(raw?.toString() ?? '');
    }

    return SavedAddress(
      id: requiredString('id'),
      customerId: optionalString('customerId'),
      label: requiredString('label'),
      recipientName: requiredString('recipientName'),
      mobile: requiredString('mobile'),
      houseBuilding: requiredString('houseBuilding'),
      street: optionalString('street'),
      landmark: optionalString('landmark'),
      locality: requiredString('locality'),
      city: requiredString('city'),
      state: requiredString('state'),
      pincode: requiredString('pincode'),
      latitude: optionalDouble('latitude'),
      longitude: optionalDouble('longitude'),
      isDefault: value['isDefault'] == true,
      createdAt: DateTime.tryParse(
        value['createdAt']?.toString() ?? '',
      )?.toUtc(),
      updatedAt: DateTime.tryParse(
        value['updatedAt']?.toString() ?? '',
      )?.toUtc(),
    );
  }

  final String id;
  final String? customerId;
  final String label;
  final String recipientName;
  final String mobile;
  final String houseBuilding;
  final String? street;
  final String? landmark;
  final String locality;
  final String city;
  final String state;
  final String pincode;
  final double? latitude;
  final double? longitude;
  final bool isDefault;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  String get addressLine {
    final parts = <String>[houseBuilding, ?street, locality];
    return parts.join(', ');
  }

  String get cityLine => '$city, $state · $pincode';
}

/// A complete saved-address management surface.
///
/// [api] is optional so callers can share their existing [WhyxApi] instance.
/// [onSelect] turns each card into a booking/quotation address picker while
/// keeping the management actions available.
class SavedAddressesScreen extends StatefulWidget {
  const SavedAddressesScreen({
    super.key,
    required this.session,
    this.api,
    this.onSelect,
    this.onSignIn,
  });

  final CustomerSession session;
  final WhyxApi? api;
  final ValueChanged<SavedAddress>? onSelect;
  final VoidCallback? onSignIn;

  @override
  State<SavedAddressesScreen> createState() => _SavedAddressesScreenState();
}

class _SavedAddressesScreenState extends State<SavedAddressesScreen> {
  late _SavedAddressesClient _client;
  List<SavedAddress> _addresses = const [];
  bool _loading = false;
  bool _wasAuthenticated = false;
  String? _error;
  String? _busyAddressId;
  bool _openingForm = false;
  int _loadGeneration = 0;

  @override
  void initState() {
    super.initState();
    _client = _createClient();
    _wasAuthenticated = widget.session.isAuthenticated;
    widget.session.addListener(_onSessionChanged);
    if (_wasAuthenticated) {
      scheduleMicrotask(_load);
    }
  }

  @override
  void didUpdateWidget(covariant SavedAddressesScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.session != widget.session) {
      oldWidget.session.removeListener(_onSessionChanged);
      widget.session.addListener(_onSessionChanged);
      _wasAuthenticated = widget.session.isAuthenticated;
    }
    if (oldWidget.session != widget.session || oldWidget.api != widget.api) {
      _client = _createClient();
      if (_wasAuthenticated) scheduleMicrotask(_load);
    }
  }

  @override
  void dispose() {
    _loadGeneration++;
    widget.session.removeListener(_onSessionChanged);
    super.dispose();
  }

  _SavedAddressesClient _createClient() => _SavedAddressesClient(
    api: widget.api ?? WhyxApi(session: widget.session),
  );

  void _onSessionChanged() {
    final authenticated = widget.session.isAuthenticated;
    if (authenticated == _wasAuthenticated) return;
    _wasAuthenticated = authenticated;
    _loadGeneration++;
    if (!mounted) return;
    if (!authenticated) {
      setState(() {
        _addresses = const [];
        _loading = false;
        _error = null;
        _busyAddressId = null;
      });
    } else {
      _load();
    }
  }

  Future<void> _load({bool showSpinner = true}) async {
    if (!widget.session.isAuthenticated) return;
    final generation = ++_loadGeneration;
    if (mounted) {
      setState(() {
        if (showSpinner) _loading = true;
        _error = null;
      });
    }
    try {
      final addresses = await _client.list();
      if (!mounted || generation != _loadGeneration) return;
      setState(() {
        _addresses = addresses;
        _loading = false;
        _error = null;
      });
    } on Object catch (error) {
      if (!mounted || generation != _loadGeneration) return;
      setState(() {
        _loading = false;
        _error = _messageFor(error);
      });
    }
  }

  Future<void> _openCreate() async {
    if (_openingForm || !widget.session.isAuthenticated) return;
    setState(() => _openingForm = true);
    final draft = await showModalBottomSheet<_AddressDraft>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => _AddressFormSheet(
        title: 'Add an address',
        submitLabel: 'Save address',
        initialMobile: widget.session.mobile ?? '',
      ),
    );
    if (!mounted) return;
    setState(() => _openingForm = false);
    if (draft == null) return;
    await _create(draft);
  }

  Future<void> _create(_AddressDraft draft) async {
    setState(() => _busyAddressId = 'new');
    try {
      final created = await _client.create(draft.toJson());
      if (!mounted) return;
      setState(() {
        _addresses = _withSavedAddress(_addresses, created);
        _busyAddressId = null;
        _error = null;
      });
      _showMessage('Address saved.');
    } on Object catch (error) {
      if (!mounted) return;
      setState(() => _busyAddressId = null);
      _showMessage(_messageFor(error), error: true);
    }
  }

  Future<void> _openEdit(SavedAddress address) async {
    if (_busyAddressId != null) return;
    final draft = await showModalBottomSheet<_AddressDraft>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => _AddressFormSheet(
        title: 'Edit ${address.label}',
        submitLabel: 'Save changes',
        address: address,
      ),
    );
    if (draft == null || !mounted) return;
    setState(() => _busyAddressId = address.id);
    try {
      final updated = await _client.update(address.id, draft.toJson());
      if (!mounted) return;
      setState(() {
        _addresses = _withSavedAddress(_addresses, updated);
        _busyAddressId = null;
      });
      _showMessage('Address updated.');
    } on Object catch (error) {
      if (!mounted) return;
      setState(() => _busyAddressId = null);
      _showMessage(_messageFor(error), error: true);
    }
  }

  Future<void> _setDefault(SavedAddress address) async {
    if (_busyAddressId != null || address.isDefault) return;
    setState(() => _busyAddressId = address.id);
    try {
      final updated = await _client.update(address.id, const {
        'isDefault': true,
      });
      if (!mounted) return;
      setState(() {
        _addresses = _withSavedAddress(_addresses, updated);
        _busyAddressId = null;
      });
      _showMessage('${updated.label} is now your default address.');
    } on Object catch (error) {
      if (!mounted) return;
      setState(() => _busyAddressId = null);
      _showMessage(_messageFor(error), error: true);
    }
  }

  Future<void> _confirmDelete(SavedAddress address) async {
    if (_busyAddressId != null) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Delete ${address.label}?'),
        content: const Text(
          'This removes the address from your account. Existing bookings and invoices are not changed.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Keep address'),
          ),
          FilledButton(
            key: const Key('confirm-delete-address'),
            style: FilledButton.styleFrom(backgroundColor: WhyxColors.danger),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => _busyAddressId = address.id);
    try {
      await _client.remove(address.id);
      if (!mounted) return;
      setState(() {
        _addresses = _addresses.where((item) => item.id != address.id).toList();
        _busyAddressId = null;
      });
      _showMessage('${address.label} deleted.');
      await _load(showSpinner: false);
    } on Object catch (error) {
      if (!mounted) return;
      setState(() => _busyAddressId = null);
      _showMessage(_messageFor(error), error: true);
    }
  }

  List<SavedAddress> _withSavedAddress(
    List<SavedAddress> current,
    SavedAddress saved,
  ) {
    final next = <SavedAddress>[
      saved,
      for (final address in current)
        if (address.id != saved.id)
          saved.isDefault && address.isDefault
              ? SavedAddress(
                  id: address.id,
                  customerId: address.customerId,
                  label: address.label,
                  recipientName: address.recipientName,
                  mobile: address.mobile,
                  houseBuilding: address.houseBuilding,
                  street: address.street,
                  landmark: address.landmark,
                  locality: address.locality,
                  city: address.city,
                  state: address.state,
                  pincode: address.pincode,
                  latitude: address.latitude,
                  longitude: address.longitude,
                  isDefault: false,
                  createdAt: address.createdAt,
                  updatedAt: address.updatedAt,
                )
              : address,
    ];
    next.sort((a, b) {
      if (a.isDefault != b.isDefault) return a.isDefault ? -1 : 1;
      final aDate = a.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      final bDate = b.createdAt ?? DateTime.fromMillisecondsSinceEpoch(0);
      return bDate.compareTo(aDate);
    });
    return next;
  }

  void _showMessage(String message, {bool error = false}) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: error ? WhyxColors.danger : WhyxColors.navy,
        ),
      );
  }

  String _messageFor(Object error) => switch (error) {
    ApiFailure failure => failure.message,
    _ => 'WhyX could not update your addresses. Please try again.',
  };

  @override
  Widget build(BuildContext context) {
    final authenticated = widget.session.isAuthenticated;
    return Scaffold(
      backgroundColor: WhyxColors.canvas,
      appBar: AppBar(
        title: const Text('Saved addresses'),
        actions: [
          if (authenticated && _addresses.isNotEmpty)
            IconButton(
              key: const Key('add-address-action'),
              tooltip: 'Add address',
              onPressed: _busyAddressId == null ? _openCreate : null,
              icon: const Icon(Icons.add_location_alt_outlined),
            ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: AnimatedSwitcher(
          duration: MediaQuery.disableAnimationsOf(context)
              ? Duration.zero
              : const Duration(milliseconds: 180),
          child: !authenticated
              ? _SignedOutState(onSignIn: widget.onSignIn)
              : _loading && _addresses.isEmpty
              ? const _LoadingState()
              : _error != null && _addresses.isEmpty
              ? _ErrorState(message: _error!, onRetry: _load)
              : _addresses.isEmpty
              ? _EmptyState(onAdd: _openCreate)
              : _buildList(),
        ),
      ),
    );
  }

  Widget _buildList() => RefreshIndicator(
    onRefresh: () => _load(showSpinner: false),
    child: ListView.separated(
      key: const PageStorageKey('saved-address-list'),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
      itemCount: _addresses.length + (_error == null ? 0 : 1),
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        if (_error != null && index == 0) {
          return _InlineError(message: _error!, onRetry: _load);
        }
        final addressIndex = index - (_error == null ? 0 : 1);
        final address = _addresses[addressIndex];
        return _AddressCard(
          key: Key('address-card-${address.id}'),
          address: address,
          busy: _busyAddressId == address.id,
          onEdit: () => _openEdit(address),
          onSetDefault: () => _setDefault(address),
          onDelete: () => _confirmDelete(address),
          onSelect: widget.onSelect == null
              ? null
              : () => widget.onSelect!(address),
        );
      },
    ),
  );
}

class _AddressCard extends StatelessWidget {
  const _AddressCard({
    super.key,
    required this.address,
    required this.busy,
    required this.onEdit,
    required this.onSetDefault,
    required this.onDelete,
    this.onSelect,
  });

  final SavedAddress address;
  final bool busy;
  final VoidCallback onEdit;
  final VoidCallback onSetDefault;
  final VoidCallback onDelete;
  final VoidCallback? onSelect;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    label: '${address.label}, ${address.addressLine}, ${address.cityLine}',
    child: Card(
      margin: EdgeInsets.zero,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        side: BorderSide(
          color: address.isDefault ? WhyxColors.blue : WhyxColors.border,
          width: address.isDefault ? 1.4 : 1,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: address.isDefault
                        ? WhyxColors.blueSoft
                        : WhyxColors.canvas,
                    borderRadius: BorderRadius.circular(WhyxRadii.small),
                  ),
                  child: Icon(
                    Icons.home_outlined,
                    color: address.isDefault
                        ? WhyxColors.blue
                        : WhyxColors.textMuted,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(
                            address.label,
                            style: Theme.of(context).textTheme.titleMedium
                                ?.copyWith(fontWeight: FontWeight.w800),
                          ),
                          if (address.isDefault)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: WhyxColors.blueSoft,
                                borderRadius: BorderRadius.circular(
                                  WhyxRadii.pill,
                                ),
                              ),
                              child: const Text(
                                'DEFAULT',
                                style: TextStyle(
                                  color: WhyxColors.blue,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.5,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        address.recipientName,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
                if (busy)
                  const Padding(
                    padding: EdgeInsets.all(10),
                    child: SizedBox.square(
                      dimension: 20,
                      child: CircularProgressIndicator(strokeWidth: 2.2),
                    ),
                  )
                else ...[
                  IconButton(
                    key: Key('edit-address-${address.id}'),
                    tooltip: 'Edit ${address.label}',
                    onPressed: onEdit,
                    icon: const Icon(Icons.edit_outlined),
                  ),
                  IconButton(
                    key: Key('delete-address-${address.id}'),
                    tooltip: 'Delete ${address.label}',
                    color: WhyxColors.danger,
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 14),
            Text(address.addressLine),
            if (address.landmark != null) ...[
              const SizedBox(height: 3),
              Text(
                'Near ${address.landmark}',
                style: const TextStyle(color: WhyxColors.textMuted),
              ),
            ],
            const SizedBox(height: 3),
            Text(
              address.cityLine,
              style: const TextStyle(color: WhyxColors.textMuted),
            ),
            const SizedBox(height: 3),
            Text(
              '+91 ${address.mobile}',
              style: const TextStyle(color: WhyxColors.textMuted),
            ),
            const SizedBox(height: 12),
            const Divider(height: 1),
            const SizedBox(height: 8),
            Row(
              children: [
                if (!address.isDefault)
                  TextButton.icon(
                    key: Key('default-address-${address.id}'),
                    onPressed: busy ? null : onSetDefault,
                    icon: const Icon(Icons.check_circle_outline, size: 19),
                    label: const Text('Set as default'),
                  )
                else
                  const Expanded(
                    child: Text(
                      'Used first at checkout',
                      style: TextStyle(
                        color: WhyxColors.success,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                if (!address.isDefault) const Spacer(),
                if (onSelect != null)
                  FilledButton(
                    key: Key('select-address-${address.id}'),
                    onPressed: busy ? null : onSelect,
                    child: const Text('Use this address'),
                  ),
              ],
            ),
          ],
        ),
      ),
    ),
  );
}

class _AddressFormSheet extends StatefulWidget {
  const _AddressFormSheet({
    required this.title,
    required this.submitLabel,
    this.initialMobile = '',
    this.address,
  });

  final String title;
  final String submitLabel;
  final String initialMobile;
  final SavedAddress? address;

  @override
  State<_AddressFormSheet> createState() => _AddressFormSheetState();
}

class _AddressFormSheetState extends State<_AddressFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _label;
  late final TextEditingController _recipientName;
  late final TextEditingController _mobile;
  late final TextEditingController _houseBuilding;
  late final TextEditingController _street;
  late final TextEditingController _landmark;
  late final TextEditingController _locality;
  late final TextEditingController _city;
  late final TextEditingController _state;
  late final TextEditingController _pincode;
  late bool _isDefault;

  @override
  void initState() {
    super.initState();
    final address = widget.address;
    _label = TextEditingController(text: address?.label ?? 'Home');
    _recipientName = TextEditingController(text: address?.recipientName ?? '');
    _mobile = TextEditingController(
      text: address?.mobile ?? widget.initialMobile,
    );
    _houseBuilding = TextEditingController(text: address?.houseBuilding ?? '');
    _street = TextEditingController(text: address?.street ?? '');
    _landmark = TextEditingController(text: address?.landmark ?? '');
    _locality = TextEditingController(text: address?.locality ?? '');
    _city = TextEditingController(text: address?.city ?? 'Mysuru');
    _state = TextEditingController(text: address?.state ?? 'Karnataka');
    _pincode = TextEditingController(text: address?.pincode ?? '');
    _isDefault = address?.isDefault ?? false;
  }

  @override
  void dispose() {
    for (final controller in [
      _label,
      _recipientName,
      _mobile,
      _houseBuilding,
      _street,
      _landmark,
      _locality,
      _city,
      _state,
      _pincode,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  String? _required(String? value, String label, int maxLength) {
    final text = value?.trim() ?? '';
    if (text.length < 2) return 'Enter $label.';
    if (text.length > maxLength) return '$label is too long.';
    return null;
  }

  void _submit() {
    FocusScope.of(context).unfocus();
    if (_formKey.currentState?.validate() != true) return;
    Navigator.pop(
      context,
      _AddressDraft(
        label: _label.text.trim(),
        recipientName: _recipientName.text.trim(),
        mobile: _mobile.text.trim(),
        houseBuilding: _houseBuilding.text.trim(),
        street: _street.text.trim(),
        landmark: _landmark.text.trim(),
        locality: _locality.text.trim(),
        city: _city.text.trim(),
        state: _state.text.trim(),
        pincode: _pincode.text.trim(),
        isDefault: _isDefault,
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
    child: SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              widget.title,
              style: Theme.of(
                context,
              ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 6),
            const Text(
              'We’ll use these details for service visits and updates.',
              style: TextStyle(color: WhyxColors.textMuted),
            ),
            const SizedBox(height: 20),
            TextFormField(
              key: const Key('address-label-field'),
              controller: _label,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(
                labelText: 'Address label',
                hintText: 'Home, Work, Parents',
              ),
              validator: (value) => _required(value, 'an address label', 40),
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-recipient-field'),
              controller: _recipientName,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(labelText: 'Recipient name'),
              validator: (value) => _required(value, 'a recipient name', 120),
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-mobile-field'),
              controller: _mobile,
              keyboardType: TextInputType.phone,
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(10),
              ],
              decoration: const InputDecoration(
                labelText: 'Mobile number',
                prefixText: '+91 ',
              ),
              validator: (value) =>
                  RegExp(r'^[6-9]\d{9}$').hasMatch(value?.trim() ?? '')
                  ? null
                  : 'Enter a valid 10-digit mobile number.',
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-house-field'),
              controller: _houseBuilding,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                labelText: 'House / building',
                hintText: 'Door number, apartment or building',
              ),
              validator: (value) =>
                  _required(value, 'a house or building', 191),
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-street-field'),
              controller: _street,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                labelText: 'Street or road (optional)',
              ),
              validator: (value) => (value?.trim().length ?? 0) > 191
                  ? 'Street or road is too long.'
                  : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-landmark-field'),
              controller: _landmark,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                labelText: 'Landmark (optional)',
              ),
              validator: (value) => (value?.trim().length ?? 0) > 191
                  ? 'Landmark is too long.'
                  : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-locality-field'),
              controller: _locality,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(labelText: 'Locality / area'),
              validator: (value) => _required(value, 'a locality or area', 120),
            ),
            const SizedBox(height: 14),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: TextFormField(
                    key: const Key('address-city-field'),
                    controller: _city,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'City'),
                    validator: (value) => _required(value, 'a city', 100),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextFormField(
                    key: const Key('address-pincode-field'),
                    controller: _pincode,
                    keyboardType: TextInputType.number,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(6),
                    ],
                    decoration: const InputDecoration(labelText: 'Pincode'),
                    validator: (value) =>
                        RegExp(r'^\d{6}$').hasMatch(value?.trim() ?? '')
                        ? null
                        : 'Enter 6 digits.',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            TextFormField(
              key: const Key('address-state-field'),
              controller: _state,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(labelText: 'State'),
              validator: (value) => _required(value, 'a state', 100),
            ),
            const SizedBox(height: 8),
            SwitchListTile.adaptive(
              key: const Key('address-default-switch'),
              contentPadding: EdgeInsets.zero,
              title: const Text('Make this my default address'),
              subtitle: const Text('It will be suggested first at checkout.'),
              value: _isDefault,
              activeTrackColor: WhyxColors.blue,
              onChanged: (value) => setState(() => _isDefault = value),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              key: const Key('save-address-button'),
              onPressed: _submit,
              icon: const Icon(Icons.check),
              label: Text(widget.submitLabel),
            ),
          ],
        ),
      ),
    ),
  );
}

@immutable
class _AddressDraft {
  const _AddressDraft({
    required this.label,
    required this.recipientName,
    required this.mobile,
    required this.houseBuilding,
    required this.street,
    required this.landmark,
    required this.locality,
    required this.city,
    required this.state,
    required this.pincode,
    required this.isDefault,
  });

  final String label;
  final String recipientName;
  final String mobile;
  final String houseBuilding;
  final String street;
  final String landmark;
  final String locality;
  final String city;
  final String state;
  final String pincode;
  final bool isDefault;

  Map<String, Object?> toJson() => {
    'label': label,
    'recipientName': recipientName,
    'mobile': mobile,
    'houseBuilding': houseBuilding,
    if (street.isNotEmpty) 'street': street,
    if (landmark.isNotEmpty) 'landmark': landmark,
    'locality': locality,
    'city': city,
    'state': state,
    'pincode': pincode,
    'isDefault': isDefault,
  };
}

class _SavedAddressesClient {
  _SavedAddressesClient({required this.api});

  final WhyxApi api;

  Future<List<SavedAddress>> list() async {
    final raw = await api.get('/customers/me/addresses', authenticated: true);
    if (raw is! List) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX returned an unexpected saved-address list.',
      );
    }
    return raw.map(SavedAddress.fromJson).toList(growable: false);
  }

  Future<SavedAddress> create(Map<String, Object?> body) async =>
      SavedAddress.fromJson(
        await api.post(
          '/customers/me/addresses',
          authenticated: true,
          body: body,
        ),
      );

  Future<SavedAddress> update(String id, Map<String, Object?> body) async {
    final path = '/customers/me/addresses/${Uri.encodeComponent(id)}';
    return SavedAddress.fromJson(
      await api.patch(path, authenticated: true, body: body),
    );
  }

  Future<void> remove(String id) async {
    final path = '/customers/me/addresses/${Uri.encodeComponent(id)}';
    final raw = await api.delete(path, authenticated: true);
    if (raw is! Map<String, dynamic> || raw['deleted'] != true) {
      throw const ApiFailure(
        code: 'INVALID_ADDRESS_RESPONSE',
        message: 'WhyX did not confirm that the address was deleted.',
      );
    }
  }
}

class _LoadingState extends StatelessWidget {
  const _LoadingState();

  @override
  Widget build(BuildContext context) => const Center(
    key: Key('saved-addresses-loading'),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        CircularProgressIndicator(),
        SizedBox(height: 16),
        Text('Loading your addresses…'),
      ],
    ),
  );
}

class _SignedOutState extends StatelessWidget {
  const _SignedOutState({this.onSignIn});

  final VoidCallback? onSignIn;

  @override
  Widget build(BuildContext context) => _CenteredState(
    key: const Key('saved-addresses-signed-out'),
    icon: Icons.lock_outline,
    title: 'Sign in to see your addresses',
    description:
        'Your saved service locations are kept securely with your WhyX account.',
    action: onSignIn == null
        ? null
        : FilledButton(onPressed: onSignIn, child: const Text('Sign in')),
  );
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.onAdd});

  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) => _CenteredState(
    key: const Key('saved-addresses-empty'),
    icon: Icons.add_location_alt_outlined,
    title: 'No saved addresses yet',
    description:
        'Add a home, work or family address to make future bookings faster.',
    action: FilledButton.icon(
      key: const Key('empty-add-address'),
      onPressed: onAdd,
      icon: const Icon(Icons.add),
      label: const Text('Add address'),
    ),
  );
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => _CenteredState(
    key: const Key('saved-addresses-error'),
    icon: Icons.cloud_off_outlined,
    title: 'Couldn’t load addresses',
    description: message,
    action: OutlinedButton.icon(
      key: const Key('retry-addresses'),
      onPressed: onRetry,
      icon: const Icon(Icons.refresh),
      label: const Text('Try again'),
    ),
  );
}

class _InlineError extends StatelessWidget {
  const _InlineError({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF1F0),
        borderRadius: BorderRadius.circular(WhyxRadii.small),
        border: Border.all(color: WhyxColors.danger.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, color: WhyxColors.danger),
          const SizedBox(width: 10),
          Expanded(child: Text(message)),
          TextButton(onPressed: onRetry, child: const Text('Retry')),
        ],
      ),
    ),
  );
}

class _CenteredState extends StatelessWidget {
  const _CenteredState({
    super.key,
    required this.icon,
    required this.title,
    required this.description,
    this.action,
  });

  final IconData icon;
  final String title;
  final String description;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Center(
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(28),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: WhyxColors.blueSoft,
                borderRadius: BorderRadius.circular(WhyxRadii.large),
              ),
              child: Icon(icon, size: 34, color: WhyxColors.blue),
            ),
            const SizedBox(height: 20),
            Text(
              title,
              textAlign: TextAlign.center,
              style: Theme.of(
                context,
              ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(
              description,
              textAlign: TextAlign.center,
              style: const TextStyle(color: WhyxColors.textMuted, height: 1.45),
            ),
            if (action != null) ...[const SizedBox(height: 22), action!],
          ],
        ),
      ),
    ),
  );
}
