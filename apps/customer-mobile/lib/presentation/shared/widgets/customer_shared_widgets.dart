part of '../../app/customer_app.dart';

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
