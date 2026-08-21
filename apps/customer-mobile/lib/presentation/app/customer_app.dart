import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../core/error/api_failure.dart';
import '../../core/theme/whyx_tokens.dart';
import '../../data/auth/customer_session.dart';
import '../../data/network/whyx_api.dart';
import '../../domain/entities/saved_address.dart';
import '../addresses/screens/saved_addresses_screen.dart';

part 'whyx_customer_app.dart';
part 'launch_gate.dart';
part '../onboarding/screens/onboarding_screen.dart';
part 'customer_shell.dart';
part '../home/screens/home_screen.dart';
part '../auth/widgets/checkout_auth_sheet.dart';
part '../booking/widgets/native_booking_sheet.dart';
part '../quote/widgets/native_quote_sheet.dart';
part '../booking/screens/live_bookings_screen.dart';
part '../quote/screens/live_quotes_screen.dart';
part '../quote/screens/quote_detail_screen.dart';
part '../profile/screens/profile_screen.dart';
part '../../data/catalogue/catalogue_api.dart';
part '../shared/widgets/customer_shared_widgets.dart';
