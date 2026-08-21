part of '../../app/customer_app.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.session});

  final CustomerSession session;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _mobile = TextEditingController();
  final _name = TextEditingController();
  final _otp = TextEditingController();
  late final WhyxApi _api;
  bool _registering = false;
  bool _otpRequested = false;
  bool _busy = false;
  bool _checkingSession = false;
  String? _developmentOtp;
  String? _error;
  String? _profileName;

  @override
  void initState() {
    super.initState();
    _api = WhyxApi(session: widget.session);
    widget.session.addListener(_sessionChanged);
    _mobile.text = widget.session.mobile ?? '';
    if (widget.session.isAuthenticated) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _validateSession());
    }
  }

  void _sessionChanged() {
    if (!mounted) return;
    if (_mobile.text.isEmpty && widget.session.mobile != null) {
      _mobile.text = widget.session.mobile!;
    }
    setState(() {});
    if (widget.session.isAuthenticated && _profileName == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _validateSession());
    }
  }

  @override
  void dispose() {
    widget.session.removeListener(_sessionChanged);
    _mobile.dispose();
    _name.dispose();
    _otp.dispose();
    super.dispose();
  }

  Future<void> _validateSession() async {
    if (!widget.session.isAuthenticated || _checkingSession) return;
    setState(() {
      _checkingSession = true;
      _error = null;
    });
    try {
      final profile = await _api.get('/auth/me', authenticated: true);
      if (profile is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_PROFILE_RESPONSE',
          message: 'WhyX returned an unexpected profile response.',
        );
      }
      if (!mounted) return;
      setState(() {
        _profileName = profile['name']?.toString();
        final mobile = profile['mobile']?.toString();
        if (mobile?.isNotEmpty == true) _mobile.text = mobile!;
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX could not validate this session. Check your connection and try again.';
      });
    } finally {
      if (mounted) setState(() => _checkingSession = false);
    }
  }

  Future<void> _requestOtp({bool validateForm = true}) async {
    FocusScope.of(context).unfocus();
    if ((validateForm && _formKey.currentState?.validate() != true) || _busy) {
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
      _developmentOtp = null;
    });
    try {
      final data = await _api.post(
        '/auth/otp/request',
        body: {
          'mobile': _mobile.text.trim(),
          'actorType': 'CUSTOMER',
          'purpose': _registering ? 'REGISTRATION' : 'LOGIN',
        },
      );
      if (data is! Map<String, dynamic> ||
          data['requestId']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_OTP_RESPONSE',
          message: 'WhyX did not confirm the OTP request. Please try again.',
        );
      }
      if (!mounted) return;
      setState(() {
        _otpRequested = true;
        _developmentOtp = data['developmentOtp']?.toString();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('OTP sent to +91 ${_mobile.text.trim()}.')),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX could not request an OTP. Check your connection and try again.';
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verifyOtp() async {
    FocusScope.of(context).unfocus();
    if (_formKey.currentState?.validate() != true || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final data = await _api.post(
        '/auth/otp/verify',
        body: {
          'mobile': _mobile.text.trim(),
          'actorType': 'CUSTOMER',
          'purpose': _registering ? 'REGISTRATION' : 'LOGIN',
          'otp': _otp.text.trim(),
          if (_registering) 'name': _name.text.trim(),
        },
      );
      await widget.session.establishFromVerification(data);
      if (!mounted) return;
      setState(() {
        _otpRequested = false;
        _developmentOtp = null;
        _otp.clear();
        _profileName = _registering ? _name.text.trim() : null;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('You are securely signed in to WhyX.')),
      );
      await _validateSession();
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX could not securely save this session. Check the device security settings and try again.';
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _logout() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final revokedRemotely = await widget.session.logout();
      if (!mounted) return;
      setState(() {
        _profileName = null;
        _otpRequested = false;
        _developmentOtp = null;
        _otp.clear();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            revokedRemotely
                ? 'Signed out securely.'
                : 'Signed out on this device. WhyX could not reach the server to revoke the remote session.',
          ),
        ),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'WhyX could not clear the secure session from this device. Restart the app and try signing out again.';
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _changeMode(bool registering) {
    if (_busy || registering == _registering) return;
    setState(() {
      _registering = registering;
      _otpRequested = false;
      _developmentOtp = null;
      _error = null;
      _otp.clear();
    });
    _formKey.currentState?.reset();
  }

  Widget _signedInView(BuildContext context) {
    final displayMobile = widget.session.mobile ?? _mobile.text;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: WhyxColors.navy,
            borderRadius: BorderRadius.circular(WhyxRadii.large),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.verified_user, color: WhyxColors.orange),
              const SizedBox(height: 18),
              Text(
                _profileName?.isNotEmpty == true
                    ? _profileName!
                    : 'WhyX customer',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                '+91 $displayMobile',
                style: const TextStyle(color: Colors.white70),
              ),
              if (_checkingSession) ...[
                const SizedBox(height: 16),
                const LinearProgressIndicator(color: WhyxColors.orange),
              ],
            ],
          ),
        ),
        if (_error != null) ...[
          const SizedBox(height: 16),
          _Notice(
            message: _error!,
            tone: _NoticeTone.error,
            actionLabel: widget.session.isAuthenticated ? 'Retry' : null,
            onAction: widget.session.isAuthenticated ? _validateSession : null,
          ),
        ],
        const SizedBox(height: 26),
        Text('Your account', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 14),
        Card(
          child: ListTile(
            key: const ValueKey('manage-saved-addresses'),
            minVerticalPadding: 14,
            leading: const Icon(
              Icons.location_on_outlined,
              color: WhyxColors.blue,
            ),
            title: const Text(
              'Saved addresses',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            subtitle: const Text(
              'Add, edit, set a default or remove live account addresses.',
            ),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) =>
                    SavedAddressesScreen(session: widget.session, api: _api),
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        const _Feature(
          icon: Icons.receipt_long_outlined,
          title: 'Bookings and invoices',
          copy:
              'Track confirmed work and its commercial records from your account.',
        ),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          onPressed: _busy ? null : _logout,
          icon: _busy
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.logout),
          label: const Text('Sign out'),
        ),
      ],
    );
  }

  Widget _signedOutView(BuildContext context) {
    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: WhyxColors.navy,
              borderRadius: BorderRadius.circular(WhyxRadii.large),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(WhyxRadii.medium),
                  ),
                  child: const Icon(
                    Icons.person_outline,
                    color: WhyxColors.orange,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  _registering
                      ? 'Create your WhyX account'
                      : 'Your home-service account',
                  style: Theme.of(
                    context,
                  ).textTheme.headlineSmall?.copyWith(color: Colors.white),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Keep addresses, bookings, quote requests and invoices together with password-free OTP access.',
                  style: TextStyle(color: Color(0xFFD7DDF2), height: 1.5),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          const _Notice(
            message:
                'You never need an account to browse services or prepare a booking or quote.',
          ),
          const SizedBox(height: 20),
          SegmentedButton<bool>(
            segments: const [
              ButtonSegment(value: false, label: Text('Sign in')),
              ButtonSegment(value: true, label: Text('Create account')),
            ],
            selected: {_registering},
            onSelectionChanged: (selection) => _changeMode(selection.first),
          ),
          const SizedBox(height: 22),
          if (_registering) ...[
            TextFormField(
              controller: _name,
              enabled: !_busy && !_otpRequested,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.name],
              validator: (value) {
                final name = value?.trim() ?? '';
                if (name.length < 2) return 'Enter your full name.';
                return null;
              },
              decoration: const InputDecoration(
                labelText: 'Full name',
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 14),
          ],
          TextFormField(
            controller: _mobile,
            enabled: !_busy && !_otpRequested,
            keyboardType: TextInputType.phone,
            maxLength: 10,
            textInputAction: _otpRequested
                ? TextInputAction.next
                : TextInputAction.done,
            autofillHints: const [AutofillHints.telephoneNumberNational],
            validator: (value) {
              if (!RegExp(r'^[6-9]\d{9}$').hasMatch(value?.trim() ?? '')) {
                return 'Enter a valid 10-digit Indian mobile number.';
              }
              return null;
            },
            decoration: const InputDecoration(
              labelText: 'Mobile number',
              prefixText: '+91 ',
              counterText: '',
            ),
          ),
          if (_otpRequested) ...[
            const SizedBox(height: 14),
            TextFormField(
              controller: _otp,
              autofocus: true,
              enabled: !_busy,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.oneTimeCode],
              onFieldSubmitted: (_) => _verifyOtp(),
              validator: (value) {
                if (!RegExp(r'^\d{6}$').hasMatch(value?.trim() ?? '')) {
                  return 'Enter the 6-digit OTP.';
                }
                return null;
              },
              decoration: const InputDecoration(
                labelText: 'One-time password',
                prefixIcon: Icon(Icons.password_outlined),
                counterText: '',
              ),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 12),
            _Notice(message: _error!, tone: _NoticeTone.error),
          ],
          if (_developmentOtp != null) ...[
            const SizedBox(height: 12),
            _Notice(
              message:
                  'Development OTP: $_developmentOtp. It is shown only when the API explicitly enables development OTP disclosure.',
            ),
          ],
          const SizedBox(height: 18),
          FilledButton.icon(
            onPressed: _busy
                ? null
                : () => _otpRequested ? _verifyOtp() : _requestOtp(),
            icon: _busy
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : Icon(
                    _otpRequested
                        ? Icons.verified_outlined
                        : Icons.sms_outlined,
                  ),
            label: Text(
              _busy
                  ? 'Please wait…'
                  : (_otpRequested
                        ? (_registering
                              ? 'Verify and create account'
                              : 'Verify and sign in')
                        : 'Send OTP'),
            ),
          ),
          if (_otpRequested)
            TextButton(
              onPressed: _busy ? null : () => _requestOtp(validateForm: false),
              child: const Text('Send a new OTP'),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Account')),
      body: AnimatedSwitcher(
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 200),
        child: widget.session.isAuthenticated
            ? KeyedSubtree(
                key: const ValueKey('signed-in'),
                child: _signedInView(context),
              )
            : KeyedSubtree(
                key: const ValueKey('signed-out'),
                child: _signedOutView(context),
              ),
      ),
    );
  }
}
