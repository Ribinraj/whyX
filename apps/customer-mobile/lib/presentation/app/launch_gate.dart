part of 'customer_app.dart';

class LaunchGate extends StatefulWidget {
  const LaunchGate({
    super.key,
    required this.preferences,
    required this.session,
  });

  final SharedPreferences preferences;
  final CustomerSession session;

  @override
  State<LaunchGate> createState() => _LaunchGateState();
}

class _LaunchGateState extends State<LaunchGate>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animation;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _animation = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1150),
    )..forward();
    _timer = Timer(const Duration(milliseconds: 1550), _continue);
  }

  void _continue() {
    if (!mounted) return;
    final onboarded = widget.preferences.getBool('onboardingComplete') ?? false;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => onboarded
            ? CustomerShell(
                session: widget.session,
                preferences: widget.preferences,
              )
            : OnboardingScreen(
                preferences: widget.preferences,
                session: widget.session,
              ),
      ),
    );
  }

  @override
  void dispose() {
    _timer?.cancel();
    _animation.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return Scaffold(
      backgroundColor: WhyxColors.navy,
      body: Center(
        child: FadeTransition(
          opacity: reduceMotion
              ? const AlwaysStoppedAnimation(1)
              : CurvedAnimation(parent: _animation, curve: Curves.easeOut),
          child: ScaleTransition(
            scale: reduceMotion
                ? const AlwaysStoppedAnimation(1)
                : Tween(begin: 0.86, end: 1.0).animate(
                    CurvedAnimation(
                      parent: _animation,
                      curve: Curves.easeOutBack,
                    ),
                  ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 188,
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(WhyxRadii.large),
                  ),
                  child: Image.asset(
                    'assets/brand/whyx-logo.png',
                    semanticLabel: 'WhyX',
                  ),
                ),
                const SizedBox(height: 30),
                SizedBox(
                  width: 150,
                  child: LinearProgressIndicator(
                    value: reduceMotion ? 1 : null,
                    color: WhyxColors.orange,
                    backgroundColor: Colors.white24,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
                const SizedBox(height: 18),
                const Text(
                  'Trusted help. Right where you live.',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
