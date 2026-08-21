part of '../../app/employee_app.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.preferences, this.authSession});

  final SharedPreferences preferences;
  final EmployeeAuthSession? authSession;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _mobile = TextEditingController();
  final _otp = TextEditingController();
  final _mobileFocus = FocusNode();
  final _otpFocus = FocusNode();
  late final LoginBloc _loginBloc;

  EmployeeAuthSession get _authSession =>
      widget.authSession ?? _defaultAuthSession;

  @override
  void initState() {
    super.initState();
    final authRepository = SessionAuthRepository(_authSession);
    _loginBloc = LoginBloc(
      requestOtp: RequestEmployeeOtp(authRepository),
      verifyOtp: VerifyEmployeeOtp(authRepository),
    );
  }

  Future<void> _requestOtp() async {
    if (_loginBloc.state.isSubmitting || !_form.currentState!.validate()) {
      return;
    }
    _loginBloc.add(LoginOtpRequested(_mobile.text.trim()));
  }

  Future<void> _verify() async {
    if (_loginBloc.state.isSubmitting || !_form.currentState!.validate()) {
      return;
    }
    _loginBloc.add(
      LoginOtpVerified(mobile: _mobile.text.trim(), otp: _otp.text.trim()),
    );
  }

  void _changeNumber() {
    if (_loginBloc.state.isSubmitting) return;
    _loginBloc.add(const LoginMobileChanged());
    _otp.clear();
    _mobileFocus.requestFocus();
  }

  Future<void> _openRegistration() async {
    if (_loginBloc.state.isSubmitting) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => EmployeeRegistrationScreen(authSession: _authSession),
      ),
    );
  }

  @override
  void dispose() {
    _mobile.dispose();
    _otp.dispose();
    _mobileFocus.dispose();
    _otpFocus.dispose();
    _loginBloc.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<LoginBloc, LoginState>(
      bloc: _loginBloc,
      listener: (context, state) {
        if (state.isOtpStep) _otpFocus.requestFocus();
        if (state.isAuthenticated) {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute<void>(
              builder: (_) => EmployeeShell(
                preferences: widget.preferences,
                authSession: _authSession,
              ),
            ),
          );
        }
      },
      builder: (context, loginState) {
        final otpRequested = loginState.isOtpStep;
        final busy = loginState.isSubmitting;
        final developmentOtp = loginState.developmentOtp;
        final error = loginState.errorMessage;
        return Scaffold(
          body: SafeArea(
            child: Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 560),
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(24, 28, 24, 32),
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 104,
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: WhyxColors.surface,
                            borderRadius: BorderRadius.circular(
                              WhyxRadii.medium,
                            ),
                            border: Border.all(color: WhyxColors.border),
                          ),
                          child: Image.asset(
                            'assets/brand/whyx-logo.png',
                            semanticLabel: 'WhyX',
                          ),
                        ),
                        const Spacer(),
                        const _Eyebrow('PROFESSIONAL APP'),
                      ],
                    ),
                    const SizedBox(height: 48),
                    Text(
                      otpRequested
                          ? 'Check your messages'
                          : 'Start your field day',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      otpRequested
                          ? 'Enter the 6-digit OTP sent to +91 ${_mobile.text.trim()}.'
                          : 'Sign in with the mobile number registered by your WhyX operations manager.',
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: WhyxColors.textMuted,
                      ),
                    ),
                    const SizedBox(height: 30),
                    Form(
                      key: _form,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextFormField(
                            key: const Key('employee-mobile-field'),
                            controller: _mobile,
                            focusNode: _mobileFocus,
                            enabled: !otpRequested && !busy,
                            keyboardType: TextInputType.phone,
                            textInputAction: TextInputAction.done,
                            autofillHints: const [
                              AutofillHints.telephoneNumber,
                            ],
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(10),
                            ],
                            decoration: const InputDecoration(
                              labelText: 'Registered mobile number',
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
                            onFieldSubmitted: (_) {
                              if (!otpRequested) _requestOtp();
                            },
                          ),
                          if (otpRequested) ...[
                            const SizedBox(height: 14),
                            TextFormField(
                              key: const Key('employee-otp-field'),
                              controller: _otp,
                              focusNode: _otpFocus,
                              enabled: !busy,
                              keyboardType: TextInputType.number,
                              textInputAction: TextInputAction.done,
                              autofillHints: const [AutofillHints.oneTimeCode],
                              inputFormatters: [
                                FilteringTextInputFormatter.digitsOnly,
                                LengthLimitingTextInputFormatter(6),
                              ],
                              decoration: const InputDecoration(
                                labelText: 'One-time password',
                                prefixIcon: Icon(Icons.password_rounded),
                                counterText: '',
                              ),
                              validator: (value) =>
                                  RegExp(
                                    r'^\d{6}$',
                                  ).hasMatch(value?.trim() ?? '')
                                  ? null
                                  : 'Enter the 6-digit OTP.',
                              onFieldSubmitted: (_) => _verify(),
                            ),
                            Align(
                              alignment: Alignment.centerLeft,
                              child: TextButton(
                                onPressed: busy ? null : _changeNumber,
                                child: const Text('Use a different number'),
                              ),
                            ),
                            if (developmentOtp != null)
                              _InlineNotice(
                                message:
                                    'Development OTP: $developmentOtp. This is shown only when the API explicitly enables development disclosure.',
                                icon: Icons.developer_mode_rounded,
                              ),
                          ],
                          if (error != null) ...[
                            const SizedBox(height: 12),
                            _ErrorNotice(message: error),
                          ],
                          const SizedBox(height: 20),
                          _LoadingFilledButton(
                            key: const Key('employee-sign-in-action'),
                            loading: busy,
                            onPressed: otpRequested ? _verify : _requestOtp,
                            icon: otpRequested
                                ? Icons.login_rounded
                                : Icons.sms_outlined,
                            label: otpRequested
                                ? 'Verify and sign in'
                                : 'Send OTP',
                            loadingLabel: otpRequested
                                ? 'Verifying securely…'
                                : 'Requesting OTP…',
                          ),
                          const SizedBox(height: 12),
                          OutlinedButton.icon(
                            onPressed: busy ? null : _openRegistration,
                            icon: const Icon(Icons.person_add_alt_1_rounded),
                            label: const Text('Register as employee'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 28),
                    const _SecurityNote(),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
