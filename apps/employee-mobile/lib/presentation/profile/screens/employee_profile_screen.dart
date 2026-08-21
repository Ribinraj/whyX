part of '../../app/employee_app.dart';

class EmployeeProfileScreen extends StatefulWidget {
  const EmployeeProfileScreen({
    super.key,
    required this.preferences,
    required this.authSession,
  });

  final SharedPreferences preferences;
  final EmployeeAuthSession authSession;

  @override
  State<EmployeeProfileScreen> createState() => _EmployeeProfileScreenState();
}

class _EmployeeProfileScreenState extends State<EmployeeProfileScreen> {
  late final ProfileBloc _profileBloc;

  @override
  void initState() {
    super.initState();
    final authRepository = SessionAuthRepository(widget.authSession);
    final profileRepository = SessionProfileRepository(widget.authSession);
    _profileBloc = ProfileBloc(
      getProfile: GetEmployeeProfile(profileRepository),
      logoutEmployee: LogoutEmployee(authRepository),
    )..add(const ProfileRequested());
  }

  Future<void> _load() async {
    _profileBloc.add(const ProfileRequested());
    await _profileBloc.stream.firstWhere((state) => !state.loading);
  }

  Future<void> _confirmSignOut() async {
    if (_profileBloc.state.signingOut) return;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text(
          'You will need a new OTP to access assigned work on this device.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Stay signed in'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
    if (confirmed == true) _profileBloc.add(const ProfileSignOutRequested());
  }

  void _signInAgain() => _replaceWithLogin(
    context,
    preferences: widget.preferences,
    authSession: widget.authSession,
  );

  @override
  void dispose() {
    _profileBloc.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<ProfileBloc, ProfileState>(
      bloc: _profileBloc,
      listener: (context, profileState) {
        if (profileState.signedOut) _signInAgain();
      },
      builder: (context, profileState) {
        final profile = profileState.profile;
        final loading = profileState.loading;
        final error = profileState.errorMessage;
        final signingOut = profileState.signingOut;
        return Scaffold(
          appBar: AppBar(
            toolbarHeight: 74,
            title: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'ACCOUNT',
                  style: TextStyle(
                    fontSize: 11,
                    color: WhyxColors.textMuted,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.8,
                  ),
                ),
                Text('Professional profile'),
              ],
            ),
            actions: [
              IconButton(
                onPressed: loading ? null : _load,
                icon: const Icon(Icons.refresh_rounded),
                tooltip: 'Refresh profile',
              ),
              const SizedBox(width: 6),
            ],
          ),
          body: RefreshIndicator(
            onRefresh: _load,
            color: WhyxColors.blue,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(18, 4, 18, 30),
              children: [
                if (loading && profile == null)
                  const _ProfileSkeleton()
                else if (error != null && profile == null)
                  _StatePanel.error(
                    title: 'Profile unavailable',
                    message: error,
                    actionLabel: profileState.sessionExpired
                        ? 'Sign in again'
                        : 'Retry',
                    onAction: profileState.sessionExpired
                        ? _signInAgain
                        : _load,
                  )
                else if (profile != null) ...[
                  _ProfileHero(profile: profile),
                  if (error != null) ...[
                    const SizedBox(height: 12),
                    _InlineNotice(
                      message: error,
                      icon: Icons.sync_problem_outlined,
                    ),
                  ],
                  const SizedBox(height: 16),
                  _SectionCard(
                    title: 'Account details',
                    icon: Icons.badge_outlined,
                    child: Column(
                      children: [
                        _ProfileRow(
                          icon: Icons.confirmation_number_outlined,
                          label: 'Employee code',
                          value: profile.employeeCode,
                        ),
                        const Divider(height: 24),
                        _ProfileRow(
                          icon: Icons.work_outline_rounded,
                          label: 'Engagement',
                          value: profile.employmentLabel,
                        ),
                        const Divider(height: 24),
                        _ProfileRow(
                          icon: Icons.phone_android_rounded,
                          label: 'Registered mobile',
                          value: '+91 ${profile.mobile}',
                        ),
                        if (profile.email != null) ...[
                          const Divider(height: 24),
                          _ProfileRow(
                            icon: Icons.email_outlined,
                            label: 'Email',
                            value: profile.email!,
                          ),
                        ],
                      ],
                    ),
                  ),
                  const _SectionCard(
                    title: 'Managed by operations',
                    icon: Icons.admin_panel_settings_outlined,
                    child: Text(
                      'Skills, service mappings, working area, availability and payout rules are maintained by WhyX operations. Contact your manager to request a correction.',
                      style: TextStyle(
                        color: WhyxColors.textMuted,
                        height: 1.5,
                      ),
                    ),
                  ),
                  OutlinedButton.icon(
                    onPressed: signingOut ? null : _confirmSignOut,
                    icon: signingOut
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.logout_rounded),
                    label: Text(
                      signingOut ? 'Signing out…' : 'Sign out securely',
                    ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
