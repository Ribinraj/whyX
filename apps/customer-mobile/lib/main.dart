import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'saved_addresses.dart';
import 'whyx_api.dart';
import 'whyx_tokens.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final preferences = await SharedPreferences.getInstance();
  final session = CustomerSession(storage: const SecureSessionStorage());
  await session.restore();
  runApp(WhyxCustomerApp(preferences: preferences, session: session));
}

class WhyxCustomerApp extends StatelessWidget {
  const WhyxCustomerApp({
    super.key,
    required this.preferences,
    required this.session,
  });

  final SharedPreferences preferences;
  final CustomerSession session;

  @override
  Widget build(BuildContext context) {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: WhyxColors.blue,
      brightness: Brightness.light,
      primary: WhyxColors.blue,
      onPrimary: Colors.white,
      secondary: WhyxColors.orange,
      onSecondary: WhyxColors.navy,
      surface: WhyxColors.surface,
      onSurface: WhyxColors.text,
      error: WhyxColors.danger,
    );
    final baseTextTheme = ThemeData.light().textTheme.apply(
      bodyColor: WhyxColors.text,
      displayColor: WhyxColors.navy,
    );
    return MaterialApp(
      title: 'WhyX',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: WhyxColors.canvas,
        colorScheme: colorScheme,
        textTheme: baseTextTheme.copyWith(
          headlineLarge: baseTextTheme.headlineLarge?.copyWith(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w800,
            letterSpacing: -1,
          ),
          headlineMedium: baseTextTheme.headlineMedium?.copyWith(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.7,
          ),
          headlineSmall: baseTextTheme.headlineSmall?.copyWith(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.4,
          ),
          titleLarge: baseTextTheme.titleLarge?.copyWith(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.25,
          ),
          titleMedium: baseTextTheme.titleMedium?.copyWith(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w700,
          ),
          bodyLarge: baseTextTheme.bodyLarge?.copyWith(height: 1.5),
          bodyMedium: baseTextTheme.bodyMedium?.copyWith(height: 1.45),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: WhyxColors.canvas,
          foregroundColor: WhyxColors.navy,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          scrolledUnderElevation: 0,
          centerTitle: false,
          titleTextStyle: TextStyle(
            color: WhyxColors.navy,
            fontSize: 20,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.25,
          ),
        ),
        navigationBarTheme: NavigationBarThemeData(
          height: 72,
          backgroundColor: WhyxColors.surface,
          surfaceTintColor: Colors.transparent,
          indicatorColor: WhyxColors.blueSoft,
          labelTextStyle: WidgetStateProperty.resolveWith(
            (states) => TextStyle(
              color: states.contains(WidgetState.selected)
                  ? WhyxColors.blue
                  : WhyxColors.textMuted,
              fontSize: 12,
              fontWeight: states.contains(WidgetState.selected)
                  ? FontWeight.w800
                  : FontWeight.w600,
            ),
          ),
          iconTheme: WidgetStateProperty.resolveWith(
            (states) => IconThemeData(
              color: states.contains(WidgetState.selected)
                  ? WhyxColors.blue
                  : WhyxColors.textMuted,
            ),
          ),
        ),
        cardTheme: CardThemeData(
          color: WhyxColors.surface,
          surfaceTintColor: Colors.transparent,
          elevation: 0,
          margin: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: WhyxColors.border),
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
          ),
        ),
        dividerTheme: const DividerThemeData(
          color: WhyxColors.border,
          thickness: 1,
          space: 1,
        ),
        bottomSheetTheme: const BottomSheetThemeData(
          backgroundColor: WhyxColors.surface,
          surfaceTintColor: Colors.transparent,
          modalBackgroundColor: WhyxColors.surface,
          showDragHandle: true,
          dragHandleColor: WhyxColors.border,
          dragHandleSize: Size(42, 4),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
        ),
        dialogTheme: DialogThemeData(
          backgroundColor: WhyxColors.surface,
          surfaceTintColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.large),
          ),
        ),
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          backgroundColor: WhyxColors.navy,
          contentTextStyle: const TextStyle(color: Colors.white),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.small),
          ),
        ),
        progressIndicatorTheme: const ProgressIndicatorThemeData(
          color: WhyxColors.blue,
          linearTrackColor: WhyxColors.blueSoft,
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            minimumSize: const Size(48, 52),
            backgroundColor: WhyxColors.blue,
            foregroundColor: Colors.white,
            disabledBackgroundColor: WhyxColors.border,
            disabledForegroundColor: WhyxColors.textMuted,
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(WhyxRadii.medium),
            ),
          ),
        ),
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            minimumSize: const Size(48, 52),
            foregroundColor: WhyxColors.blue,
            side: const BorderSide(color: WhyxColors.border),
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(WhyxRadii.medium),
            ),
          ),
        ),
        textButtonTheme: TextButtonThemeData(
          style: TextButton.styleFrom(
            minimumSize: const Size(48, 48),
            foregroundColor: WhyxColors.blue,
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(WhyxRadii.small),
            ),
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
          floatingLabelStyle: const TextStyle(
            color: WhyxColors.blue,
            fontWeight: FontWeight.w700,
          ),
          helperStyle: const TextStyle(color: WhyxColors.textMuted),
          errorStyle: const TextStyle(
            color: WhyxColors.danger,
            fontWeight: FontWeight.w600,
          ),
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
            borderSide: const BorderSide(color: WhyxColors.blue, width: 1.6),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.danger),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            borderSide: const BorderSide(color: WhyxColors.danger, width: 1.6),
          ),
        ),
      ),
      home: LaunchGate(preferences: preferences, session: session),
    );
  }
}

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

class CustomerShell extends StatefulWidget {
  const CustomerShell({
    super.key,
    required this.session,
    required this.preferences,
  });

  final CustomerSession session;
  final SharedPreferences preferences;

  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    const destinations = [
      NavigationDestination(
        icon: Icon(Icons.home_outlined),
        selectedIcon: Icon(Icons.home),
        label: 'Home',
      ),
      NavigationDestination(
        icon: Icon(Icons.receipt_long_outlined),
        selectedIcon: Icon(Icons.receipt_long),
        label: 'Bookings',
      ),
      NavigationDestination(
        icon: Icon(Icons.request_quote_outlined),
        selectedIcon: Icon(Icons.request_quote),
        label: 'Quotes',
      ),
      NavigationDestination(
        icon: Icon(Icons.person_outline),
        selectedIcon: Icon(Icons.person),
        label: 'Account',
      ),
    ];
    final screens = [
      HomeScreen(session: widget.session, preferences: widget.preferences),
      LiveBookingsScreen(session: widget.session),
      LiveQuotesScreen(session: widget.session),
      ProfileScreen(session: widget.session),
    ];
    return Scaffold(
      body: IndexedStack(index: _index, children: screens),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (value) {
          setState(() => _index = value);
          if (value == 1 && widget.session.isAuthenticated) {
            widget.session.invalidateBookings();
          } else if (value == 2 && widget.session.isAuthenticated) {
            widget.session.invalidateQuotes();
          }
        },
        destinations: destinations,
      ),
    );
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.session,
    required this.preferences,
  });

  final CustomerSession session;
  final SharedPreferences preferences;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late final CatalogueApi _api;
  final _searchController = TextEditingController();
  ResolvedLocation _location = const ResolvedLocation(
    label: 'Choose your location',
    city: '',
    pincode: '',
  );
  bool _loading = false;
  bool _availabilityVerified = false;
  String? _error;
  String _query = '';
  List<ServiceCategory> _categories = CatalogueApi.fallbackCategories;

  @override
  void initState() {
    super.initState();
    _api = CatalogueApi(WhyxApi(session: widget.session));
    WidgetsBinding.instance.addPostFrameCallback((_) => _restoreOrChoose());
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _restoreOrChoose() async {
    final pincode = widget.preferences.getString('serviceLocation.pincode');
    if (pincode == null || !RegExp(r'^[1-9]\d{5}$').hasMatch(pincode)) {
      await _chooseLocation();
      return;
    }
    final latitude = widget.preferences.getDouble('serviceLocation.latitude');
    final longitude = widget.preferences.getDouble('serviceLocation.longitude');
    final restored = ResolvedLocation(
      label:
          widget.preferences.getString('serviceLocation.label') ??
          'Pincode $pincode',
      city: widget.preferences.getString('serviceLocation.city') ?? '',
      pincode: pincode,
      latitude: latitude,
      longitude: longitude,
      deviceLocation:
          widget.preferences.getBool('serviceLocation.deviceLocation') ?? false,
    );
    await _verifyLocation(restored);
  }

  Future<void> _persistLocation(ResolvedLocation location) async {
    await Future.wait([
      widget.preferences.setString('serviceLocation.label', location.label),
      widget.preferences.setString('serviceLocation.city', location.city),
      widget.preferences.setString('serviceLocation.pincode', location.pincode),
      widget.preferences.setBool(
        'serviceLocation.deviceLocation',
        location.deviceLocation,
      ),
      if (location.latitude != null)
        widget.preferences.setDouble(
          'serviceLocation.latitude',
          location.latitude!,
        )
      else
        widget.preferences.remove('serviceLocation.latitude'),
      if (location.longitude != null)
        widget.preferences.setDouble(
          'serviceLocation.longitude',
          location.longitude!,
        )
      else
        widget.preferences.remove('serviceLocation.longitude'),
    ]);
  }

  Future<void> _chooseLocation() async {
    final result = await showModalBottomSheet<ResolvedLocation>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => LocationPickerSheet(api: _api.api),
    );
    if (result == null) return;
    await _verifyLocation(result);
  }

  Future<void> _verifyLocation(ResolvedLocation result) async {
    if (!mounted) return;
    setState(() {
      _location = result;
      _loading = true;
      _availabilityVerified = false;
      _error = null;
    });
    try {
      final catalogue = await _api.categories(result);
      if (!mounted) return;
      setState(() {
        _location = catalogue.location;
        _categories = catalogue.categories;
        _availabilityVerified = true;
      });
      await _persistLocation(catalogue.location);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _categories = CatalogueApi.fallbackCategories;
        _availabilityVerified = false;
        _error =
            '${error.message} The catalogue below is preview-only; booking stays disabled until live availability is verified.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _categories = CatalogueApi.fallbackCategories;
        _availabilityVerified = false;
        _error =
            'Live availability could not be verified. The catalogue below is preview-only; booking stays disabled until the connection is restored.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final normalizedQuery = _query.trim().toLowerCase();
    final compactCatalogue = MediaQuery.sizeOf(context).width < 360;
    final visibleCategories = normalizedQuery.isEmpty
        ? _categories
        : _categories
              .where(
                (category) =>
                    category.name.toLowerCase().contains(normalizedQuery) ||
                    category.description.toLowerCase().contains(
                      normalizedQuery,
                    ),
              )
              .toList(growable: false);
    return CustomScrollView(
      slivers: [
        SliverAppBar(
          pinned: true,
          toolbarHeight: 68,
          backgroundColor: WhyxColors.canvas.withValues(alpha: 0.96),
          title: Row(
            children: [
              Image.asset(
                'assets/brand/whyx-logo.png',
                height: 42,
                semanticLabel: 'WhyX',
              ),
              const Spacer(),
              AnimatedBuilder(
                animation: widget.session,
                builder: (_, _) => Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 7,
                  ),
                  decoration: BoxDecoration(
                    color: widget.session.isAuthenticated
                        ? WhyxColors.blueSoft
                        : WhyxColors.surface,
                    border: Border.all(color: WhyxColors.border),
                    borderRadius: BorderRadius.circular(WhyxRadii.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        widget.session.isAuthenticated
                            ? Icons.verified_user_outlined
                            : Icons.person_outline,
                        size: 17,
                        color: widget.session.isAuthenticated
                            ? WhyxColors.blue
                            : WhyxColors.textMuted,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        widget.session.isAuthenticated ? 'Signed in' : 'Guest',
                        style: TextStyle(
                          color: widget.session.isAuthenticated
                              ? WhyxColors.blue
                              : WhyxColors.textMuted,
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 36),
          sliver: SliverList.list(
            children: [
              Semantics(
                button: true,
                label:
                    'Current service location ${_location.label}. Tap to change.',
                child: InkWell(
                  onTap: _chooseLocation,
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: WhyxColors.surface,
                      border: Border.all(color: WhyxColors.border),
                      borderRadius: BorderRadius.circular(WhyxRadii.medium),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: WhyxColors.blueSoft,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(
                            Icons.location_on_outlined,
                            color: WhyxColors.blue,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'SERVICE LOCATION',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: WhyxColors.textMuted,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.6,
                                ),
                              ),
                              Text(
                                _location.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.keyboard_arrow_down_rounded,
                          color: WhyxColors.textMuted,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              if (!kIsWeb &&
                  _location.latitude != null &&
                  _location.longitude != null) ...[
                const SizedBox(height: 14),
                ClipRRect(
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                  child: SizedBox(
                    height: 156,
                    child: GoogleMap(
                      initialCameraPosition: CameraPosition(
                        target: LatLng(
                          _location.latitude!,
                          _location.longitude!,
                        ),
                        zoom: 15,
                      ),
                      markers: {
                        Marker(
                          markerId: const MarkerId('service-location'),
                          position: LatLng(
                            _location.latitude!,
                            _location.longitude!,
                          ),
                          infoWindow: InfoWindow(title: _location.label),
                        ),
                      },
                      myLocationEnabled: _location.deviceLocation,
                      myLocationButtonEnabled: false,
                      zoomControlsEnabled: false,
                      mapToolbarEnabled: false,
                      liteModeEnabled: true,
                    ),
                  ),
                ),
              ],
              const SizedBox(height: 16),
              Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: WhyxColors.navy,
                  borderRadius: BorderRadius.circular(WhyxRadii.large),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AspectRatio(
                      aspectRatio: 16 / 9,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          Image.asset(
                            'assets/services/home-services-arrival-v2.webp',
                            fit: BoxFit.cover,
                            alignment: Alignment.center,
                            filterQuality: FilterQuality.medium,
                            semanticLabel:
                                'A trusted WhyX home-service professional arriving at a customer’s door',
                          ),
                          Positioned(
                            right: 12,
                            bottom: 12,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 7,
                              ),
                              decoration: BoxDecoration(
                                color: WhyxColors.surface.withValues(
                                  alpha: 0.94,
                                ),
                                borderRadius: BorderRadius.circular(
                                  WhyxRadii.pill,
                                ),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.verified_outlined,
                                    size: 17,
                                    color: WhyxColors.success,
                                  ),
                                  SizedBox(width: 6),
                                  Text(
                                    'Trusted local professionals',
                                    style: TextStyle(
                                      color: WhyxColors.navy,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Padding(
                      padding: EdgeInsets.fromLTRB(22, 20, 22, 22),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Home care, handled.',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 29,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.8,
                              height: 1.12,
                            ),
                          ),
                          SizedBox(height: 9),
                          Text(
                            'Clear options, verified availability and progress you can follow — with no sign-in needed to browse.',
                            style: TextStyle(
                              color: Color(0xFFD7DDF2),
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
              TextField(
                controller: _searchController,
                textInputAction: TextInputAction.search,
                onChanged: (value) => setState(() => _query = value),
                decoration: InputDecoration(
                  labelText: 'Search services',
                  hintText: 'Cleaning, plumbing, repairs…',
                  prefixIcon: const Icon(Icons.search_rounded),
                  suffixIcon: _query.isEmpty
                      ? null
                      : IconButton(
                          onPressed: () {
                            _searchController.clear();
                            setState(() => _query = '');
                          },
                          tooltip: 'Clear service search',
                          icon: const Icon(Icons.close),
                        ),
                ),
              ),
              if (_loading) ...[
                const SizedBox(height: 18),
                const _LoadingPanel(
                  message: 'Checking live services for this pincode…',
                ),
              ],
              if (_error != null) ...[
                const SizedBox(height: 16),
                _Notice(
                  message: _error!,
                  tone: _NoticeTone.error,
                  actionLabel: _location.pincode.isEmpty ? null : 'Retry',
                  onAction: _location.pincode.isEmpty
                      ? null
                      : () => _verifyLocation(_location),
                ),
              ],
              const SizedBox(height: 30),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          normalizedQuery.isEmpty
                              ? 'What does your home need?'
                              : 'Search results',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          normalizedQuery.isEmpty
                              ? 'Explore a category and compare live options.'
                              : '${visibleCategories.length} matching ${visibleCategories.length == 1 ? 'category' : 'categories'}',
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _availabilityVerified
                          ? WhyxColors.blueSoft
                          : WhyxColors.orangeSoft,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      _availabilityVerified
                          ? 'Live for ${_location.pincode}'
                          : 'Preview only',
                      style: TextStyle(
                        color: _availabilityVerified
                            ? WhyxColors.blue
                            : WhyxColors.warning,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (_availabilityVerified && _categories.isEmpty)
                _Unavailable(location: _location)
              else if (visibleCategories.isEmpty)
                _EmptyState(
                  icon: Icons.search_off_rounded,
                  title: 'No services match “${_query.trim()}”',
                  copy:
                      'Try a broader service name, or clear the search to see every category.',
                  actionLabel: 'Clear search',
                  onAction: () {
                    _searchController.clear();
                    setState(() => _query = '');
                  },
                )
              else
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: compactCatalogue ? 1 : 2,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                    childAspectRatio: compactCatalogue ? 1.62 : 0.76,
                  ),
                  itemCount: visibleCategories.length,
                  itemBuilder: (_, index) => ServiceCard(
                    category: visibleCategories[index],
                    location: _location,
                    availabilityVerified: _availabilityVerified,
                    session: widget.session,
                  ),
                ),
              const SizedBox(height: 28),
              const _TrustRow(),
            ],
          ),
        ),
      ],
    );
  }
}

class LocationPickerSheet extends StatefulWidget {
  const LocationPickerSheet({super.key, required this.api});

  final WhyxApi api;

  @override
  State<LocationPickerSheet> createState() => _LocationPickerSheetState();
}

enum _LocationSettingsTarget { locationServices, appPermissions }

class _LocationPickerSheetState extends State<LocationPickerSheet> {
  final _formKey = GlobalKey<FormState>();
  final _controller = TextEditingController();
  final _areaController = TextEditingController();
  final _autocompleteSessionToken =
      'whyx_${DateTime.now().microsecondsSinceEpoch}_location';
  Timer? _areaDebounce;
  bool _locating = false;
  bool _searchingAreas = false;
  bool _resolvingArea = false;
  String? _error;
  _LocationSettingsTarget? _settingsTarget;
  List<LocationSuggestion> _suggestions = const [];

  void _areaChanged(String value) {
    _areaDebounce?.cancel();
    final input = value.trim();
    if (input.length < 3) {
      setState(() {
        _suggestions = const [];
        _searchingAreas = false;
      });
      return;
    }
    _areaDebounce = Timer(const Duration(milliseconds: 350), () {
      _searchAreas(input);
    });
  }

  Future<void> _searchAreas(String input) async {
    if (!mounted || _areaController.text.trim() != input) return;
    setState(() {
      _searchingAreas = true;
      _error = null;
    });
    try {
      final raw = await widget.api.get(
        '/locations/autocomplete',
        query: {'input': input, 'sessionToken': _autocompleteSessionToken},
      );
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_AUTOCOMPLETE_RESPONSE',
          message: 'WhyX returned an unexpected area search response.',
        );
      }
      if (!mounted || _areaController.text.trim() != input) return;
      setState(() {
        _suggestions = raw
            .whereType<Map<String, dynamic>>()
            .map(LocationSuggestion.fromApi)
            .where((suggestion) => suggestion.placeId.isNotEmpty)
            .take(6)
            .toList(growable: false);
      });
    } on ApiFailure catch (error) {
      if (!mounted || _areaController.text.trim() != input) return;
      setState(() {
        _suggestions = const [];
        _error = '${error.message} You can enter a pincode below instead.';
      });
    } finally {
      if (mounted && _areaController.text.trim() == input) {
        setState(() => _searchingAreas = false);
      }
    }
  }

  Future<void> _selectArea(LocationSuggestion suggestion) async {
    if (_resolvingArea) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _resolvingArea = true;
      _error = null;
    });
    try {
      final raw = await widget.api.get(
        '/locations/places/${Uri.encodeComponent(suggestion.placeId)}',
        query: {'sessionToken': _autocompleteSessionToken},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_PLACE_RESPONSE',
          message: 'WhyX returned an unexpected place response.',
        );
      }
      final pin = raw['pincode']?.toString().trim() ?? '';
      if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
        if (!mounted) return;
        setState(() {
          _controller.text = '';
          _error =
              'That place did not include a valid pincode. Enter its 6-digit pincode below.';
        });
        return;
      }
      final latitude = _asDouble(raw['latitude']);
      final longitude = _asDouble(raw['longitude']);
      if (!mounted) return;
      Navigator.of(context).pop(
        ResolvedLocation(
          label: raw['label']?.toString().trim().isNotEmpty == true
              ? raw['label'].toString().trim()
              : suggestion.label,
          city: raw['city']?.toString().trim() ?? '',
          pincode: pin,
          latitude: latitude,
          longitude: longitude,
        ),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = '${error.message} Enter a pincode below to continue.';
      });
    } finally {
      if (mounted) setState(() => _resolvingArea = false);
    }
  }

  Future<void> _currentLocation() async {
    setState(() {
      _locating = true;
      _error = null;
      _settingsTarget = null;
    });
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled()
          .timeout(const Duration(seconds: 4));
      if (!serviceEnabled) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location services are off. Turn them on in device settings, or enter your pincode below.';
          _settingsTarget = _LocationSettingsTarget.locationServices;
        });
        return;
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location permission is blocked for WhyX. Open app settings to allow it, or enter your pincode below.';
          _settingsTarget = _LocationSettingsTarget.appPermissions;
        });
        return;
      }
      if (permission == LocationPermission.denied) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location access was not allowed. You can still enter your area pincode below.';
        });
        return;
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 12),
        ),
      ).timeout(const Duration(seconds: 13));
      final resolved = await widget.api.get(
        '/locations/reverse-geocode',
        query: {
          'latitude': position.latitude.toStringAsFixed(6),
          'longitude': position.longitude.toStringAsFixed(6),
        },
      );
      if (resolved is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_LOCATION_RESPONSE',
          message: 'WhyX could not read the resolved address.',
        );
      }
      final pin = resolved['pincode']?.toString().trim() ?? '';
      if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
        if (!mounted) return;
        setState(() {
          _error =
              'Your position was found, but it did not include a valid Indian pincode. Enter the pincode manually below.';
        });
        return;
      }
      final label = resolved['label']?.toString().trim() ?? '';
      final city = resolved['city']?.toString().trim() ?? '';
      if (!mounted) return;
      Navigator.of(context).pop(
        ResolvedLocation(
          label: label.isEmpty
              ? '${city.isEmpty ? 'Pincode' : city}, $pin'
              : label,
          city: city,
          pincode: pin,
          latitude: position.latitude,
          longitude: position.longitude,
          deviceLocation: true,
        ),
      );
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _error =
            'Location lookup timed out. Move to an open area and retry, or enter your pincode below.';
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = '${error.message} Enter your pincode below to continue.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'We could not determine your location. Retry or enter your pincode below.';
      });
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _openSettings() async {
    final target = _settingsTarget;
    if (target == null) return;
    final opened = target == _LocationSettingsTarget.locationServices
        ? await Geolocator.openLocationSettings()
        : await Geolocator.openAppSettings();
    if (!mounted) return;
    if (!opened) {
      setState(() {
        _error =
            'Settings could not be opened automatically. Open device settings manually, or enter your pincode below.';
      });
    }
  }

  void _submitPincode() {
    FocusScope.of(context).unfocus();
    final pin = _controller.text.trim();
    if (_formKey.currentState?.validate() != true) return;
    Navigator.of(
      context,
    ).pop(ResolvedLocation(label: 'Pincode $pin', city: '', pincode: pin));
  }

  @override
  void dispose() {
    _areaDebounce?.cancel();
    _controller.dispose();
    _areaController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
        20,
        18,
        20,
        MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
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
                  Icons.near_me_outlined,
                  color: WhyxColors.blue,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Where do you need help?',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 5),
                    const Text(
                      'Your pincode determines which teams and services can reach you.',
                      style: TextStyle(
                        color: WhyxColors.textMuted,
                        height: 1.45,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          TextField(
            controller: _areaController,
            enabled: !_resolvingArea,
            textInputAction: TextInputAction.search,
            onChanged: _areaChanged,
            decoration: InputDecoration(
              labelText: 'Search city or area',
              hintText: 'e.g. Vijayanagar, Mysuru',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchingAreas || _resolvingArea
                  ? const Padding(
                      padding: EdgeInsets.all(14),
                      child: SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    )
                  : null,
            ),
          ),
          if (_areaController.text.trim().length >= 3 &&
              !_searchingAreas &&
              _suggestions.isEmpty &&
              _error == null)
            const Padding(
              padding: EdgeInsets.only(top: 10),
              child: Text(
                'No matching areas found. Try another name or enter a pincode below.',
                style: TextStyle(color: WhyxColors.textMuted),
              ),
            ),
          if (_suggestions.isNotEmpty) ...[
            const SizedBox(height: 8),
            Semantics(
              label: '${_suggestions.length} area suggestions',
              child: Material(
                color: WhyxColors.surface,
                clipBehavior: Clip.antiAlias,
                shape: RoundedRectangleBorder(
                  side: const BorderSide(color: WhyxColors.border),
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 220),
                  child: ListView.separated(
                    shrinkWrap: true,
                    itemCount: _suggestions.length,
                    separatorBuilder: (_, _) => const Divider(height: 1),
                    itemBuilder: (_, index) {
                      final suggestion = _suggestions[index];
                      return ListTile(
                        enabled: !_resolvingArea,
                        leading: const Icon(Icons.location_on_outlined),
                        title: Text(suggestion.primaryText),
                        subtitle: suggestion.secondaryText == null
                            ? null
                            : Text(suggestion.secondaryText!),
                        onTap: () => _selectArea(suggestion),
                      );
                    },
                  ),
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          OutlinedButton.icon(
            onPressed: _locating ? null : _currentLocation,
            icon: _locating
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location),
            label: Text(
              _locating ? 'Finding your location…' : 'Use current location',
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Row(
              children: [
                Expanded(child: Divider()),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 12),
                  child: Text('OR'),
                ),
                Expanded(child: Divider()),
              ],
            ),
          ),
          const Text(
            'ENTER PINCODE MANUALLY',
            style: TextStyle(
              color: WhyxColors.textMuted,
              fontSize: 11,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.65,
            ),
          ),
          const SizedBox(height: 10),
          Form(
            key: _formKey,
            child: TextFormField(
              controller: _controller,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              onFieldSubmitted: (_) => _submitPincode(),
              validator: (value) {
                final pin = value?.trim() ?? '';
                if (pin.isEmpty) return 'Enter your 6-digit pincode.';
                if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
                  return 'Enter a valid 6-digit Indian pincode.';
                }
                return null;
              },
              decoration: const InputDecoration(
                labelText: 'Area pincode',
                hintText: 'e.g. 570001',
                prefixIcon: Icon(Icons.pin_drop_outlined),
                counterText: '',
              ),
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            _Notice(message: _error!, tone: _NoticeTone.error),
            if (_settingsTarget != null)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: _openSettings,
                  icon: const Icon(Icons.settings_outlined),
                  label: Text(
                    _settingsTarget == _LocationSettingsTarget.locationServices
                        ? 'Open location settings'
                        : 'Open app settings',
                  ),
                ),
              ),
          ],
          const SizedBox(height: 16),
          FilledButton(
            onPressed: _submitPincode,
            child: const Text('Show services here'),
          ),
        ],
      ),
    );
  }
}

class ServiceCard extends StatelessWidget {
  const ServiceCard({
    super.key,
    required this.category,
    required this.location,
    required this.availabilityVerified,
    required this.session,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final bool availabilityVerified;
  final CustomerSession session;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      enabled: true,
      label:
          '${category.name}. ${category.description}. ${availabilityVerified ? 'Live options available for the verified location.' : 'Category preview; choose a verified location for live options.'}',
      child: InkWell(
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => ServiceDetailScreen(
              category: category,
              location: location,
              session: session,
              availabilityVerified: availabilityVerified,
            ),
          ),
        ),
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: WhyxColors.surface,
            borderRadius: BorderRadius.circular(WhyxRadii.medium),
            border: Border.all(color: WhyxColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Image.asset(
                      category.image,
                      width: double.infinity,
                      fit: BoxFit.cover,
                      semanticLabel: '${category.name} service',
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      category.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            category.priceLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: WhyxColors.blue,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.arrow_forward_rounded,
                          size: 16,
                          color: WhyxColors.blue,
                        ),
                      ],
                    ),
                    if (!availabilityVerified) ...[
                      const SizedBox(height: 6),
                      const Row(
                        children: [
                          Icon(
                            Icons.visibility_outlined,
                            size: 13,
                            color: WhyxColors.warning,
                          ),
                          SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              'Explore preview',
                              style: TextStyle(
                                color: WhyxColors.warning,
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ServiceDetailScreen extends StatefulWidget {
  const ServiceDetailScreen({
    super.key,
    required this.category,
    required this.location,
    required this.session,
    this.availabilityVerified = true,
    this.api,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final CustomerSession session;
  final bool availabilityVerified;
  final WhyxApi? api;

  @override
  State<ServiceDetailScreen> createState() => _ServiceDetailScreenState();
}

class _ServiceDetailScreenState extends State<ServiceDetailScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  String? _error;
  List<FixedServiceOption> _services = const [];

  ServiceCategory get category => widget.category;
  ResolvedLocation get location => widget.location;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    if (widget.availabilityVerified) _loadServices();
  }

  Future<void> _loadServices() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/services',
        query: {
          'pincode': location.pincode,
          'categorySlug': category.slug,
          'page': '1',
          'pageSize': '50',
        },
      );
      final services = _parseCatalogueServices(raw);
      if (services.isEmpty) {
        throw const ApiFailure(
          code: 'NO_LIVE_SERVICES',
          message:
              'No live services are enabled for this category and pincode.',
        );
      }
      if (!mounted) return;
      setState(() => _services = services);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openService(FixedServiceOption service) async {
    if (service.pricingType == 'FIXED') {
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        builder: (_) => NativeBookingSheet(
          category: category,
          location: location,
          session: widget.session,
          api: _api,
          initialServices: _services
              .where((candidate) => candidate.pricingType == 'FIXED')
              .toList(growable: false),
          initialServiceId: service.id,
        ),
      );
      return;
    }
    if (service.pricingType == 'CUSTOM_QUOTE') {
      if (service.slug.isEmpty) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'This live service is missing its quote route. Refresh the catalogue or choose another service.',
            ),
          ),
        );
        return;
      }
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        builder: (_) => NativeQuoteSheet(
          category: category,
          serviceSlug: service.slug,
          location: location,
          session: widget.session,
          api: _api,
        ),
      );
      return;
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          '${service.name} uses an unsupported pricing type (${service.pricingType}). Refresh the catalogue or contact WhyX support.',
        ),
      ),
    );
  }

  String get _pricingSummary {
    final kinds = _services.map((service) => service.pricingType).toSet();
    if (kinds.contains('FIXED') && kinds.contains('CUSTOM_QUOTE')) {
      return 'FIXED + CUSTOM';
    }
    if (kinds.length == 1 && kinds.single == 'CUSTOM_QUOTE') {
      return 'CUSTOM QUOTES';
    }
    if (kinds.length == 1 && kinds.single == 'FIXED') return 'FIXED PRICE';
    return 'LIVE SERVICES';
  }

  String get _primaryActionLabel {
    if (_loading) return 'Loading live services…';
    if (_error != null || _services.isEmpty) return 'Retry live services';
    if (_services.length > 1) return 'Choose a live service';
    return _services.single.pricingType == 'CUSTOM_QUOTE'
        ? 'Start quote request'
        : 'Choose service options';
  }

  Future<void> _handlePrimaryAction() async {
    if (_error != null || _services.isEmpty) {
      await _loadServices();
      return;
    }
    if (_services.length == 1) {
      await _openService(_services.single);
      return;
    }
    final selected = await showModalBottomSheet<FixedServiceOption>(
      context: context,
      useSafeArea: true,
      builder: (sheetContext) => ListView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
        shrinkWrap: true,
        children: [
          const _SheetHeader(
            icon: Icons.home_repair_service_outlined,
            title: 'Choose a live service',
            copy:
                'Fixed-price bookings and custom quotations can live together in one category.',
          ),
          const SizedBox(height: 12),
          ..._services.map(
            (service) => ListTile(
              key: ValueKey('pick-service-${service.id}'),
              contentPadding: EdgeInsets.zero,
              leading: Icon(
                service.pricingType == 'CUSTOM_QUOTE'
                    ? Icons.edit_note_outlined
                    : Icons.sell_outlined,
                color: WhyxColors.blue,
              ),
              title: Text(service.name),
              subtitle: Text(service.customerPriceLabel),
              trailing: const Icon(Icons.arrow_forward_rounded),
              onTap: () => Navigator.pop(sheetContext, service),
            ),
          ),
        ],
      ),
    );
    if (selected != null && mounted) await _openService(selected);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(category.name)),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          color: WhyxColors.surface,
          border: Border(top: BorderSide(color: WhyxColors.border)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  !widget.availabilityVerified
                      ? 'Choose a verified service location to see live options.'
                      : widget.session.isAuthenticated
                      ? 'Your account is ready for checkout.'
                      : 'Browse freely — OTP is only needed when you submit.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: !widget.availabilityVerified || _loading
                      ? null
                      : _handlePrimaryAction,
                  icon: Icon(
                    _services.length == 1 &&
                            _services.single.pricingType == 'CUSTOM_QUOTE'
                        ? Icons.edit_note_outlined
                        : Icons.tune_outlined,
                  ),
                  label: Text(_primaryActionLabel),
                ),
              ],
            ),
          ),
        ),
      ),
      body: ListView(
        children: [
          AspectRatio(
            aspectRatio: 16 / 10,
            child: Image.asset(
              category.image,
              fit: BoxFit.cover,
              semanticLabel: '${category.name} service',
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 34),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _StatusPill(
                      icon: Icons.sell_outlined,
                      label: _pricingSummary,
                      tone: _StatusTone.blue,
                    ),
                    _StatusPill(
                      icon: Icons.location_on_outlined,
                      label: location.pincode.isEmpty
                          ? 'LOCATION NEEDED'
                          : location.pincode,
                      tone: widget.availabilityVerified
                          ? _StatusTone.success
                          : _StatusTone.warning,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  category.name,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 8),
                Text(
                  category.priceLabel,
                  style: const TextStyle(
                    color: WhyxColors.blue,
                    fontWeight: FontWeight.w800,
                    fontSize: 17,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  category.description,
                  style: const TextStyle(
                    height: 1.55,
                    color: WhyxColors.textMuted,
                  ),
                ),
                if (!widget.availabilityVerified) ...[
                  const SizedBox(height: 18),
                  const _Notice(
                    message:
                        'You can explore this category now. Return to Home and verify a serviceable pincode to load live options or start a request.',
                  ),
                ],
                const SizedBox(height: 24),
                if (widget.availabilityVerified) ...[
                  Text(
                    'Live services',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Every currently enabled service and option for this pincode appears here.',
                    style: TextStyle(color: WhyxColors.textMuted, height: 1.45),
                  ),
                  const SizedBox(height: 14),
                  if (_loading)
                    const _LoadingPanel(message: 'Loading live services…')
                  else if (_error != null)
                    _Notice(
                      message: _error!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _loadServices,
                    )
                  else
                    ..._services.map(
                      (service) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _LiveCatalogueServiceCard(
                          service: service,
                          onOpen: () => _openService(service),
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                ],
                const _ServiceAssurance(
                  icon: Icons.fact_check_outlined,
                  title: 'The right path for every job',
                  copy:
                      'Choose fixed-price work for an upfront total or a custom quotation when the scope needs assessment.',
                ),
                const SizedBox(height: 28),
                Text(
                  'The WhyX promise',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 16),
                const _Feature(
                  icon: Icons.verified_outlined,
                  title: 'WhyX quality checks',
                  copy:
                      'Clear scope, trained professionals and a traceable service timeline.',
                ),
                const _Feature(
                  icon: Icons.payments_outlined,
                  title: 'No surprise additions',
                  copy:
                      'Additional work needs your approval before it becomes chargeable.',
                ),
                _Feature(
                  icon: widget.availabilityVerified
                      ? Icons.location_on_outlined
                      : Icons.travel_explore_outlined,
                  title: widget.availabilityVerified
                      ? 'Live availability verified'
                      : 'Explore before you commit',
                  copy: widget.availabilityVerified
                      ? 'This category is enabled for the selected pincode. Exact serviceability is checked again at checkout.'
                      : 'Category details remain open to guests. Live options appear after a pincode is verified.',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LiveCatalogueServiceCard extends StatelessWidget {
  const _LiveCatalogueServiceCard({
    required this.service,
    required this.onOpen,
  });

  final FixedServiceOption service;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final custom = service.pricingType == 'CUSTOM_QUOTE';
    final unsupported = !custom && service.pricingType != 'FIXED';
    return Semantics(
      container: true,
      label:
          '${service.name}. ${service.customerPriceLabel}. ${service.variants.length} options and ${service.addOns.length} add-ons.',
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: WhyxColors.surface,
          border: Border.all(color: WhyxColors.border),
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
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
                        service.name,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      if (service.description.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          service.description,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                _StatusPill(
                  icon: custom ? Icons.edit_note_outlined : Icons.sell_outlined,
                  label: custom
                      ? 'CUSTOM QUOTE'
                      : unsupported
                      ? service.pricingType.replaceAll('_', ' ')
                      : 'FIXED PRICE',
                  tone: unsupported ? _StatusTone.warning : _StatusTone.blue,
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              service.customerPriceLabel,
              style: const TextStyle(
                color: WhyxColors.blue,
                fontWeight: FontWeight.w800,
              ),
            ),
            if (service.variants.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text(
                'Service options',
                style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
              ),
              const SizedBox(height: 5),
              ...service.variants.map(
                (variant) => Text(
                  '${variant.name} · ${_rupees(variant.pricePaise)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
            if (service.addOns.isNotEmpty) ...[
              const SizedBox(height: 10),
              const Text(
                'Available add-ons',
                style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
              ),
              const SizedBox(height: 5),
              ...service.addOns.map(
                (addon) => Text(
                  '${addon.name} · ${_rupees(addon.pricePaise)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
            const SizedBox(height: 14),
            Align(
              alignment: Alignment.centerRight,
              child: FilledButton.tonalIcon(
                key: ValueKey('open-service-${service.id}'),
                onPressed: unsupported ? null : onOpen,
                icon: Icon(
                  custom ? Icons.edit_note_outlined : Icons.tune_outlined,
                ),
                label: Text(
                  custom ? 'Build quote request' : 'Configure booking',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<bool> _requireAuthenticationAtBoundary(
  BuildContext context, {
  required CustomerSession session,
  required String title,
  required String description,
  required String completionLabel,
  String? initialMobile,
  String? initialName,
}) async {
  if (session.isAuthenticated) return true;
  final authenticated = await showModalBottomSheet<bool>(
    context: context,
    useRootNavigator: true,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => CheckoutAuthSheet(
      session: session,
      title: title,
      description: description,
      completionLabel: completionLabel,
      initialMobile: initialMobile,
      initialName: initialName,
    ),
  );
  return authenticated == true && session.isAuthenticated;
}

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

class CheckoutIdempotencyScope {
  CheckoutIdempotencyScope({int Function()? nowMicros})
    : _nowMicros = nowMicros ?? (() => DateTime.now().microsecondsSinceEpoch);

  final int Function() _nowMicros;
  String? _signature;
  String? _key;

  String keyFor({required String subject, required String signature}) {
    if (_key == null || _signature != signature) {
      _signature = signature;
      final safeSubject = subject.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '-');
      final candidate = 'mobile:$safeSubject:${_nowMicros()}';
      _key = candidate.length <= 100 ? candidate : candidate.substring(0, 100);
    }
    return _key!;
  }

  void complete() {
    _signature = null;
    _key = null;
  }
}

class NativeBookingSheet extends StatefulWidget {
  const NativeBookingSheet({
    super.key,
    required this.category,
    required this.location,
    required this.session,
    this.api,
    this.initialServices,
    this.initialServiceId,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final CustomerSession session;
  final WhyxApi? api;
  final List<FixedServiceOption>? initialServices;
  final String? initialServiceId;

  @override
  State<NativeBookingSheet> createState() => _NativeBookingSheetState();
}

class _NativeBookingSheetState extends State<NativeBookingSheet> {
  final _formKey = GlobalKey<FormState>();
  final _recipientName = TextEditingController();
  final _mobile = TextEditingController();
  final _houseBuilding = TextEditingController();
  final _street = TextEditingController();
  final _landmark = TextEditingController();
  final _locality = TextEditingController();
  final _instructions = TextEditingController();
  late final WhyxApi _api;
  bool _loading = true;
  bool _submitting = false;
  String? _error;
  List<FixedServiceOption> _services = const [];
  FixedServiceOption? _service;
  String? _variantId;
  Set<String> _addonIds = const {};
  DateTime _date = DateTime.now().add(const Duration(days: 1));
  int _slotHour = 10;
  int _quantity = 1;
  String? _savedAddressId;
  String? _savedAddressLabel;
  final _checkoutAttempt = CheckoutIdempotencyScope();

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _mobile.text = widget.session.mobile ?? '';
    final initial = widget.initialServices;
    if (initial != null) {
      _applyServices(initial);
      _loading = false;
    } else {
      _loadServices();
    }
  }

  @override
  void dispose() {
    _recipientName.dispose();
    _mobile.dispose();
    _houseBuilding.dispose();
    _street.dispose();
    _landmark.dispose();
    _locality.dispose();
    _instructions.dispose();
    super.dispose();
  }

  Future<void> _loadServices() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/services',
        query: {
          'pincode': widget.location.pincode,
          'categorySlug': widget.category.slug,
          'page': '1',
          'pageSize': '50',
        },
      );
      final services = _parseCatalogueServices(raw)
          .where((service) => service.pricingType == 'FIXED')
          .toList(growable: false);
      if (services.isEmpty) {
        throw const ApiFailure(
          code: 'NO_FIXED_SERVICES',
          message:
              'No fixed-price service is enabled for this category and pincode.',
        );
      }
      if (!mounted) return;
      setState(() => _applyServices(services));
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _applyServices(List<FixedServiceOption> rawServices) {
    final services = rawServices
        .where((service) => service.pricingType == 'FIXED')
        .toList(growable: false);
    _services = services;
    if (services.isEmpty) {
      _service = null;
      _variantId = null;
      _addonIds = <String>{};
      _error =
          'No fixed-price service is enabled for this category and pincode.';
      return;
    }
    final requestedId = widget.initialServiceId;
    final selected = requestedId == null
        ? services.first
        : services.where((service) => service.id == requestedId).firstOrNull ??
              services.first;
    _service = selected;
    _variantId = selected.variants.firstOrNull?.id;
    _addonIds = <String>{};
  }

  void _selectService(FixedServiceOption service) {
    setState(() {
      _service = service;
      _variantId = service.variants.firstOrNull?.id;
      _addonIds = <String>{};
    });
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime.now().add(const Duration(days: 1)),
      lastDate: DateTime.now().add(const Duration(days: 60)),
    );
    if (picked != null && mounted) setState(() => _date = picked);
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
            '${address.label} is in ${address.pincode}. Choose an address in ${widget.location.pincode} for this service.';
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

  Future<Map<String, dynamic>> _createBookingAddress() async {
    final raw = await _api.post(
      '/customers/me/addresses',
      authenticated: true,
      body: {
        'label': 'Service address',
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
    if (service.basePricePaise == null &&
        service.variants.isNotEmpty &&
        _variantId == null) {
      setState(() => _error = 'Select a service option.');
      return;
    }
    final authenticated = await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to review your booking',
      description:
          'We use a secure mobile OTP before saving your address, checking the live total and creating the booking.',
      completionLabel: 'Verify and continue',
      initialMobile: _mobile.text,
      initialName: _recipientName.text,
    );
    if (!mounted || !authenticated) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final addressId =
          _savedAddressId ??
          await _createBookingAddress().then(
            (address) => address['id'].toString(),
          );

      final initialCart = await _api.get('/cart', authenticated: true);
      if (initialCart is! Map<String, dynamic> ||
          initialCart['token']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_CART_RESPONSE',
          message: 'WhyX did not create a secure cart.',
        );
      }
      final cartToken = initialCart['token'].toString();
      // Replace the active cart atomically so an abandoned earlier review or a
      // web cart can never be silently included in this booking.
      final cartRaw = await _api.put(
        '/cart/items',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken},
        body: {
          'pincode': widget.location.pincode,
          'items': [
            {
              'serviceId': service.id,
              if (_variantId != null) 'variantId': _variantId,
              'quantity': _quantity,
              'addOns': _addonIds
                  .map((id) => {'addonId': id, 'quantity': 1})
                  .toList(growable: false),
            },
          ],
        },
      );
      if (cartRaw is! Map<String, dynamic> ||
          cartRaw['token']?.toString().isEmpty != false ||
          cartRaw['grandTotalPaise'] is! num) {
        throw const ApiFailure(
          code: 'INVALID_CART_RESPONSE',
          message: 'WhyX did not return server-priced cart totals.',
        );
      }

      // The selected wall-clock slot is always interpreted in Asia/Kolkata,
      // independently of the phone's configured time zone.
      final scheduledStart = DateTime.utc(
        _date.year,
        _date.month,
        _date.day,
        _slotHour,
      ).subtract(const Duration(hours: 5, minutes: 30)).toIso8601String();
      final checkoutBody = <String, Object?>{
        'addressId': addressId,
        'scheduledStart': scheduledStart,
        'paymentMethod': 'CASH',
        if (_instructions.text.trim().isNotEmpty)
          'customerInstructions': _instructions.text.trim(),
      };
      final previewRaw = await _api.post(
        '/checkout/preview',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken},
        body: checkoutBody,
      );
      if (previewRaw is! Map<String, dynamic> ||
          previewRaw['grandTotalPaise'] is! num) {
        throw const ApiFailure(
          code: 'INVALID_CHECKOUT_PREVIEW',
          message: 'WhyX did not confirm the checkout total and schedule.',
        );
      }

      if (!mounted) return;
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('Confirm live booking'),
          content: Text(
            '${service.name}\n${_shortDateTime(DateTime.parse(scheduledStart))}\nServer total: ${_rupees(_asInt(previewRaw['grandTotalPaise']))}\n\nPay cash after service. Once created, the booking will await professional assignment.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Review'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('Confirm booking'),
            ),
          ],
        ),
      );
      if (confirmed != true) return;

      final idempotencyKey = _checkoutAttempt.keyFor(
        subject: widget.session.subject ?? 'customer',
        signature: _checkoutIntentSignature(service),
      );
      final bookingRaw = await _api.post(
        '/checkout',
        authenticated: true,
        headers: {'X-Cart-Token': cartToken, 'Idempotency-Key': idempotencyKey},
        body: checkoutBody,
      );
      if (bookingRaw is! Map<String, dynamic> ||
          bookingRaw['id']?.toString().isEmpty != false ||
          bookingRaw['reference']?.toString().isEmpty != false ||
          bookingRaw['status']?.toString().isEmpty != false) {
        throw const ApiFailure(
          code: 'INVALID_CHECKOUT_RESPONSE',
          message: 'WhyX did not confirm the booking creation.',
        );
      }
      _checkoutAttempt.complete();
      widget.session.invalidateBookings();
      if (!mounted) return;
      Navigator.of(context).pop();
      await showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          icon: const Icon(
            Icons.check_circle,
            color: WhyxColors.blue,
            size: 46,
          ),
          title: const Text('Booking confirmed'),
          content: Text(
            bookingRaw['status'] == 'AWAITING_ASSIGNMENT'
                ? '${bookingRaw['reference']} is awaiting professional assignment. Pay cash after the service. Open Bookings for the live status timeline.'
                : '${bookingRaw['reference']} was created with status ${_readableStatus(bookingRaw['status'].toString())}. Open Bookings for the live status timeline.',
          ),
          actions: [
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Done'),
            ),
          ],
        ),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  String? _required(String? value, String label) {
    if ((value?.trim().length ?? 0) < 2) return 'Enter $label.';
    return null;
  }

  String _checkoutIntentSignature(FixedServiceOption service) => [
    service.id,
    _variantId ?? '',
    (_addonIds.toList()..sort()).join(','),
    _quantity,
    _date.year,
    _date.month,
    _date.day,
    _slotHour,
    _savedAddressId ?? '',
    _recipientName.text.trim(),
    _mobile.text.trim(),
    _houseBuilding.text.trim(),
    _street.text.trim(),
    _landmark.text.trim(),
    _locality.text.trim(),
    widget.location.city,
    widget.location.pincode,
    _instructions.text.trim(),
    'CASH',
  ].join('|');

  @override
  Widget build(BuildContext context) {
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
                child: _LoadingPanel(message: 'Loading live service options…'),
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
                      icon: Icons.home_repair_service_outlined,
                      title: 'Build your service visit',
                      copy:
                          'Compare live options for ${widget.location.pincode}. Nothing is saved until checkout.',
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 14),
                      _Notice(
                        message: _error!,
                        tone: _NoticeTone.error,
                        actionLabel: _services.isEmpty ? 'Retry' : null,
                        onAction: _services.isEmpty ? _loadServices : null,
                      ),
                    ],
                    if (_services.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.tune_outlined,
                        title: 'Choose the work',
                        copy:
                            'Every option and add-on is available to browse as a guest.',
                      ),
                      const SizedBox(height: 14),
                      DropdownButtonFormField<String>(
                        initialValue: _service?.id,
                        decoration: const InputDecoration(labelText: 'Service'),
                        items: _services
                            .map(
                              (service) => DropdownMenuItem(
                                value: service.id,
                                child: Text(service.name),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (id) => _selectService(
                                _services.firstWhere(
                                  (service) => service.id == id,
                                ),
                              ),
                      ),
                      if (_service?.basePricePaise != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          'Base price ${_rupees(_service!.basePricePaise!)}',
                          style: const TextStyle(
                            color: WhyxColors.blue,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                      if (_service?.variants.isNotEmpty == true) ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          initialValue: _variantId,
                          decoration: const InputDecoration(
                            labelText: 'Service option',
                          ),
                          items: _service!.variants
                              .map(
                                (variant) => DropdownMenuItem(
                                  value: variant.id,
                                  child: Text(
                                    '${variant.name} · ${_rupees(variant.pricePaise)}',
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: _submitting
                              ? null
                              : (value) => setState(() => _variantId = value),
                        ),
                      ],
                      const SizedBox(height: 12),
                      DropdownButtonFormField<int>(
                        initialValue: _quantity,
                        decoration: const InputDecoration(
                          labelText: 'Quantity',
                        ),
                        items: [1, 2, 3, 4]
                            .map(
                              (value) => DropdownMenuItem(
                                value: value,
                                child: Text('$value'),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (value) => setState(() => _quantity = value ?? 1),
                      ),
                      if (_service?.addOns.isNotEmpty == true) ...[
                        const SizedBox(height: 18),
                        const Text(
                          'Optional add-ons',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        ..._service!.addOns.map(
                          (addon) => CheckboxListTile(
                            contentPadding: EdgeInsets.zero,
                            activeColor: WhyxColors.blue,
                            value: _addonIds.contains(addon.id),
                            title: Text(addon.name),
                            subtitle: Text(_rupees(addon.pricePaise)),
                            onChanged: _submitting
                                ? null
                                : (checked) => setState(() {
                                    final next = {..._addonIds};
                                    if (checked == true) {
                                      next.add(addon.id);
                                    } else {
                                      next.remove(addon.id);
                                    }
                                    _addonIds = next;
                                  }),
                          ),
                        ),
                      ],
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.calendar_month_outlined,
                        title: 'Choose a visit time',
                        copy:
                            'Times are shown in IST and rechecked before confirmation.',
                      ),
                      const SizedBox(height: 14),
                      OutlinedButton.icon(
                        onPressed: _submitting ? null : _pickDate,
                        icon: const Icon(Icons.calendar_month_outlined),
                        label: Text(
                          '${_date.day.toString().padLeft(2, '0')}/${_date.month.toString().padLeft(2, '0')}/${_date.year}',
                        ),
                      ),
                      const SizedBox(height: 10),
                      DropdownButtonFormField<int>(
                        initialValue: _slotHour,
                        decoration: const InputDecoration(
                          labelText: 'Start time',
                        ),
                        items: [9, 10, 12, 14, 16]
                            .map(
                              (hour) => DropdownMenuItem(
                                value: hour,
                                child: Text(
                                  '${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}',
                                ),
                              ),
                            )
                            .toList(),
                        onChanged: _submitting
                            ? null
                            : (value) =>
                                  setState(() => _slotHour = value ?? 10),
                      ),
                      const SizedBox(height: 24),
                      const _FormSectionHeading(
                        icon: Icons.location_on_outlined,
                        title: 'Where should we visit?',
                        copy:
                            'Your address stays on this screen until secure checkout.',
                      ),
                      const SizedBox(height: 14),
                      if (widget.session.isAuthenticated) ...[
                        OutlinedButton.icon(
                          key: const ValueKey('booking-use-saved-address'),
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
                        key: const ValueKey('booking-recipient-name'),
                        controller: _recipientName,
                        textCapitalization: TextCapitalization.words,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.name],
                        onChanged: _addressChanged,
                        validator: (value) =>
                            _required(value, 'the recipient name'),
                        decoration: const InputDecoration(
                          labelText: 'Recipient name',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        key: const ValueKey('booking-contact-mobile'),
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
                        key: const ValueKey('booking-house-building'),
                        controller: _houseBuilding,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        validator: (value) =>
                            _required(value, 'house or building'),
                        decoration: const InputDecoration(
                          labelText: 'House / building',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _street,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Street (optional)',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _landmark,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Landmark (optional)',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        key: const ValueKey('booking-locality'),
                        controller: _locality,
                        onChanged: _addressChanged,
                        textInputAction: TextInputAction.next,
                        validator: (value) => _required(value, 'the locality'),
                        decoration: InputDecoration(
                          labelText: 'Locality',
                          helperText:
                              '${widget.location.city.isEmpty ? 'Mysuru' : widget.location.city}, Karnataka ${widget.location.pincode}',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _instructions,
                        maxLength: 500,
                        minLines: 2,
                        maxLines: 3,
                        decoration: const InputDecoration(
                          labelText: 'Instructions (optional)',
                          alignLabelWithHint: true,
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
                                  ? 'Ready for secure checkout. WhyX will calculate the authoritative total before you confirm.'
                                  : 'No account needed to configure. A mobile OTP is requested only after you tap Continue to checkout.',
                              tone: widget.session.isAuthenticated
                                  ? _NoticeTone.success
                                  : _NoticeTone.info,
                            ),
                            const SizedBox(height: 14),
                            FilledButton.icon(
                              onPressed: _submitting ? null : _submit,
                              icon: _submitting
                                  ? const SizedBox.square(
                                      dimension: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Icon(Icons.lock_open_outlined),
                              label: Text(
                                _submitting
                                    ? 'Validating with WhyX…'
                                    : (widget.session.isAuthenticated
                                          ? 'Review live total'
                                          : 'Continue to checkout'),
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

class FixedServiceOption {
  const FixedServiceOption({
    required this.id,
    required this.slug,
    required this.name,
    required this.description,
    required this.pricingType,
    required this.basePricePaise,
    required this.variants,
    required this.addOns,
  });

  final String id;
  final String slug;
  final String name;
  final String description;
  final String pricingType;
  final int? basePricePaise;
  final List<FixedVariant> variants;
  final List<FixedAddon> addOns;

  factory FixedServiceOption.fromApi(Map<String, dynamic> raw) =>
      FixedServiceOption(
        id: raw['id']?.toString() ?? '',
        slug: raw['slug']?.toString() ?? '',
        name: raw['name']?.toString() ?? 'Home service',
        description: raw['shortDescription']?.toString() ?? '',
        pricingType: raw['pricingType']?.toString() ?? '',
        basePricePaise: raw['basePricePaise'] is num
            ? (raw['basePricePaise'] as num).toInt()
            : null,
        variants: raw['variants'] is List<dynamic>
            ? (raw['variants'] as List<dynamic>)
                  .whereType<Map<String, dynamic>>()
                  .map(FixedVariant.fromApi)
                  .toList(growable: false)
            : const [],
        addOns: raw['addOns'] is List<dynamic>
            ? (raw['addOns'] as List<dynamic>)
                  .whereType<Map<String, dynamic>>()
                  .map(FixedAddon.fromApi)
                  .toList(growable: false)
            : const [],
      );

  String get customerPriceLabel {
    if (pricingType == 'CUSTOM_QUOTE') return 'Assessment-based quotation';
    if (basePricePaise != null) return 'From ${_rupees(basePricePaise!)}';
    if (variants.isNotEmpty) {
      final minimum = variants
          .map((variant) => variant.pricePaise)
          .reduce((left, right) => left < right ? left : right);
      return 'Options from ${_rupees(minimum)}';
    }
    return 'Live price at checkout';
  }
}

List<FixedServiceOption> _parseCatalogueServices(Object? raw) {
  final serviceList = raw is List<dynamic>
      ? raw
      : (raw is Map<String, dynamic> && raw['items'] is List<dynamic>
            ? raw['items'] as List<dynamic>
            : null);
  if (serviceList == null) {
    throw const ApiFailure(
      code: 'INVALID_SERVICE_RESPONSE',
      message: 'WhyX returned an unexpected live-service list.',
    );
  }
  return serviceList
      .whereType<Map<String, dynamic>>()
      .map(FixedServiceOption.fromApi)
      .where((service) => service.id.isNotEmpty && service.name.isNotEmpty)
      .toList(growable: false);
}

class FixedVariant {
  const FixedVariant({
    required this.id,
    required this.name,
    required this.pricePaise,
  });

  final String id;
  final String name;
  final int pricePaise;

  factory FixedVariant.fromApi(Map<String, dynamic> raw) => FixedVariant(
    id: raw['id']?.toString() ?? '',
    name: raw['name']?.toString() ?? 'Option',
    pricePaise: _asInt(raw['pricePaise']),
  );
}

class FixedAddon {
  const FixedAddon({
    required this.id,
    required this.name,
    required this.pricePaise,
  });

  final String id;
  final String name;
  final int pricePaise;

  factory FixedAddon.fromApi(Map<String, dynamic> raw) => FixedAddon(
    id: raw['id']?.toString() ?? '',
    name: raw['name']?.toString() ?? 'Add-on',
    pricePaise: _asInt(raw['pricePaise']),
  );
}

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

class LiveBookingsScreen extends StatefulWidget {
  const LiveBookingsScreen({super.key, required this.session, this.api});

  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<LiveBookingsScreen> createState() => _LiveBookingsScreenState();
}

class _LiveBookingsScreenState extends State<LiveBookingsScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  bool _reloadRequested = false;
  late bool _wasAuthenticated;
  late int _observedRevision;
  String? _error;
  List<LiveBooking> _bookings = const [];

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _wasAuthenticated = widget.session.isAuthenticated;
    _observedRevision = widget.session.bookingsRevision;
    widget.session.addListener(_sessionChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    widget.session.removeListener(_sessionChanged);
    super.dispose();
  }

  void _sessionChanged() {
    if (!mounted) return;
    final authenticated = widget.session.isAuthenticated;
    final revision = widget.session.bookingsRevision;
    final shouldReload =
        authenticated && (!_wasAuthenticated || revision != _observedRevision);
    _wasAuthenticated = authenticated;
    _observedRevision = revision;
    if (!authenticated) {
      _reloadRequested = false;
      setState(() {
        _bookings = const [];
        _error = null;
      });
    } else if (shouldReload) {
      _load();
    }
  }

  Future<void> _load() async {
    if (!widget.session.isAuthenticated) return;
    if (_loading) {
      _reloadRequested = true;
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/bookings',
        query: const {'page': '1', 'pageSize': '50'},
        authenticated: true,
      );
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_BOOKING_RESPONSE',
          message: 'WhyX returned an unexpected booking list.',
        );
      }
      if (!mounted || !widget.session.isAuthenticated) return;
      setState(() {
        _bookings = raw
            .whereType<Map<String, dynamic>>()
            .map(LiveBooking.fromApi)
            .toList(growable: false);
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) {
        final reload = _reloadRequested && widget.session.isAuthenticated;
        _reloadRequested = false;
        setState(() => _loading = false);
        if (reload) unawaited(_load());
      }
    }
  }

  Future<void> _signIn() async {
    await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to view your bookings',
      description:
          'Your booking history and live visit updates are protected with a secure mobile OTP.',
      completionLabel: 'Verify and view bookings',
      initialMobile: widget.session.mobile,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your bookings'),
        actions: [
          IconButton(
            onPressed: _loading || !widget.session.isAuthenticated
                ? null
                : _load,
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh live bookings',
          ),
        ],
      ),
      body: !widget.session.isAuthenticated
          ? _AccountRequiredState(
              icon: Icons.calendar_month_outlined,
              title: 'Sign in to see bookings',
              copy:
                  'Track confirmed visits, live status updates and totals from your secure WhyX account.',
              actionLabel: 'Sign in with OTP',
              onAction: _signIn,
            )
          : _loading && _bookings.isEmpty
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(message: 'Loading your bookings…'),
              ),
            )
          : _error != null && _bookings.isEmpty
          ? _RemoteErrorState(message: _error!, onRetry: _load)
          : _bookings.isEmpty
          ? const _AccountRequiredState(
              icon: Icons.event_available_outlined,
              title: 'No live bookings yet',
              copy:
                  'Your API-confirmed bookings will appear here after checkout succeeds.',
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                itemCount: _bookings.length + (_error == null ? 0 : 1),
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (_, index) {
                  if (_error != null && index == 0) {
                    return _Notice(
                      message: _error!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _load,
                    );
                  }
                  final booking = _bookings[index - (_error == null ? 0 : 1)];
                  return _BookingCard(
                    booking: booking,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => BookingDetailScreen(
                          session: widget.session,
                          booking: booking,
                          api: _api,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}

class BookingDetailScreen extends StatefulWidget {
  const BookingDetailScreen({
    super.key,
    required this.session,
    required this.booking,
    this.api,
  });

  final CustomerSession session;
  final LiveBooking booking;
  final WhyxApi? api;

  @override
  State<BookingDetailScreen> createState() => _BookingDetailScreenState();
}

class _BookingDetailScreenState extends State<BookingDetailScreen> {
  final _reviewText = TextEditingController();
  late final WhyxApi _api;
  bool _loading = true;
  String? _loadError;
  String? _artifactError;
  String? _actionError;
  String? _success;
  String? _busyAction;
  BookingDetailRecord? _detail;
  BookingInvoiceSnapshot? _invoice;
  BookingReviewSnapshot? _review;
  int _overallRating = 5;
  int _professionalismRating = 5;
  int _qualityRating = 5;
  int _punctualityRating = 5;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _reviewText.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _loadError = null;
      _artifactError = null;
    });
    try {
      final raw = await _api.get(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}',
        authenticated: true,
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_BOOKING_RESPONSE',
          message: 'WhyX returned an unexpected booking record.',
        );
      }
      if (!mounted) return;
      final detail = BookingDetailRecord.fromApi(raw);
      setState(() => _detail = detail);
      if (detail.status == 'COMPLETED') await _loadCompletedArtifacts(detail);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _loadError = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadCompletedArtifacts(BookingDetailRecord detail) async {
    BookingInvoiceSnapshot? invoice = detail.invoice;
    BookingReviewSnapshot? review;
    String? artifactError;
    try {
      final invoiceRaw = await _api.get(
        '/bookings/${Uri.encodeComponent(detail.id)}/invoice',
        authenticated: true,
      );
      if (invoiceRaw is Map<String, dynamic>) {
        invoice = BookingInvoiceSnapshot.fromApi(invoiceRaw);
      }
    } on ApiFailure catch (error) {
      if (error.code != 'INVOICE_NOT_AVAILABLE') {
        artifactError = 'Invoice: ${error.message}';
      }
    }
    try {
      final reviewRaw = await _api.get(
        '/bookings/${Uri.encodeComponent(detail.id)}/review',
        authenticated: true,
      );
      if (reviewRaw is Map<String, dynamic>) {
        review = BookingReviewSnapshot.fromApi(reviewRaw);
      }
    } on ApiFailure catch (error) {
      if (error.code != 'REVIEW_NOT_FOUND') {
        artifactError = [?artifactError, 'Review: ${error.message}'].join('\n');
      }
    }
    if (!mounted) return;
    setState(() {
      _invoice = invoice;
      _review = review;
      _artifactError = artifactError;
    });
  }

  Future<void> _confirmCompletion() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirm service completion?'),
        content: const Text(
          'Confirm only after you have reviewed the completed work. WhyX will close the booking and issue the final invoice.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Not yet'),
          ),
          FilledButton(
            key: const ValueKey('booking-confirm-completion-dialog'),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirm completed'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await _runAction('complete', () async {
      await _api.post(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}/status',
        authenticated: true,
        body: {'status': 'COMPLETED'},
      );
      widget.session.invalidateBookings();
      if (mounted) {
        setState(() => _success = 'Service completion confirmed.');
      }
      await _load();
    });
  }

  Future<void> _decideAdditionalWork(
    AdditionalWorkSnapshot proposal,
    bool approved,
  ) async {
    final reason = TextEditingController();
    final proceed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(approved ? 'Approve additional work?' : 'Reject proposal?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              approved
                  ? 'The booking total will increase by ${_rupees(proposal.totalPaise)}.'
                  : 'The proposal will be declined and the booking total will not change.',
            ),
            const SizedBox(height: 16),
            TextField(
              key: const ValueKey('additional-work-reason'),
              controller: reason,
              maxLength: 1000,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Reason or note (optional)',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const ValueKey('additional-work-confirm-decision'),
            onPressed: () => Navigator.pop(context, true),
            child: Text(approved ? 'Approve' : 'Reject'),
          ),
        ],
      ),
    );
    final note = reason.text.trim();
    reason.dispose();
    if (proceed != true || !mounted) return;
    await _runAction('additional-${proposal.id}', () async {
      await _api.post(
        '/bookings/${Uri.encodeComponent(widget.booking.id)}'
        '/additional-work/${Uri.encodeComponent(proposal.id)}/decision',
        authenticated: true,
        body: {'approved': approved, if (note.isNotEmpty) 'reason': note},
      );
      widget.session.invalidateBookings();
      if (mounted) {
        setState(
          () => _success = approved
              ? 'Additional work approved. The live booking total was refreshed.'
              : 'Additional work declined.',
        );
      }
      await _load();
    });
  }

  Future<void> _submitReview() async {
    final ratings = [
      _overallRating,
      _professionalismRating,
      _qualityRating,
      _punctualityRating,
    ];
    if (ratings.any((rating) => rating < 1 || rating > 5)) {
      setState(
        () => _actionError = 'Choose a rating from 1 to 5 for every category.',
      );
      return;
    }
    await _runAction('review', () async {
      try {
        final raw = await _api.post(
          '/bookings/${Uri.encodeComponent(widget.booking.id)}/review',
          authenticated: true,
          body: {
            'overallRating': _overallRating,
            'professionalismRating': _professionalismRating,
            'qualityRating': _qualityRating,
            'punctualityRating': _punctualityRating,
            if (_reviewText.text.trim().isNotEmpty)
              'reviewText': _reviewText.text.trim(),
          },
        );
        if (raw is! Map<String, dynamic>) {
          throw const ApiFailure(
            code: 'INVALID_REVIEW_RESPONSE',
            message: 'WhyX did not return the saved review.',
          );
        }
        if (!mounted) return;
        setState(() {
          _review = BookingReviewSnapshot.fromApi(raw);
          _success = 'Thank you. Your review was saved once for this booking.';
        });
      } on ApiFailure catch (error) {
        if (error.code != 'REVIEW_ALREADY_EXISTS') rethrow;
        final existing = await _api.get(
          '/bookings/${Uri.encodeComponent(widget.booking.id)}/review',
          authenticated: true,
        );
        if (existing is! Map<String, dynamic>) rethrow;
        if (!mounted) return;
        setState(() {
          _review = BookingReviewSnapshot.fromApi(existing);
          _success =
              'Your existing review is shown below; no duplicate was created.';
        });
      }
    });
  }

  Future<void> _runAction(
    String action,
    Future<void> Function() operation,
  ) async {
    if (_busyAction != null) return;
    setState(() {
      _busyAction = action;
      _actionError = null;
      _success = null;
    });
    try {
      await operation();
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _actionError = error.message);
    } finally {
      if (mounted) setState(() => _busyAction = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = _detail;
    return Scaffold(
      appBar: AppBar(title: Text(widget.booking.reference)),
      body: _loading && detail == null
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(
                  message: 'Loading complete booking record…',
                ),
              ),
            )
          : _loadError != null && detail == null
          ? _RemoteErrorState(message: _loadError!, onRetry: _load)
          : detail == null
          ? const SizedBox.shrink()
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                key: const ValueKey('booking-detail-scroll'),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
                children: [
                  _BookingDetailHero(detail: detail),
                  if (_success != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _success!, tone: _NoticeTone.success),
                  ],
                  if (_actionError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _actionError!, tone: _NoticeTone.error),
                  ],
                  if (_artifactError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(
                      message: _artifactError!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _load,
                    ),
                  ],
                  if (detail.status == 'CUSTOMER_CONFIRMATION_PENDING') ...[
                    const SizedBox(height: 20),
                    _BookingCompletionCard(
                      busy: _busyAction == 'complete',
                      onConfirm: _confirmCompletion,
                    ),
                  ],
                  ...detail.additionalWork
                      .where((proposal) => proposal.status == 'PROPOSED')
                      .map(
                        (proposal) => Padding(
                          padding: const EdgeInsets.only(top: 20),
                          child: _AdditionalWorkDecisionCard(
                            proposal: proposal,
                            busy: _busyAction == 'additional-${proposal.id}',
                            onApprove: () =>
                                _decideAdditionalWork(proposal, true),
                            onReject: () =>
                                _decideAdditionalWork(proposal, false),
                          ),
                        ),
                      ),
                  const SizedBox(height: 24),
                  _BookingAddressCard(address: detail.address),
                  const SizedBox(height: 20),
                  _BookingProfessionalCard(assignment: detail.assignment),
                  const SizedBox(height: 20),
                  _BookingCommercialCard(detail: detail),
                  const SizedBox(height: 20),
                  _BookingPaymentCard(payment: detail.latestPayment),
                  if (detail.status == 'COMPLETED') ...[
                    const SizedBox(height: 20),
                    _BookingInvoiceCard(invoice: _invoice),
                    const SizedBox(height: 20),
                    _BookingReviewCard(
                      review: _review,
                      reviewText: _reviewText,
                      overallRating: _overallRating,
                      professionalismRating: _professionalismRating,
                      qualityRating: _qualityRating,
                      punctualityRating: _punctualityRating,
                      busy: _busyAction == 'review',
                      onOverallChanged: (value) =>
                          setState(() => _overallRating = value),
                      onProfessionalismChanged: (value) =>
                          setState(() => _professionalismRating = value),
                      onQualityChanged: (value) =>
                          setState(() => _qualityRating = value),
                      onPunctualityChanged: (value) =>
                          setState(() => _punctualityRating = value),
                      onSubmit: _submitReview,
                    ),
                  ],
                  const SizedBox(height: 24),
                  const _FormSectionHeading(
                    icon: Icons.history_outlined,
                    title: 'Live status timeline',
                    copy:
                        'Server-recorded booking transitions in chronological order.',
                  ),
                  const SizedBox(height: 14),
                  if (detail.timeline.isEmpty)
                    const _Notice(
                      message:
                          'WhyX has not recorded a status transition for this booking yet.',
                    )
                  else
                    ...detail.timeline.map(
                      (entry) => _TimelineEntry(entry: entry),
                    ),
                ],
              ),
            ),
    );
  }
}

class BookingDetailRecord {
  const BookingDetailRecord({
    required this.id,
    required this.reference,
    required this.status,
    required this.scheduledStart,
    required this.scheduledEnd,
    required this.address,
    required this.items,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.additionalWorkPaise,
    required this.grandTotalPaise,
    required this.amountPaidPaise,
    required this.currency,
    required this.latestPayment,
    required this.assignment,
    required this.timeline,
    required this.additionalWork,
    required this.invoice,
  });

  final String id;
  final String reference;
  final String status;
  final DateTime? scheduledStart;
  final DateTime? scheduledEnd;
  final BookingAddressSnapshot address;
  final List<BookingLineSnapshot> items;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int additionalWorkPaise;
  final int grandTotalPaise;
  final int amountPaidPaise;
  final String currency;
  final BookingPaymentSnapshot? latestPayment;
  final BookingAssignmentSnapshot? assignment;
  final List<BookingTimelineEntry> timeline;
  final List<AdditionalWorkSnapshot> additionalWork;
  final BookingInvoiceSnapshot? invoice;

  factory BookingDetailRecord.fromApi(Map<String, dynamic> raw) {
    final address = raw['addressSnapshot'] is Map<String, dynamic>
        ? raw['addressSnapshot'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final payment = _mapRows(raw['payments']).firstOrNull;
    final assignment = _mapRows(raw['assignments']).firstOrNull;
    final invoice = raw['invoice'];
    return BookingDetailRecord(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      status: raw['status']?.toString() ?? 'CREATED',
      scheduledStart: DateTime.tryParse(
        raw['scheduledStart']?.toString() ?? '',
      ),
      scheduledEnd: DateTime.tryParse(raw['scheduledEnd']?.toString() ?? ''),
      address: BookingAddressSnapshot.fromApi(address),
      items: _mapRows(
        raw['items'],
      ).map(BookingLineSnapshot.fromApi).toList(growable: false),
      subtotalPaise: _asInt(raw['subtotalPaise']),
      discountPaise: _asInt(raw['discountPaise']),
      taxPaise: _asInt(raw['taxPaise']),
      additionalWorkPaise: _asInt(raw['additionalWorkPaise']),
      grandTotalPaise: _asInt(raw['grandTotalPaise']),
      amountPaidPaise: _asInt(raw['amountPaidPaise']),
      currency: raw['currency']?.toString() ?? 'INR',
      latestPayment: payment == null
          ? null
          : BookingPaymentSnapshot.fromApi(payment),
      assignment: assignment == null
          ? null
          : BookingAssignmentSnapshot.fromApi(assignment),
      timeline: _mapRows(
        raw['statusHistory'],
      ).map(BookingTimelineEntry.fromApi).toList(growable: false),
      additionalWork: _mapRows(
        raw['additionalWork'],
      ).map(AdditionalWorkSnapshot.fromApi).toList(growable: false),
      invoice: invoice is Map<String, dynamic>
          ? BookingInvoiceSnapshot.fromApi(invoice)
          : null,
    );
  }
}

class BookingAddressSnapshot {
  const BookingAddressSnapshot({
    required this.recipientName,
    required this.mobile,
    required this.lines,
  });

  final String recipientName;
  final String mobile;
  final List<String> lines;

  factory BookingAddressSnapshot.fromApi(Map<String, dynamic> raw) {
    final addressLines = <String>[
      [raw['houseBuilding'], raw['street']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(', '),
      raw['landmark']?.toString().trim() ?? '',
      [raw['locality'], raw['city']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(', '),
      [raw['state'], raw['pincode']]
          .where((part) => part?.toString().trim().isNotEmpty == true)
          .map((part) => part.toString().trim())
          .join(' '),
    ].where((line) => line.isNotEmpty).toList(growable: false);
    return BookingAddressSnapshot(
      recipientName: raw['recipientName']?.toString() ?? 'Customer',
      mobile: raw['mobile']?.toString() ?? '',
      lines: addressLines,
    );
  }
}

class BookingLineSnapshot {
  const BookingLineSnapshot({
    required this.name,
    required this.variantName,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineSubtotalPaise,
    required this.lineTaxPaise,
    required this.lineTotalPaise,
  });

  final String name;
  final String? variantName;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineSubtotalPaise;
  final int lineTaxPaise;
  final int lineTotalPaise;

  factory BookingLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingLineSnapshot(
        name: raw['serviceName']?.toString() ?? 'Home service',
        variantName: raw['variantName']?.toString(),
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineSubtotalPaise: _asInt(raw['lineSubtotalPaise']),
        lineTaxPaise: _asInt(raw['lineTaxPaise']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class BookingPaymentSnapshot {
  const BookingPaymentSnapshot({
    required this.reference,
    required this.status,
    required this.method,
    required this.provider,
    required this.amountPaise,
  });

  final String reference;
  final String status;
  final String method;
  final String provider;
  final int amountPaise;

  factory BookingPaymentSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingPaymentSnapshot(
        reference: raw['reference']?.toString() ?? 'Payment',
        status: raw['status']?.toString() ?? 'PENDING',
        method: raw['method']?.toString() ?? 'ONLINE_GATEWAY',
        provider: raw['provider']?.toString() ?? 'Payment provider',
        amountPaise: _asInt(raw['amountPaise']),
      );
}

class BookingAssignmentSnapshot {
  const BookingAssignmentSnapshot({
    required this.professionalName,
    required this.employeeCode,
    required this.employmentType,
    required this.status,
  });

  final String professionalName;
  final String employeeCode;
  final String employmentType;
  final String status;

  factory BookingAssignmentSnapshot.fromApi(Map<String, dynamic> raw) {
    final employee = raw['employee'] is Map<String, dynamic>
        ? raw['employee'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final user = employee['systemUser'] is Map<String, dynamic>
        ? employee['systemUser'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return BookingAssignmentSnapshot(
      professionalName: user['name']?.toString() ?? 'WhyX professional',
      employeeCode: employee['employeeCode']?.toString() ?? '',
      employmentType: employee['employmentType']?.toString() ?? '',
      status: raw['status']?.toString() ?? 'ASSIGNED',
    );
  }
}

class AdditionalWorkSnapshot {
  const AdditionalWorkSnapshot({
    required this.id,
    required this.description,
    required this.status,
    required this.subtotalPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.items,
  });

  final String id;
  final String description;
  final String status;
  final int subtotalPaise;
  final int taxPaise;
  final int totalPaise;
  final List<AdditionalWorkLineSnapshot> items;

  factory AdditionalWorkSnapshot.fromApi(Map<String, dynamic> raw) =>
      AdditionalWorkSnapshot(
        id: raw['id']?.toString() ?? '',
        description:
            raw['description']?.toString() ?? 'Additional work proposal',
        status: raw['status']?.toString() ?? 'PROPOSED',
        subtotalPaise: _asInt(raw['subtotalPaise']),
        taxPaise: _asInt(raw['taxPaise']),
        totalPaise: _asInt(raw['totalPaise']),
        items: _mapRows(
          raw['items'],
        ).map(AdditionalWorkLineSnapshot.fromApi).toList(growable: false),
      );
}

class AdditionalWorkLineSnapshot {
  const AdditionalWorkLineSnapshot({
    required this.description,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineTotalPaise,
  });

  final String description;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineTotalPaise;

  factory AdditionalWorkLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      AdditionalWorkLineSnapshot(
        description: raw['description']?.toString() ?? 'Additional work',
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class BookingInvoiceSnapshot {
  const BookingInvoiceSnapshot({
    required this.invoiceNumber,
    required this.status,
    required this.lineItems,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.amountPaidPaise,
    required this.outstandingPaise,
    required this.issueDate,
  });

  final String invoiceNumber;
  final String status;
  final List<InvoiceLineSnapshot> lineItems;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int totalPaise;
  final int amountPaidPaise;
  final int outstandingPaise;
  final DateTime? issueDate;

  factory BookingInvoiceSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingInvoiceSnapshot(
        invoiceNumber: raw['invoiceNumber']?.toString() ?? 'WhyX invoice',
        status: raw['status']?.toString() ?? 'UNPAID',
        lineItems: _mapRows(
          raw['lineItems'],
        ).map(InvoiceLineSnapshot.fromApi).toList(growable: false),
        subtotalPaise: _asInt(raw['subtotalPaise']),
        discountPaise: _asInt(raw['discountPaise']),
        taxPaise: _asInt(raw['taxPaise']),
        totalPaise: _asInt(raw['totalPaise']),
        amountPaidPaise: _asInt(raw['amountPaidPaise']),
        outstandingPaise: _asInt(raw['outstandingPaise']),
        issueDate: DateTime.tryParse(raw['issueDate']?.toString() ?? ''),
      );
}

class InvoiceLineSnapshot {
  const InvoiceLineSnapshot({required this.label, required this.totalPaise});

  final String label;
  final int totalPaise;

  factory InvoiceLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      InvoiceLineSnapshot(
        label:
            raw['description']?.toString() ??
            raw['serviceName']?.toString() ??
            'Home service',
        totalPaise: _asInt(
          raw['lineTotalPaise'] ?? raw['totalPaise'] ?? raw['amountPaise'],
        ),
      );
}

class BookingReviewSnapshot {
  const BookingReviewSnapshot({
    required this.overallRating,
    required this.professionalismRating,
    required this.qualityRating,
    required this.punctualityRating,
    required this.reviewText,
  });

  final int overallRating;
  final int? professionalismRating;
  final int? qualityRating;
  final int? punctualityRating;
  final String? reviewText;

  factory BookingReviewSnapshot.fromApi(Map<String, dynamic> raw) =>
      BookingReviewSnapshot(
        overallRating: _asInt(raw['overallRating']),
        professionalismRating: raw['professionalismRating'] == null
            ? null
            : _asInt(raw['professionalismRating']),
        qualityRating: raw['qualityRating'] == null
            ? null
            : _asInt(raw['qualityRating']),
        punctualityRating: raw['punctualityRating'] == null
            ? null
            : _asInt(raw['punctualityRating']),
        reviewText: raw['reviewText']?.toString(),
      );
}

class _BookingDetailHero extends StatelessWidget {
  const _BookingDetailHero({required this.detail});

  final BookingDetailRecord detail;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(22),
    decoration: BoxDecoration(
      color: WhyxColors.navy,
      borderRadius: BorderRadius.circular(WhyxRadii.large),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          detail.reference,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.64),
            fontSize: 12,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          detail.items.firstOrNull?.name ?? 'WhyX home service',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(color: Colors.white),
        ),
        const SizedBox(height: 12),
        _StatusPill(
          icon: Icons.home_repair_service_outlined,
          label: _readableStatus(detail.status).toUpperCase(),
          tone: _statusToneFor(detail.status),
        ),
        if (detail.scheduledStart != null) ...[
          const SizedBox(height: 14),
          Text(
            _shortDateTime(detail.scheduledStart!),
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ],
    ),
  );
}

class _BookingCompletionCard extends StatelessWidget {
  const _BookingCompletionCard({required this.busy, required this.onConfirm});

  final bool busy;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.blueSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.task_alt_outlined,
            title: 'Review the finished work',
            copy:
                'The professional has marked the visit complete. Your confirmation closes the booking and issues the invoice.',
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            key: const ValueKey('booking-confirm-completion'),
            onPressed: busy ? null : onConfirm,
            icon: busy
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.verified_outlined),
            label: const Text('Confirm service completed'),
          ),
        ],
      ),
    ),
  );
}

class _BookingAddressCard extends StatelessWidget {
  const _BookingAddressCard({required this.address});

  final BookingAddressSnapshot address;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.location_on_outlined,
    title: 'Service address',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          address.recipientName,
          style: const TextStyle(fontWeight: FontWeight.w800),
        ),
        if (address.mobile.isNotEmpty) Text(address.mobile),
        ...address.lines.map(Text.new),
      ],
    ),
  );
}

class _BookingProfessionalCard extends StatelessWidget {
  const _BookingProfessionalCard({required this.assignment});

  final BookingAssignmentSnapshot? assignment;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.badge_outlined,
    title: 'Assigned professional',
    child: assignment == null
        ? const Text(
            'WhyX has not assigned a professional yet. This record updates automatically after assignment.',
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                assignment!.professionalName,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              if (assignment!.employeeCode.isNotEmpty)
                Text('Professional ID ${assignment!.employeeCode}'),
              if (assignment!.employmentType.isNotEmpty)
                Text(_readableStatus(assignment!.employmentType)),
              const SizedBox(height: 8),
              _StatusPill(
                icon: Icons.assignment_ind_outlined,
                label: _readableStatus(assignment!.status).toUpperCase(),
                tone: _statusToneFor(assignment!.status),
              ),
            ],
          ),
  );
}

class _BookingCommercialCard extends StatelessWidget {
  const _BookingCommercialCard({required this.detail});

  final BookingDetailRecord detail;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.receipt_long_outlined,
    title: 'Commercial snapshot',
    child: Column(
      children: [
        ...detail.items.map(
          (item) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.name,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      if (item.variantName?.isNotEmpty == true)
                        Text(
                          item.variantName!,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      Text(
                        '${item.quantity} × ${_rupees(item.unitPricePaise)} · ${_taxRate(item.taxRateBps)} tax',
                        style: const TextStyle(
                          color: WhyxColors.textMuted,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  _rupees(item.lineTotalPaise),
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
        ),
        const Divider(),
        _MoneyRow(label: 'Subtotal', paise: detail.subtotalPaise),
        _MoneyRow(label: 'Discount', paise: -detail.discountPaise),
        _MoneyRow(label: 'Tax', paise: detail.taxPaise),
        if (detail.additionalWorkPaise != 0)
          _MoneyRow(
            label: 'Approved additional work',
            paise: detail.additionalWorkPaise,
          ),
        _MoneyRow(
          label: 'Confirmed total',
          paise: detail.grandTotalPaise,
          strong: true,
        ),
        _MoneyRow(label: 'Amount paid', paise: detail.amountPaidPaise),
      ],
    ),
  );
}

class _BookingPaymentCard extends StatelessWidget {
  const _BookingPaymentCard({required this.payment});

  final BookingPaymentSnapshot? payment;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.account_balance_wallet_outlined,
    title: 'Payment',
    child: payment == null
        ? const Text('No payment record was returned for this booking.')
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      _readableStatus(payment!.method),
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                  Text(
                    _rupees(payment!.amountPaise),
                    style: const TextStyle(fontWeight: FontWeight.w900),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                '${payment!.reference} · ${_readableStatus(payment!.provider)}',
                style: const TextStyle(
                  color: WhyxColors.textMuted,
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 10),
              _StatusPill(
                icon: Icons.payments_outlined,
                label: _readableStatus(payment!.status).toUpperCase(),
                tone: _statusToneFor(payment!.status),
              ),
            ],
          ),
  );
}

class _AdditionalWorkDecisionCard extends StatelessWidget {
  const _AdditionalWorkDecisionCard({
    required this.proposal,
    required this.busy,
    required this.onApprove,
    required this.onReject,
  });

  final AdditionalWorkSnapshot proposal;
  final bool busy;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.orangeSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.construction_outlined,
            title: 'Additional work approval',
            copy:
                'Review the itemized proposal. Only approval can add this amount to the booking total.',
          ),
          const SizedBox(height: 14),
          Text(proposal.description),
          const SizedBox(height: 12),
          ...proposal.items.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.description,
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        Text(
                          '${item.quantity} × ${_rupees(item.unitPricePaise)} · ${_taxRate(item.taxRateBps)} tax',
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    _rupees(item.lineTotalPaise),
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),
          _MoneyRow(label: 'Subtotal', paise: proposal.subtotalPaise),
          _MoneyRow(label: 'Tax', paise: proposal.taxPaise),
          _MoneyRow(
            label: 'Proposal total',
            paise: proposal.totalPaise,
            strong: true,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  key: ValueKey('additional-work-reject-${proposal.id}'),
                  onPressed: busy ? null : onReject,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: WhyxColors.danger,
                  ),
                  child: const Text('Reject'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton(
                  key: ValueKey('additional-work-approve-${proposal.id}'),
                  onPressed: busy ? null : onApprove,
                  child: Text(busy ? 'Saving…' : 'Approve'),
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

class _BookingInvoiceCard extends StatelessWidget {
  const _BookingInvoiceCard({required this.invoice});

  final BookingInvoiceSnapshot? invoice;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.description_outlined,
    title: 'Final invoice',
    child: invoice == null
        ? const Text(
            'The final invoice is still being prepared. Pull to refresh this completed booking.',
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      invoice!.invoiceNumber,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                  ),
                  _StatusPill(
                    icon: Icons.receipt_outlined,
                    label: _readableStatus(invoice!.status).toUpperCase(),
                    tone: _statusToneFor(invoice!.status),
                  ),
                ],
              ),
              if (invoice!.issueDate != null) ...[
                const SizedBox(height: 7),
                Text(
                  'Issued ${_shortDateTime(invoice!.issueDate!)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ],
              const SizedBox(height: 14),
              ...invoice!.lineItems.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Expanded(child: Text(item.label)),
                      Text(
                        _rupees(item.totalPaise),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
              ),
              const Divider(),
              _MoneyRow(label: 'Subtotal', paise: invoice!.subtotalPaise),
              _MoneyRow(label: 'Discount', paise: -invoice!.discountPaise),
              _MoneyRow(label: 'Tax', paise: invoice!.taxPaise),
              _MoneyRow(
                label: 'Invoice total',
                paise: invoice!.totalPaise,
                strong: true,
              ),
              _MoneyRow(label: 'Paid', paise: invoice!.amountPaidPaise),
              _MoneyRow(label: 'Outstanding', paise: invoice!.outstandingPaise),
            ],
          ),
  );
}

class _BookingReviewCard extends StatelessWidget {
  const _BookingReviewCard({
    required this.review,
    required this.reviewText,
    required this.overallRating,
    required this.professionalismRating,
    required this.qualityRating,
    required this.punctualityRating,
    required this.busy,
    required this.onOverallChanged,
    required this.onProfessionalismChanged,
    required this.onQualityChanged,
    required this.onPunctualityChanged,
    required this.onSubmit,
  });

  final BookingReviewSnapshot? review;
  final TextEditingController reviewText;
  final int overallRating;
  final int professionalismRating;
  final int qualityRating;
  final int punctualityRating;
  final bool busy;
  final ValueChanged<int> onOverallChanged;
  final ValueChanged<int> onProfessionalismChanged;
  final ValueChanged<int> onQualityChanged;
  final ValueChanged<int> onPunctualityChanged;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) => _DetailCard(
    icon: Icons.star_outline_rounded,
    title: review == null ? 'Review this service' : 'Your review',
    child: review == null
        ? Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _RatingSelector(
                label: 'Overall',
                value: overallRating,
                onChanged: onOverallChanged,
              ),
              _RatingSelector(
                label: 'Professionalism',
                value: professionalismRating,
                onChanged: onProfessionalismChanged,
              ),
              _RatingSelector(
                label: 'Quality',
                value: qualityRating,
                onChanged: onQualityChanged,
              ),
              _RatingSelector(
                label: 'Punctuality',
                value: punctualityRating,
                onChanged: onPunctualityChanged,
              ),
              const SizedBox(height: 10),
              TextField(
                key: const ValueKey('booking-review-text'),
                controller: reviewText,
                minLines: 3,
                maxLines: 6,
                maxLength: 2000,
                textCapitalization: TextCapitalization.sentences,
                decoration: const InputDecoration(
                  labelText: 'Tell us more (optional)',
                ),
              ),
              const SizedBox(height: 10),
              FilledButton.icon(
                key: const ValueKey('booking-submit-review'),
                onPressed: busy ? null : onSubmit,
                icon: busy
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.rate_review_outlined),
                label: const Text('Submit review'),
              ),
            ],
          )
        : Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _ReviewScore(label: 'Overall', value: review!.overallRating),
              if (review!.professionalismRating != null)
                _ReviewScore(
                  label: 'Professionalism',
                  value: review!.professionalismRating!,
                ),
              if (review!.qualityRating != null)
                _ReviewScore(label: 'Quality', value: review!.qualityRating!),
              if (review!.punctualityRating != null)
                _ReviewScore(
                  label: 'Punctuality',
                  value: review!.punctualityRating!,
                ),
              if (review!.reviewText?.trim().isNotEmpty == true) ...[
                const SizedBox(height: 10),
                Text(review!.reviewText!),
              ],
              const SizedBox(height: 10),
              const Text(
                'Reviews are saved once per completed booking.',
                style: TextStyle(color: WhyxColors.textMuted, fontSize: 12),
              ),
            ],
          ),
  );
}

class _RatingSelector extends StatelessWidget {
  const _RatingSelector({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final int value;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 7),
        Wrap(
          spacing: 6,
          children: List.generate(5, (index) {
            final rating = index + 1;
            return ChoiceChip(
              key: ValueKey('review-${label.toLowerCase()}-$rating'),
              label: Text('$rating'),
              avatar: const Icon(Icons.star_rounded, size: 16),
              selected: value == rating,
              onSelected: (selected) {
                if (selected) onChanged(rating);
              },
            );
          }),
        ),
      ],
    ),
  );
}

class _ReviewScore extends StatelessWidget {
  const _ReviewScore({required this.label, required this.value});

  final String label;
  final int value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 7),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        Text(
          '$value / 5',
          style: const TextStyle(
            color: WhyxColors.navy,
            fontWeight: FontWeight.w900,
          ),
        ),
      ],
    ),
  );
}

class _DetailCard extends StatelessWidget {
  const _DetailCard({
    required this.icon,
    required this.title,
    required this.child,
  });

  final IconData icon;
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(icon, color: WhyxColors.blue, size: 21),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    ),
  );
}

class LiveQuotesScreen extends StatefulWidget {
  const LiveQuotesScreen({super.key, required this.session, this.api});

  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<LiveQuotesScreen> createState() => _LiveQuotesScreenState();
}

class _LiveQuotesScreenState extends State<LiveQuotesScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  bool _reloadRequested = false;
  late bool _wasAuthenticated;
  late int _observedRevision;
  String? _error;
  List<LiveQuoteSummary> _quotes = const [];

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    _wasAuthenticated = widget.session.isAuthenticated;
    _observedRevision = widget.session.quotesRevision;
    widget.session.addListener(_sessionChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    widget.session.removeListener(_sessionChanged);
    super.dispose();
  }

  void _sessionChanged() {
    if (!mounted) return;
    final authenticated = widget.session.isAuthenticated;
    final revision = widget.session.quotesRevision;
    final shouldReload =
        authenticated && (!_wasAuthenticated || revision != _observedRevision);
    _wasAuthenticated = authenticated;
    _observedRevision = revision;
    if (!authenticated) {
      _reloadRequested = false;
      setState(() {
        _quotes = const [];
        _error = null;
      });
    } else if (shouldReload) {
      _load();
    }
  }

  Future<void> _load() async {
    if (!widget.session.isAuthenticated) return;
    if (_loading) {
      _reloadRequested = true;
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get('/quotes', authenticated: true);
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_RESPONSE',
          message: 'WhyX returned an unexpected quote list.',
        );
      }
      if (!mounted || !widget.session.isAuthenticated) return;
      setState(() {
        _quotes = raw
            .whereType<Map<String, dynamic>>()
            .map(LiveQuoteSummary.fromApi)
            .toList(growable: false);
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) {
        final reload = _reloadRequested && widget.session.isAuthenticated;
        _reloadRequested = false;
        setState(() => _loading = false);
        if (reload) unawaited(_load());
      }
    }
  }

  Future<void> _signIn() async {
    await _requireAuthenticationAtBoundary(
      context,
      session: widget.session,
      title: 'Sign in to view your quotes',
      description:
          'Your repair details, quotation status and related booking references are protected with a secure mobile OTP.',
      completionLabel: 'Verify and view quotes',
      initialMobile: widget.session.mobile,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your quote requests'),
        actions: [
          IconButton(
            onPressed: _loading || !widget.session.isAuthenticated
                ? null
                : _load,
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh live quotes',
          ),
        ],
      ),
      body: !widget.session.isAuthenticated
          ? _AccountRequiredState(
              icon: Icons.request_quote_outlined,
              title: 'Sign in to see quotes',
              copy:
                  'Follow custom requests and quotations from your secure WhyX account.',
              actionLabel: 'Sign in with OTP',
              onAction: _signIn,
            )
          : _loading && _quotes.isEmpty
          ? const Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: _LoadingPanel(message: 'Loading your quote requests…'),
              ),
            )
          : _error != null && _quotes.isEmpty
          ? _RemoteErrorState(message: _error!, onRetry: _load)
          : _quotes.isEmpty
          ? const _AccountRequiredState(
              icon: Icons.request_quote_outlined,
              title: 'No live quote requests yet',
              copy:
                  'API-confirmed custom repair requests and their quotations will appear here.',
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                itemCount: _quotes.length + (_error == null ? 0 : 1),
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (_, index) {
                  if (_error != null && index == 0) {
                    return _Notice(
                      message: _error!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _load,
                    );
                  }
                  final quote = _quotes[index - (_error == null ? 0 : 1)];
                  return _QuoteCard(
                    quote: quote,
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => QuoteDetailScreen(
                          summary: quote,
                          session: widget.session,
                          api: _api,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
    );
  }
}

class LiveBooking {
  const LiveBooking({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    required this.scheduledStart,
    required this.grandTotalPaise,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final DateTime? scheduledStart;
  final int grandTotalPaise;

  factory LiveBooking.fromApi(Map<String, dynamic> raw) {
    final items = raw['items'] is List<dynamic>
        ? raw['items'] as List<dynamic>
        : const <dynamic>[];
    final firstItem = items.whereType<Map<String, dynamic>>().firstOrNull;
    return LiveBooking(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      status: raw['status']?.toString() ?? 'CREATED',
      serviceName: firstItem?['serviceName']?.toString() ?? 'Home service',
      scheduledStart: DateTime.tryParse(
        raw['scheduledStart']?.toString() ?? '',
      )?.toLocal(),
      grandTotalPaise: _asInt(raw['grandTotalPaise']),
    );
  }
}

class BookingTimelineEntry {
  const BookingTimelineEntry({required this.status, required this.createdAt});

  final String status;
  final DateTime? createdAt;

  factory BookingTimelineEntry.fromApi(Map<String, dynamic> raw) =>
      BookingTimelineEntry(
        status: raw['toStatus']?.toString() ?? 'UPDATED',
        createdAt: DateTime.tryParse(
          raw['createdAt']?.toString() ?? '',
        )?.toLocal(),
      );
}

class LiveQuoteSummary {
  const LiveQuoteSummary({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    this.quotationStatus,
    this.bookingReference,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final String? quotationStatus;
  final String? bookingReference;

  factory LiveQuoteSummary.fromApi(Map<String, dynamic> raw) {
    final service = raw['service'] is Map<String, dynamic>
        ? raw['service'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final quotations = raw['quotations'] is List<dynamic>
        ? raw['quotations'] as List<dynamic>
        : const <dynamic>[];
    final booking = raw['serviceRequests'] is List<dynamic>
        ? (raw['serviceRequests'] as List<dynamic>)
              .whereType<Map<String, dynamic>>()
              .firstOrNull
        : null;
    return LiveQuoteSummary(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX quote',
      status: raw['status']?.toString() ?? 'SUBMITTED',
      serviceName: service['name']?.toString() ?? 'Custom service',
      quotationStatus: quotations
          .whereType<Map<String, dynamic>>()
          .firstOrNull?['status']
          ?.toString(),
      bookingReference: booking?['reference']?.toString(),
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({required this.booking, this.onTap});

  final LiveBooking booking;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: onTap != null,
    label:
        '${booking.serviceName}, ${booking.reference}, ${_readableStatus(booking.status)}, ${_rupees(booking.grandTotalPaise)}',
    excludeSemantics: true,
    child: Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(
                      Icons.home_repair_service_outlined,
                      color: WhyxColors.blue,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          booking.serviceName,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          booking.reference,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (onTap != null)
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: WhyxColors.textMuted,
                    ),
                ],
              ),
              const SizedBox(height: 14),
              _StatusPill(
                icon: Icons.timelapse_outlined,
                label: _readableStatus(booking.status).toUpperCase(),
                tone: _statusToneFor(booking.status),
              ),
              const SizedBox(height: 14),
              const Divider(),
              const SizedBox(height: 12),
              if (booking.scheduledStart != null) ...[
                Row(
                  children: [
                    const Icon(
                      Icons.calendar_today_outlined,
                      size: 18,
                      color: WhyxColors.textMuted,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _shortDateTime(booking.scheduledStart!),
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
              ],
              Row(
                children: [
                  const Icon(
                    Icons.receipt_long_outlined,
                    size: 18,
                    color: WhyxColors.textMuted,
                  ),
                  const SizedBox(width: 8),
                  const Expanded(
                    child: Text(
                      'Confirmed total',
                      style: TextStyle(color: WhyxColors.textMuted),
                    ),
                  ),
                  Text(
                    _rupees(booking.grandTotalPaise),
                    style: const TextStyle(
                      color: WhyxColors.navy,
                      fontWeight: FontWeight.w800,
                    ),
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

class _QuoteCard extends StatelessWidget {
  const _QuoteCard({required this.quote, required this.onTap});

  final LiveQuoteSummary quote;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final quotationLabel = quote.quotationStatus == null
        ? 'Not issued yet'
        : _readableStatus(quote.quotationStatus!);
    return Semantics(
      button: true,
      label:
          '${quote.serviceName}, ${quote.reference}, request ${_readableStatus(quote.status)}, quotation $quotationLabel',
      excludeSemantics: true,
      child: Card(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: WhyxColors.orangeSoft,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(
                        Icons.request_quote_outlined,
                        color: WhyxColors.orange,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            quote.serviceName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 3),
                          Text(
                            quote.reference,
                            style: const TextStyle(
                              color: WhyxColors.textMuted,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: WhyxColors.textMuted,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _StatusPill(
                      icon: Icons.description_outlined,
                      label: _readableStatus(quote.status).toUpperCase(),
                      tone: _statusToneFor(quote.status),
                    ),
                    _StatusPill(
                      icon: Icons.price_check_outlined,
                      label: quotationLabel.toUpperCase(),
                      tone: quote.quotationStatus == null
                          ? _StatusTone.warning
                          : _statusToneFor(quote.quotationStatus!),
                    ),
                  ],
                ),
                if (quote.bookingReference != null) ...[
                  const SizedBox(height: 14),
                  const Divider(),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Icon(
                        Icons.event_available_outlined,
                        size: 18,
                        color: WhyxColors.success,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Booking ${quote.bookingReference}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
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

class _TimelineEntry extends StatelessWidget {
  const _TimelineEntry({required this.entry});

  final BookingTimelineEntry entry;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 14),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(Icons.check_circle, color: WhyxColors.blue, size: 20),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _readableStatus(entry.status),
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              if (entry.createdAt != null)
                Text(
                  _shortDateTime(entry.createdAt!),
                  style: const TextStyle(color: WhyxColors.textMuted),
                ),
            ],
          ),
        ),
      ],
    ),
  );
}

class QuoteDetailScreen extends StatefulWidget {
  const QuoteDetailScreen({
    super.key,
    required this.summary,
    required this.session,
    this.api,
  });

  final LiveQuoteSummary summary;
  final CustomerSession session;
  final WhyxApi? api;

  @override
  State<QuoteDetailScreen> createState() => _QuoteDetailScreenState();
}

class _QuoteDetailScreenState extends State<QuoteDetailScreen> {
  static const _slotHours = <int>[8, 10, 12, 14, 16];

  final _information = TextEditingController();
  final _revisionRequest = TextEditingController();
  final _rejectionReason = TextEditingController();
  late final WhyxApi _api;
  late DateTime _visitDate;
  int _slotHour = 10;
  LiveQuoteDetail? _detail;
  QuoteAcceptanceResult? _acceptance;
  bool _loading = true;
  String? _loadError;
  String? _actionError;
  String? _success;
  String? _busyAction;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    _visitDate = DateTime(tomorrow.year, tomorrow.month, tomorrow.day);
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _information.dispose();
    _revisionRequest.dispose();
    _rejectionReason.dispose();
    super.dispose();
  }

  String get _quotePath => '/quotes/${Uri.encodeComponent(widget.summary.id)}';

  Future<void> _load() async {
    if (!widget.session.isAuthenticated) {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadError = 'Sign in again to review this protected quotation.';
        });
      }
      return;
    }
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final raw = await _api.get(_quotePath, authenticated: true);
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX returned an unexpected quotation record.',
        );
      }
      if (!mounted) return;
      setState(() => _detail = LiveQuoteDetail.fromApi(raw));
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _loadError = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendInformation() async {
    final message = _information.text.trim();
    if (message.isEmpty) {
      setState(() => _actionError = 'Add the requested information first.');
      return;
    }
    await _runAction('information', () async {
      final raw = await _api.post(
        '$_quotePath/information',
        authenticated: true,
        body: {'message': message},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the updated quotation thread.',
        );
      }
      if (!mounted) return;
      _information.clear();
      widget.session.invalidateQuotes();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success = 'Your information was sent to the WhyX quotation team.';
      });
    });
  }

  Future<void> _pickVisitDate() async {
    final today = DateTime.now();
    final first = DateTime(
      today.year,
      today.month,
      today.day,
    ).add(const Duration(days: 1));
    final picked = await showDatePicker(
      context: context,
      initialDate: _visitDate.isBefore(first) ? first : _visitDate,
      firstDate: first,
      lastDate: first.add(const Duration(days: 29)),
      helpText: 'Choose a service date',
    );
    if (picked != null && mounted) {
      setState(() {
        _visitDate = picked;
        _actionError = null;
      });
    }
  }

  Future<void> _requestRevision() async {
    final message = _revisionRequest.text.trim();
    if (message.length < 10) {
      setState(
        () => _actionError =
            'Describe the requested quotation changes in at least 10 characters.',
      );
      return;
    }
    await _runAction('revision', () async {
      final raw = await _api.post(
        '$_quotePath/revision-request',
        authenticated: true,
        body: {'message': message},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the updated quotation request.',
        );
      }
      if (!mounted) return;
      _revisionRequest.clear();
      widget.session.invalidateQuotes();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success =
            'Your revision request was recorded. The current offer remains in the immutable history while WhyX prepares a new revision.';
      });
    });
  }

  DateTime get _scheduledStartUtc => DateTime.utc(
    _visitDate.year,
    _visitDate.month,
    _visitDate.day,
    _slotHour,
  ).subtract(const Duration(hours: 5, minutes: 30));

  String get _acceptanceKey {
    final subject = widget.session.subject ?? 'customer';
    final safeQuote = widget.summary.id.replaceAll(
      RegExp(r'[^A-Za-z0-9_-]'),
      '-',
    );
    final safeSubject = subject.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '-');
    final seconds = _scheduledStartUtc.millisecondsSinceEpoch ~/ 1000;
    return 'mobile-quote:$safeQuote:$safeSubject:$seconds'.substring(
      0,
      ('mobile-quote:$safeQuote:$safeSubject:$seconds').length.clamp(0, 100),
    );
  }

  Future<void> _accept() async {
    final detail = _detail;
    if (detail == null || detail.currentRevision == null) return;
    await _runAction('accept', () async {
      final raw = await _api.post(
        '$_quotePath/accept',
        authenticated: true,
        headers: {'Idempotency-Key': _acceptanceKey},
        body: {'scheduledStart': _scheduledStartUtc.toIso8601String()},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_ACCEPTANCE_RESPONSE',
          message: 'WhyX did not return the created booking.',
        );
      }
      if (!mounted) return;
      final result = QuoteAcceptanceResult.fromApi(raw);
      widget.session.invalidateQuotes();
      widget.session.invalidateBookings();
      setState(() {
        _acceptance = result;
        _detail = detail.withStatus('ACCEPTED');
        _success =
            'Quotation accepted. Booking ${result.reference} was created.';
      });
    });
  }

  Future<void> _captureDevelopmentPayment() async {
    final result = _acceptance;
    if (result == null || !result.canCaptureDevelopmentPayment) return;
    await _runAction('capture', () async {
      final raw = await _api.post(
        '/payments/${Uri.encodeComponent(result.paymentId!)}'
        '/development/capture',
        authenticated: true,
        headers: {'Idempotency-Key': '$_acceptanceKey-capture'},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_PAYMENT_RESPONSE',
          message: 'WhyX did not confirm the development payment result.',
        );
      }
      if (!mounted) return;
      final linkedBooking = raw['serviceRequest'] is Map<String, dynamic>
          ? raw['serviceRequest'] as Map<String, dynamic>
          : const <String, dynamic>{};
      widget.session.invalidateBookings();
      setState(() {
        _acceptance = result.afterCapture(
          bookingStatus:
              linkedBooking['status']?.toString() ?? 'AWAITING_ASSIGNMENT',
        );
        _success =
            'Development payment captured. No money moved; the booking is ready for assignment.';
      });
    });
  }

  Future<void> _reject() async {
    final reason = _rejectionReason.text.trim();
    if (reason.length < 10) {
      setState(
        () => _actionError =
            'Tell the quotation team why you are declining in at least 10 characters.',
      );
      return;
    }
    await _runAction('reject', () async {
      final raw = await _api.post(
        '$_quotePath/reject',
        authenticated: true,
        body: {'reason': reason},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_QUOTE_DETAIL',
          message: 'WhyX did not return the declined quotation.',
        );
      }
      if (!mounted) return;
      widget.session.invalidateQuotes();
      _rejectionReason.clear();
      setState(() {
        _detail = LiveQuoteDetail.fromApi(raw);
        _success = 'The quotation was declined and your reason was recorded.';
      });
    });
  }

  Future<void> _runAction(
    String action,
    Future<void> Function() operation,
  ) async {
    if (_busyAction != null) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _busyAction = action;
      _actionError = null;
      _success = null;
    });
    try {
      await operation();
    } on ApiFailure catch (error) {
      if (mounted) setState(() => _actionError = error.message);
    } finally {
      if (mounted) setState(() => _busyAction = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = _detail;
    return Scaffold(
      appBar: AppBar(title: Text(widget.summary.reference)),
      body: _loading && detail == null
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: _LoadingPanel(message: 'Loading quotation record…'),
              ),
            )
          : _loadError != null && detail == null
          ? _RemoteErrorState(message: _loadError!, onRetry: _load)
          : detail == null
          ? const SizedBox.shrink()
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                key: const ValueKey('quote-detail-scroll'),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
                children: [
                  _QuoteDetailHero(detail: detail),
                  if (_success != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _success!, tone: _NoticeTone.success),
                  ],
                  if (_actionError != null) ...[
                    const SizedBox(height: 14),
                    _Notice(message: _actionError!, tone: _NoticeTone.error),
                  ],
                  if (_acceptance != null) ...[
                    const SizedBox(height: 16),
                    _PaymentPendingCard(
                      result: _acceptance!,
                      busy: _busyAction == 'capture',
                      onCapture: _captureDevelopmentPayment,
                    ),
                  ],
                  if (detail.customerRequestedRevision) ...[
                    const SizedBox(height: 20),
                    const _Notice(
                      message:
                          'Revision requested. WhyX is reviewing your requested changes; the previous offer remains visible and immutable.',
                    ),
                  ],
                  if (detail.status == 'MORE_INFO_REQUIRED' &&
                      !detail.customerRequestedRevision) ...[
                    const SizedBox(height: 20),
                    _QuoteInformationReply(
                      controller: _information,
                      busy: _busyAction == 'information',
                      onSend: _sendInformation,
                    ),
                  ],
                  const SizedBox(height: 24),
                  _QuoteThread(messages: detail.messages),
                  const SizedBox(height: 24),
                  _QuoteRevisionLedger(detail: detail),
                  if (detail.status == 'QUOTED' &&
                      detail.currentRevision != null) ...[
                    const SizedBox(height: 24),
                    _QuoteDecisionCard(
                      revision: detail.currentRevision!,
                      visitDate: _visitDate,
                      slotHours: _slotHours,
                      selectedHour: _slotHour,
                      busyAction: _busyAction,
                      revisionController: _revisionRequest,
                      rejectionController: _rejectionReason,
                      onPickDate: _pickVisitDate,
                      onSelectHour: (hour) => setState(() {
                        _slotHour = hour;
                        _actionError = null;
                      }),
                      onAccept: _accept,
                      onRequestRevision: _requestRevision,
                      onReject: _reject,
                    ),
                  ],
                  if (detail.answers.isNotEmpty) ...[
                    const SizedBox(height: 24),
                    _QuoteRequestSnapshot(answers: detail.answers),
                  ],
                  const SizedBox(height: 24),
                  _QuoteStatusHistory(events: detail.statusHistory),
                ],
              ),
            ),
    );
  }
}

class LiveQuoteDetail {
  const LiveQuoteDetail({
    required this.id,
    required this.reference,
    required this.status,
    required this.serviceName,
    required this.messages,
    required this.revisions,
    required this.currentRevisionId,
    required this.answers,
    required this.statusHistory,
    required this.bookingReference,
  });

  final String id;
  final String reference;
  final String status;
  final String serviceName;
  final List<QuoteThreadMessage> messages;
  final List<QuoteRevisionSnapshot> revisions;
  final String? currentRevisionId;
  final List<QuoteAnswerSnapshot> answers;
  final List<QuoteStatusEvent> statusHistory;
  final String? bookingReference;

  QuoteRevisionSnapshot? get currentRevision {
    for (final revision in revisions) {
      if (revision.id == currentRevisionId) return revision;
    }
    return revisions.firstOrNull;
  }

  bool get customerRequestedRevision =>
      status == 'MORE_INFO_REQUIRED' &&
      statusHistory.lastOrNull?.reason ==
          'Customer requested a quotation revision';

  factory LiveQuoteDetail.fromApi(Map<String, dynamic> raw) {
    final service = raw['service'] is Map<String, dynamic>
        ? raw['service'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final quotationRows = _mapRows(raw['quotations']);
    final revisions = <QuoteRevisionSnapshot>[];
    String? currentRevisionId;
    for (final quotation in quotationRows) {
      final current = quotation['currentRevision'];
      if (current is Map<String, dynamic>) {
        currentRevisionId ??= current['id']?.toString();
      }
      revisions.addAll(
        _mapRows(quotation['revisions']).map(QuoteRevisionSnapshot.fromApi),
      );
    }
    final unique = <String, QuoteRevisionSnapshot>{};
    for (final revision in revisions) {
      unique[revision.id] = revision;
    }
    final ordered = unique.values.toList()
      ..sort((a, b) => b.revisionNumber.compareTo(a.revisionNumber));
    final booking = _mapRows(raw['serviceRequests']).firstOrNull;
    return LiveQuoteDetail(
      id: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX quote',
      status: raw['status']?.toString() ?? 'SUBMITTED',
      serviceName: service['name']?.toString() ?? 'Custom home service',
      messages: _mapRows(
        raw['messages'],
      ).map(QuoteThreadMessage.fromApi).toList(growable: false),
      revisions: List.unmodifiable(ordered),
      currentRevisionId: currentRevisionId,
      answers: _mapRows(
        raw['answers'],
      ).map(QuoteAnswerSnapshot.fromApi).toList(growable: false),
      statusHistory: _mapRows(
        raw['statusHistory'],
      ).map(QuoteStatusEvent.fromApi).toList(growable: false),
      bookingReference: booking?['reference']?.toString(),
    );
  }

  LiveQuoteDetail withStatus(String nextStatus) => LiveQuoteDetail(
    id: id,
    reference: reference,
    status: nextStatus,
    serviceName: serviceName,
    messages: messages,
    revisions: revisions,
    currentRevisionId: currentRevisionId,
    answers: answers,
    statusHistory: statusHistory,
    bookingReference: bookingReference,
  );
}

class QuoteThreadMessage {
  const QuoteThreadMessage({
    required this.id,
    required this.actorType,
    required this.actorName,
    required this.message,
    required this.createdAt,
  });

  final String id;
  final String actorType;
  final String actorName;
  final String message;
  final DateTime? createdAt;

  factory QuoteThreadMessage.fromApi(Map<String, dynamic> raw) {
    final actor = raw['actor'] is Map<String, dynamic>
        ? raw['actor'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final actorType = raw['actorType']?.toString() ?? 'SYSTEM_USER';
    return QuoteThreadMessage(
      id: raw['id']?.toString() ?? '',
      actorType: actorType,
      actorName:
          actor['name']?.toString() ??
          (actorType == 'CUSTOMER' ? 'You' : 'WhyX quotation team'),
      message: raw['message']?.toString() ?? '',
      createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
    );
  }
}

class QuoteRevisionSnapshot {
  const QuoteRevisionSnapshot({
    required this.id,
    required this.revisionNumber,
    required this.subtotalPaise,
    required this.discountPaise,
    required this.taxPaise,
    required this.totalPaise,
    required this.currency,
    required this.terms,
    required this.validUntil,
    required this.createdAt,
    required this.createdBy,
    required this.items,
  });

  final String id;
  final int revisionNumber;
  final int subtotalPaise;
  final int discountPaise;
  final int taxPaise;
  final int totalPaise;
  final String currency;
  final String? terms;
  final DateTime? validUntil;
  final DateTime? createdAt;
  final String createdBy;
  final List<QuoteLineSnapshot> items;

  factory QuoteRevisionSnapshot.fromApi(Map<String, dynamic> raw) {
    final actor = raw['createdBy'] is Map<String, dynamic>
        ? raw['createdBy'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return QuoteRevisionSnapshot(
      id: raw['id']?.toString() ?? '',
      revisionNumber: _asInt(raw['revisionNumber']),
      subtotalPaise: _asInt(raw['subtotalPaise']),
      discountPaise: _asInt(raw['discountPaise']),
      taxPaise: _asInt(raw['taxPaise']),
      totalPaise: _asInt(raw['totalPaise']),
      currency: raw['currency']?.toString() ?? 'INR',
      terms: raw['terms']?.toString(),
      validUntil: DateTime.tryParse(raw['validUntil']?.toString() ?? ''),
      createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
      createdBy: actor['name']?.toString() ?? 'WhyX quotation team',
      items: _mapRows(
        raw['items'],
      ).map(QuoteLineSnapshot.fromApi).toList(growable: false),
    );
  }
}

class QuoteLineSnapshot {
  const QuoteLineSnapshot({
    required this.id,
    required this.description,
    required this.quantity,
    required this.unitPricePaise,
    required this.taxRateBps,
    required this.lineSubtotalPaise,
    required this.lineTaxPaise,
    required this.lineTotalPaise,
  });

  final String id;
  final String description;
  final int quantity;
  final int unitPricePaise;
  final int taxRateBps;
  final int lineSubtotalPaise;
  final int lineTaxPaise;
  final int lineTotalPaise;

  factory QuoteLineSnapshot.fromApi(Map<String, dynamic> raw) =>
      QuoteLineSnapshot(
        id: raw['id']?.toString() ?? '',
        description: raw['description']?.toString() ?? 'Quoted service',
        quantity: _asInt(raw['quantity']),
        unitPricePaise: _asInt(raw['unitPricePaise']),
        taxRateBps: _asInt(raw['taxRateBps']),
        lineSubtotalPaise: _asInt(raw['lineSubtotalPaise']),
        lineTaxPaise: _asInt(raw['lineTaxPaise']),
        lineTotalPaise: _asInt(raw['lineTotalPaise']),
      );
}

class QuoteAnswerSnapshot {
  const QuoteAnswerSnapshot({required this.label, required this.value});

  final String label;
  final String value;

  factory QuoteAnswerSnapshot.fromApi(Map<String, dynamic> raw) {
    final field = raw['field'] is Map<String, dynamic>
        ? raw['field'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final value = raw['value'];
    return QuoteAnswerSnapshot(
      label: field['label']?.toString() ?? 'Request detail',
      value: value is List<dynamic>
          ? value.map((item) => item.toString()).join(', ')
          : value?.toString() ??
                (_mapRows(raw['media']).isEmpty
                    ? 'Not provided'
                    : '${_mapRows(raw['media']).length} protected image(s)'),
    );
  }
}

class QuoteStatusEvent {
  const QuoteStatusEvent({
    required this.status,
    required this.reason,
    required this.createdAt,
  });

  final String status;
  final String? reason;
  final DateTime? createdAt;

  factory QuoteStatusEvent.fromApi(Map<String, dynamic> raw) =>
      QuoteStatusEvent(
        status: raw['toStatus']?.toString() ?? 'UPDATED',
        reason: raw['reason']?.toString(),
        createdAt: DateTime.tryParse(raw['createdAt']?.toString() ?? ''),
      );
}

class QuoteAcceptanceResult {
  const QuoteAcceptanceResult({
    required this.bookingId,
    required this.reference,
    required this.bookingStatus,
    required this.paymentId,
    required this.paymentStatus,
    required this.paymentProvider,
    required this.developmentModeAdvertised,
  });

  final String bookingId;
  final String reference;
  final String bookingStatus;
  final String? paymentId;
  final String? paymentStatus;
  final String? paymentProvider;
  final bool developmentModeAdvertised;

  bool get canCaptureDevelopmentPayment =>
      paymentId?.isNotEmpty == true &&
      paymentProvider == 'development' &&
      developmentModeAdvertised &&
      !{'CAPTURED', 'FAILED'}.contains(paymentStatus);

  factory QuoteAcceptanceResult.fromApi(Map<String, dynamic> raw) {
    final payment = _mapRows(raw['payments']).firstOrNull;
    final metadata = payment?['providerMetadata'] is Map<String, dynamic>
        ? payment!['providerMetadata'] as Map<String, dynamic>
        : const <String, dynamic>{};
    return QuoteAcceptanceResult(
      bookingId: raw['id']?.toString() ?? '',
      reference: raw['reference']?.toString() ?? 'WhyX booking',
      bookingStatus: raw['status']?.toString() ?? 'PAYMENT_PENDING',
      paymentId: payment?['id']?.toString(),
      paymentStatus: payment?['status']?.toString(),
      paymentProvider: payment?['provider']?.toString(),
      developmentModeAdvertised: metadata['mode'] == 'development',
    );
  }

  QuoteAcceptanceResult afterCapture({required String bookingStatus}) =>
      QuoteAcceptanceResult(
        bookingId: bookingId,
        reference: reference,
        bookingStatus: bookingStatus,
        paymentId: paymentId,
        paymentStatus: 'CAPTURED',
        paymentProvider: paymentProvider,
        developmentModeAdvertised: developmentModeAdvertised,
      );
}

List<Map<String, dynamic>> _mapRows(Object? value) => value is List<dynamic>
    ? value.whereType<Map<String, dynamic>>().toList(growable: false)
    : const <Map<String, dynamic>>[];

class _QuoteDetailHero extends StatelessWidget {
  const _QuoteDetailHero({required this.detail});

  final LiveQuoteDetail detail;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(22),
    decoration: BoxDecoration(
      color: WhyxColors.navy,
      borderRadius: BorderRadius.circular(WhyxRadii.large),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          detail.reference,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.64),
            fontSize: 12,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          detail.serviceName,
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(color: Colors.white),
        ),
        const SizedBox(height: 12),
        _StatusPill(
          icon: Icons.fact_check_outlined,
          label: _readableStatus(detail.status).toUpperCase(),
          tone: _statusToneFor(detail.status),
        ),
        const SizedBox(height: 14),
        Text(
          'Every message and commercial revision remains attached to this request. Only the current revision can create a booking.',
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.76),
            height: 1.45,
          ),
        ),
        if (detail.bookingReference != null) ...[
          const SizedBox(height: 14),
          Text(
            'Linked booking ${detail.bookingReference}',
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ],
    ),
  );
}

class _QuoteInformationReply extends StatelessWidget {
  const _QuoteInformationReply({
    required this.controller,
    required this.busy,
    required this.onSend,
  });

  final TextEditingController controller;
  final bool busy;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) => Card(
    color: WhyxColors.orangeSoft,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.mark_unread_chat_alt_outlined,
            title: 'Reply needed',
            copy:
                'Add the information requested by the quotation team. Historic revisions will not change.',
          ),
          const SizedBox(height: 16),
          TextField(
            key: const ValueKey('quote-information-reply'),
            controller: controller,
            minLines: 3,
            maxLines: 7,
            maxLength: 4000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Your reply'),
          ),
          const SizedBox(height: 10),
          FilledButton.icon(
            key: const ValueKey('quote-send-information'),
            onPressed: busy ? null : onSend,
            icon: busy
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.send_outlined),
            label: const Text('Send information'),
          ),
        ],
      ),
    ),
  );
}

class _QuoteThread extends StatelessWidget {
  const _QuoteThread({required this.messages});

  final List<QuoteThreadMessage> messages;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.forum_outlined,
        title: 'Scope conversation',
        copy: 'Clarifications from you and the WhyX quotation team.',
      ),
      const SizedBox(height: 14),
      if (messages.isEmpty)
        const _Notice(message: 'No clarification messages yet.')
      else
        ...messages.map((message) {
          final customer = message.actorType == 'CUSTOMER';
          return Align(
            alignment: customer ? Alignment.centerRight : Alignment.centerLeft,
            child: Container(
              constraints: const BoxConstraints(maxWidth: 520),
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: customer ? WhyxColors.blue : WhyxColors.surface,
                border: customer ? null : Border.all(color: WhyxColors.border),
                borderRadius: BorderRadius.circular(WhyxRadii.medium),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    customer ? 'You' : message.actorName,
                    style: TextStyle(
                      color: customer ? Colors.white : WhyxColors.navy,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    message.message,
                    style: TextStyle(
                      color: customer
                          ? Colors.white.withValues(alpha: 0.92)
                          : WhyxColors.text,
                      height: 1.45,
                    ),
                  ),
                  if (message.createdAt != null) ...[
                    const SizedBox(height: 7),
                    Text(
                      _shortDateTime(message.createdAt!),
                      style: TextStyle(
                        color: customer
                            ? Colors.white.withValues(alpha: 0.64)
                            : WhyxColors.textMuted,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          );
        }),
    ],
  );
}

class _QuoteRevisionLedger extends StatelessWidget {
  const _QuoteRevisionLedger({required this.detail});

  final LiveQuoteDetail detail;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.receipt_long_outlined,
        title: 'Immutable revision ledger',
        copy: 'Later offers never overwrite earlier item or paise snapshots.',
      ),
      const SizedBox(height: 14),
      if (detail.revisions.isEmpty)
        const _Notice(
          message:
              'The quotation team is still reviewing the request. A priced revision will appear here.',
        )
      else
        ...detail.revisions.map(
          (revision) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _QuoteRevisionCard(
              revision: revision,
              current: revision.id == detail.currentRevision?.id,
            ),
          ),
        ),
    ],
  );
}

class _QuoteRevisionCard extends StatelessWidget {
  const _QuoteRevisionCard({required this.revision, required this.current});

  final QuoteRevisionSnapshot revision;
  final bool current;

  @override
  Widget build(BuildContext context) => Card(
    key: ValueKey('quote-revision-${revision.revisionNumber}'),
    child: Padding(
      padding: const EdgeInsets.all(17),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Revision ${revision.revisionNumber}${current ? ' · Current' : ''}',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      revision.createdAt == null
                          ? 'Issued by ${revision.createdBy}'
                          : '${_shortDateTime(revision.createdAt!)} · ${revision.createdBy}',
                      style: const TextStyle(
                        color: WhyxColors.textMuted,
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Text(
                _rupees(revision.totalPaise),
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Divider(),
          ...revision.items.map(
            (item) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.description,
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          '${item.quantity} × ${_rupees(item.unitPricePaise)} · ${_taxRate(item.taxRateBps)} tax',
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    _rupees(item.lineTotalPaise),
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
          const Divider(),
          _MoneyRow(label: 'Subtotal', paise: revision.subtotalPaise),
          _MoneyRow(label: 'Discount', paise: -revision.discountPaise),
          _MoneyRow(label: 'Tax', paise: revision.taxPaise),
          _MoneyRow(label: 'Total', paise: revision.totalPaise, strong: true),
          if (revision.validUntil != null) ...[
            const SizedBox(height: 10),
            Text(
              'Valid until ${_shortDateTime(revision.validUntil!)}',
              style: const TextStyle(color: WhyxColors.textMuted, fontSize: 12),
            ),
          ],
          if (revision.terms?.trim().isNotEmpty == true) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: WhyxColors.canvas,
                borderRadius: BorderRadius.circular(WhyxRadii.small),
              ),
              child: Text(
                revision.terms!,
                style: const TextStyle(height: 1.4, fontSize: 12),
              ),
            ),
          ],
        ],
      ),
    ),
  );
}

class _MoneyRow extends StatelessWidget {
  const _MoneyRow({
    required this.label,
    required this.paise,
    this.strong = false,
  });

  final String label;
  final int paise;
  final bool strong;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 7),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              color: strong ? WhyxColors.navy : WhyxColors.textMuted,
              fontWeight: strong ? FontWeight.w800 : FontWeight.w500,
            ),
          ),
        ),
        Text(
          _rupees(paise),
          style: TextStyle(
            color: WhyxColors.navy,
            fontWeight: strong ? FontWeight.w900 : FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}

class _QuoteDecisionCard extends StatelessWidget {
  const _QuoteDecisionCard({
    required this.revision,
    required this.visitDate,
    required this.slotHours,
    required this.selectedHour,
    required this.busyAction,
    required this.revisionController,
    required this.rejectionController,
    required this.onPickDate,
    required this.onSelectHour,
    required this.onAccept,
    required this.onRequestRevision,
    required this.onReject,
  });

  final QuoteRevisionSnapshot revision;
  final DateTime visitDate;
  final List<int> slotHours;
  final int selectedHour;
  final String? busyAction;
  final TextEditingController revisionController;
  final TextEditingController rejectionController;
  final VoidCallback onPickDate;
  final ValueChanged<int> onSelectHour;
  final VoidCallback onAccept;
  final VoidCallback onRequestRevision;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _FormSectionHeading(
            icon: Icons.event_available_outlined,
            title: 'Accept revision ${revision.revisionNumber}',
            copy:
                'Choose a visit slot in Asia/Kolkata. WhyX validates the schedule and offer again before creating a booking.',
          ),
          const SizedBox(height: 18),
          OutlinedButton.icon(
            key: const ValueKey('quote-date-picker'),
            onPressed: busyAction == null ? onPickDate : null,
            icon: const Icon(Icons.calendar_today_outlined),
            label: Text(_shortDate(visitDate)),
          ),
          const SizedBox(height: 14),
          Semantics(
            label: 'Available two-hour visit windows',
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: slotHours
                  .map(
                    (hour) => ChoiceChip(
                      key: ValueKey('quote-slot-$hour'),
                      label: Text(_slotLabel(hour)),
                      selected: selectedHour == hour,
                      onSelected: busyAction == null
                          ? (selected) {
                              if (selected) onSelectHour(hour);
                            }
                          : null,
                    ),
                  )
                  .toList(growable: false),
            ),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            key: const ValueKey('quote-accept'),
            onPressed: busyAction == null ? onAccept : null,
            icon: busyAction == 'accept'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.check_circle_outline),
            label: Text('Accept ${_rupees(revision.totalPaise)}'),
          ),
          const SizedBox(height: 22),
          const Divider(),
          const SizedBox(height: 18),
          Text(
            'Need the quotation changed?',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 6),
          Text(
            'Describe the exact scope or commercial change. Revision ${revision.revisionNumber} stays in the immutable ledger.',
            style: const TextStyle(
              color: WhyxColors.textMuted,
              fontSize: 12,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 10),
          TextField(
            key: const ValueKey('quote-revision-request'),
            controller: revisionController,
            minLines: 3,
            maxLines: 6,
            maxLength: 4000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Requested changes',
              helperText: 'At least 10 characters.',
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const ValueKey('quote-request-revision'),
            onPressed: busyAction == null ? onRequestRevision : null,
            icon: busyAction == 'revision'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.edit_note_outlined),
            label: const Text('Request a revision'),
          ),
          const SizedBox(height: 22),
          const Divider(),
          const SizedBox(height: 18),
          Text(
            'Decline this quotation',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          TextField(
            key: const ValueKey('quote-rejection-reason'),
            controller: rejectionController,
            minLines: 2,
            maxLines: 5,
            maxLength: 2000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Reason for declining',
              helperText: 'This is saved with the immutable decision record.',
            ),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            key: const ValueKey('quote-reject'),
            onPressed: busyAction == null ? onReject : null,
            style: OutlinedButton.styleFrom(foregroundColor: WhyxColors.danger),
            icon: busyAction == 'reject'
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.cancel_outlined),
            label: const Text('Decline quotation'),
          ),
        ],
      ),
    ),
  );
}

class _PaymentPendingCard extends StatelessWidget {
  const _PaymentPendingCard({
    required this.result,
    required this.busy,
    required this.onCapture,
  });

  final QuoteAcceptanceResult result;
  final bool busy;
  final VoidCallback onCapture;

  @override
  Widget build(BuildContext context) {
    final captured = result.paymentStatus == 'CAPTURED';
    return Card(
      color: captured
          ? WhyxColors.success.withValues(alpha: 0.06)
          : WhyxColors.orangeSoft,
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _StatusPill(
              icon: captured
                  ? Icons.verified_outlined
                  : Icons.account_balance_wallet_outlined,
              label: captured
                  ? 'PAYMENT CAPTURED'
                  : _readableStatus(result.bookingStatus).toUpperCase(),
              tone: captured ? _StatusTone.success : _StatusTone.warning,
            ),
            const SizedBox(height: 12),
            Text(
              captured
                  ? 'The payment is captured and booking ${result.reference} can move to assignment.'
                  : 'Booking ${result.reference} is created, but online payment is still pending. Assignment cannot begin until the payment provider confirms capture.',
              style: const TextStyle(height: 1.45),
            ),
            if (result.canCaptureDevelopmentPayment) ...[
              const SizedBox(height: 14),
              const Text(
                'The API identified this intent as the development provider. No money moves when you simulate capture.',
                style: TextStyle(
                  color: WhyxColors.textMuted,
                  fontSize: 12,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 12),
              FilledButton.tonalIcon(
                key: const ValueKey('quote-development-capture'),
                onPressed: busy ? null : onCapture,
                icon: busy
                    ? const SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.science_outlined),
                label: const Text('Simulate development capture'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _QuoteRequestSnapshot extends StatelessWidget {
  const _QuoteRequestSnapshot({required this.answers});

  final List<QuoteAnswerSnapshot> answers;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _FormSectionHeading(
            icon: Icons.fact_check_outlined,
            title: 'Request snapshot',
            copy: 'The scope information submitted with this request.',
          ),
          const SizedBox(height: 14),
          ...answers.map(
            (answer) => Padding(
              padding: const EdgeInsets.only(bottom: 13),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    answer.label,
                    style: const TextStyle(
                      color: WhyxColors.textMuted,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(answer.value),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _QuoteStatusHistory extends StatelessWidget {
  const _QuoteStatusHistory({required this.events});

  final List<QuoteStatusEvent> events;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _FormSectionHeading(
        icon: Icons.history_outlined,
        title: 'Status record',
        copy: 'Server-recorded quotation transitions.',
      ),
      const SizedBox(height: 14),
      if (events.isEmpty)
        const _Notice(message: 'No status transitions were returned.')
      else
        ...events.map(
          (event) => _TimelineEntry(
            entry: BookingTimelineEntry(
              status: event.reason == null
                  ? event.status
                  : '${event.status} · ${event.reason}',
              createdAt: event.createdAt,
            ),
          ),
        ),
    ],
  );
}

String _taxRate(int basisPoints) {
  final whole = basisPoints ~/ 100;
  final remainder = basisPoints.abs() % 100;
  return remainder == 0
      ? '$whole%'
      : '$whole.${remainder.toString().padLeft(2, '0')}%';
}

String _shortDate(DateTime value) =>
    '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';

String _slotLabel(int startHour) {
  String hourLabel(int hour) {
    final normalized = hour % 12 == 0 ? 12 : hour % 12;
    return '$normalized ${hour >= 12 ? 'PM' : 'AM'}';
  }

  return '${hourLabel(startHour)} – ${hourLabel(startHour + 2)}';
}

class _AccountRequiredState extends StatelessWidget {
  const _AccountRequiredState({
    required this.icon,
    required this.title,
    required this.copy,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String copy;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 76,
            height: 76,
            decoration: const BoxDecoration(
              color: WhyxColors.blueSoft,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 36, color: WhyxColors.blue),
          ),
          const SizedBox(height: 18),
          Text(
            title,
            textAlign: TextAlign.center,
            style: Theme.of(
              context,
            ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          Text(
            copy,
            textAlign: TextAlign.center,
            style: const TextStyle(color: WhyxColors.textMuted, height: 1.5),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onAction,
              icon: const Icon(Icons.sms_outlined),
              label: Text(actionLabel!),
            ),
          ],
        ],
      ),
    ),
  );
}

class _RemoteErrorState extends StatelessWidget {
  const _RemoteErrorState({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(28),
      child: _Notice(
        message: message,
        tone: _NoticeTone.error,
        actionLabel: 'Try again',
        onAction: onRetry,
      ),
    ),
  );
}

String _readableStatus(String value) => value
    .toLowerCase()
    .split('_')
    .map(
      (word) =>
          word.isEmpty ? word : '${word[0].toUpperCase()}${word.substring(1)}',
    )
    .join(' ');

_StatusTone _statusToneFor(String value) {
  final normalized = value.toUpperCase();
  if (normalized.contains('CANCEL') ||
      normalized.contains('FAIL') ||
      normalized.contains('REJECT')) {
    return _StatusTone.danger;
  }
  if (normalized.contains('COMPLETE') ||
      normalized.contains('PAID') ||
      normalized.contains('ACCEPT') ||
      normalized.contains('CAPTURE')) {
    return _StatusTone.success;
  }
  if (normalized.contains('PENDING') ||
      normalized.contains('AWAIT') ||
      normalized.contains('NOT_ISSUED')) {
    return _StatusTone.warning;
  }
  return _StatusTone.blue;
}

String _shortDateTime(DateTime value) {
  final indiaTime = value.toUtc().add(const Duration(hours: 5, minutes: 30));
  final hour = indiaTime.hour % 12 == 0 ? 12 : indiaTime.hour % 12;
  final minute = indiaTime.minute.toString().padLeft(2, '0');
  final suffix = indiaTime.hour >= 12 ? 'PM' : 'AM';
  return '${indiaTime.day.toString().padLeft(2, '0')}/${indiaTime.month.toString().padLeft(2, '0')}/${indiaTime.year} · $hour:$minute $suffix IST';
}

String _rupees(int paise) {
  final absolute = paise.abs();
  final rupees = absolute ~/ 100;
  final remainder = (absolute % 100).toString().padLeft(2, '0');
  return '${paise < 0 ? '-' : ''}₹$rupees.$remainder';
}

int _asInt(Object? value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}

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

class CatalogueApi {
  CatalogueApi(this.api);

  final WhyxApi api;

  static const fallbackCategories = [
    ServiceCategory(
      name: 'Home Cleaning',
      slug: 'home-cleaning',
      description:
          'Deep cleaning for homes, kitchens, bathrooms and upholstery.',
      image: 'assets/services/home-cleaning.webp',
      priceLabel: 'Packages from ₹699',
    ),
    ServiceCategory(
      name: 'Plumbing',
      slug: 'plumbing',
      description: 'Leaks, fixtures, blockages and everyday plumbing repairs.',
      image: 'assets/services/plumbing.webp',
      priceLabel: 'Visits from ₹199',
    ),
    ServiceCategory(
      name: 'Electrical Services',
      slug: 'electrical',
      description:
          'Switches, fans, lights, circuits and safe electrical diagnostics.',
      image: 'assets/services/electrical-services.webp',
      priceLabel: 'Visits from ₹199',
    ),
    ServiceCategory(
      name: 'Furniture Repairs',
      slug: 'furniture-repair',
      description:
          'Condition-led repairs for chairs, tables, cabinets and custom furniture.',
      image: 'assets/services/furniture-repairs.webp',
      priceLabel: 'Browse live services',
    ),
    ServiceCategory(
      name: 'Home Appliance Repairs',
      slug: 'appliance-repair',
      description:
          'Diagnosis and repair support for major household appliances.',
      image: 'assets/services/home-appliance-repairs.webp',
      priceLabel: 'Diagnosis from ₹249',
    ),
  ];

  Future<CatalogueAvailability> categories(
    ResolvedLocation requestedLocation,
  ) async {
    final pincode = requestedLocation.pincode.trim();
    if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pincode)) {
      throw const ApiFailure(
        code: 'INVALID_PINCODE',
        message: 'Enter a valid 6-digit Indian pincode.',
      );
    }
    final serviceability = await api.get(
      '/locations/pincodes/${Uri.encodeComponent(pincode)}/serviceability',
    );
    if (serviceability is! Map<String, dynamic> ||
        serviceability['serviceable'] is! bool) {
      throw const ApiFailure(
        code: 'INVALID_SERVICEABILITY_RESPONSE',
        message: 'WhyX could not verify serviceability for this pincode.',
      );
    }
    final cityData = serviceability['city'];
    final cityMap = cityData is Map<String, dynamic>
        ? cityData
        : const <String, dynamic>{};
    final city = cityMap['name']?.toString().trim() ?? requestedLocation.city;
    final locality = serviceability['locality']?.toString().trim() ?? '';
    final normalizedLabel = requestedLocation.latitude != null
        ? requestedLocation.label
        : [
            locality,
            city,
            pincode,
          ].where((value) => value.isNotEmpty).join(', ');
    final location = ResolvedLocation(
      label: normalizedLabel.isEmpty ? 'Pincode $pincode' : normalizedLabel,
      city: city,
      pincode: pincode,
      latitude: requestedLocation.latitude,
      longitude: requestedLocation.longitude,
      deviceLocation: requestedLocation.deviceLocation,
    );
    if (serviceability['serviceable'] != true) {
      return CatalogueAvailability(location: location, categories: const []);
    }

    final raw = await api.get('/categories', query: {'pincode': pincode});
    if (raw is! List<dynamic>) {
      throw const ApiFailure(
        code: 'INVALID_CATALOGUE_RESPONSE',
        message: 'WhyX returned an unexpected catalogue response.',
      );
    }
    final categories = raw
        .whereType<Map<String, dynamic>>()
        .map((map) {
          final slug = map['slug']?.toString() ?? '';
          final fallback = fallbackCategories
              .where((category) => category.slug == slug)
              .firstOrNull;
          return ServiceCategory(
            name: map['name']?.toString() ?? fallback?.name ?? 'Service',
            slug: slug,
            description:
                map['shortDescription']?.toString() ??
                map['description']?.toString() ??
                fallback?.description ??
                '',
            image: fallback?.image ?? 'assets/services/home-cleaning.webp',
            priceLabel: fallback?.priceLabel ?? 'View services',
          );
        })
        .where((category) => category.slug.isNotEmpty)
        .toList(growable: false);
    return CatalogueAvailability(location: location, categories: categories);
  }
}

class CatalogueAvailability {
  const CatalogueAvailability({
    required this.location,
    required this.categories,
  });

  final ResolvedLocation location;
  final List<ServiceCategory> categories;
}

class LocationSuggestion {
  const LocationSuggestion({
    required this.placeId,
    required this.label,
    required this.primaryText,
    this.secondaryText,
  });

  final String placeId;
  final String label;
  final String primaryText;
  final String? secondaryText;

  factory LocationSuggestion.fromApi(Map<String, dynamic> raw) {
    final label = raw['label']?.toString().trim() ?? '';
    return LocationSuggestion(
      placeId: raw['placeId']?.toString().trim() ?? '',
      label: label,
      primaryText: raw['primaryText']?.toString().trim().isNotEmpty == true
          ? raw['primaryText'].toString().trim()
          : label,
      secondaryText: raw['secondaryText']?.toString().trim().isNotEmpty == true
          ? raw['secondaryText'].toString().trim()
          : null,
    );
  }
}

class ServiceCategory {
  const ServiceCategory({
    required this.name,
    required this.slug,
    required this.description,
    required this.image,
    required this.priceLabel,
  });
  final String name;
  final String slug;
  final String description;
  final String image;
  final String priceLabel;
}

class ResolvedLocation {
  const ResolvedLocation({
    required this.label,
    required this.city,
    required this.pincode,
    this.latitude,
    this.longitude,
    this.deviceLocation = false,
  });
  final String label;
  final String city;
  final String pincode;
  final double? latitude;
  final double? longitude;
  final bool deviceLocation;
}

double? _asDouble(Object? value) {
  if (value is num) return value.toDouble();
  return double.tryParse(value?.toString() ?? '');
}

enum _StatusTone { blue, success, warning, danger, neutral }

class _StatusPill extends StatelessWidget {
  const _StatusPill({
    required this.icon,
    required this.label,
    this.tone = _StatusTone.neutral,
  });

  final IconData icon;
  final String label;
  final _StatusTone tone;

  @override
  Widget build(BuildContext context) {
    final (background, foreground) = switch (tone) {
      _StatusTone.blue => (WhyxColors.blueSoft, WhyxColors.blue),
      _StatusTone.success => (
        WhyxColors.success.withValues(alpha: 0.09),
        WhyxColors.success,
      ),
      _StatusTone.warning => (WhyxColors.orangeSoft, WhyxColors.warning),
      _StatusTone.danger => (
        WhyxColors.danger.withValues(alpha: 0.08),
        WhyxColors.danger,
      ),
      _StatusTone.neutral => (WhyxColors.canvas, WhyxColors.textMuted),
    };
    return Semantics(
      label: label,
      excludeSemantics: true,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(WhyxRadii.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: foreground, size: 15),
            const SizedBox(width: 5),
            Text(
              label,
              style: TextStyle(
                color: foreground,
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.35,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LoadingPanel extends StatelessWidget {
  const _LoadingPanel({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    label: message,
    excludeSemantics: true,
    child: Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: WhyxColors.surface,
        border: Border.all(color: WhyxColors.border),
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
      ),
      child: Row(
        children: [
          const SizedBox.square(
            dimension: 22,
            child: CircularProgressIndicator(strokeWidth: 2.4),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: WhyxColors.textMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _SheetHeader extends StatelessWidget {
  const _SheetHeader({
    required this.icon,
    required this.title,
    required this.copy,
  });

  final IconData icon;
  final String title;
  final String copy;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(
          color: WhyxColors.blueSoft,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
        ),
        child: Icon(icon, color: WhyxColors.blue),
      ),
      const SizedBox(width: 14),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 5),
            Text(
              copy,
              style: const TextStyle(color: WhyxColors.textMuted, height: 1.45),
            ),
          ],
        ),
      ),
    ],
  );
}

class _FormSectionHeading extends StatelessWidget {
  const _FormSectionHeading({
    required this.icon,
    required this.title,
    required this.copy,
  });

  final IconData icon;
  final String title;
  final String copy;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: WhyxColors.blueSoft,
          borderRadius: BorderRadius.circular(11),
        ),
        child: Icon(icon, color: WhyxColors.blue, size: 20),
      ),
      const SizedBox(width: 12),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 2),
            Text(
              copy,
              style: const TextStyle(
                color: WhyxColors.textMuted,
                fontSize: 12,
                height: 1.4,
              ),
            ),
          ],
        ),
      ),
    ],
  );
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.icon,
    required this.title,
    required this.copy,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String copy;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.all(28),
    decoration: BoxDecoration(
      color: WhyxColors.surface,
      border: Border.all(color: WhyxColors.border),
      borderRadius: BorderRadius.circular(WhyxRadii.large),
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 64,
          height: 64,
          decoration: const BoxDecoration(
            color: WhyxColors.blueSoft,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, color: WhyxColors.blue, size: 30),
        ),
        const SizedBox(height: 16),
        Text(
          title,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 8),
        Text(
          copy,
          textAlign: TextAlign.center,
          style: const TextStyle(color: WhyxColors.textMuted, height: 1.5),
        ),
        if (actionLabel != null && onAction != null) ...[
          const SizedBox(height: 14),
          TextButton(onPressed: onAction, child: Text(actionLabel!)),
        ],
      ],
    ),
  );
}

class _Feature extends StatelessWidget {
  const _Feature({required this.icon, required this.title, required this.copy});
  final IconData icon;
  final String title;
  final String copy;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 20),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: WhyxColors.blueSoft,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(icon, color: WhyxColors.blue),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 3),
              Text(
                copy,
                style: const TextStyle(
                  color: WhyxColors.textMuted,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _ServiceAssurance extends StatelessWidget {
  const _ServiceAssurance({
    required this.icon,
    required this.title,
    required this.copy,
  });

  final IconData icon;
  final String title;
  final String copy;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    label: '$title. $copy',
    excludeSemantics: true,
    child: Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: WhyxColors.blueSoft,
        border: Border.all(color: WhyxColors.blue.withValues(alpha: 0.16)),
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(9),
            decoration: const BoxDecoration(
              color: WhyxColors.surface,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: WhyxColors.blue, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: WhyxColors.navy,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  copy,
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _TrustRow extends StatelessWidget {
  const _TrustRow();
  @override
  Widget build(BuildContext context) => const Row(
    children: [
      Expanded(
        child: _TrustItem(
          icon: Icons.verified_user_outlined,
          title: 'Verified help',
        ),
      ),
      SizedBox(width: 10),
      Expanded(
        child: _TrustItem(
          icon: Icons.receipt_long_outlined,
          title: 'Clear pricing',
        ),
      ),
      SizedBox(width: 10),
      Expanded(
        child: _TrustItem(
          icon: Icons.support_agent_outlined,
          title: 'Local support',
        ),
      ),
    ],
  );
}

class _TrustItem extends StatelessWidget {
  const _TrustItem({required this.icon, required this.title});
  final IconData icon;
  final String title;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      Icon(icon, color: WhyxColors.blue),
      const SizedBox(height: 8),
      Text(
        title,
        textAlign: TextAlign.center,
        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
      ),
    ],
  );
}

enum _NoticeTone { info, error, success }

class _Notice extends StatelessWidget {
  const _Notice({
    required this.message,
    this.actionLabel,
    this.onAction,
    this.tone = _NoticeTone.info,
  });
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;
  final _NoticeTone tone;

  @override
  Widget build(BuildContext context) {
    final (background, foreground, icon) = switch (tone) {
      _NoticeTone.error => (
        WhyxColors.danger.withValues(alpha: 0.08),
        WhyxColors.danger,
        Icons.error_outline,
      ),
      _NoticeTone.success => (
        WhyxColors.success.withValues(alpha: 0.09),
        WhyxColors.success,
        Icons.check_circle_outline,
      ),
      _NoticeTone.info => (
        WhyxColors.orangeSoft,
        WhyxColors.warning,
        Icons.info_outline,
      ),
    };
    return Semantics(
      liveRegion: true,
      container: true,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: background,
          border: Border.all(color: foreground.withValues(alpha: 0.16)),
          borderRadius: BorderRadius.circular(WhyxRadii.small),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: foreground, size: 21),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Semantics(
                    label: tone == _NoticeTone.error
                        ? 'Error. $message'
                        : message,
                    excludeSemantics: true,
                    child: Text(
                      message,
                      style: const TextStyle(
                        color: WhyxColors.text,
                        height: 1.4,
                      ),
                    ),
                  ),
                  if (actionLabel != null && onAction != null) ...[
                    const SizedBox(height: 6),
                    TextButton(
                      onPressed: onAction,
                      style: TextButton.styleFrom(
                        foregroundColor: foreground,
                        padding: EdgeInsets.zero,
                        minimumSize: const Size(48, 40),
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      child: Text(actionLabel!),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Unavailable extends StatelessWidget {
  const _Unavailable({required this.location});
  final ResolvedLocation location;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(28),
    decoration: BoxDecoration(
      color: WhyxColors.surface,
      border: Border.all(color: WhyxColors.border),
      borderRadius: BorderRadius.circular(WhyxRadii.large),
    ),
    child: Column(
      children: [
        const Icon(
          Icons.location_off_outlined,
          size: 46,
          color: WhyxColors.orange,
        ),
        const SizedBox(height: 14),
        const Text(
          'Service currently unavailable in your area',
          textAlign: TextAlign.center,
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
        ),
        const SizedBox(height: 8),
        Text(
          'WhyX does not yet have an enabled service for ${location.pincode}. Change your location or check back as we expand.',
          textAlign: TextAlign.center,
          style: const TextStyle(color: WhyxColors.textMuted, height: 1.5),
        ),
      ],
    ),
  );
}
