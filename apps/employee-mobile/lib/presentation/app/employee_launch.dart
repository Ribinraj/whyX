part of 'employee_app.dart';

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
