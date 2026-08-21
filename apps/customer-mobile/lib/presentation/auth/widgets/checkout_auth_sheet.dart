part of '../../app/customer_app.dart';

class CheckoutAuthSheet extends StatefulWidget {
  const CheckoutAuthSheet({
    super.key,
    required this.session,
    required this.title,
    required this.description,
    required this.completionLabel,
    this.initialMobile,
    this.initialName,
    this.api,
  });

  final CustomerSession session;
  final String title;
  final String description;
  final String completionLabel;
  final String? initialMobile;
  final String? initialName;
  final WhyxApi? api;

  @override
  State<CheckoutAuthSheet> createState() => _CheckoutAuthSheetState();
}

class _CheckoutAuthSheetState extends State<CheckoutAuthSheet> {
  final _mobile = TextEditingController();
  final _name = TextEditingController();
  final _otp = TextEditingController();
  late final WhyxApi _api;
  bool _registering = false;
  bool _otpRequested = false;
  bool _busy = false;
  String? _developmentOtp;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _mobile.text = widget.initialMobile?.trim() ?? '';
    _name.text = widget.initialName?.trim() ?? '';
  }

  @override
  void dispose() {
    _mobile.dispose();
    _name.dispose();
    _otp.dispose();
    super.dispose();
  }

  String? _inputError({bool includeOtp = false}) {
    if (_registering && _name.text.trim().length < 2) {
      return 'Enter your full name to create an account.';
    }
    if (!RegExp(r'^[6-9]\d{9}$').hasMatch(_mobile.text.trim())) {
      return 'Enter a valid 10-digit Indian mobile number.';
    }
    if (includeOtp && !RegExp(r'^\d{6}$').hasMatch(_otp.text.trim())) {
      return 'Enter the 6-digit OTP.';
    }
    return null;
  }

  Future<void> _requestOtp() async {
    FocusScope.of(context).unfocus();
    if (_busy) return;
    final inputError = _inputError();
    if (inputError != null) {
      setState(() => _error = inputError);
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
    if (_busy) return;
    final inputError = _inputError(includeOtp: true);
    if (inputError != null) {
      setState(() => _error = inputError);
      return;
    }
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
      Navigator.of(context).pop(true);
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

  void _changeMode(bool registering) {
    if (_busy || registering == _registering) return;
    setState(() {
      _registering = registering;
      _otpRequested = false;
      _developmentOtp = null;
      _error = null;
      _otp.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
        20,
        4,
        20,
        MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
      child: AutofillGroup(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: WhyxColors.blueSoft,
                    borderRadius: BorderRadius.circular(WhyxRadii.medium),
                  ),
                  child: const Icon(
                    Icons.lock_person_outlined,
                    color: WhyxColors.blue,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.title,
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: 5),
                      Text(
                        widget.description,
                        style: const TextStyle(
                          color: WhyxColors.textMuted,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              decoration: BoxDecoration(
                color: WhyxColors.orangeSoft,
                borderRadius: BorderRadius.circular(WhyxRadii.small),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.bookmark_added_outlined,
                    color: WhyxColors.warning,
                    size: 20,
                  ),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Your selections are saved while you sign in.',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            SegmentedButton<bool>(
              segments: const [
                ButtonSegment(value: false, label: Text('Sign in')),
                ButtonSegment(value: true, label: Text('Create account')),
              ],
              selected: {_registering},
              onSelectionChanged: _otpRequested || _busy
                  ? null
                  : (selection) => _changeMode(selection.first),
            ),
            const SizedBox(height: 18),
            if (_registering) ...[
              TextField(
                controller: _name,
                enabled: !_busy && !_otpRequested,
                textCapitalization: TextCapitalization.words,
                textInputAction: TextInputAction.next,
                autofillHints: const [AutofillHints.name],
                decoration: const InputDecoration(
                  labelText: 'Full name',
                  prefixIcon: Icon(Icons.person_outline),
                ),
              ),
              const SizedBox(height: 12),
            ],
            TextField(
              controller: _mobile,
              enabled: !_busy && !_otpRequested,
              keyboardType: TextInputType.phone,
              maxLength: 10,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.telephoneNumberNational],
              decoration: const InputDecoration(
                labelText: 'Mobile number',
                prefixText: '+91 ',
                counterText: '',
              ),
            ),
            if (_otpRequested) ...[
              const SizedBox(height: 12),
              TextField(
                controller: _otp,
                autofocus: true,
                enabled: !_busy,
                keyboardType: TextInputType.number,
                maxLength: 6,
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.oneTimeCode],
                onSubmitted: (_) => _verifyOtp(),
                decoration: InputDecoration(
                  labelText: 'One-time password',
                  prefixIcon: const Icon(Icons.password_outlined),
                  counterText: '',
                  helperText: 'Sent to +91 ${_mobile.text.trim()}',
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
                    'Development OTP: $_developmentOtp. This is visible only when the API explicitly enables development disclosure.',
              ),
            ],
            const SizedBox(height: 18),
            FilledButton.icon(
              onPressed: _busy
                  ? null
                  : (_otpRequested ? _verifyOtp : _requestOtp),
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
                          ? Icons.verified_user_outlined
                          : Icons.sms_outlined,
                    ),
              label: Text(
                _busy
                    ? 'Please wait…'
                    : (_otpRequested
                          ? widget.completionLabel
                          : 'Send secure OTP'),
              ),
            ),
            if (_otpRequested)
              TextButton(
                onPressed: _busy ? null : _requestOtp,
                child: const Text('Send a new OTP'),
              ),
          ],
        ),
      ),
    );
  }
}
