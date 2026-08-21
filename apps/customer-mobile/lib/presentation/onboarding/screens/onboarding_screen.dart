part of '../../app/customer_app.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({
    super.key,
    required this.preferences,
    required this.session,
  });

  final SharedPreferences preferences;
  final CustomerSession session;

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _controller = PageController();
  int _page = 0;

  static const _slides = [
    (
      Icons.location_on_outlined,
      'Help that reaches your home',
      'Use your current location or choose an area. WhyX shows only services available for that pincode.',
    ),
    (
      Icons.event_available_outlined,
      'Book clearly, quote honestly',
      'Choose fixed-price work in minutes. For repairs that need inspection, share details and request a transparent quote.',
    ),
    (
      Icons.verified_user_outlined,
      'Know what happens next',
      'Track assignment, visit and work progress. Approve extra work before it is chargeable and confirm completion yourself.',
    ),
  ];

  Future<void> _finish() async {
    await widget.preferences.setBool('onboardingComplete', true);
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => CustomerShell(
          session: widget.session,
          preferences: widget.preferences,
        ),
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 12, 0),
              child: Row(
                children: [
                  Image.asset(
                    'assets/brand/whyx-logo.png',
                    height: 38,
                    semanticLabel: 'WhyX',
                  ),
                  const Spacer(),
                  TextButton(onPressed: _finish, child: const Text('Skip')),
                ],
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _controller,
                onPageChanged: (value) => setState(() => _page = value),
                itemCount: _slides.length,
                itemBuilder: (context, index) {
                  final slide = _slides[index];
                  return SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(24, 18, 24, 12),
                    child: Column(
                      children: [
                        Container(
                          width: double.infinity,
                          height: 250,
                          decoration: BoxDecoration(
                            color: index == 1
                                ? WhyxColors.orangeSoft
                                : WhyxColors.blueSoft,
                            borderRadius: BorderRadius.circular(32),
                          ),
                          child: Stack(
                            children: [
                              Positioned(
                                right: -30,
                                top: -36,
                                child: Container(
                                  width: 146,
                                  height: 146,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: WhyxColors.surface.withValues(
                                      alpha: 0.46,
                                    ),
                                  ),
                                ),
                              ),
                              Center(
                                child: Container(
                                  width: 132,
                                  height: 132,
                                  decoration: BoxDecoration(
                                    color: WhyxColors.surface,
                                    borderRadius: BorderRadius.circular(38),
                                    boxShadow: [
                                      BoxShadow(
                                        color: WhyxColors.navy.withValues(
                                          alpha: 0.08,
                                        ),
                                        blurRadius: 28,
                                        offset: const Offset(0, 12),
                                      ),
                                    ],
                                  ),
                                  child: Icon(
                                    slide.$1,
                                    size: 66,
                                    color: index == 1
                                        ? WhyxColors.orange
                                        : WhyxColors.blue,
                                  ),
                                ),
                              ),
                              Positioned(
                                left: 16,
                                top: 16,
                                child: _StatusPill(
                                  icon: Icons.auto_awesome_outlined,
                                  label: 'STEP ${index + 1}',
                                  tone: index == 1
                                      ? _StatusTone.warning
                                      : _StatusTone.blue,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 32),
                        Text(
                          slide.$2,
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                        const SizedBox(height: 14),
                        Text(
                          slide.$3,
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodyLarge
                              ?.copyWith(color: WhyxColors.textMuted),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 20),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      _slides.length,
                      (index) => AnimatedContainer(
                        duration: MediaQuery.disableAnimationsOf(context)
                            ? Duration.zero
                            : const Duration(milliseconds: 200),
                        width: index == _page ? 28 : 8,
                        height: 8,
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          color: index == _page
                              ? WhyxColors.orange
                              : WhyxColors.border,
                          borderRadius: BorderRadius.circular(99),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      if (_page > 0) ...[
                        IconButton.outlined(
                          onPressed: () {
                            if (MediaQuery.disableAnimationsOf(context)) {
                              _controller.jumpToPage(_page - 1);
                            } else {
                              _controller.previousPage(
                                duration: const Duration(milliseconds: 240),
                                curve: Curves.easeOut,
                              );
                            }
                          },
                          icon: const Icon(Icons.arrow_back_rounded),
                          tooltip: 'Previous step',
                        ),
                        const SizedBox(width: 12),
                      ],
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: _page == _slides.length - 1
                              ? _finish
                              : () {
                                  if (MediaQuery.disableAnimationsOf(context)) {
                                    _controller.jumpToPage(_page + 1);
                                  } else {
                                    _controller.nextPage(
                                      duration: const Duration(
                                        milliseconds: 240,
                                      ),
                                      curve: Curves.easeOut,
                                    );
                                  }
                                },
                          icon: Icon(
                            _page == _slides.length - 1
                                ? Icons.home_outlined
                                : Icons.arrow_forward_rounded,
                          ),
                          label: Text(
                            _page == _slides.length - 1
                                ? 'Explore services'
                                : 'Continue',
                          ),
                        ),
                      ),
                    ],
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
