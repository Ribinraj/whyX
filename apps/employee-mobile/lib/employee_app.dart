import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import 'employee_api.dart';
import 'employee_models.dart';
import 'whyx_tokens.dart';

final _defaultAuthSession = EmployeeAuthSession();

class WhyxEmployeeApp extends StatelessWidget {
  const WhyxEmployeeApp({
    super.key,
    required this.preferences,
    this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession? authSession;

  @override
  Widget build(BuildContext context) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: WhyxColors.blue,
      brightness: Brightness.light,
      primary: WhyxColors.navy,
      secondary: WhyxColors.orange,
      surface: WhyxColors.surface,
      error: WhyxColors.danger,
    );
    return MaterialApp(
      title: 'WhyX Professional',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: colorScheme,
        scaffoldBackgroundColor: WhyxColors.canvas,
        fontFamily: 'Roboto',
        textTheme: const TextTheme(
          headlineLarge: TextStyle(
            color: WhyxColors.text,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.9,
          ),
          headlineMedium: TextStyle(
            color: WhyxColors.text,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.6,
          ),
          titleLarge: TextStyle(
            color: WhyxColors.text,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.2,
          ),
          titleMedium: TextStyle(
            color: WhyxColors.text,
            fontWeight: FontWeight.w800,
          ),
          bodyLarge: TextStyle(color: WhyxColors.text, height: 1.45),
          bodyMedium: TextStyle(color: WhyxColors.text, height: 1.4),
          bodySmall: TextStyle(color: WhyxColors.textMuted, height: 1.35),
          labelLarge: TextStyle(fontWeight: FontWeight.w800),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: WhyxColors.canvas,
          foregroundColor: WhyxColors.text,
          elevation: 0,
          scrolledUnderElevation: 0,
          centerTitle: false,
          titleTextStyle: TextStyle(
            color: WhyxColors.text,
            fontSize: 20,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.3,
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: WhyxColors.surface,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 16,
          ),
          labelStyle: const TextStyle(color: WhyxColors.textMuted),
          hintStyle: const TextStyle(color: WhyxColors.textMuted),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.border),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.blue, width: 2),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.danger),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: WhyxColors.navy,
            foregroundColor: Colors.white,
            disabledBackgroundColor: WhyxColors.border,
            disabledForegroundColor: WhyxColors.textMuted,
            minimumSize: const Size(48, 54),
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(WhyxRadii.medium),
            ),
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            foregroundColor: WhyxColors.navy,
            minimumSize: const Size(48, 52),
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
            side: const BorderSide(color: WhyxColors.border),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(WhyxRadii.medium),
            ),
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
        iconButtonTheme: IconButtonThemeData(
          style: IconButton.styleFrom(
            minimumSize: const Size.square(48),
            foregroundColor: WhyxColors.navy,
          ),
        ),
        cardTheme: CardThemeData(
          color: WhyxColors.surface,
          elevation: 0,
          margin: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: WhyxColors.border),
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
          ),
        ),
        navigationBarTheme: NavigationBarThemeData(
          height: 72,
          backgroundColor: WhyxColors.surface,
          indicatorColor: WhyxColors.blueSoft,
          elevation: 0,
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return TextStyle(
              color: selected ? WhyxColors.navy : WhyxColors.textMuted,
              fontSize: 12,
              fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
            );
          }),
          iconTheme: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return IconThemeData(
              color: selected ? WhyxColors.blue : WhyxColors.textMuted,
              size: 25,
            );
          }),
        ),
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          backgroundColor: WhyxColors.navy,
          contentTextStyle: const TextStyle(color: Colors.white),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.small),
          ),
        ),
        bottomSheetTheme: const BottomSheetThemeData(
          backgroundColor: WhyxColors.surface,
          surfaceTintColor: Colors.transparent,
          showDragHandle: true,
        ),
      ),
      home: EmployeeLaunch(
        preferences: preferences,
        authSession: authSession ?? _defaultAuthSession,
      ),
    );
  }
}

class EmployeeLaunch extends StatefulWidget {
  const EmployeeLaunch({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<EmployeeLaunch> createState() => _EmployeeLaunchState();
}

class _EmployeeLaunchState extends State<EmployeeLaunch>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 650),
    )..forward();
    _timer = Timer(const Duration(milliseconds: 950), _routeAfterSplash);
  }

  Future<void> _routeAfterSplash() async {
    await widget.preferences.remove('employeeToken');
    final signedIn = await widget.authSession.hasUsableSession();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => signedIn
            ? EmployeeShell(
                preferences: widget.preferences,
                authSession: widget.authSession,
              )
            : LoginScreen(
                preferences: widget.preferences,
                authSession: widget.authSession,
              ),
      ),
    );
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final content = Semantics(
      label: 'WhyX Professional field operations',
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 172,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(WhyxRadii.large),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x33000000),
                  blurRadius: 28,
                  offset: Offset(0, 14),
                ),
              ],
            ),
            child: Image.asset(
              'assets/brand/whyx-logo.png',
              semanticLabel: 'WhyX',
            ),
          ),
          const SizedBox(height: 30),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: WhyxColors.orange,
              borderRadius: BorderRadius.circular(WhyxRadii.pill),
            ),
            child: const Text(
              'FIELD OPERATIONS',
              style: TextStyle(
                color: Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.2,
              ),
            ),
          ),
          const SizedBox(height: 15),
          const Text(
            'Professional',
            style: TextStyle(
              color: Colors.white,
              fontSize: 27,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.5,
            ),
          ),
          const SizedBox(height: 7),
          const Text(
            'Every visit. Clearly managed.',
            style: TextStyle(color: Color(0xFFCCD4F0), fontSize: 15),
          ),
        ],
      ),
    );
    return Scaffold(
      backgroundColor: WhyxColors.navy,
      body: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [WhyxColors.navyRaised, WhyxColors.navy],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: reduceMotion
                ? content
                : FadeTransition(
                    opacity: CurvedAnimation(
                      parent: _controller,
                      curve: Curves.easeOut,
                    ),
                    child: content,
                  ),
          ),
        ),
      ),
    );
  }
}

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
  bool _otpRequested = false;
  bool _busy = false;
  String? _developmentOtp;
  String? _error;

  EmployeeAuthSession get _authSession =>
      widget.authSession ?? _defaultAuthSession;

  Future<void> _requestOtp() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final data = await _authSession.postPublic('/auth/otp/request', {
        'mobile': _mobile.text.trim(),
        'actorType': 'SYSTEM_USER',
        'purpose': 'LOGIN',
      });
      if (!mounted) return;
      setState(() {
        _otpRequested = true;
        _developmentOtp = data?['developmentOtp']?.toString();
      });
      _otpFocus.requestFocus();
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _error = error.message);
    } on Object {
      if (mounted) {
        setState(
          () => _error =
              'The WhyX service is unavailable. Check your connection and try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verify() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final data = await _authSession.postPublic('/auth/otp/verify', {
        'mobile': _mobile.text.trim(),
        'actorType': 'SYSTEM_USER',
        'otp': _otp.text.trim(),
        'purpose': 'LOGIN',
      });
      final tokens = data?['tokens'];
      if (tokens is! Map<String, dynamic>) {
        throw const ApiFailure(
          message: 'The sign-in response was incomplete. Please try again.',
          code: 'INVALID_AUTH_RESPONSE',
        );
      }
      await _authSession.saveTokens(tokens);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(
          builder: (_) => EmployeeShell(
            preferences: widget.preferences,
            authSession: _authSession,
          ),
        ),
      );
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _error = error.message);
    } on Object {
      if (mounted) {
        setState(
          () => _error =
              'OTP verification failed. Check the code and employee account status.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _changeNumber() {
    if (_busy) return;
    setState(() {
      _otpRequested = false;
      _developmentOtp = null;
      _otp.clear();
      _error = null;
    });
    _mobileFocus.requestFocus();
  }

  @override
  void dispose() {
    _mobile.dispose();
    _otp.dispose();
    _mobileFocus.dispose();
    _otpFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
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
                        borderRadius: BorderRadius.circular(WhyxRadii.medium),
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
                  _otpRequested
                      ? 'Check your messages'
                      : 'Start your field day',
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 10),
                Text(
                  _otpRequested
                      ? 'Enter the 6-digit OTP sent to +91 ${_mobile.text.trim()}.'
                      : 'Sign in with the mobile number registered by your WhyX operations manager.',
                  style: Theme.of(
                    context,
                  ).textTheme.bodyLarge?.copyWith(color: WhyxColors.textMuted),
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
                        enabled: !_otpRequested && !_busy,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.done,
                        autofillHints: const [AutofillHints.telephoneNumber],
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
                          if (!_otpRequested) _requestOtp();
                        },
                      ),
                      if (_otpRequested) ...[
                        const SizedBox(height: 14),
                        TextFormField(
                          key: const Key('employee-otp-field'),
                          controller: _otp,
                          focusNode: _otpFocus,
                          enabled: !_busy,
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
                              RegExp(r'^\d{6}$').hasMatch(value?.trim() ?? '')
                              ? null
                              : 'Enter the 6-digit OTP.',
                          onFieldSubmitted: (_) => _verify(),
                        ),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: TextButton(
                            onPressed: _busy ? null : _changeNumber,
                            child: const Text('Use a different number'),
                          ),
                        ),
                        if (_developmentOtp != null)
                          _InlineNotice(
                            message:
                                'Development OTP: $_developmentOtp. This is shown only when the API explicitly enables development disclosure.',
                            icon: Icons.developer_mode_rounded,
                          ),
                      ],
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        _ErrorNotice(message: _error!),
                      ],
                      const SizedBox(height: 20),
                      _LoadingFilledButton(
                        key: const Key('employee-sign-in-action'),
                        loading: _busy,
                        onPressed: _otpRequested ? _verify : _requestOtp,
                        icon: _otpRequested
                            ? Icons.login_rounded
                            : Icons.sms_outlined,
                        label: _otpRequested
                            ? 'Verify and sign in'
                            : 'Send OTP',
                        loadingLabel: _otpRequested
                            ? 'Verifying securely…'
                            : 'Requesting OTP…',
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
  }
}

class EmployeeShell extends StatefulWidget {
  const EmployeeShell({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<EmployeeShell> createState() => _EmployeeShellState();
}

class _EmployeeShellState extends State<EmployeeShell> {
  int _index = 0;
  late final List<Widget> _pages;

  @override
  void initState() {
    super.initState();
    _pages = [
      JobsDashboard(
        preferences: widget.preferences,
        authSession: widget.authSession,
      ),
      ScheduleScreen(
        preferences: widget.preferences,
        authSession: widget.authSession,
      ),
      const EarningsScreen(),
      EmployeeProfileScreen(
        preferences: widget.preferences,
        authSession: widget.authSession,
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _index, children: _pages),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: WhyxColors.border)),
        ),
        child: NavigationBar(
          selectedIndex: _index,
          onDestinationSelected: (value) => setState(() => _index = value),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.work_outline_rounded),
              selectedIcon: Icon(Icons.work_rounded),
              label: 'Jobs',
              tooltip: 'Assigned jobs',
            ),
            NavigationDestination(
              icon: Icon(Icons.calendar_today_outlined),
              selectedIcon: Icon(Icons.calendar_today_rounded),
              label: 'Schedule',
              tooltip: 'Visit schedule',
            ),
            NavigationDestination(
              icon: Icon(Icons.account_balance_wallet_outlined),
              selectedIcon: Icon(Icons.account_balance_wallet_rounded),
              label: 'Payouts',
              tooltip: 'Earnings and payouts',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline_rounded),
              selectedIcon: Icon(Icons.person_rounded),
              label: 'Profile',
              tooltip: 'Professional profile',
            ),
          ],
        ),
      ),
    );
  }
}

enum _JobFilter { all, action, closed }

class JobsDashboard extends StatefulWidget {
  const JobsDashboard({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<JobsDashboard> createState() => _JobsDashboardState();
}

class _JobsDashboardState extends State<JobsDashboard> {
  bool _loading = true;
  bool _sessionExpired = false;
  String? _loadError;
  List<FieldJob> _jobs = const [];
  List<UnavailableFieldJob> _unavailableJobs = const [];
  _JobFilter _filter = _JobFilter.all;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) {
      setState(() {
        _loading = true;
        _loadError = null;
        _sessionExpired = false;
      });
    }
    try {
      final data = await widget.authSession.get('/employees/me/jobs');
      final payload = EmployeeJobsPayload.fromApiData(data);
      if (!mounted) return;
      setState(() {
        _jobs = payload.jobs;
        _unavailableJobs = payload.unavailableJobs;
      });
    } on SessionExpired catch (error) {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _sessionExpired = true;
        _loadError = error.message;
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _loadError = error.message;
      });
    } on FormatException {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _loadError =
            'The assigned-work response could not be validated. No unverified job data is shown.';
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _loadError = 'Assigned jobs are unavailable. Try again in a moment.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _signInAgain() => _replaceWithLogin(
    context,
    preferences: widget.preferences,
    authSession: widget.authSession,
  );

  List<FieldJob> get _visibleJobs => switch (_filter) {
    _JobFilter.all => _jobs,
    _JobFilter.action =>
      _jobs
          .where((job) => job.status.isAttentionRequired)
          .toList(growable: false),
    _JobFilter.closed =>
      _jobs.where((job) => job.status.isTerminal).toList(growable: false),
  };

  @override
  Widget build(BuildContext context) {
    final todayCount = _jobs.where((job) => job.isScheduledTodayInIndia).length;
    final activeCount = _jobs.where((job) => job.status.isActiveWork).length;
    final actionCount = _jobs
        .where((job) => job.status.isAttentionRequired)
        .length;
    final visibleJobs = _visibleJobs;

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 74,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              _indiaDayLabel(),
              style: Theme.of(
                context,
              ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const Text('Field desk'),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh assigned jobs',
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: WhyxColors.blue,
        child: ListView(
          key: const PageStorageKey('employee-jobs-list'),
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 4, 18, 28),
          children: [
            _DashboardHero(
              greeting: _greeting(),
              actionCount: actionCount,
              activeCount: activeCount,
            ),
            const SizedBox(height: 14),
            LayoutBuilder(
              builder: (context, constraints) {
                final cardWidth = (constraints.maxWidth - 20) / 3;
                return IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SizedBox(
                        width: cardWidth,
                        child: _Metric(
                          label: 'Today',
                          value: '$todayCount',
                          icon: Icons.today_rounded,
                          color: WhyxColors.blue,
                        ),
                      ),
                      const SizedBox(width: 10),
                      SizedBox(
                        width: cardWidth,
                        child: _Metric(
                          label: 'Active',
                          value: '$activeCount',
                          icon: Icons.play_circle_outline_rounded,
                          color: WhyxColors.orange,
                        ),
                      ),
                      const SizedBox(width: 10),
                      SizedBox(
                        width: cardWidth,
                        child: _Metric(
                          label: 'Assigned',
                          value: '${_jobs.length + _unavailableJobs.length}',
                          icon: Icons.assignment_turned_in_outlined,
                          color: WhyxColors.success,
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
            if (_loadError != null) ...[
              const SizedBox(height: 16),
              _StatePanel.error(
                title: 'Jobs unavailable',
                message: _loadError!,
                actionLabel: _sessionExpired ? 'Sign in again' : 'Retry',
                onAction: _sessionExpired ? _signInAgain : _load,
              ),
            ],
            if (_unavailableJobs.isNotEmpty) ...[
              const SizedBox(height: 16),
              _AssignmentDataWarning(jobs: _unavailableJobs),
            ],
            const SizedBox(height: 24),
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Assigned work',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        _loading
                            ? 'Syncing with operations…'
                            : '${visibleJobs.length} ${visibleJobs.length == 1 ? 'work order' : 'work orders'} shown',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  _FilterPill(
                    label: 'All',
                    selected: _filter == _JobFilter.all,
                    onSelected: () => setState(() => _filter = _JobFilter.all),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    label: 'Action needed',
                    count: actionCount,
                    selected: _filter == _JobFilter.action,
                    onSelected: () =>
                        setState(() => _filter = _JobFilter.action),
                  ),
                  const SizedBox(width: 8),
                  _FilterPill(
                    label: 'Closed',
                    selected: _filter == _JobFilter.closed,
                    onSelected: () =>
                        setState(() => _filter = _JobFilter.closed),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            if (_loading)
              const _JobListSkeleton()
            else if (_loadError != null)
              const SizedBox(height: 100)
            else if (visibleJobs.isEmpty)
              _StatePanel.empty(
                title: _jobs.isEmpty ? 'No jobs assigned' : 'Nothing here',
                message: _jobs.isEmpty
                    ? 'New assignments will appear here after operations schedules them.'
                    : 'No work orders match this filter.',
                icon: _jobs.isEmpty
                    ? Icons.event_available_outlined
                    : Icons.filter_alt_off_outlined,
              )
            else
              for (final job in visibleJobs)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: JobCard(
                    key: ValueKey(job.id),
                    job: job,
                    preferences: widget.preferences,
                    authSession: widget.authSession,
                    onReturn: _load,
                  ),
                ),
          ],
        ),
      ),
    );
  }
}

class JobCard extends StatelessWidget {
  const JobCard({
    super.key,
    required this.job,
    required this.preferences,
    required this.authSession,
    this.onReturn,
  });

  final FieldJob job;
  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;
  final Future<void> Function()? onReturn;

  Future<void> _open(BuildContext context) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => JobDetailScreen(
          job: job,
          preferences: preferences,
          authSession: authSession,
        ),
      ),
    );
    await onReturn?.call();
  }

  @override
  Widget build(BuildContext context) {
    final statusColor = _statusColor(job.status);
    return Semantics(
      button: true,
      label:
          '${job.service}, ${job.customer}, ${job.slot}, status ${job.statusLabel}',
      hint: 'Open work order ${job.reference}',
      child: Material(
        color: WhyxColors.surface,
        shape: RoundedRectangleBorder(
          side: BorderSide(
            color: job.status.isAttentionRequired
                ? statusColor.withValues(alpha: 0.45)
                : WhyxColors.border,
          ),
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _open(context),
          child: Padding(
            padding: const EdgeInsets.all(17),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    _StatusPill(status: job.status),
                    const Spacer(),
                    Flexible(
                      child: Text(
                        job.reference,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.end,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 15),
                Text(
                  job.service,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(
                    context,
                  ).textTheme.titleMedium?.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 5),
                Text(
                  job.customer,
                  style: Theme.of(
                    context,
                  ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
                ),
                const SizedBox(height: 15),
                _IconText(
                  icon: Icons.schedule_rounded,
                  text: job.slot,
                  strong: true,
                ),
                const SizedBox(height: 9),
                _IconText(
                  icon: Icons.location_on_outlined,
                  text: job.address,
                  maxLines: 2,
                ),
                const SizedBox(height: 15),
                const Divider(height: 1),
                const SizedBox(height: 13),
                Row(
                  children: [
                    Icon(
                      job.status.isAttentionRequired
                          ? Icons.bolt_rounded
                          : Icons.visibility_outlined,
                      size: 17,
                      color: job.status.isAttentionRequired
                          ? WhyxColors.warning
                          : WhyxColors.blue,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        job.status.isAttentionRequired
                            ? 'Field action available'
                            : 'Open work order',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: job.status.isAttentionRequired
                              ? WhyxColors.warning
                              : WhyxColors.blue,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      size: 20,
                      color: WhyxColors.textMuted,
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

class ScheduleScreen extends StatefulWidget {
  const ScheduleScreen({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<ScheduleScreen> createState() => _ScheduleScreenState();
}

class _ScheduleScreenState extends State<ScheduleScreen> {
  bool _loading = true;
  bool _sessionExpired = false;
  String? _error;
  List<FieldJob> _jobs = const [];
  List<UnavailableFieldJob> _unavailableJobs = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) {
      setState(() {
        _loading = true;
        _sessionExpired = false;
        _error = null;
      });
    }
    try {
      final data = await widget.authSession.get('/employees/me/jobs');
      final payload = EmployeeJobsPayload.fromApiData(data);
      final jobs =
          payload.jobs
              .where((job) => !job.status.isTerminal)
              .toList(growable: false)
            ..sort(
              (first, second) =>
                  first.scheduledStartUtc.compareTo(second.scheduledStartUtc),
            );
      if (!mounted) return;
      setState(() {
        _jobs = jobs;
        _unavailableJobs = payload.unavailableJobs;
      });
    } on SessionExpired catch (error) {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _sessionExpired = true;
        _error = error.message;
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _error = error.message;
      });
    } on FormatException {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _error =
            'The schedule response could not be validated. No unverified visits are shown.';
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _jobs = const [];
        _unavailableJobs = const [];
        _error = 'The live schedule is unavailable. Try again in a moment.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _signInAgain() => _replaceWithLogin(
    context,
    preferences: widget.preferences,
    authSession: widget.authSession,
  );

  @override
  Widget build(BuildContext context) {
    final grouped = <String, List<FieldJob>>{};
    for (final job in _jobs) {
      grouped
          .putIfAbsent(scheduleDateLabel(job.scheduledStartUtc), () => [])
          .add(job);
    }

    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 74,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'VISIT PLAN',
              style: TextStyle(
                fontSize: 11,
                color: WhyxColors.textMuted,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
              ),
            ),
            Text('Schedule'),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh schedule',
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: WhyxColors.blue,
        child: ListView(
          key: const PageStorageKey('employee-schedule-list'),
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 4, 18, 28),
          children: [
            _ScheduleSummary(jobs: _jobs),
            if (_unavailableJobs.isNotEmpty) ...[
              const SizedBox(height: 14),
              _AssignmentDataWarning(jobs: _unavailableJobs),
            ],
            const SizedBox(height: 22),
            if (_error != null)
              _StatePanel.error(
                title: 'Schedule unavailable',
                message: _error!,
                actionLabel: _sessionExpired ? 'Sign in again' : 'Retry',
                onAction: _sessionExpired ? _signInAgain : _load,
              )
            else if (_loading)
              const _JobListSkeleton()
            else if (_jobs.isEmpty)
              const _StatePanel.empty(
                title: 'No scheduled visits',
                message:
                    'There are no active assigned visits on your schedule.',
                icon: Icons.event_available_outlined,
              )
            else
              for (final entry in grouped.entries) ...[
                _ScheduleGroupHeader(
                  label: entry.key,
                  count: entry.value.length,
                ),
                const SizedBox(height: 10),
                for (final job in entry.value)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: JobCard(
                      key: ValueKey('schedule-${job.id}'),
                      job: job,
                      preferences: widget.preferences,
                      authSession: widget.authSession,
                      onReturn: _load,
                    ),
                  ),
                const SizedBox(height: 8),
              ],
          ],
        ),
      ),
    );
  }
}

class EarningsScreen extends StatelessWidget {
  const EarningsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 74,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'READ-ONLY',
              style: TextStyle(
                fontSize: 11,
                color: WhyxColors.textMuted,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
              ),
            ),
            Text('Earnings & payouts'),
          ],
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 8, 18, 30),
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: WhyxColors.navy,
              borderRadius: BorderRadius.circular(WhyxRadii.large),
            ),
            child: const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _DarkIcon(icon: Icons.lock_clock_outlined),
                SizedBox(width: 15),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Earnings unavailable',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                      SizedBox(height: 8),
                      Text(
                        'Payout reporting is not yet connected to the professional API.',
                        style: TextStyle(
                          color: Color(0xFFCCD4F0),
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          const _SectionCard(
            title: 'Data integrity first',
            icon: Icons.shield_outlined,
            child: Text(
              'This screen shows no estimated or demo amounts. Earnings, adjustments and payout status will appear only when the API provides authoritative records.',
              style: TextStyle(color: WhyxColors.textMuted, height: 1.5),
            ),
          ),
          const _SectionCard(
            title: 'Until then',
            icon: Icons.support_agent_rounded,
            child: Column(
              children: [
                _ReadOnlyItem(
                  icon: Icons.receipt_long_outlined,
                  title: 'Ask operations for a statement',
                  subtitle:
                      'Use your employee code and the relevant work-order references.',
                ),
                Divider(height: 24),
                _ReadOnlyItem(
                  icon: Icons.sync_rounded,
                  title: 'No manual balance edits',
                  subtitle:
                      'The app never stores a local payout balance as authoritative.',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class EmployeeProfileScreen extends StatefulWidget {
  const EmployeeProfileScreen({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<EmployeeProfileScreen> createState() => _EmployeeProfileScreenState();
}

class _EmployeeProfileScreenState extends State<EmployeeProfileScreen> {
  bool _loading = true;
  bool _sessionExpired = false;
  bool _signingOut = false;
  String? _error;
  EmployeeProfile? _profile;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) {
      setState(() {
        _loading = true;
        _sessionExpired = false;
        _error = null;
      });
    }
    try {
      final data = await widget.authSession.get('/auth/me');
      if (data is! Map<String, dynamic>) {
        throw const FormatException('Invalid employee profile');
      }
      final profile = EmployeeProfile.fromJson(data);
      if (!mounted) return;
      setState(() => _profile = profile);
    } on SessionExpired catch (error) {
      if (!mounted) return;
      setState(() {
        _profile = null;
        _sessionExpired = true;
        _error = error.message;
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } on FormatException {
      if (!mounted) return;
      setState(
        () => _error =
            'The professional profile response could not be validated.',
      );
    } on Object {
      if (!mounted) return;
      setState(() => _error = 'Professional profile is unavailable.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _confirmSignOut() async {
    if (_signingOut) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text(
          'You will need a new OTP to access assigned work on this device.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Stay signed in'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
    if (confirmed == true) await _signOut();
  }

  Future<void> _signOut() async {
    if (_signingOut) return;
    setState(() => _signingOut = true);
    await widget.authSession.logout();
    if (!mounted) return;
    _replaceWithLogin(
      context,
      preferences: widget.preferences,
      authSession: widget.authSession,
    );
  }

  void _signInAgain() => _replaceWithLogin(
    context,
    preferences: widget.preferences,
    authSession: widget.authSession,
  );

  @override
  Widget build(BuildContext context) {
    final profile = _profile;
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 74,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'ACCOUNT',
              style: TextStyle(
                fontSize: 11,
                color: WhyxColors.textMuted,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.8,
              ),
            ),
            Text('Professional profile'),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _loading ? null : _load,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Refresh profile',
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: WhyxColors.blue,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(18, 4, 18, 30),
          children: [
            if (_loading && profile == null)
              const _ProfileSkeleton()
            else if (_error != null && profile == null)
              _StatePanel.error(
                title: 'Profile unavailable',
                message: _error!,
                actionLabel: _sessionExpired ? 'Sign in again' : 'Retry',
                onAction: _sessionExpired ? _signInAgain : _load,
              )
            else if (profile != null) ...[
              _ProfileHero(profile: profile),
              if (_error != null) ...[
                const SizedBox(height: 12),
                _InlineNotice(
                  message: _error!,
                  icon: Icons.sync_problem_outlined,
                ),
              ],
              const SizedBox(height: 16),
              _SectionCard(
                title: 'Account details',
                icon: Icons.badge_outlined,
                child: Column(
                  children: [
                    _ProfileRow(
                      icon: Icons.confirmation_number_outlined,
                      label: 'Employee code',
                      value: profile.employeeCode,
                    ),
                    const Divider(height: 24),
                    _ProfileRow(
                      icon: Icons.work_outline_rounded,
                      label: 'Engagement',
                      value: profile.employmentLabel,
                    ),
                    const Divider(height: 24),
                    _ProfileRow(
                      icon: Icons.phone_android_rounded,
                      label: 'Registered mobile',
                      value: '+91 ${profile.mobile}',
                    ),
                    if (profile.email != null) ...[
                      const Divider(height: 24),
                      _ProfileRow(
                        icon: Icons.email_outlined,
                        label: 'Email',
                        value: profile.email!,
                      ),
                    ],
                  ],
                ),
              ),
              const _SectionCard(
                title: 'Managed by operations',
                icon: Icons.admin_panel_settings_outlined,
                child: Text(
                  'Skills, service mappings, working area, availability and payout rules are maintained by WhyX operations. Contact your manager to request a correction.',
                  style: TextStyle(color: WhyxColors.textMuted, height: 1.5),
                ),
              ),
              OutlinedButton.icon(
                onPressed: _signingOut ? null : _confirmSignOut,
                icon: _signingOut
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.logout_rounded),
                label: Text(_signingOut ? 'Signing out…' : 'Sign out securely'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _DashboardHero extends StatelessWidget {
  const _DashboardHero({
    required this.greeting,
    required this.actionCount,
    required this.activeCount,
  });

  final String greeting;
  final int actionCount;
  final int activeCount;

  @override
  Widget build(BuildContext context) {
    final summary = actionCount > 0
        ? '$actionCount ${actionCount == 1 ? 'work order needs' : 'work orders need'} your action.'
        : activeCount > 0
        ? '$activeCount ${activeCount == 1 ? 'visit is' : 'visits are'} currently active.'
        : 'Your assigned route is clear and up to date.';
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _DarkIcon(icon: Icons.engineering_rounded),
          const SizedBox(width: 15),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  greeting,
                  style: const TextStyle(
                    color: Color(0xFFCCD4F0),
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Ready for the field?',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 23,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.4,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  summary,
                  style: const TextStyle(color: Color(0xFFCCD4F0), height: 1.4),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  final String label;
  final String value;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '$label: $value',
      child: Container(
        constraints: const BoxConstraints(minHeight: 108),
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.surface,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          border: Border.all(color: WhyxColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, size: 20, color: color),
            const SizedBox(height: 8),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                value,
                style: TextStyle(
                  fontSize: 25,
                  fontWeight: FontWeight.w900,
                  color: color,
                  height: 1,
                ),
              ),
            ),
            const SizedBox(height: 5),
            Text(
              label,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});

  final JobStatus status;

  @override
  Widget build(BuildContext context) {
    final color = _statusColor(status);
    return Semantics(
      label: 'Status: ${status.label}',
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(WhyxRadii.pill),
          border: Border.all(color: color.withValues(alpha: 0.18)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(_statusIcon(status), size: 14, color: color),
            const SizedBox(width: 5),
            Text(
              status.label,
              style: TextStyle(
                color: color,
                fontSize: 11,
                fontWeight: FontWeight.w900,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _IconText extends StatelessWidget {
  const _IconText({
    required this.icon,
    required this.text,
    this.strong = false,
    this.maxLines = 1,
  });

  final IconData icon;
  final String text;
  final bool strong;
  final int maxLines;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: WhyxColors.blue),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            maxLines: maxLines,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: strong ? WhyxColors.text : WhyxColors.textMuted,
              fontWeight: strong ? FontWeight.w700 : FontWeight.w400,
            ),
          ),
        ),
      ],
    );
  }
}

class _FilterPill extends StatelessWidget {
  const _FilterPill({
    required this.label,
    required this.selected,
    required this.onSelected,
    this.count,
  });

  final String label;
  final int? count;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: count == null ? label : '$label, $count',
      child: Material(
        color: selected ? WhyxColors.navy : WhyxColors.surface,
        shape: StadiumBorder(
          side: BorderSide(
            color: selected ? WhyxColors.navy : WhyxColors.border,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onSelected,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    color: selected ? Colors.white : WhyxColors.text,
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                if (count != null) ...[
                  const SizedBox(width: 6),
                  Container(
                    constraints: const BoxConstraints(minWidth: 20),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? Colors.white.withValues(alpha: 0.18)
                          : WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(WhyxRadii.pill),
                    ),
                    child: Text(
                      '$count',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: selected ? Colors.white : WhyxColors.blue,
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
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

class _JobListSkeleton extends StatelessWidget {
  const _JobListSkeleton();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Loading assigned work orders',
      child: ExcludeSemantics(
        child: Column(
          children: List.generate(
            2,
            (index) => const Padding(
              padding: EdgeInsets.only(bottom: 12),
              child: _SkeletonCard(),
            ),
          ),
        ),
      ),
    );
  }
}

class _SkeletonCard extends StatelessWidget {
  const _SkeletonCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 202,
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: WhyxColors.surface,
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        border: Border.all(color: WhyxColors.border),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _SkeletonBox(width: 92, height: 24),
              Spacer(),
              _SkeletonBox(width: 82, height: 12),
            ],
          ),
          SizedBox(height: 20),
          _SkeletonBox(width: 210, height: 18),
          SizedBox(height: 9),
          _SkeletonBox(width: 118, height: 13),
          SizedBox(height: 19),
          _SkeletonBox(width: 240, height: 14),
          SizedBox(height: 11),
          _SkeletonBox(width: 280, height: 14),
        ],
      ),
    );
  }
}

class _SkeletonBox extends StatelessWidget {
  const _SkeletonBox({required this.width, required this.height});

  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(
      color: WhyxColors.border.withValues(alpha: 0.7),
      borderRadius: BorderRadius.circular(WhyxRadii.small),
    ),
  );
}

class _StatePanel extends StatelessWidget {
  const _StatePanel.error({
    required this.title,
    required this.message,
    required this.actionLabel,
    required this.onAction,
  }) : icon = Icons.cloud_off_outlined,
       isError = true;

  const _StatePanel.empty({
    required this.title,
    required this.message,
    required this.icon,
  }) : isError = false,
       actionLabel = null,
       onAction = null;

  final String title;
  final String message;
  final IconData icon;
  final bool isError;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final color = isError ? WhyxColors.warning : WhyxColors.blue;
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          color: isError ? WhyxColors.orangeSoft : WhyxColors.surface,
          borderRadius: BorderRadius.circular(WhyxRadii.large),
          border: Border.all(
            color: isError
                ? WhyxColors.warning.withValues(alpha: 0.5)
                : WhyxColors.border,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 28, color: color),
            ),
            const SizedBox(height: 14),
            Text(
              title,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: Theme.of(
                context,
              ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
            ),
            if (onAction != null) ...[
              const SizedBox(height: 15),
              OutlinedButton.icon(
                onPressed: onAction,
                icon: Icon(
                  isError ? Icons.refresh_rounded : Icons.arrow_forward_rounded,
                ),
                label: Text(actionLabel!),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _AssignmentDataWarning extends StatelessWidget {
  const _AssignmentDataWarning({required this.jobs});

  final List<UnavailableFieldJob> jobs;

  @override
  Widget build(BuildContext context) {
    final references = jobs
        .map((job) {
          final status = job.rawStatus;
          return status == null ? job.reference : '${job.reference} · $status';
        })
        .join('\n');
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: WhyxColors.orangeSoft,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          border: Border.all(color: WhyxColors.warning.withValues(alpha: 0.45)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(
              Icons.report_problem_outlined,
              color: WhyxColors.warning,
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${jobs.length} ${jobs.length == 1 ? 'assignment needs' : 'assignments need'} support',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: WhyxColors.warning,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    'These server records are incomplete, so actions are disabled. Share the references with operations:\n$references',
                    style: Theme.of(
                      context,
                    ).textTheme.bodySmall?.copyWith(color: WhyxColors.text),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _JobHero extends StatelessWidget {
  const _JobHero({
    required this.job,
    required this.status,
    required this.onNavigate,
    required this.onCall,
  });

  final FieldJob job;
  final JobStatus status;
  final VoidCallback? onNavigate;
  final VoidCallback? onCall;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      job.reference,
                      style: const TextStyle(
                        color: Color(0xFFCCD4F0),
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      job.service,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(WhyxRadii.small),
                ),
                child: Icon(_statusIcon(status), color: WhyxColors.orange),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Icon(
                Icons.schedule_rounded,
                size: 17,
                color: Color(0xFFCCD4F0),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  job.slot,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: _statusColor(status).withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(WhyxRadii.pill),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(_statusIcon(status), size: 14, color: Colors.white),
                const SizedBox(width: 6),
                Text(
                  status.label,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          LayoutBuilder(
            builder: (context, constraints) {
              final compact = constraints.maxWidth < 310;
              final navigate = _HeroAction(
                icon: Icons.navigation_rounded,
                label: 'Navigate',
                onPressed: onNavigate,
              );
              final call = _HeroAction(
                icon: Icons.call_outlined,
                label: 'Call customer',
                onPressed: onCall,
              );
              if (compact) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [navigate, const SizedBox(height: 9), call],
                );
              }
              return Row(
                children: [
                  Expanded(child: navigate),
                  const SizedBox(width: 9),
                  Expanded(child: call),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _HeroAction extends StatelessWidget {
  const _HeroAction({
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton.tonalIcon(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        minimumSize: const Size(48, 48),
        backgroundColor: Colors.white,
        foregroundColor: WhyxColors.navy,
        disabledBackgroundColor: Colors.white.withValues(alpha: 0.12),
        disabledForegroundColor: Colors.white54,
      ),
      icon: Icon(icon, size: 19),
      label: Text(label),
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.title,
    required this.icon,
    required this.child,
    this.subtitle,
  });

  final String title;
  final IconData icon;
  final String? subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Material(
        color: WhyxColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          side: const BorderSide(color: WhyxColors.border),
        ),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(17),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(WhyxRadii.small),
                    ),
                    child: Icon(icon, size: 20, color: WhyxColors.blue),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        if (subtitle != null) ...[
                          const SizedBox(height: 3),
                          Text(
                            subtitle!,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

class _ActionRow extends StatelessWidget {
  const _ActionRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.enabled,
    this.trailing,
    this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool enabled;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: enabled,
      enabled: enabled,
      child: InkWell(
        onTap: enabled ? onTap : null,
        borderRadius: BorderRadius.circular(WhyxRadii.small),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 3),
          child: Row(
            children: [
              Icon(
                icon,
                color: enabled ? WhyxColors.blue : WhyxColors.textMuted,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: enabled ? WhyxColors.text : WhyxColors.textMuted,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              trailing ??
                  Icon(
                    enabled
                        ? Icons.chevron_right_rounded
                        : Icons.lock_outline_rounded,
                    size: 21,
                    color: WhyxColors.textMuted,
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MiniBadge extends StatelessWidget {
  const _MiniBadge({required this.label, this.color = WhyxColors.warning});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(WhyxRadii.pill),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 9,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}

class _KeyValueRow extends StatelessWidget {
  const _KeyValueRow({
    required this.label,
    required this.value,
    this.valueColor,
  });

  final String label;
  final String value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Text(
            label,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
          ),
        ),
        const SizedBox(width: 14),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: valueColor ?? WhyxColors.text,
              fontWeight: FontWeight.w900,
            ),
          ),
        ),
      ],
    );
  }
}

class _ScheduleSummary extends StatelessWidget {
  const _ScheduleSummary({required this.jobs});

  final List<FieldJob> jobs;

  @override
  Widget build(BuildContext context) {
    final today = jobs.where((job) => job.isScheduledTodayInIndia).length;
    final active = jobs.where((job) => job.status.isActiveWork).length;
    return Container(
      padding: const EdgeInsets.all(19),
      decoration: BoxDecoration(
        color: WhyxColors.blueSoft,
        borderRadius: BorderRadius.circular(WhyxRadii.large),
        border: Border.all(color: WhyxColors.blue.withValues(alpha: 0.12)),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: const BoxDecoration(
              color: WhyxColors.blue,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.route_rounded, color: Colors.white),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$today today · $active active',
                  style: Theme.of(
                    context,
                  ).textTheme.titleMedium?.copyWith(color: WhyxColors.navy),
                ),
                const SizedBox(height: 4),
                Text(
                  jobs.isEmpty
                      ? 'Pull down to sync the latest visit plan.'
                      : '${jobs.length} open ${jobs.length == 1 ? 'visit' : 'visits'} across your assigned schedule.',
                  style: Theme.of(
                    context,
                  ).textTheme.bodySmall?.copyWith(color: WhyxColors.navy),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ScheduleGroupHeader extends StatelessWidget {
  const _ScheduleGroupHeader({required this.label, required this.count});

  final String label;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(label, style: Theme.of(context).textTheme.titleLarge),
        ),
        _MiniBadge(
          label: '$count ${count == 1 ? 'VISIT' : 'VISITS'}',
          color: WhyxColors.blue,
        ),
      ],
    );
  }
}

class _DarkIcon extends StatelessWidget {
  const _DarkIcon({required this.icon});

  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
      ),
      child: Icon(icon, color: WhyxColors.orange, size: 26),
    );
  }
}

class _ReadOnlyItem extends StatelessWidget {
  const _ReadOnlyItem({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: WhyxColors.blue),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 3),
              Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProfileHero extends StatelessWidget {
  const _ProfileHero({required this.profile});

  final EmployeeProfile profile;

  @override
  Widget build(BuildContext context) {
    final availabilityColor = profile.available
        ? WhyxColors.success
        : WhyxColors.warning;
    return Container(
      padding: const EdgeInsets.all(21),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(
            label: 'Profile initials ${profile.initials}',
            child: CircleAvatar(
              radius: 31,
              backgroundColor: WhyxColors.orange,
              foregroundColor: Colors.white,
              child: Text(
                profile.initials,
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ),
          const SizedBox(width: 15),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  profile.name,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  profile.employmentLabel,
                  style: const TextStyle(color: Color(0xFFCCD4F0)),
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: availabilityColor.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(WhyxRadii.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        profile.available
                            ? Icons.check_circle_rounded
                            : Icons.pause_circle_outline_rounded,
                        size: 15,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        profile.available
                            ? 'Available for assignments'
                            : 'Unavailable for new work',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileRow extends StatelessWidget {
  const _ProfileRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 21, color: WhyxColors.blue),
        const SizedBox(width: 11),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 2),
              Text(
                value,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w800),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProfileSkeleton extends StatelessWidget {
  const _ProfileSkeleton();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Loading professional profile',
      child: ExcludeSemantics(
        child: Column(
          children: [
            Container(
              height: 166,
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                color: WhyxColors.navy,
                borderRadius: BorderRadius.circular(WhyxRadii.large),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 31,
                    backgroundColor: WhyxColors.navyRaised,
                  ),
                  SizedBox(width: 16),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _SkeletonBox(width: 170, height: 20),
                      SizedBox(height: 10),
                      _SkeletonBox(width: 120, height: 13),
                      SizedBox(height: 18),
                      _SkeletonBox(width: 150, height: 26),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            const _SkeletonCard(),
          ],
        ),
      ),
    );
  }
}

class _Eyebrow extends StatelessWidget {
  const _Eyebrow(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: WhyxColors.orangeSoft,
        borderRadius: BorderRadius.circular(WhyxRadii.pill),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: WhyxColors.warning,
          fontSize: 10,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.8,
        ),
      ),
    );
  }
}

class _InlineNotice extends StatelessWidget {
  const _InlineNotice({required this.message, required this.icon});

  final String message;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.orangeSoft,
          borderRadius: BorderRadius.circular(WhyxRadii.small),
          border: Border.all(color: WhyxColors.warning.withValues(alpha: 0.22)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 20, color: WhyxColors.warning),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                message,
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(color: WhyxColors.text),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ErrorNotice extends StatelessWidget {
  const _ErrorNotice({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Error: $message',
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.danger.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(WhyxRadii.small),
          border: Border.all(color: WhyxColors.danger.withValues(alpha: 0.25)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(
              Icons.error_outline_rounded,
              size: 20,
              color: WhyxColors.danger,
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                message,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: WhyxColors.danger,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SecurityNote extends StatelessWidget {
  const _SecurityNote();

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(Icons.shield_outlined, size: 20, color: WhyxColors.success),
        const SizedBox(width: 9),
        Expanded(
          child: Text(
            'Access and refresh tokens are kept in platform-backed secure storage. The app never trusts the legacy plaintext token.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ),
      ],
    );
  }
}

class _LoadingFilledButton extends StatelessWidget {
  const _LoadingFilledButton({
    super.key,
    required this.loading,
    required this.onPressed,
    required this.icon,
    required this.label,
    required this.loadingLabel,
  });

  final bool loading;
  final VoidCallback? onPressed;
  final IconData icon;
  final String label;
  final String loadingLabel;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: loading,
      label: loading ? loadingLabel : label,
      button: true,
      child: FilledButton.icon(
        onPressed: loading ? null : onPressed,
        icon: loading
            ? const SizedBox.square(
                dimension: 19,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: WhyxColors.textMuted,
                ),
              )
            : Icon(icon),
        label: Text(loading ? loadingLabel : label),
      ),
    );
  }
}

void _replaceWithLogin(
  BuildContext context, {
  required SharedPreferences preferences,
  required EmployeeAuthSession authSession,
}) {
  Navigator.of(context).pushAndRemoveUntil(
    MaterialPageRoute<void>(
      builder: (_) =>
          LoginScreen(preferences: preferences, authSession: authSession),
    ),
    (_) => false,
  );
}

Color _statusColor(JobStatus status) => switch (status) {
  JobStatus.created ||
  JobStatus.paymentPending ||
  JobStatus.confirmed ||
  JobStatus.awaitingAssignment ||
  JobStatus.assigned ||
  JobStatus.acknowledged ||
  JobStatus.visitScheduled => WhyxColors.blue,
  JobStatus.enRoute ||
  JobStatus.arrived ||
  JobStatus.serviceStarted ||
  JobStatus.workInProgress ||
  JobStatus.additionalWorkApprovalPending ||
  JobStatus.onHold => WhyxColors.orange,
  JobStatus.serviceCompletedByEmployee ||
  JobStatus.customerConfirmationPending ||
  JobStatus.completed ||
  JobStatus.refunded => WhyxColors.success,
  JobStatus.cancelled || JobStatus.refundPending => WhyxColors.danger,
};

IconData _statusIcon(JobStatus status) => switch (status) {
  JobStatus.assigned => Icons.assignment_ind_outlined,
  JobStatus.acknowledged => Icons.task_alt_rounded,
  JobStatus.visitScheduled => Icons.event_available_outlined,
  JobStatus.enRoute => Icons.navigation_rounded,
  JobStatus.arrived => Icons.location_on_rounded,
  JobStatus.serviceStarted => Icons.play_circle_outline_rounded,
  JobStatus.workInProgress => Icons.handyman_outlined,
  JobStatus.additionalWorkApprovalPending => Icons.hourglass_top_rounded,
  JobStatus.serviceCompletedByEmployee => Icons.done_all_rounded,
  JobStatus.customerConfirmationPending => Icons.fact_check_outlined,
  JobStatus.completed => Icons.verified_rounded,
  JobStatus.cancelled => Icons.cancel_outlined,
  JobStatus.refundPending || JobStatus.refunded => Icons.currency_rupee_rounded,
  JobStatus.onHold => Icons.pause_circle_outline_rounded,
  _ => Icons.info_outline_rounded,
};

String _greeting() {
  final hour = indiaWallTime(DateTime.now().toUtc()).hour;
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

String _indiaDayLabel() {
  final now = indiaWallTime(DateTime.now().toUtc());
  const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${weekdays[now.weekday - 1]}, ${now.day} ${months[now.month - 1]}';
}
