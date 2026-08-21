part of '../../app/employee_app.dart';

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
