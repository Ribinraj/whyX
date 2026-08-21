part of '../../app/employee_app.dart';

class _DashboardHero extends StatelessWidget {
  const _DashboardHero({
    required this.greeting,
    required this.actionCount,
    required this.activeCount,
  });

  final String greeting;
  final int actionCount;
  final int activeCount;

  @override
  Widget build(BuildContext context) {
    final summary = actionCount > 0
        ? '$actionCount ${actionCount == 1 ? 'work order needs' : 'work orders need'} your action.'
        : activeCount > 0
        ? '$activeCount ${activeCount == 1 ? 'visit is' : 'visits are'} currently active.'
        : 'Your assigned route is clear and up to date.';
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _DarkIcon(icon: Icons.engineering_rounded),
          const SizedBox(width: 15),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  greeting,
                  style: const TextStyle(
                    color: Color(0xFFCCD4F0),
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Ready for the field?',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 23,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.4,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  summary,
                  style: const TextStyle(color: Color(0xFFCCD4F0), height: 1.4),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  final String label;
  final String value;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '$label: $value',
      child: Container(
        constraints: const BoxConstraints(minHeight: 108),
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.surface,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          border: Border.all(color: WhyxColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, size: 20, color: color),
            const SizedBox(height: 8),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                value,
                style: TextStyle(
                  fontSize: 25,
                  fontWeight: FontWeight.w900,
                  color: color,
                  height: 1,
                ),
              ),
            ),
            const SizedBox(height: 5),
            Text(
              label,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});

  final JobStatus status;

  @override
  Widget build(BuildContext context) {
    final color = _statusColor(status);
    return Semantics(
      label: 'Status: ${status.label}',
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(WhyxRadii.pill),
          border: Border.all(color: color.withValues(alpha: 0.18)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(_statusIcon(status), size: 14, color: color),
            const SizedBox(width: 5),
            Text(
              status.label,
              style: TextStyle(
                color: color,
                fontSize: 11,
                fontWeight: FontWeight.w900,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _IconText extends StatelessWidget {
  const _IconText({
    required this.icon,
    required this.text,
    this.strong = false,
    this.maxLines = 1,
  });

  final IconData icon;
  final String text;
  final bool strong;
  final int maxLines;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: WhyxColors.blue),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            maxLines: maxLines,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: strong ? WhyxColors.text : WhyxColors.textMuted,
              fontWeight: strong ? FontWeight.w700 : FontWeight.w400,
            ),
          ),
        ),
      ],
    );
  }
}

class _FilterPill extends StatelessWidget {
  const _FilterPill({
    required this.label,
    required this.selected,
    required this.onSelected,
    this.count,
  });

  final String label;
  final int? count;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: count == null ? label : '$label, $count',
      child: Material(
        color: selected ? WhyxColors.navy : WhyxColors.surface,
        shape: StadiumBorder(
          side: BorderSide(
            color: selected ? WhyxColors.navy : WhyxColors.border,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onSelected,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    color: selected ? Colors.white : WhyxColors.text,
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                if (count != null) ...[
                  const SizedBox(width: 6),
                  Container(
                    constraints: const BoxConstraints(minWidth: 20),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? Colors.white.withValues(alpha: 0.18)
                          : WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(WhyxRadii.pill),
                    ),
                    child: Text(
                      '$count',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: selected ? Colors.white : WhyxColors.blue,
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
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

class _JobListSkeleton extends StatelessWidget {
  const _JobListSkeleton();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Loading assigned work orders',
      child: ExcludeSemantics(
        child: Column(
          children: List.generate(
            2,
            (index) => const Padding(
              padding: EdgeInsets.only(bottom: 12),
              child: _SkeletonCard(),
            ),
          ),
        ),
      ),
    );
  }
}

class _SkeletonCard extends StatelessWidget {
  const _SkeletonCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 202,
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: WhyxColors.surface,
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
        border: Border.all(color: WhyxColors.border),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _SkeletonBox(width: 92, height: 24),
              Spacer(),
              _SkeletonBox(width: 82, height: 12),
            ],
          ),
          SizedBox(height: 20),
          _SkeletonBox(width: 210, height: 18),
          SizedBox(height: 9),
          _SkeletonBox(width: 118, height: 13),
          SizedBox(height: 19),
          _SkeletonBox(width: 240, height: 14),
          SizedBox(height: 11),
          _SkeletonBox(width: 280, height: 14),
        ],
      ),
    );
  }
}

class _SkeletonBox extends StatelessWidget {
  const _SkeletonBox({required this.width, required this.height});

  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(
      color: WhyxColors.border.withValues(alpha: 0.7),
      borderRadius: BorderRadius.circular(WhyxRadii.small),
    ),
  );
}

class _StatePanel extends StatelessWidget {
  const _StatePanel.error({
    required this.title,
    required this.message,
    required this.actionLabel,
    required this.onAction,
  }) : icon = Icons.cloud_off_outlined,
       isError = true;

  const _StatePanel.empty({
    required this.title,
    required this.message,
    required this.icon,
  }) : isError = false,
       actionLabel = null,
       onAction = null;

  final String title;
  final String message;
  final IconData icon;
  final bool isError;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final color = isError ? WhyxColors.warning : WhyxColors.blue;
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          color: isError ? WhyxColors.orangeSoft : WhyxColors.surface,
          borderRadius: BorderRadius.circular(WhyxRadii.large),
          border: Border.all(
            color: isError
                ? WhyxColors.warning.withValues(alpha: 0.5)
                : WhyxColors.border,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, size: 28, color: color),
            ),
            const SizedBox(height: 14),
            Text(
              title,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: Theme.of(
                context,
              ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
            ),
            if (onAction != null) ...[
              const SizedBox(height: 15),
              OutlinedButton.icon(
                onPressed: onAction,
                icon: Icon(
                  isError ? Icons.refresh_rounded : Icons.arrow_forward_rounded,
                ),
                label: Text(actionLabel!),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _AssignmentDataWarning extends StatelessWidget {
  const _AssignmentDataWarning({required this.jobs});

  final List<UnavailableFieldJob> jobs;

  @override
  Widget build(BuildContext context) {
    final references = jobs
        .map((job) {
          final status = job.rawStatus;
          return status == null ? job.reference : '${job.reference} · $status';
        })
        .join('\n');
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: WhyxColors.orangeSoft,
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          border: Border.all(color: WhyxColors.warning.withValues(alpha: 0.45)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(
              Icons.report_problem_outlined,
              color: WhyxColors.warning,
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${jobs.length} ${jobs.length == 1 ? 'assignment needs' : 'assignments need'} support',
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: WhyxColors.warning,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    'These server records are incomplete, so actions are disabled. Share the references with operations:\n$references',
                    style: Theme.of(
                      context,
                    ).textTheme.bodySmall?.copyWith(color: WhyxColors.text),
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

class _JobHero extends StatelessWidget {
  const _JobHero({
    required this.job,
    required this.status,
    required this.onNavigate,
    required this.onCall,
  });

  final FieldJob job;
  final JobStatus status;
  final VoidCallback? onNavigate;
  final VoidCallback? onCall;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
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
                      job.reference,
                      style: const TextStyle(
                        color: Color(0xFFCCD4F0),
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      job.service,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(WhyxRadii.small),
                ),
                child: Icon(_statusIcon(status), color: WhyxColors.orange),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Icon(
                Icons.schedule_rounded,
                size: 17,
                color: Color(0xFFCCD4F0),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  job.slot,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: _statusColor(status).withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(WhyxRadii.pill),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(_statusIcon(status), size: 14, color: Colors.white),
                const SizedBox(width: 6),
                Text(
                  status.label,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          LayoutBuilder(
            builder: (context, constraints) {
              final compact = constraints.maxWidth < 310;
              final navigate = _HeroAction(
                icon: Icons.navigation_rounded,
                label: 'Navigate',
                onPressed: onNavigate,
              );
              final call = _HeroAction(
                icon: Icons.call_outlined,
                label: 'Call customer',
                onPressed: onCall,
              );
              if (compact) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [navigate, const SizedBox(height: 9), call],
                );
              }
              return Row(
                children: [
                  Expanded(child: navigate),
                  const SizedBox(width: 9),
                  Expanded(child: call),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _HeroAction extends StatelessWidget {
  const _HeroAction({
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton.tonalIcon(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        minimumSize: const Size(48, 48),
        backgroundColor: Colors.white,
        foregroundColor: WhyxColors.navy,
        disabledBackgroundColor: Colors.white.withValues(alpha: 0.12),
        disabledForegroundColor: Colors.white54,
      ),
      icon: Icon(icon, size: 19),
      label: Text(label),
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.title,
    required this.icon,
    required this.child,
    this.subtitle,
  });

  final String title;
  final IconData icon;
  final String? subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Material(
        color: WhyxColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
          side: const BorderSide(color: WhyxColors.border),
        ),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(17),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: WhyxColors.blueSoft,
                      borderRadius: BorderRadius.circular(WhyxRadii.small),
                    ),
                    child: Icon(icon, size: 20, color: WhyxColors.blue),
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        if (subtitle != null) ...[
                          const SizedBox(height: 3),
                          Text(
                            subtitle!,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              child,
            ],
          ),
        ),
      ),
    );
  }
}

class _ActionRow extends StatelessWidget {
  const _ActionRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.enabled,
    this.trailing,
    this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool enabled;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: enabled,
      enabled: enabled,
      child: InkWell(
        onTap: enabled ? onTap : null,
        borderRadius: BorderRadius.circular(WhyxRadii.small),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 3),
          child: Row(
            children: [
              Icon(
                icon,
                color: enabled ? WhyxColors.blue : WhyxColors.textMuted,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: enabled ? WhyxColors.text : WhyxColors.textMuted,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              trailing ??
                  Icon(
                    enabled
                        ? Icons.chevron_right_rounded
                        : Icons.lock_outline_rounded,
                    size: 21,
                    color: WhyxColors.textMuted,
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MiniBadge extends StatelessWidget {
  const _MiniBadge({required this.label, this.color = WhyxColors.warning});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(WhyxRadii.pill),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontSize: 9,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}

class _KeyValueRow extends StatelessWidget {
  const _KeyValueRow({
    required this.label,
    required this.value,
    this.valueColor,
  });

  final String label;
  final String value;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Text(
            label,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: WhyxColors.textMuted),
          ),
        ),
        const SizedBox(width: 14),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: valueColor ?? WhyxColors.text,
              fontWeight: FontWeight.w900,
            ),
          ),
        ),
      ],
    );
  }
}

class _ScheduleSummary extends StatelessWidget {
  const _ScheduleSummary({required this.jobs});

  final List<FieldJob> jobs;

  @override
  Widget build(BuildContext context) {
    final today = jobs.where((job) => job.isScheduledTodayInIndia).length;
    final active = jobs.where((job) => job.status.isActiveWork).length;
    return Container(
      padding: const EdgeInsets.all(19),
      decoration: BoxDecoration(
        color: WhyxColors.blueSoft,
        borderRadius: BorderRadius.circular(WhyxRadii.large),
        border: Border.all(color: WhyxColors.blue.withValues(alpha: 0.12)),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: const BoxDecoration(
              color: WhyxColors.blue,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.route_rounded, color: Colors.white),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$today today · $active active',
                  style: Theme.of(
                    context,
                  ).textTheme.titleMedium?.copyWith(color: WhyxColors.navy),
                ),
                const SizedBox(height: 4),
                Text(
                  jobs.isEmpty
                      ? 'Pull down to sync the latest visit plan.'
                      : '${jobs.length} open ${jobs.length == 1 ? 'visit' : 'visits'} across your assigned schedule.',
                  style: Theme.of(
                    context,
                  ).textTheme.bodySmall?.copyWith(color: WhyxColors.navy),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ScheduleGroupHeader extends StatelessWidget {
  const _ScheduleGroupHeader({required this.label, required this.count});

  final String label;
  final int count;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(label, style: Theme.of(context).textTheme.titleLarge),
        ),
        _MiniBadge(
          label: '$count ${count == 1 ? 'VISIT' : 'VISITS'}',
          color: WhyxColors.blue,
        ),
      ],
    );
  }
}

class _DarkIcon extends StatelessWidget {
  const _DarkIcon({required this.icon});

  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(WhyxRadii.medium),
      ),
      child: Icon(icon, color: WhyxColors.orange, size: 26),
    );
  }
}

class _ReadOnlyItem extends StatelessWidget {
  const _ReadOnlyItem({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: WhyxColors.blue),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 3),
              Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProfileHero extends StatelessWidget {
  const _ProfileHero({required this.profile});

  final EmployeeProfile profile;

  @override
  Widget build(BuildContext context) {
    final availabilityColor = profile.available
        ? WhyxColors.success
        : WhyxColors.warning;
    return Container(
      padding: const EdgeInsets.all(21),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [WhyxColors.navyRaised, WhyxColors.navy],
        ),
        borderRadius: BorderRadius.circular(WhyxRadii.large),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(
            label: 'Profile initials ${profile.initials}',
            child: CircleAvatar(
              radius: 31,
              backgroundColor: WhyxColors.orange,
              foregroundColor: Colors.white,
              child: Text(
                profile.initials,
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ),
          const SizedBox(width: 15),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  profile.name,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  profile.employmentLabel,
                  style: const TextStyle(color: Color(0xFFCCD4F0)),
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: availabilityColor.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(WhyxRadii.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        profile.available
                            ? Icons.check_circle_rounded
                            : Icons.pause_circle_outline_rounded,
                        size: 15,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        profile.available
                            ? 'Available for assignments'
                            : 'Unavailable for new work',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileRow extends StatelessWidget {
  const _ProfileRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 21, color: WhyxColors.blue),
        const SizedBox(width: 11),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: Theme.of(context).textTheme.bodySmall),
              const SizedBox(height: 2),
              Text(
                value,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w800),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProfileSkeleton extends StatelessWidget {
  const _ProfileSkeleton();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Loading professional profile',
      child: ExcludeSemantics(
        child: Column(
          children: [
            Container(
              height: 166,
              padding: const EdgeInsets.all(22),
              decoration: BoxDecoration(
                color: WhyxColors.navy,
                borderRadius: BorderRadius.circular(WhyxRadii.large),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 31,
                    backgroundColor: WhyxColors.navyRaised,
                  ),
                  SizedBox(width: 16),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _SkeletonBox(width: 170, height: 20),
                      SizedBox(height: 10),
                      _SkeletonBox(width: 120, height: 13),
                      SizedBox(height: 18),
                      _SkeletonBox(width: 150, height: 26),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            const _SkeletonCard(),
          ],
        ),
      ),
    );
  }
}

class _Eyebrow extends StatelessWidget {
  const _Eyebrow(this.label);

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: WhyxColors.orangeSoft,
        borderRadius: BorderRadius.circular(WhyxRadii.pill),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: WhyxColors.warning,
          fontSize: 10,
          fontWeight: FontWeight.w900,
          letterSpacing: 0.8,
        ),
      ),
    );
  }
}

class _InlineNotice extends StatelessWidget {
  const _InlineNotice({required this.message, required this.icon});

  final String message;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.orangeSoft,
          borderRadius: BorderRadius.circular(WhyxRadii.small),
          border: Border.all(color: WhyxColors.warning.withValues(alpha: 0.22)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 20, color: WhyxColors.warning),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                message,
                style: Theme.of(
                  context,
                ).textTheme.bodySmall?.copyWith(color: WhyxColors.text),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ErrorNotice extends StatelessWidget {
  const _ErrorNotice({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: 'Error: $message',
      child: Container(
        padding: const EdgeInsets.all(13),
        decoration: BoxDecoration(
          color: WhyxColors.danger.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(WhyxRadii.small),
          border: Border.all(color: WhyxColors.danger.withValues(alpha: 0.25)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(
              Icons.error_outline_rounded,
              size: 20,
              color: WhyxColors.danger,
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                message,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: WhyxColors.danger,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SecurityNote extends StatelessWidget {
  const _SecurityNote();

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(Icons.shield_outlined, size: 20, color: WhyxColors.success),
        const SizedBox(width: 9),
        Expanded(
          child: Text(
            'Access and refresh tokens are kept in platform-backed secure storage. The app never trusts the legacy plaintext token.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ),
      ],
    );
  }
}

class _LoadingFilledButton extends StatelessWidget {
  const _LoadingFilledButton({
    super.key,
    required this.loading,
    required this.onPressed,
    required this.icon,
    required this.label,
    required this.loadingLabel,
  });

  final bool loading;
  final VoidCallback? onPressed;
  final IconData icon;
  final String label;
  final String loadingLabel;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: loading,
      label: loading ? loadingLabel : label,
      button: true,
      child: FilledButton.icon(
        onPressed: loading ? null : onPressed,
        icon: loading
            ? const SizedBox.square(
                dimension: 19,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: WhyxColors.textMuted,
                ),
              )
            : Icon(icon),
        label: Text(loading ? loadingLabel : label),
      ),
    );
  }
}

void _replaceWithLogin(
  BuildContext context, {
  required SharedPreferences preferences,
  required EmployeeAuthSession authSession,
}) {
  Navigator.of(context).pushAndRemoveUntil(
    MaterialPageRoute<void>(
      builder: (_) =>
          LoginScreen(preferences: preferences, authSession: authSession),
    ),
    (_) => false,
  );
}

Color _statusColor(JobStatus status) => switch (status) {
  JobStatus.created ||
  JobStatus.paymentPending ||
  JobStatus.confirmed ||
  JobStatus.awaitingAssignment ||
  JobStatus.assigned ||
  JobStatus.acknowledged ||
  JobStatus.visitScheduled => WhyxColors.blue,
  JobStatus.enRoute ||
  JobStatus.arrived ||
  JobStatus.serviceStarted ||
  JobStatus.workInProgress ||
  JobStatus.additionalWorkApprovalPending ||
  JobStatus.onHold => WhyxColors.orange,
  JobStatus.serviceCompletedByEmployee ||
  JobStatus.customerConfirmationPending ||
  JobStatus.completed ||
  JobStatus.refunded => WhyxColors.success,
  JobStatus.cancelled || JobStatus.refundPending => WhyxColors.danger,
};

IconData _statusIcon(JobStatus status) => switch (status) {
  JobStatus.assigned => Icons.assignment_ind_outlined,
  JobStatus.acknowledged => Icons.task_alt_rounded,
  JobStatus.visitScheduled => Icons.event_available_outlined,
  JobStatus.enRoute => Icons.navigation_rounded,
  JobStatus.arrived => Icons.location_on_rounded,
  JobStatus.serviceStarted => Icons.play_circle_outline_rounded,
  JobStatus.workInProgress => Icons.handyman_outlined,
  JobStatus.additionalWorkApprovalPending => Icons.hourglass_top_rounded,
  JobStatus.serviceCompletedByEmployee => Icons.done_all_rounded,
  JobStatus.customerConfirmationPending => Icons.fact_check_outlined,
  JobStatus.completed => Icons.verified_rounded,
  JobStatus.cancelled => Icons.cancel_outlined,
  JobStatus.refundPending || JobStatus.refunded => Icons.currency_rupee_rounded,
  JobStatus.onHold => Icons.pause_circle_outline_rounded,
  _ => Icons.info_outline_rounded,
};

String _greeting() {
  final hour = indiaWallTime(DateTime.now().toUtc()).hour;
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

String _indiaDayLabel() {
  final now = indiaWallTime(DateTime.now().toUtc());
  const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${weekdays[now.weekday - 1]}, ${now.day} ${months[now.month - 1]}';
}
