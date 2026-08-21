part of '../../app/employee_app.dart';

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
