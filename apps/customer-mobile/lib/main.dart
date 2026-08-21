import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'core/storage/session_storage.dart';
import 'data/auth/customer_session.dart';
import 'presentation/app/customer_app.dart';

export 'presentation/app/customer_app.dart';
export 'domain/entities/customer_entities.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final preferences = await SharedPreferences.getInstance();
  final session = CustomerSession(storage: const SecureSessionStorage());
  await session.restore();
  runApp(WhyxCustomerApp(preferences: preferences, session: session));
}
