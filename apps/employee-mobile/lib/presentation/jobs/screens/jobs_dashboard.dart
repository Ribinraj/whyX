part of '../../app/employee_app.dart';

enum _JobFilter { all, action, closed }

class JobsDashboard extends StatefulWidget {
  const JobsDashboard({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<JobsDashboard> createState() => _JobsDashboardState();
}

class _JobsDashboardState extends State<JobsDashboard> {
  late final JobsBloc _jobsBloc;
  _JobFilter _filter = _JobFilter.all;

  @override
  void initState() {
    super.initState();
    final repository = SessionJobsRepository(widget.authSession);
    _jobsBloc = JobsBloc(getAssignedJobs: GetAssignedJobs(repository))
      ..add(const JobsRequested());
  }

  Future<void> _load() async {
    _jobsBloc.add(const JobsRequested());
    await _jobsBloc.stream.firstWhere((state) => !state.loading);
  }

  void _signInAgain() => _replaceWithLogin(
    context,
    preferences: widget.preferences,
    authSession: widget.authSession,
  );

  List<FieldJob> _visibleJobs(List<FieldJob> jobs) => switch (_filter) {
    _JobFilter.all => jobs,
    _JobFilter.action =>
      jobs
          .where((job) => job.status.isAttentionRequired)
          .toList(growable: false),
    _JobFilter.closed =>
      jobs.where((job) => job.status.isTerminal).toList(growable: false),
  };

  @override
  void dispose() {
    _jobsBloc.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<JobsBloc, JobsState>(
      bloc: _jobsBloc,
      builder: (context, jobsState) {
        final jobs = jobsState.jobs;
        final unavailableJobs = jobsState.unavailableJobs;
        final loading = jobsState.loading;
        final loadError = jobsState.errorMessage;
        final todayCount = jobs
            .where((job) => job.isScheduledTodayInIndia)
            .length;
        final activeCount = jobs.where((job) => job.status.isActiveWork).length;
        final actionCount = jobs
            .where((job) => job.status.isAttentionRequired)
            .length;
        final visibleJobs = _visibleJobs(jobs);

        return Scaffold(
          appBar: AppBar(
            toolbarHeight: 74,
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  _indiaDayLabel(),
                  style: Theme.of(
                    context,
                  ).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                const Text('Field desk'),
              ],
            ),
            actions: [
              IconButton(
                onPressed: loading ? null : _load,
                icon: const Icon(Icons.refresh_rounded),
                tooltip: 'Refresh assigned jobs',
              ),
              const SizedBox(width: 6),
            ],
          ),
          body: RefreshIndicator(
            onRefresh: _load,
            color: WhyxColors.blue,
            child: ListView(
              key: const PageStorageKey('employee-jobs-list'),
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(18, 4, 18, 28),
              children: [
                _DashboardHero(
                  greeting: _greeting(),
                  actionCount: actionCount,
                  activeCount: activeCount,
                ),
                const SizedBox(height: 14),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final cardWidth = (constraints.maxWidth - 20) / 3;
                    return IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          SizedBox(
                            width: cardWidth,
                            child: _Metric(
                              label: 'Today',
                              value: '$todayCount',
                              icon: Icons.today_rounded,
                              color: WhyxColors.blue,
                            ),
                          ),
                          const SizedBox(width: 10),
                          SizedBox(
                            width: cardWidth,
                            child: _Metric(
                              label: 'Active',
                              value: '$activeCount',
                              icon: Icons.play_circle_outline_rounded,
                              color: WhyxColors.orange,
                            ),
                          ),
                          const SizedBox(width: 10),
                          SizedBox(
                            width: cardWidth,
                            child: _Metric(
                              label: 'Assigned',
                              value: '${jobs.length + unavailableJobs.length}',
                              icon: Icons.assignment_turned_in_outlined,
                              color: WhyxColors.success,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
                if (loadError != null) ...[
                  const SizedBox(height: 16),
                  _StatePanel.error(
                    title: 'Jobs unavailable',
                    message: loadError,
                    actionLabel: jobsState.sessionExpired
                        ? 'Sign in again'
                        : 'Retry',
                    onAction: jobsState.sessionExpired ? _signInAgain : _load,
                  ),
                ],
                if (unavailableJobs.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  _AssignmentDataWarning(jobs: unavailableJobs),
                ],
                const SizedBox(height: 24),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Assigned work',
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const SizedBox(height: 3),
                          Text(
                            loading
                                ? 'Syncing with operations…'
                                : '${visibleJobs.length} ${visibleJobs.length == 1 ? 'work order' : 'work orders'} shown',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _FilterPill(
                        label: 'All',
                        selected: _filter == _JobFilter.all,
                        onSelected: () =>
                            setState(() => _filter = _JobFilter.all),
                      ),
                      const SizedBox(width: 8),
                      _FilterPill(
                        label: 'Action needed',
                        count: actionCount,
                        selected: _filter == _JobFilter.action,
                        onSelected: () =>
                            setState(() => _filter = _JobFilter.action),
                      ),
                      const SizedBox(width: 8),
                      _FilterPill(
                        label: 'Closed',
                        selected: _filter == _JobFilter.closed,
                        onSelected: () =>
                            setState(() => _filter = _JobFilter.closed),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                if (loading)
                  const _JobListSkeleton()
                else if (loadError != null)
                  const SizedBox(height: 100)
                else if (visibleJobs.isEmpty)
                  _StatePanel.empty(
                    title: jobs.isEmpty ? 'No jobs assigned' : 'Nothing here',
                    message: jobs.isEmpty
                        ? 'New assignments will appear here after operations schedules them.'
                        : 'No work orders match this filter.',
                    icon: jobs.isEmpty
                        ? Icons.event_available_outlined
                        : Icons.filter_alt_off_outlined,
                  )
                else
                  for (final job in visibleJobs)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: JobCard(
                        key: ValueKey(job.id),
                        job: job,
                        preferences: widget.preferences,
                        authSession: widget.authSession,
                        onReturn: _load,
                      ),
                    ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class JobCard extends StatelessWidget {
  const JobCard({
    super.key,
    required this.job,
    required this.preferences,
    required this.authSession,
    this.onReturn,
  });

  final FieldJob job;
  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;
  final Future<void> Function()? onReturn;

  Future<void> _open(BuildContext context) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => JobDetailScreen(
          job: job,
          preferences: preferences,
          authSession: authSession,
        ),
      ),
    );
    await onReturn?.call();
  }

  @override
  Widget build(BuildContext context) {
    final statusColor = _statusColor(job.status);
    return Semantics(
      button: true,
      label:
          '${job.service}, ${job.customer}, ${job.slot}, status ${job.statusLabel}',
      hint: 'Open work order ${job.reference}',
      child: Material(
        color: WhyxColors.surface,
        shape: RoundedRectangleBorder(
          side: BorderSide(
            color: job.status.isAttentionRequired
                ? statusColor.withValues(alpha: 0.45)
                : WhyxColors.border,
          ),
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => _open(context),
          child: Padding(
            padding: const EdgeInsets.all(17),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    _StatusPill(status: job.status),
                    const Spacer(),
                    Flexible(
                      child: Text(
                        job.reference,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.end,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 15),
                Text(
                  job.service,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(
                    context,
                  ).textTheme.titleMedium?.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 5),
                Text(
                  job.customer,
                  style: Theme.of(
                    context,
                  ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
                ),
                const SizedBox(height: 15),
                _IconText(
                  icon: Icons.schedule_rounded,
                  text: job.slot,
                  strong: true,
                ),
                const SizedBox(height: 9),
                _IconText(
                  icon: Icons.location_on_outlined,
                  text: job.address,
                  maxLines: 2,
                ),
                const SizedBox(height: 15),
                const Divider(height: 1),
                const SizedBox(height: 13),
                Row(
                  children: [
                    Icon(
                      job.status.isAttentionRequired
                          ? Icons.bolt_rounded
                          : Icons.visibility_outlined,
                      size: 17,
                      color: job.status.isAttentionRequired
                          ? WhyxColors.warning
                          : WhyxColors.blue,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        job.status.isAttentionRequired
                            ? 'Field action available'
                            : 'Open work order',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: job.status.isAttentionRequired
                              ? WhyxColors.warning
                              : WhyxColors.blue,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      size: 20,
                      color: WhyxColors.textMuted,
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
}
