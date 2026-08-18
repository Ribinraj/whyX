import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'employee_app.dart';

export 'employee_app.dart';
export 'employee_models.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final preferences = await SharedPreferences.getInstance();
  runApp(WhyxEmployeeApp(preferences: preferences));
}
