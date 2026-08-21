part of 'customer_app.dart';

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
    final destinations = [
      NavigationDestination(
        icon: const _WhyxNavLogo(),
        selectedIcon: const _WhyxNavLogo(selected: true),
        label: 'whyX',
      ),
      const NavigationDestination(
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

class _WhyxNavLogo extends StatelessWidget {
  const _WhyxNavLogo({this.selected = false});

  final bool selected;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 54,
      height: 36,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: selected ? WhyxColors.blueSoft : Colors.transparent,
        borderRadius: BorderRadius.circular(WhyxRadii.pill),
      ),
      child: Image.asset(
        'assets/brand/whyx-logo.png',
        width: 42,
        height: 24,
        fit: BoxFit.contain,
        semanticLabel: 'WhyX',
      ),
    );
  }
}
