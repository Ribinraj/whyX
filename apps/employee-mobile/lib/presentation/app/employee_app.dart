import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/auth/session_auth_repository.dart';
import '../../data/jobs/session_jobs_repository.dart';
import '../../data/profile/session_profile_repository.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/usecases/jobs_usecases.dart';
import '../../domain/usecases/profile_usecases.dart';
import '../../core/error/api_failure.dart';
import '../../data/auth/employee_auth_session.dart';
import '../../domain/usecases/auth_usecases.dart';
import '../../domain/entities/employee_models.dart';
import '../auth/bloc/login_bloc.dart';
import '../jobs/bloc/jobs_bloc.dart';
import '../profile/bloc/profile_bloc.dart';
import '../../core/theme/whyx_tokens.dart';

part '../app/whyx_employee_app.dart';
part '../app/employee_launch.dart';
part '../auth/screens/login_screen.dart';
part '../auth/screens/registration_screen.dart';
part '../app/employee_shell.dart';
part '../jobs/screens/jobs_dashboard.dart';
part '../jobs/screens/job_detail_screen.dart';
part '../schedule/screens/schedule_screen.dart';
part '../earnings/screens/earnings_screen.dart';
part '../profile/screens/employee_profile_screen.dart';
part '../shared/widgets/employee_shared_widgets.dart';

final _defaultAuthSession = EmployeeAuthSession();
