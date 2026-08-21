part of 'employee_app.dart';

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
