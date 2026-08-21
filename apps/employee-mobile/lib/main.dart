import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'presentation/app/employee_app.dart';

export 'presentation/app/employee_app.dart';
export 'domain/entities/employee_models.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final preferences = await SharedPreferences.getInstance();
  runApp(WhyxEmployeeApp(preferences: preferences));
}
