part of 'customer_app.dart';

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
