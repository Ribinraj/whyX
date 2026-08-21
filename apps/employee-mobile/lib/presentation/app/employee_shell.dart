part of 'employee_app.dart';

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
