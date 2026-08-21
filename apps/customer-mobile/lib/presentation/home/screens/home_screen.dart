// part of '../../app/customer_app.dart';

// class HomeScreen extends StatefulWidget {
//   const HomeScreen({
//     super.key,
//     required this.session,
//     required this.preferences,
//   });

//   final CustomerSession session;
//   final SharedPreferences preferences;

//   @override
//   State<HomeScreen> createState() => _HomeScreenState();
// }

// class _HomeScreenState extends State<HomeScreen> {
//   late final CatalogueApi _api;
//   final _searchController = TextEditingController();
//   ResolvedLocation _location = const ResolvedLocation(
//     label: 'Choose your location',
//     city: '',
//     pincode: '',
//   );
//   bool _loading = false;
//   bool _availabilityVerified = false;
//   String? _error;
//   String _query = '';
//   List<ServiceCategory> _categories = CatalogueApi.fallbackCategories;

//   @override
//   void initState() {
//     super.initState();
//     _api = CatalogueApi(WhyxApi(session: widget.session));
//     WidgetsBinding.instance.addPostFrameCallback((_) => _restoreOrChoose());
//   }

//   @override
//   void dispose() {
//     _searchController.dispose();
//     super.dispose();
//   }

//   Future<void> _restoreOrChoose() async {
//     final pincode = widget.preferences.getString('serviceLocation.pincode');
//     if (pincode == null || !RegExp(r'^[1-9]\d{5}$').hasMatch(pincode)) {
//       await _chooseLocation();
//       return;
//     }
//     final latitude = widget.preferences.getDouble('serviceLocation.latitude');
//     final longitude = widget.preferences.getDouble('serviceLocation.longitude');
//     final restored = ResolvedLocation(
//       label:
//           widget.preferences.getString('serviceLocation.label') ??
//           'Pincode $pincode',
//       city: widget.preferences.getString('serviceLocation.city') ?? '',
//       pincode: pincode,
//       latitude: latitude,
//       longitude: longitude,
//       deviceLocation:
//           widget.preferences.getBool('serviceLocation.deviceLocation') ?? false,
//     );
//     await _verifyLocation(restored);
//   }

//   Future<void> _persistLocation(ResolvedLocation location) async {
//     await Future.wait([
//       widget.preferences.setString('serviceLocation.label', location.label),
//       widget.preferences.setString('serviceLocation.city', location.city),
//       widget.preferences.setString('serviceLocation.pincode', location.pincode),
//       widget.preferences.setBool(
//         'serviceLocation.deviceLocation',
//         location.deviceLocation,
//       ),
//       if (location.latitude != null)
//         widget.preferences.setDouble(
//           'serviceLocation.latitude',
//           location.latitude!,
//         )
//       else
//         widget.preferences.remove('serviceLocation.latitude'),
//       if (location.longitude != null)
//         widget.preferences.setDouble(
//           'serviceLocation.longitude',
//           location.longitude!,
//         )
//       else
//         widget.preferences.remove('serviceLocation.longitude'),
//     ]);
//   }

//   Future<void> _chooseLocation() async {
//     final result = await showModalBottomSheet<ResolvedLocation>(
//       context: context,
//       isScrollControlled: true,
//       useSafeArea: true,
//       builder: (_) => LocationPickerSheet(api: _api.api),
//     );
//     if (result == null) return;
//     await _verifyLocation(result);
//   }

//   Future<void> _verifyLocation(ResolvedLocation result) async {
//     if (!mounted) return;
//     setState(() {
//       _location = result;
//       _loading = true;
//       _availabilityVerified = false;
//       _error = null;
//     });
//     try {
//       final catalogue = await _api.categories(result);
//       if (!mounted) return;
//       setState(() {
//         _location = catalogue.location;
//         _categories = catalogue.categories;
//         _availabilityVerified = true;
//       });
//       await _persistLocation(catalogue.location);
//     } on ApiFailure catch (error) {
//       if (!mounted) return;
//       setState(() {
//         _categories = CatalogueApi.fallbackCategories;
//         _availabilityVerified = false;
//         _error =
//             '${error.message} The catalogue below is preview-only; booking stays disabled until live availability is verified.';
//       });
//     } catch (_) {
//       if (!mounted) return;
//       setState(() {
//         _categories = CatalogueApi.fallbackCategories;
//         _availabilityVerified = false;
//         _error =
//             'Live availability could not be verified. The catalogue below is preview-only; booking stays disabled until the connection is restored.';
//       });
//     } finally {
//       if (mounted) setState(() => _loading = false);
//     }
//   }

//   @override
//   Widget build(BuildContext context) {
//     final normalizedQuery = _query.trim().toLowerCase();
//     final compactCatalogue = MediaQuery.sizeOf(context).width < 360;
//     final visibleCategories = normalizedQuery.isEmpty
//         ? _categories
//         : _categories
//               .where(
//                 (category) =>
//                     category.name.toLowerCase().contains(normalizedQuery) ||
//                     category.description.toLowerCase().contains(
//                       normalizedQuery,
//                     ),
//               )
//               .toList(growable: false);
//     return CustomScrollView(
//       slivers: [
//         SliverAppBar(
//           pinned: true,
//           toolbarHeight: 68,
//           backgroundColor: WhyxColors.canvas.withValues(alpha: 0.96),
//           title: Row(
//             children: [
//               Image.asset(
//                 'assets/brand/whyx-logo.png',
//                 height: 42,
//                 semanticLabel: 'WhyX',
//               ),
//               const Spacer(),
//               AnimatedBuilder(
//                 animation: widget.session,
//                 builder: (_, _) => Container(
//                   padding: const EdgeInsets.symmetric(
//                     horizontal: 10,
//                     vertical: 7,
//                   ),
//                   decoration: BoxDecoration(
//                     color: widget.session.isAuthenticated
//                         ? WhyxColors.blueSoft
//                         : WhyxColors.surface,
//                     border: Border.all(color: WhyxColors.border),
//                     borderRadius: BorderRadius.circular(WhyxRadii.pill),
//                   ),
//                   child: Row(
//                     mainAxisSize: MainAxisSize.min,
//                     children: [
//                       Icon(
//                         widget.session.isAuthenticated
//                             ? Icons.verified_user_outlined
//                             : Icons.person_outline,
//                         size: 17,
//                         color: widget.session.isAuthenticated
//                             ? WhyxColors.blue
//                             : WhyxColors.textMuted,
//                       ),
//                       const SizedBox(width: 5),
//                       Text(
//                         widget.session.isAuthenticated ? 'Signed in' : 'Guest',
//                         style: TextStyle(
//                           color: widget.session.isAuthenticated
//                               ? WhyxColors.blue
//                               : WhyxColors.textMuted,
//                           fontSize: 12,
//                           fontWeight: FontWeight.w800,
//                         ),
//                       ),
//                     ],
//                   ),
//                 ),
//               ),
//             ],
//           ),
//         ),
//         SliverPadding(
//           padding: const EdgeInsets.fromLTRB(20, 8, 20, 36),
//           sliver: SliverList.list(
//             children: [
//               Semantics(
//                 button: true,
//                 label:
//                     'Current service location ${_location.label}. Tap to change.',
//                 child: InkWell(
//                   onTap: _chooseLocation,
//                   borderRadius: BorderRadius.circular(WhyxRadii.medium),
//                   child: Container(
//                     padding: const EdgeInsets.symmetric(
//                       horizontal: 16,
//                       vertical: 14,
//                     ),
//                     decoration: BoxDecoration(
//                       color: WhyxColors.surface,
//                       border: Border.all(color: WhyxColors.border),
//                       borderRadius: BorderRadius.circular(WhyxRadii.medium),
//                     ),
//                     child: Row(
//                       children: [
//                         Container(
//                           width: 42,
//                           height: 42,
//                           decoration: BoxDecoration(
//                             color: WhyxColors.blueSoft,
//                             borderRadius: BorderRadius.circular(12),
//                           ),
//                           child: const Icon(
//                             Icons.location_on_outlined,
//                             color: WhyxColors.blue,
//                           ),
//                         ),
//                         const SizedBox(width: 12),
//                         Expanded(
//                           child: Column(
//                             crossAxisAlignment: CrossAxisAlignment.start,
//                             children: [
//                               const Text(
//                                 'SERVICE LOCATION',
//                                 style: TextStyle(
//                                   fontSize: 11,
//                                   color: WhyxColors.textMuted,
//                                   fontWeight: FontWeight.w700,
//                                   letterSpacing: 0.6,
//                                 ),
//                               ),
//                               Text(
//                                 _location.label,
//                                 maxLines: 1,
//                                 overflow: TextOverflow.ellipsis,
//                                 style: const TextStyle(
//                                   fontWeight: FontWeight.w700,
//                                 ),
//                               ),
//                             ],
//                           ),
//                         ),
//                         const Icon(
//                           Icons.keyboard_arrow_down_rounded,
//                           color: WhyxColors.textMuted,
//                         ),
//                       ],
//                     ),
//                   ),
//                 ),
//               ),
//               if (!kIsWeb &&
//                   _location.latitude != null &&
//                   _location.longitude != null) ...[
//                 const SizedBox(height: 14),
//                 ClipRRect(
//                   borderRadius: BorderRadius.circular(WhyxRadii.medium),
//                   child: SizedBox(
//                     height: 156,
//                     child: GoogleMap(
//                       initialCameraPosition: CameraPosition(
//                         target: LatLng(
//                           _location.latitude!,
//                           _location.longitude!,
//                         ),
//                         zoom: 15,
//                       ),
//                       markers: {
//                         Marker(
//                           markerId: const MarkerId('service-location'),
//                           position: LatLng(
//                             _location.latitude!,
//                             _location.longitude!,
//                           ),
//                           infoWindow: InfoWindow(title: _location.label),
//                         ),
//                       },
//                       myLocationEnabled: _location.deviceLocation,
//                       myLocationButtonEnabled: false,
//                       zoomControlsEnabled: false,
//                       mapToolbarEnabled: false,
//                       liteModeEnabled: true,
//                     ),
//                   ),
//                 ),
//               ],
//               const SizedBox(height: 16),
//               Container(
//                 clipBehavior: Clip.antiAlias,
//                 decoration: BoxDecoration(
//                   color: WhyxColors.navy,
//                   borderRadius: BorderRadius.circular(WhyxRadii.large),
//                 ),
//                 child: Column(
//                   crossAxisAlignment: CrossAxisAlignment.start,
//                   children: [
//                     AspectRatio(
//                       aspectRatio: 16 / 9,
//                       child: Stack(
//                         fit: StackFit.expand,
//                         children: [
//                           Image.asset(
//                             'assets/services/home-services-arrival-v2.webp',
//                             fit: BoxFit.cover,
//                             alignment: Alignment.center,
//                             filterQuality: FilterQuality.medium,
//                             semanticLabel:
//                                 'A trusted WhyX home-service professional arriving at a customer’s door',
//                           ),
//                           Positioned(
//                             right: 12,
//                             bottom: 12,
//                             child: Container(
//                               padding: const EdgeInsets.symmetric(
//                                 horizontal: 10,
//                                 vertical: 7,
//                               ),
//                               decoration: BoxDecoration(
//                                 color: WhyxColors.surface.withValues(
//                                   alpha: 0.94,
//                                 ),
//                                 borderRadius: BorderRadius.circular(
//                                   WhyxRadii.pill,
//                                 ),
//                               ),
//                               child: const Row(
//                                 mainAxisSize: MainAxisSize.min,
//                                 children: [
//                                   Icon(
//                                     Icons.verified_outlined,
//                                     size: 17,
//                                     color: WhyxColors.success,
//                                   ),
//                                   SizedBox(width: 6),
//                                   Text(
//                                     'Trusted local professionals',
//                                     style: TextStyle(
//                                       color: WhyxColors.navy,
//                                       fontSize: 12,
//                                       fontWeight: FontWeight.w800,
//                                     ),
//                                   ),
//                                 ],
//                               ),
//                             ),
//                           ),
//                         ],
//                       ),
//                     ),
//                     const Padding(
//                       padding: EdgeInsets.fromLTRB(22, 20, 22, 22),
//                       child: Column(
//                         crossAxisAlignment: CrossAxisAlignment.start,
//                         children: [
//                           Text(
//                             'Home care, handled.',
//                             style: TextStyle(
//                               color: Colors.white,
//                               fontSize: 29,
//                               fontWeight: FontWeight.w800,
//                               letterSpacing: -0.8,
//                               height: 1.12,
//                             ),
//                           ),
//                           SizedBox(height: 9),
//                           Text(
//                             'Clear options, verified availability and progress you can follow — with no sign-in needed to browse.',
//                             style: TextStyle(
//                               color: Color(0xFFD7DDF2),
//                               height: 1.45,
//                             ),
//                           ),
//                         ],
//                       ),
//                     ),
//                   ],
//                 ),
//               ),
//               const SizedBox(height: 16),
//               TextField(
//                 controller: _searchController,
//                 textInputAction: TextInputAction.search,
//                 onChanged: (value) => setState(() => _query = value),
//                 decoration: InputDecoration(
//                   labelText: 'Search services',
//                   hintText: 'Cleaning, plumbing, repairs…',
//                   prefixIcon: const Icon(Icons.search_rounded),
//                   suffixIcon: _query.isEmpty
//                       ? null
//                       : IconButton(
//                           onPressed: () {
//                             _searchController.clear();
//                             setState(() => _query = '');
//                           },
//                           tooltip: 'Clear service search',
//                           icon: const Icon(Icons.close),
//                         ),
//                 ),
//               ),
//               if (_loading) ...[
//                 const SizedBox(height: 18),
//                 const _LoadingPanel(
//                   message: 'Checking live services for this pincode…',
//                 ),
//               ],
//               if (_error != null) ...[
//                 const SizedBox(height: 16),
//                 _Notice(
//                   message: _error!,
//                   tone: _NoticeTone.error,
//                   actionLabel: _location.pincode.isEmpty ? null : 'Retry',
//                   onAction: _location.pincode.isEmpty
//                       ? null
//                       : () => _verifyLocation(_location),
//                 ),
//               ],
//               const SizedBox(height: 30),
//               Row(
//                 crossAxisAlignment: CrossAxisAlignment.start,
//                 children: [
//                   Expanded(
//                     child: Column(
//                       crossAxisAlignment: CrossAxisAlignment.start,
//                       children: [
//                         Text(
//                           normalizedQuery.isEmpty
//                               ? 'What does your home need?'
//                               : 'Search results',
//                           style: Theme.of(context).textTheme.titleLarge,
//                         ),
//                         const SizedBox(height: 3),
//                         Text(
//                           normalizedQuery.isEmpty
//                               ? 'Explore a category and compare live options.'
//                               : '${visibleCategories.length} matching ${visibleCategories.length == 1 ? 'category' : 'categories'}',
//                           style: const TextStyle(
//                             color: WhyxColors.textMuted,
//                             fontSize: 13,
//                           ),
//                         ),
//                       ],
//                     ),
//                   ),
//                   Container(
//                     padding: const EdgeInsets.symmetric(
//                       horizontal: 10,
//                       vertical: 6,
//                     ),
//                     decoration: BoxDecoration(
//                       color: _availabilityVerified
//                           ? WhyxColors.blueSoft
//                           : WhyxColors.orangeSoft,
//                       borderRadius: BorderRadius.circular(99),
//                     ),
//                     child: Text(
//                       _availabilityVerified
//                           ? 'Live for ${_location.pincode}'
//                           : 'Preview only',
//                       style: TextStyle(
//                         color: _availabilityVerified
//                             ? WhyxColors.blue
//                             : WhyxColors.warning,
//                         fontSize: 11,
//                         fontWeight: FontWeight.w800,
//                       ),
//                     ),
//                   ),
//                 ],
//               ),
//               const SizedBox(height: 12),
//               if (_availabilityVerified && _categories.isEmpty)
//                 _Unavailable(location: _location)
//               else if (visibleCategories.isEmpty)
//                 _EmptyState(
//                   icon: Icons.search_off_rounded,
//                   title: 'No services match “${_query.trim()}”',
//                   copy:
//                       'Try a broader service name, or clear the search to see every category.',
//                   actionLabel: 'Clear search',
//                   onAction: () {
//                     _searchController.clear();
//                     setState(() => _query = '');
//                   },
//                 )
//               else
//                 GridView.builder(
//                   shrinkWrap: true,
//                   physics: const NeverScrollableScrollPhysics(),
//                   gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
//                     crossAxisCount: compactCatalogue ? 1 : 2,
//                     crossAxisSpacing: 12,
//                     mainAxisSpacing: 12,
//                     childAspectRatio: compactCatalogue ? 1.62 : 0.76,
//                   ),
//                   itemCount: visibleCategories.length,
//                   itemBuilder: (_, index) => ServiceCard(
//                     category: visibleCategories[index],
//                     location: _location,
//                     availabilityVerified: _availabilityVerified,
//                     session: widget.session,
//                   ),
//                 ),
//               const SizedBox(height: 28),
//               const _TrustRow(),
//             ],
//           ),
//         ),
//       ],
//     );
//   }
// }

// class LocationPickerSheet extends StatefulWidget {
//   const LocationPickerSheet({super.key, required this.api});

//   final WhyxApi api;

//   @override
//   State<LocationPickerSheet> createState() => _LocationPickerSheetState();
// }

// enum _LocationSettingsTarget { locationServices, appPermissions }

// class _LocationPickerSheetState extends State<LocationPickerSheet> {
//   final _formKey = GlobalKey<FormState>();
//   final _controller = TextEditingController();
//   final _areaController = TextEditingController();
//   final _autocompleteSessionToken =
//       'whyx_${DateTime.now().microsecondsSinceEpoch}_location';
//   Timer? _areaDebounce;
//   bool _locating = false;
//   bool _searchingAreas = false;
//   bool _resolvingArea = false;
//   String? _error;
//   _LocationSettingsTarget? _settingsTarget;
//   List<LocationSuggestion> _suggestions = const [];

//   void _areaChanged(String value) {
//     _areaDebounce?.cancel();
//     final input = value.trim();
//     if (input.length < 3) {
//       setState(() {
//         _suggestions = const [];
//         _searchingAreas = false;
//       });
//       return;
//     }
//     _areaDebounce = Timer(const Duration(milliseconds: 350), () {
//       _searchAreas(input);
//     });
//   }

//   Future<void> _searchAreas(String input) async {
//     if (!mounted || _areaController.text.trim() != input) return;
//     setState(() {
//       _searchingAreas = true;
//       _error = null;
//     });
//     try {
//       final raw = await widget.api.get(
//         '/locations/autocomplete',
//         query: {'input': input, 'sessionToken': _autocompleteSessionToken},
//       );
//       if (raw is! List<dynamic>) {
//         throw const ApiFailure(
//           code: 'INVALID_AUTOCOMPLETE_RESPONSE',
//           message: 'WhyX returned an unexpected area search response.',
//         );
//       }
//       if (!mounted || _areaController.text.trim() != input) return;
//       setState(() {
//         _suggestions = raw
//             .whereType<Map<String, dynamic>>()
//             .map(LocationSuggestion.fromApi)
//             .where((suggestion) => suggestion.placeId.isNotEmpty)
//             .take(6)
//             .toList(growable: false);
//       });
//     } on ApiFailure catch (error) {
//       if (!mounted || _areaController.text.trim() != input) return;
//       setState(() {
//         _suggestions = const [];
//         _error = '${error.message} You can enter a pincode below instead.';
//       });
//     } finally {
//       if (mounted && _areaController.text.trim() == input) {
//         setState(() => _searchingAreas = false);
//       }
//     }
//   }

//   Future<void> _selectArea(LocationSuggestion suggestion) async {
//     if (_resolvingArea) return;
//     FocusScope.of(context).unfocus();
//     setState(() {
//       _resolvingArea = true;
//       _error = null;
//     });
//     try {
//       final raw = await widget.api.get(
//         '/locations/places/${Uri.encodeComponent(suggestion.placeId)}',
//         query: {'sessionToken': _autocompleteSessionToken},
//       );
//       if (raw is! Map<String, dynamic>) {
//         throw const ApiFailure(
//           code: 'INVALID_PLACE_RESPONSE',
//           message: 'WhyX returned an unexpected place response.',
//         );
//       }
//       final pin = raw['pincode']?.toString().trim() ?? '';
//       if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
//         if (!mounted) return;
//         setState(() {
//           _controller.text = '';
//           _error =
//               'That place did not include a valid pincode. Enter its 6-digit pincode below.';
//         });
//         return;
//       }
//       final latitude = _asDouble(raw['latitude']);
//       final longitude = _asDouble(raw['longitude']);
//       if (!mounted) return;
//       Navigator.of(context).pop(
//         ResolvedLocation(
//           label: raw['label']?.toString().trim().isNotEmpty == true
//               ? raw['label'].toString().trim()
//               : suggestion.label,
//           city: raw['city']?.toString().trim() ?? '',
//           pincode: pin,
//           latitude: latitude,
//           longitude: longitude,
//         ),
//       );
//     } on ApiFailure catch (error) {
//       if (!mounted) return;
//       setState(() {
//         _error = '${error.message} Enter a pincode below to continue.';
//       });
//     } finally {
//       if (mounted) setState(() => _resolvingArea = false);
//     }
//   }

//   Future<void> _currentLocation() async {
//     setState(() {
//       _locating = true;
//       _error = null;
//       _settingsTarget = null;
//     });
//     try {
//       final serviceEnabled = await Geolocator.isLocationServiceEnabled()
//           .timeout(const Duration(seconds: 4));
//       if (!serviceEnabled) {
//         if (!mounted) return;
//         setState(() {
//           _error =
//               'Location services are off. Turn them on in device settings, or enter your pincode below.';
//           _settingsTarget = _LocationSettingsTarget.locationServices;
//         });
//         return;
//       }
//       var permission = await Geolocator.checkPermission();
//       if (permission == LocationPermission.denied) {
//         permission = await Geolocator.requestPermission();
//       }
//       if (permission == LocationPermission.deniedForever) {
//         if (!mounted) return;
//         setState(() {
//           _error =
//               'Location permission is blocked for WhyX. Open app settings to allow it, or enter your pincode below.';
//           _settingsTarget = _LocationSettingsTarget.appPermissions;
//         });
//         return;
//       }
//       if (permission == LocationPermission.denied) {
//         if (!mounted) return;
//         setState(() {
//           _error =
//               'Location access was not allowed. You can still enter your area pincode below.';
//         });
//         return;
//       }
//       final position = await Geolocator.getCurrentPosition(
//         locationSettings: const LocationSettings(
//           accuracy: LocationAccuracy.high,
//           timeLimit: Duration(seconds: 12),
//         ),
//       ).timeout(const Duration(seconds: 13));
//       final resolved = await widget.api.get(
//         '/locations/reverse-geocode',
//         query: {
//           'latitude': position.latitude.toStringAsFixed(6),
//           'longitude': position.longitude.toStringAsFixed(6),
//         },
//       );
//       if (resolved is! Map<String, dynamic>) {
//         throw const ApiFailure(
//           code: 'INVALID_LOCATION_RESPONSE',
//           message: 'WhyX could not read the resolved address.',
//         );
//       }
//       final pin = resolved['pincode']?.toString().trim() ?? '';
//       if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
//         if (!mounted) return;
//         setState(() {
//           _error =
//               'Your position was found, but it did not include a valid Indian pincode. Enter the pincode manually below.';
//         });
//         return;
//       }
//       final label = resolved['label']?.toString().trim() ?? '';
//       final city = resolved['city']?.toString().trim() ?? '';
//       if (!mounted) return;
//       Navigator.of(context).pop(
//         ResolvedLocation(
//           label: label.isEmpty
//               ? '${city.isEmpty ? 'Pincode' : city}, $pin'
//               : label,
//           city: city,
//           pincode: pin,
//           latitude: position.latitude,
//           longitude: position.longitude,
//           deviceLocation: true,
//         ),
//       );
//     } on TimeoutException {
//       if (!mounted) return;
//       setState(() {
//         _error =
//             'Location lookup timed out. Move to an open area and retry, or enter your pincode below.';
//       });
//     } on ApiFailure catch (error) {
//       if (!mounted) return;
//       setState(() {
//         _error = '${error.message} Enter your pincode below to continue.';
//       });
//     } catch (_) {
//       if (!mounted) return;
//       setState(() {
//         _error =
//             'We could not determine your location. Retry or enter your pincode below.';
//       });
//     } finally {
//       if (mounted) setState(() => _locating = false);
//     }
//   }

//   Future<void> _openSettings() async {
//     final target = _settingsTarget;
//     if (target == null) return;
//     final opened = target == _LocationSettingsTarget.locationServices
//         ? await Geolocator.openLocationSettings()
//         : await Geolocator.openAppSettings();
//     if (!mounted) return;
//     if (!opened) {
//       setState(() {
//         _error =
//             'Settings could not be opened automatically. Open device settings manually, or enter your pincode below.';
//       });
//     }
//   }

//   void _submitPincode() {
//     FocusScope.of(context).unfocus();
//     final pin = _controller.text.trim();
//     if (_formKey.currentState?.validate() != true) return;
//     Navigator.of(
//       context,
//     ).pop(ResolvedLocation(label: 'Pincode $pin', city: '', pincode: pin));
//   }

//   @override
//   void dispose() {
//     _areaDebounce?.cancel();
//     _controller.dispose();
//     _areaController.dispose();
//     super.dispose();
//   }

//   @override
//   Widget build(BuildContext context) {
//     return SingleChildScrollView(
//       padding: EdgeInsets.fromLTRB(
//         20,
//         18,
//         20,
//         MediaQuery.viewInsetsOf(context).bottom + 24,
//       ),
//       child: Column(
//         mainAxisSize: MainAxisSize.min,
//         crossAxisAlignment: CrossAxisAlignment.stretch,
//         children: [
//           Row(
//             crossAxisAlignment: CrossAxisAlignment.start,
//             children: [
//               Container(
//                 width: 48,
//                 height: 48,
//                 decoration: BoxDecoration(
//                   color: WhyxColors.blueSoft,
//                   borderRadius: BorderRadius.circular(WhyxRadii.medium),
//                 ),
//                 child: const Icon(
//                   Icons.near_me_outlined,
//                   color: WhyxColors.blue,
//                 ),
//               ),
//               const SizedBox(width: 14),
//               Expanded(
//                 child: Column(
//                   crossAxisAlignment: CrossAxisAlignment.start,
//                   children: [
//                     Text(
//                       'Where do you need help?',
//                       style: Theme.of(context).textTheme.titleLarge,
//                     ),
//                     const SizedBox(height: 5),
//                     const Text(
//                       'Your pincode determines which teams and services can reach you.',
//                       style: TextStyle(
//                         color: WhyxColors.textMuted,
//                         height: 1.45,
//                       ),
//                     ),
//                   ],
//                 ),
//               ),
//             ],
//           ),
//           const SizedBox(height: 22),
//           TextField(
//             controller: _areaController,
//             enabled: !_resolvingArea,
//             textInputAction: TextInputAction.search,
//             onChanged: _areaChanged,
//             decoration: InputDecoration(
//               labelText: 'Search city or area',
//               hintText: 'e.g. Vijayanagar, Mysuru',
//               prefixIcon: const Icon(Icons.search),
//               suffixIcon: _searchingAreas || _resolvingArea
//                   ? const Padding(
//                       padding: EdgeInsets.all(14),
//                       child: SizedBox.square(
//                         dimension: 18,
//                         child: CircularProgressIndicator(strokeWidth: 2),
//                       ),
//                     )
//                   : null,
//             ),
//           ),
//           if (_areaController.text.trim().length >= 3 &&
//               !_searchingAreas &&
//               _suggestions.isEmpty &&
//               _error == null)
//             const Padding(
//               padding: EdgeInsets.only(top: 10),
//               child: Text(
//                 'No matching areas found. Try another name or enter a pincode below.',
//                 style: TextStyle(color: WhyxColors.textMuted),
//               ),
//             ),
//           if (_suggestions.isNotEmpty) ...[
//             const SizedBox(height: 8),
//             Semantics(
//               label: '${_suggestions.length} area suggestions',
//               child: Material(
//                 color: WhyxColors.surface,
//                 clipBehavior: Clip.antiAlias,
//                 shape: RoundedRectangleBorder(
//                   side: const BorderSide(color: WhyxColors.border),
//                   borderRadius: BorderRadius.circular(WhyxRadii.medium),
//                 ),
//                 child: ConstrainedBox(
//                   constraints: const BoxConstraints(maxHeight: 220),
//                   child: ListView.separated(
//                     shrinkWrap: true,
//                     itemCount: _suggestions.length,
//                     separatorBuilder: (_, _) => const Divider(height: 1),
//                     itemBuilder: (_, index) {
//                       final suggestion = _suggestions[index];
//                       return ListTile(
//                         enabled: !_resolvingArea,
//                         leading: const Icon(Icons.location_on_outlined),
//                         title: Text(suggestion.primaryText),
//                         subtitle: suggestion.secondaryText == null
//                             ? null
//                             : Text(suggestion.secondaryText!),
//                         onTap: () => _selectArea(suggestion),
//                       );
//                     },
//                   ),
//                 ),
//               ),
//             ),
//           ],
//           const SizedBox(height: 14),
//           OutlinedButton.icon(
//             onPressed: _locating ? null : _currentLocation,
//             icon: _locating
//                 ? const SizedBox.square(
//                     dimension: 18,
//                     child: CircularProgressIndicator(strokeWidth: 2),
//                   )
//                 : const Icon(Icons.my_location),
//             label: Text(
//               _locating ? 'Finding your location…' : 'Use current location',
//             ),
//           ),
//           const Padding(
//             padding: EdgeInsets.symmetric(vertical: 16),
//             child: Row(
//               children: [
//                 Expanded(child: Divider()),
//                 Padding(
//                   padding: EdgeInsets.symmetric(horizontal: 12),
//                   child: Text('OR'),
//                 ),
//                 Expanded(child: Divider()),
//               ],
//             ),
//           ),
//           const Text(
//             'ENTER PINCODE MANUALLY',
//             style: TextStyle(
//               color: WhyxColors.textMuted,
//               fontSize: 11,
//               fontWeight: FontWeight.w800,
//               letterSpacing: 0.65,
//             ),
//           ),
//           const SizedBox(height: 10),
//           Form(
//             key: _formKey,
//             child: TextFormField(
//               controller: _controller,
//               keyboardType: TextInputType.number,
//               maxLength: 6,
//               textInputAction: TextInputAction.done,
//               autovalidateMode: AutovalidateMode.onUserInteraction,
//               onFieldSubmitted: (_) => _submitPincode(),
//               validator: (value) {
//                 final pin = value?.trim() ?? '';
//                 if (pin.isEmpty) return 'Enter your 6-digit pincode.';
//                 if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
//                   return 'Enter a valid 6-digit Indian pincode.';
//                 }
//                 return null;
//               },
//               decoration: const InputDecoration(
//                 labelText: 'Area pincode',
//                 hintText: 'e.g. 570001',
//                 prefixIcon: Icon(Icons.pin_drop_outlined),
//                 counterText: '',
//               ),
//             ),
//           ),
//           if (_error != null) ...[
//             const SizedBox(height: 10),
//             _Notice(message: _error!, tone: _NoticeTone.error),
//             if (_settingsTarget != null)
//               Align(
//                 alignment: Alignment.centerLeft,
//                 child: TextButton.icon(
//                   onPressed: _openSettings,
//                   icon: const Icon(Icons.settings_outlined),
//                   label: Text(
//                     _settingsTarget == _LocationSettingsTarget.locationServices
//                         ? 'Open location settings'
//                         : 'Open app settings',
//                   ),
//                 ),
//               ),
//           ],
//           const SizedBox(height: 16),
//           FilledButton(
//             onPressed: _submitPincode,
//             child: const Text('Show services here'),
//           ),
//         ],
//       ),
//     );
//   }
// }

// class ServiceCard extends StatelessWidget {
//   const ServiceCard({
//     super.key,
//     required this.category,
//     required this.location,
//     required this.availabilityVerified,
//     required this.session,
//   });

//   final ServiceCategory category;
//   final ResolvedLocation location;
//   final bool availabilityVerified;
//   final CustomerSession session;

//   @override
//   Widget build(BuildContext context) {
//     return Semantics(
//       button: true,
//       enabled: true,
//       label:
//           '${category.name}. ${category.description}. ${availabilityVerified ? 'Live options available for the verified location.' : 'Category preview; choose a verified location for live options.'}',
//       child: InkWell(
//         borderRadius: BorderRadius.circular(WhyxRadii.medium),
//         onTap: () => Navigator.of(context).push(
//           MaterialPageRoute<void>(
//             builder: (_) => ServiceDetailScreen(
//               category: category,
//               location: location,
//               session: session,
//               availabilityVerified: availabilityVerified,
//             ),
//           ),
//         ),
//         child: Container(
//           clipBehavior: Clip.antiAlias,
//           decoration: BoxDecoration(
//             color: WhyxColors.surface,
//             borderRadius: BorderRadius.circular(WhyxRadii.medium),
//             border: Border.all(color: WhyxColors.border),
//           ),
//           child: Column(
//             crossAxisAlignment: CrossAxisAlignment.start,
//             children: [
//               Expanded(
//                 child: Stack(
//                   fit: StackFit.expand,
//                   children: [
//                     Image.asset(
//                       category.image,
//                       width: double.infinity,
//                       fit: BoxFit.cover,
//                       semanticLabel: '${category.name} service',
//                     ),
//                   ],
//                 ),
//               ),
//               Padding(
//                 padding: const EdgeInsets.all(12),
//                 child: Column(
//                   crossAxisAlignment: CrossAxisAlignment.start,
//                   children: [
//                     Text(
//                       category.name,
//                       maxLines: 2,
//                       overflow: TextOverflow.ellipsis,
//                       style: const TextStyle(fontWeight: FontWeight.w800),
//                     ),
//                     const SizedBox(height: 4),
//                     Row(
//                       children: [
//                         Expanded(
//                           child: Text(
//                             category.priceLabel,
//                             maxLines: 1,
//                             overflow: TextOverflow.ellipsis,
//                             style: const TextStyle(
//                               color: WhyxColors.blue,
//                               fontSize: 12,
//                               fontWeight: FontWeight.w700,
//                             ),
//                           ),
//                         ),
//                         const Icon(
//                           Icons.arrow_forward_rounded,
//                           size: 16,
//                           color: WhyxColors.blue,
//                         ),
//                       ],
//                     ),
//                     if (!availabilityVerified) ...[
//                       const SizedBox(height: 6),
//                       const Row(
//                         children: [
//                           Icon(
//                             Icons.visibility_outlined,
//                             size: 13,
//                             color: WhyxColors.warning,
//                           ),
//                           SizedBox(width: 4),
//                           Expanded(
//                             child: Text(
//                               'Explore preview',
//                               style: TextStyle(
//                                 color: WhyxColors.warning,
//                                 fontSize: 10,
//                                 fontWeight: FontWeight.w800,
//                               ),
//                             ),
//                           ),
//                         ],
//                       ),
//                     ],
//                   ],
//                 ),
//               ),
//             ],
//           ),
//         ),
//       ),
//     );
//   }
// }

// class ServiceDetailScreen extends StatefulWidget {
//   const ServiceDetailScreen({
//     super.key,
//     required this.category,
//     required this.location,
//     required this.session,
//     this.availabilityVerified = true,
//     this.api,
//   });

//   final ServiceCategory category;
//   final ResolvedLocation location;
//   final CustomerSession session;
//   final bool availabilityVerified;
//   final WhyxApi? api;

//   @override
//   State<ServiceDetailScreen> createState() => _ServiceDetailScreenState();
// }

// class _ServiceDetailScreenState extends State<ServiceDetailScreen> {
//   late final WhyxApi _api;
//   bool _loading = false;
//   String? _error;
//   List<FixedServiceOption> _services = const [];

//   ServiceCategory get category => widget.category;
//   ResolvedLocation get location => widget.location;

//   @override
//   void initState() {
//     super.initState();
//     _api = widget.api ?? WhyxApi(session: widget.session);
//     if (widget.availabilityVerified) _loadServices();
//   }

//   Future<void> _loadServices() async {
//     setState(() {
//       _loading = true;
//       _error = null;
//     });
//     try {
//       final raw = await _api.get(
//         '/services',
//         query: {
//           'pincode': location.pincode,
//           'categorySlug': category.slug,
//           'page': '1',
//           'pageSize': '50',
//         },
//       );
//       final services = _parseCatalogueServices(raw);
//       if (services.isEmpty) {
//         throw const ApiFailure(
//           code: 'NO_LIVE_SERVICES',
//           message:
//               'No live services are enabled for this category and pincode.',
//         );
//       }
//       if (!mounted) return;
//       setState(() => _services = services);
//     } on ApiFailure catch (error) {
//       if (!mounted) return;
//       setState(() => _error = error.message);
//     } finally {
//       if (mounted) setState(() => _loading = false);
//     }
//   }

//   Future<void> _openService(FixedServiceOption service) async {
//     if (service.pricingType == 'FIXED') {
//       await showModalBottomSheet<void>(
//         context: context,
//         isScrollControlled: true,
//         useSafeArea: true,
//         builder: (_) => NativeBookingSheet(
//           category: category,
//           location: location,
//           session: widget.session,
//           api: _api,
//           initialServices: _services
//               .where((candidate) => candidate.pricingType == 'FIXED')
//               .toList(growable: false),
//           initialServiceId: service.id,
//         ),
//       );
//       return;
//     }
//     if (service.pricingType == 'CUSTOM_QUOTE') {
//       if (service.slug.isEmpty) {
//         if (!mounted) return;
//         ScaffoldMessenger.of(context).showSnackBar(
//           const SnackBar(
//             content: Text(
//               'This live service is missing its quote route. Refresh the catalogue or choose another service.',
//             ),
//           ),
//         );
//         return;
//       }
//       await showModalBottomSheet<void>(
//         context: context,
//         isScrollControlled: true,
//         useSafeArea: true,
//         builder: (_) => NativeQuoteSheet(
//           category: category,
//           serviceSlug: service.slug,
//           location: location,
//           session: widget.session,
//           api: _api,
//         ),
//       );
//       return;
//     }
//     if (!mounted) return;
//     ScaffoldMessenger.of(context).showSnackBar(
//       SnackBar(
//         content: Text(
//           '${service.name} uses an unsupported pricing type (${service.pricingType}). Refresh the catalogue or contact WhyX support.',
//         ),
//       ),
//     );
//   }

//   String get _pricingSummary {
//     final kinds = _services.map((service) => service.pricingType).toSet();
//     if (kinds.contains('FIXED') && kinds.contains('CUSTOM_QUOTE')) {
//       return 'FIXED + CUSTOM';
//     }
//     if (kinds.length == 1 && kinds.single == 'CUSTOM_QUOTE') {
//       return 'CUSTOM QUOTES';
//     }
//     if (kinds.length == 1 && kinds.single == 'FIXED') return 'FIXED PRICE';
//     return 'LIVE SERVICES';
//   }

//   String get _primaryActionLabel {
//     if (_loading) return 'Loading live services…';
//     if (_error != null || _services.isEmpty) return 'Retry live services';
//     if (_services.length > 1) return 'Choose a live service';
//     return _services.single.pricingType == 'CUSTOM_QUOTE'
//         ? 'Start quote request'
//         : 'Choose service options';
//   }

//   Future<void> _handlePrimaryAction() async {
//     if (_error != null || _services.isEmpty) {
//       await _loadServices();
//       return;
//     }
//     if (_services.length == 1) {
//       await _openService(_services.single);
//       return;
//     }
//     final selected = await showModalBottomSheet<FixedServiceOption>(
//       context: context,
//       useSafeArea: true,
//       builder: (sheetContext) => ListView(
//         padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
//         shrinkWrap: true,
//         children: [
//           const _SheetHeader(
//             icon: Icons.home_repair_service_outlined,
//             title: 'Choose a live service',
//             copy:
//                 'Fixed-price bookings and custom quotations can live together in one category.',
//           ),
//           const SizedBox(height: 12),
//           ..._services.map(
//             (service) => ListTile(
//               key: ValueKey('pick-service-${service.id}'),
//               contentPadding: EdgeInsets.zero,
//               leading: Icon(
//                 service.pricingType == 'CUSTOM_QUOTE'
//                     ? Icons.edit_note_outlined
//                     : Icons.sell_outlined,
//                 color: WhyxColors.blue,
//               ),
//               title: Text(service.name),
//               subtitle: Text(service.customerPriceLabel),
//               trailing: const Icon(Icons.arrow_forward_rounded),
//               onTap: () => Navigator.pop(sheetContext, service),
//             ),
//           ),
//         ],
//       ),
//     );
//     if (selected != null && mounted) await _openService(selected);
//   }

//   @override
//   Widget build(BuildContext context) {
//     return Scaffold(
//       appBar: AppBar(title: Text(category.name)),
//       bottomNavigationBar: DecoratedBox(
//         decoration: const BoxDecoration(
//           color: WhyxColors.surface,
//           border: Border(top: BorderSide(color: WhyxColors.border)),
//         ),
//         child: SafeArea(
//           top: false,
//           child: Padding(
//             padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
//             child: Column(
//               mainAxisSize: MainAxisSize.min,
//               crossAxisAlignment: CrossAxisAlignment.stretch,
//               children: [
//                 Text(
//                   !widget.availabilityVerified
//                       ? 'Choose a verified service location to see live options.'
//                       : widget.session.isAuthenticated
//                       ? 'Your account is ready for checkout.'
//                       : 'Browse freely — OTP is only needed when you submit.',
//                   textAlign: TextAlign.center,
//                   style: const TextStyle(
//                     color: WhyxColors.textMuted,
//                     fontSize: 12,
//                     fontWeight: FontWeight.w600,
//                   ),
//                 ),
//                 const SizedBox(height: 8),
//                 FilledButton.icon(
//                   onPressed: !widget.availabilityVerified || _loading
//                       ? null
//                       : _handlePrimaryAction,
//                   icon: Icon(
//                     _services.length == 1 &&
//                             _services.single.pricingType == 'CUSTOM_QUOTE'
//                         ? Icons.edit_note_outlined
//                         : Icons.tune_outlined,
//                   ),
//                   label: Text(_primaryActionLabel),
//                 ),
//               ],
//             ),
//           ),
//         ),
//       ),
//       body: ListView(
//         children: [
//           AspectRatio(
//             aspectRatio: 16 / 10,
//             child: Image.asset(
//               category.image,
//               fit: BoxFit.cover,
//               semanticLabel: '${category.name} service',
//             ),
//           ),
//           Padding(
//             padding: const EdgeInsets.fromLTRB(20, 22, 20, 34),
//             child: Column(
//               crossAxisAlignment: CrossAxisAlignment.start,
//               children: [
//                 Wrap(
//                   spacing: 8,
//                   runSpacing: 8,
//                   children: [
//                     _StatusPill(
//                       icon: Icons.sell_outlined,
//                       label: _pricingSummary,
//                       tone: _StatusTone.blue,
//                     ),
//                     _StatusPill(
//                       icon: Icons.location_on_outlined,
//                       label: location.pincode.isEmpty
//                           ? 'LOCATION NEEDED'
//                           : location.pincode,
//                       tone: widget.availabilityVerified
//                           ? _StatusTone.success
//                           : _StatusTone.warning,
//                     ),
//                   ],
//                 ),
//                 const SizedBox(height: 14),
//                 Text(
//                   category.name,
//                   style: Theme.of(context).textTheme.headlineMedium,
//                 ),
//                 const SizedBox(height: 8),
//                 Text(
//                   category.priceLabel,
//                   style: const TextStyle(
//                     color: WhyxColors.blue,
//                     fontWeight: FontWeight.w800,
//                     fontSize: 17,
//                   ),
//                 ),
//                 const SizedBox(height: 18),
//                 Text(
//                   category.description,
//                   style: const TextStyle(
//                     height: 1.55,
//                     color: WhyxColors.textMuted,
//                   ),
//                 ),
//                 if (!widget.availabilityVerified) ...[
//                   const SizedBox(height: 18),
//                   const _Notice(
//                     message:
//                         'You can explore this category now. Return to Home and verify a serviceable pincode to load live options or start a request.',
//                   ),
//                 ],
//                 const SizedBox(height: 24),
//                 if (widget.availabilityVerified) ...[
//                   Text(
//                     'Live services',
//                     style: Theme.of(context).textTheme.titleLarge,
//                   ),
//                   const SizedBox(height: 6),
//                   const Text(
//                     'Every currently enabled service and option for this pincode appears here.',
//                     style: TextStyle(color: WhyxColors.textMuted, height: 1.45),
//                   ),
//                   const SizedBox(height: 14),
//                   if (_loading)
//                     const _LoadingPanel(message: 'Loading live services…')
//                   else if (_error != null)
//                     _Notice(
//                       message: _error!,
//                       tone: _NoticeTone.error,
//                       actionLabel: 'Retry',
//                       onAction: _loadServices,
//                     )
//                   else
//                     ..._services.map(
//                       (service) => Padding(
//                         padding: const EdgeInsets.only(bottom: 12),
//                         child: _LiveCatalogueServiceCard(
//                           service: service,
//                           onOpen: () => _openService(service),
//                         ),
//                       ),
//                     ),
//                   const SizedBox(height: 12),
//                 ],
//                 const _ServiceAssurance(
//                   icon: Icons.fact_check_outlined,
//                   title: 'The right path for every job',
//                   copy:
//                       'Choose fixed-price work for an upfront total or a custom quotation when the scope needs assessment.',
//                 ),
//                 const SizedBox(height: 28),
//                 Text(
//                   'The WhyX promise',
//                   style: Theme.of(context).textTheme.titleLarge,
//                 ),
//                 const SizedBox(height: 16),
//                 const _Feature(
//                   icon: Icons.verified_outlined,
//                   title: 'WhyX quality checks',
//                   copy:
//                       'Clear scope, trained professionals and a traceable service timeline.',
//                 ),
//                 const _Feature(
//                   icon: Icons.payments_outlined,
//                   title: 'No surprise additions',
//                   copy:
//                       'Additional work needs your approval before it becomes chargeable.',
//                 ),
//                 _Feature(
//                   icon: widget.availabilityVerified
//                       ? Icons.location_on_outlined
//                       : Icons.travel_explore_outlined,
//                   title: widget.availabilityVerified
//                       ? 'Live availability verified'
//                       : 'Explore before you commit',
//                   copy: widget.availabilityVerified
//                       ? 'This category is enabled for the selected pincode. Exact serviceability is checked again at checkout.'
//                       : 'Category details remain open to guests. Live options appear after a pincode is verified.',
//                 ),
//               ],
//             ),
//           ),
//         ],
//       ),
//     );
//   }
// }

// class _LiveCatalogueServiceCard extends StatelessWidget {
//   const _LiveCatalogueServiceCard({
//     required this.service,
//     required this.onOpen,
//   });

//   final FixedServiceOption service;
//   final VoidCallback onOpen;

//   @override
//   Widget build(BuildContext context) {
//     final custom = service.pricingType == 'CUSTOM_QUOTE';
//     final unsupported = !custom && service.pricingType != 'FIXED';
//     return Semantics(
//       container: true,
//       label:
//           '${service.name}. ${service.customerPriceLabel}. ${service.reviewCount > 0 ? '${service.rating.toStringAsFixed(1)} stars from ${service.reviewCount} reviews. ' : ''}${service.variants.length} options and ${service.addOns.length} add-ons.',
//       child: Container(
//         padding: const EdgeInsets.all(16),
//         decoration: BoxDecoration(
//           color: WhyxColors.surface,
//           border: Border.all(color: WhyxColors.border),
//           borderRadius: BorderRadius.circular(WhyxRadii.medium),
//         ),
//         child: Column(
//           crossAxisAlignment: CrossAxisAlignment.start,
//           children: [
//             Row(
//               crossAxisAlignment: CrossAxisAlignment.start,
//               children: [
//                 Expanded(
//                   child: Column(
//                     crossAxisAlignment: CrossAxisAlignment.start,
//                     children: [
//                       Text(
//                         service.name,
//                         style: Theme.of(context).textTheme.titleMedium,
//                       ),
//                       if (service.description.isNotEmpty) ...[
//                         const SizedBox(height: 4),
//                         Text(
//                           service.description,
//                           style: const TextStyle(
//                             color: WhyxColors.textMuted,
//                             height: 1.4,
//                           ),
//                         ),
//                       ],
//                     ],
//                   ),
//                 ),
//                 const SizedBox(width: 10),
//                 _StatusPill(
//                   icon: custom ? Icons.edit_note_outlined : Icons.sell_outlined,
//                   label: custom
//                       ? 'CUSTOM QUOTE'
//                       : unsupported
//                       ? service.pricingType.replaceAll('_', ' ')
//                       : 'FIXED PRICE',
//                   tone: unsupported ? _StatusTone.warning : _StatusTone.blue,
//                 ),
//               ],
//             ),
//             const SizedBox(height: 10),
//             Text(
//               service.customerPriceLabel,
//               style: const TextStyle(
//                 color: WhyxColors.blue,
//                 fontWeight: FontWeight.w800,
//               ),
//             ),
//             if (service.reviewCount > 0) ...[
//               const SizedBox(height: 8),
//               Row(
//                 children: [
//                   Container(
//                     padding: const EdgeInsets.symmetric(
//                       horizontal: 8,
//                       vertical: 4,
//                     ),
//                     decoration: BoxDecoration(
//                       color: WhyxColors.success,
//                       borderRadius: BorderRadius.circular(8),
//                     ),
//                     child: Row(
//                       mainAxisSize: MainAxisSize.min,
//                       children: [
//                         Text(
//                           service.rating.toStringAsFixed(1),
//                           style: const TextStyle(
//                             color: Colors.white,
//                             fontWeight: FontWeight.w900,
//                             fontSize: 12,
//                           ),
//                         ),
//                         const SizedBox(width: 2),
//                         const Icon(
//                           Icons.star_rounded,
//                           size: 13,
//                           color: Colors.white,
//                         ),
//                       ],
//                     ),
//                   ),
//                   const SizedBox(width: 8),
//                   Flexible(
//                     child: Text(
//                       '${service.reviewCount} review${service.reviewCount == 1 ? '' : 's'}',
//                       style: const TextStyle(
//                         color: WhyxColors.textMuted,
//                         fontSize: 12,
//                         fontWeight: FontWeight.w700,
//                       ),
//                     ),
//                   ),
//                 ],
//               ),
//             ],
//             if (service.variants.isNotEmpty) ...[
//               const SizedBox(height: 12),
//               const Text(
//                 'Service options',
//                 style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
//               ),
//               const SizedBox(height: 5),
//               ...service.variants.map(
//                 (variant) => Text(
//                   '${variant.name} · ${_rupees(variant.pricePaise)}',
//                   style: const TextStyle(
//                     color: WhyxColors.textMuted,
//                     fontSize: 12,
//                   ),
//                 ),
//               ),
//             ],
//             if (service.addOns.isNotEmpty) ...[
//               const SizedBox(height: 10),
//               const Text(
//                 'Available add-ons',
//                 style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
//               ),
//               const SizedBox(height: 5),
//               ...service.addOns.map(
//                 (addon) => Text(
//                   '${addon.name} · ${_rupees(addon.pricePaise)}',
//                   style: const TextStyle(
//                     color: WhyxColors.textMuted,
//                     fontSize: 12,
//                   ),
//                 ),
//               ),
//             ],
//             if (service.reviews.isNotEmpty) ...[
//               const SizedBox(height: 12),
//               Container(
//                 width: double.infinity,
//                 padding: const EdgeInsets.only(top: 12),
//                 decoration: const BoxDecoration(
//                   border: Border(top: BorderSide(color: WhyxColors.border)),
//                 ),
//                 child: Column(
//                   crossAxisAlignment: CrossAxisAlignment.start,
//                   children: [
//                     Text(
//                       '"${service.reviews.first.comment}"',
//                       maxLines: 2,
//                       overflow: TextOverflow.ellipsis,
//                       style: const TextStyle(
//                         color: WhyxColors.textMuted,
//                         height: 1.35,
//                         fontSize: 12,
//                       ),
//                     ),
//                     const SizedBox(height: 4),
//                     Text(
//                       service.reviews.first.customerName,
//                       style: const TextStyle(
//                         color: WhyxColors.navy,
//                         fontWeight: FontWeight.w800,
//                         fontSize: 12,
//                       ),
//                     ),
//                   ],
//                 ),
//               ),
//             ],
//             const SizedBox(height: 14),
//             Align(
//               alignment: Alignment.centerRight,
//               child: FilledButton.tonalIcon(
//                 key: ValueKey('open-service-${service.id}'),
//                 onPressed: unsupported ? null : onOpen,
//                 icon: Icon(
//                   custom ? Icons.edit_note_outlined : Icons.tune_outlined,
//                 ),
//                 label: Text(
//                   custom ? 'Build quote request' : 'Configure booking',
//                 ),
//               ),
//             ),
//           ],
//         ),
//       ),
//     );
//   }
// }

// Future<bool> _requireAuthenticationAtBoundary(
//   BuildContext context, {
//   required CustomerSession session,
//   required String title,
//   required String description,
//   required String completionLabel,
//   String? initialMobile,
//   String? initialName,
// }) async {
//   if (session.isAuthenticated) return true;
//   final authenticated = await showModalBottomSheet<bool>(
//     context: context,
//     useRootNavigator: true,
//     isScrollControlled: true,
//     useSafeArea: true,
//     builder: (_) => CheckoutAuthSheet(
//       session: session,
//       title: title,
//       description: description,
//       completionLabel: completionLabel,
//       initialMobile: initialMobile,
//       initialName: initialName,
//     ),
//   );
//   return authenticated == true && session.isAuthenticated;
// }
part of '../../app/customer_app.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.session,
    required this.preferences,
  });

  final CustomerSession session;
  final SharedPreferences preferences;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  static const _searchHintExamples = [
    'Kitchen cleaning',
    'Electrical services',
    'Furniture repairs',
    'Plumbing repairs',
    'Appliance repairs',
  ];
  static const _promoSlides = [
    _HomePromoSlide(
      lineOne: 'Kitchen deep cleaning',
      lineTwo: 'Flat 20% off',
      imageAsset: 'assets/services/home-hero-cleaning-woman.webp',
      textOnLeft: true,
    ),
    _HomePromoSlide(
      lineOne: 'Electrical services',
      lineTwo: 'Visit from Rs199',
      imageAsset: 'assets/services/home-hero-electrical.webp',
      textOnLeft: false,
    ),
    _HomePromoSlide(
      lineOne: 'Furniture repairs',
      lineTwo: 'Fix it at home',
      imageAsset: 'assets/services/home-hero-furniture.webp',
      textOnLeft: false,
    ),
    _HomePromoSlide(
      lineOne: 'Appliance repairs',
      lineTwo: 'Expert diagnosis',
      imageAsset: 'assets/services/home-hero-appliance-woman.webp',
      textOnLeft: true,
    ),
  ];

  late final CatalogueApi _api;
  final _searchController = TextEditingController();
  Timer? _searchHintTimer;
  Timer? _promoTimer;
  var _searchHintText = _searchHintExamples.first;
  var _searchHintDeleting = false;
  var _searchHintHoldTicks = 0;
  ResolvedLocation _location = const ResolvedLocation(
    label: 'Choose your location',
    city: '',
    pincode: '',
  );
  bool _loading = false;
  bool _availabilityVerified = false;
  String? _error;
  String _query = '';
  int _searchHintIndex = 0;
  int _promoIndex = 0;
  List<ServiceCategory> _categories = CatalogueApi.fallbackCategories;

  @override
  void initState() {
    super.initState();
    _api = CatalogueApi(WhyxApi(session: widget.session));
    _searchHintTimer = Timer.periodic(
      const Duration(milliseconds: 80),
      (_) => _advanceSearchHint(),
    );
    _promoTimer = Timer.periodic(const Duration(milliseconds: 6200), (_) {
      if (!mounted) return;
      setState(() => _promoIndex = (_promoIndex + 1) % _promoSlides.length);
    });
    WidgetsBinding.instance.addPostFrameCallback((_) => _restoreOrChoose());
  }

  @override
  void dispose() {
    _searchHintTimer?.cancel();
    _promoTimer?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  void _advanceSearchHint() {
    if (!mounted || _query.isNotEmpty) return;
    setState(() {
      final target = _searchHintExamples[_searchHintIndex];
      if (!_searchHintDeleting && _searchHintText == target) {
        _searchHintHoldTicks += 1;
        if (_searchHintHoldTicks >= 18) {
          _searchHintDeleting = true;
          _searchHintHoldTicks = 0;
        }
        return;
      }

      if (_searchHintDeleting) {
        if (_searchHintText.isNotEmpty) {
          _searchHintText = _searchHintText.substring(
            0,
            _searchHintText.length - 1,
          );
          return;
        }
        _searchHintDeleting = false;
        _searchHintIndex = (_searchHintIndex + 1) % _searchHintExamples.length;
        return;
      }

      final nextTarget = _searchHintExamples[_searchHintIndex];
      if (_searchHintText.length < nextTarget.length) {
        _searchHintText = nextTarget.substring(0, _searchHintText.length + 1);
      }
    });
  }

  Future<void> _restoreOrChoose() async {
    final pincode = widget.preferences.getString('serviceLocation.pincode');
    if (pincode == null || !RegExp(r'^[1-9]\d{5}$').hasMatch(pincode)) {
      await _chooseLocation();
      return;
    }
    final latitude = widget.preferences.getDouble('serviceLocation.latitude');
    final longitude = widget.preferences.getDouble('serviceLocation.longitude');
    final restored = ResolvedLocation(
      label:
          widget.preferences.getString('serviceLocation.label') ??
          'Pincode $pincode',
      city: widget.preferences.getString('serviceLocation.city') ?? '',
      pincode: pincode,
      latitude: latitude,
      longitude: longitude,
      deviceLocation:
          widget.preferences.getBool('serviceLocation.deviceLocation') ?? false,
    );
    await _verifyLocation(restored);
  }

  Future<void> _persistLocation(ResolvedLocation location) async {
    await Future.wait([
      widget.preferences.setString('serviceLocation.label', location.label),
      widget.preferences.setString('serviceLocation.city', location.city),
      widget.preferences.setString('serviceLocation.pincode', location.pincode),
      widget.preferences.setBool(
        'serviceLocation.deviceLocation',
        location.deviceLocation,
      ),
      if (location.latitude != null)
        widget.preferences.setDouble(
          'serviceLocation.latitude',
          location.latitude!,
        )
      else
        widget.preferences.remove('serviceLocation.latitude'),
      if (location.longitude != null)
        widget.preferences.setDouble(
          'serviceLocation.longitude',
          location.longitude!,
        )
      else
        widget.preferences.remove('serviceLocation.longitude'),
    ]);
  }

  Future<void> _chooseLocation() async {
    final result = await showModalBottomSheet<ResolvedLocation>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => LocationPickerSheet(api: _api.api),
    );
    if (result == null) return;
    await _verifyLocation(result);
  }

  Future<void> _verifyLocation(ResolvedLocation result) async {
    if (!mounted) return;
    setState(() {
      _location = result;
      _loading = true;
      _availabilityVerified = false;
      _error = null;
    });
    try {
      final catalogue = await _api.categories(result);
      if (!mounted) return;
      setState(() {
        _location = catalogue.location;
        _categories = catalogue.categories;
        _availabilityVerified = true;
      });
      await _persistLocation(catalogue.location);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _categories = CatalogueApi.fallbackCategories;
        _availabilityVerified = false;
        _error =
            '${error.message} The catalogue below is preview-only; booking stays disabled until live availability is verified.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _categories = CatalogueApi.fallbackCategories;
        _availabilityVerified = false;
        _error =
            'Live availability could not be verified. The catalogue below is preview-only; booking stays disabled until the connection is restored.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final normalizedQuery = _query.trim().toLowerCase();
    final compactCatalogue = MediaQuery.sizeOf(context).width < 360;
    final reduceMotion =
        MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final visibleCategories = normalizedQuery.isEmpty
        ? _categories
        : _categories
              .where(
                (category) =>
                    category.name.toLowerCase().contains(normalizedQuery) ||
                    category.description.toLowerCase().contains(
                      normalizedQuery,
                    ),
              )
              .toList(growable: false);
    return CustomScrollView(
      slivers: [
        // ---------------------------------------------------------------
        // Redesigned header: location + profile row, search bar and a
        // hero promo banner, all living on a navy → blue gradient panel.
        // ---------------------------------------------------------------
        SliverToBoxAdapter(
          child: DecoratedBox(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [WhyxColors.navy, WhyxColors.blue],
              ),
            ),
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Semantics(
                            button: true,
                            label:
                                'Current service location ${_location.label}. Tap to change.',
                            child: InkWell(
                              onTap: _chooseLocation,
                              borderRadius: BorderRadius.circular(
                                WhyxRadii.medium,
                              ),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  vertical: 6,
                                ),
                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.location_on_rounded,
                                      color: Colors.white,
                                      size: 22,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            _location.label,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 16,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                          if (_location.city.isNotEmpty ||
                                              _location.pincode.isNotEmpty)
                                            Text(
                                              [
                                                    _location.city,
                                                    _location.pincode,
                                                  ]
                                                  .where((s) => s.isNotEmpty)
                                                  .join(' · '),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(
                                                color: Color(0xFFD7DDF2),
                                                fontSize: 12,
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                        ],
                                      ),
                                    ),
                                    const Icon(
                                      Icons.keyboard_arrow_down_rounded,
                                      color: Colors.white,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        AnimatedBuilder(
                          animation: widget.session,
                          builder: (_, _) => Container(
                            width: 42,
                            height: 42,
                            decoration: const BoxDecoration(
                              color: Colors.white,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              widget.session.isAuthenticated
                                  ? Icons.verified_user_outlined
                                  : Icons.person_outline,
                              color: WhyxColors.navy,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Material(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(WhyxRadii.pill),
                      child: Stack(
                        alignment: Alignment.centerLeft,
                        children: [
                          TextField(
                            controller: _searchController,
                            textInputAction: TextInputAction.search,
                            onChanged: (value) =>
                                setState(() => _query = value),
                            style: const TextStyle(color: WhyxColors.navy),
                            decoration: InputDecoration(
                              isDense: true,
                              prefixIcon: const Icon(
                                Icons.search_rounded,
                                color: WhyxColors.navy,
                              ),
                              suffixIcon: _query.isEmpty
                                  ? null
                                  : IconButton(
                                      onPressed: () {
                                        _searchController.clear();
                                        setState(() => _query = '');
                                      },
                                      tooltip: 'Clear service search',
                                      icon: const Icon(Icons.close),
                                    ),
                              filled: true,
                              fillColor: Colors.white,
                              contentPadding: const EdgeInsets.symmetric(
                                vertical: 16,
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(
                                  WhyxRadii.pill,
                                ),
                                borderSide: BorderSide.none,
                              ),
                            ),
                          ),
                          if (_query.isEmpty)
                            Positioned.fill(
                              left: 52,
                              right: 20,
                              child: IgnorePointer(
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: Text.rich(
                                    TextSpan(
                                      children: [
                                        const TextSpan(text: 'Search for '),
                                        TextSpan(
                                          text:
                                              "'${reduceMotion ? _searchHintExamples[_searchHintIndex] : _searchHintText}'",
                                          style: const TextStyle(
                                            color: WhyxColors.navy,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      color: WhyxColors.textMuted,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    _HomePromoStrip(
                      slide: _promoSlides[_promoIndex],
                      index: _promoIndex,
                      reduceMotion: reduceMotion,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        // ---------------------------------------------------------------
        // Everything below is unchanged from the original design.
        // ---------------------------------------------------------------
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 36),
          sliver: SliverList.list(
            children: [
              if (!kIsWeb &&
                  _location.latitude != null &&
                  _location.longitude != null) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                  child: SizedBox(
                    height: 156,
                    child: GoogleMap(
                      initialCameraPosition: CameraPosition(
                        target: LatLng(
                          _location.latitude!,
                          _location.longitude!,
                        ),
                        zoom: 15,
                      ),
                      markers: {
                        Marker(
                          markerId: const MarkerId('service-location'),
                          position: LatLng(
                            _location.latitude!,
                            _location.longitude!,
                          ),
                          infoWindow: InfoWindow(title: _location.label),
                        ),
                      },
                      myLocationEnabled: _location.deviceLocation,
                      myLocationButtonEnabled: false,
                      zoomControlsEnabled: false,
                      mapToolbarEnabled: false,
                      liteModeEnabled: true,
                    ),
                  ),
                ),
                const SizedBox(height: 16),
              ],
              if (_loading) ...[
                const _LoadingPanel(
                  message: 'Checking live services for this pincode…',
                ),
                const SizedBox(height: 6),
              ],
              if (_error != null) ...[
                _Notice(
                  message: _error!,
                  tone: _NoticeTone.error,
                  actionLabel: _location.pincode.isEmpty ? null : 'Retry',
                  onAction: _location.pincode.isEmpty
                      ? null
                      : () => _verifyLocation(_location),
                ),
                const SizedBox(height: 6),
              ],
              const SizedBox(height: 8),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          normalizedQuery.isEmpty
                              ? 'What does your home need?'
                              : 'Search results',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: 3),
                        Text(
                          normalizedQuery.isEmpty
                              ? 'Explore a category and compare live options.'
                              : '${visibleCategories.length} matching ${visibleCategories.length == 1 ? 'category' : 'categories'}',
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _availabilityVerified
                          ? WhyxColors.blueSoft
                          : WhyxColors.orangeSoft,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      _availabilityVerified
                          ? 'Live for ${_location.pincode}'
                          : 'Preview only',
                      style: TextStyle(
                        color: _availabilityVerified
                            ? WhyxColors.blue
                            : WhyxColors.warning,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (_availabilityVerified && _categories.isEmpty)
                _Unavailable(location: _location)
              else if (visibleCategories.isEmpty)
                _EmptyState(
                  icon: Icons.search_off_rounded,
                  title: 'No services match “${_query.trim()}”',
                  copy:
                      'Try a broader service name, or clear the search to see every category.',
                  actionLabel: 'Clear search',
                  onAction: () {
                    _searchController.clear();
                    setState(() => _query = '');
                  },
                )
              else
                _ServiceShowcase(
                  categories: visibleCategories,
                  compact: compactCatalogue,
                  location: _location,
                  availabilityVerified: _availabilityVerified,
                  session: widget.session,
                ),
              const SizedBox(height: 28),
              const _TrustRow(),
            ],
          ),
        ),
      ],
    );
  }
}

class _HomePromoSlide {
  const _HomePromoSlide({
    required this.lineOne,
    required this.lineTwo,
    required this.imageAsset,
    required this.textOnLeft,
  });

  final String lineOne;
  final String lineTwo;
  final String imageAsset;
  final bool textOnLeft;
}

class _HomePromoStrip extends StatelessWidget {
  const _HomePromoStrip({
    required this.slide,
    required this.index,
    required this.reduceMotion,
  });

  final _HomePromoSlide slide;
  final int index;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '${slide.lineOne}. ${slide.lineTwo}',
      child: LayoutBuilder(
        builder: (context, constraints) {
          const horizontalBleed = 20.0;
          final width = constraints.maxWidth + horizontalBleed * 2;
          return SizedBox(
            height: 128,
            width: constraints.maxWidth,
            child: Transform.translate(
              offset: const Offset(-horizontalBleed, 0),
              child: SizedBox(
                width: width,
                child: AnimatedSwitcher(
                  duration: reduceMotion
                      ? Duration.zero
                      : const Duration(milliseconds: 520),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  child: _HomePromoSlideView(
                    key: ValueKey('home-promo-$index'),
                    slide: slide,
                    reduceMotion: reduceMotion,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _HomePromoSlideView extends StatelessWidget {
  const _HomePromoSlideView({
    super.key,
    required this.slide,
    required this.reduceMotion,
  });

  final _HomePromoSlide slide;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    final text = _HomePromoText(slide: slide);
    final image = _HomePromoImage(slide: slide);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: reduceMotion ? 1 : 0, end: 1),
      duration: reduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 1100),
      curve: Curves.easeOutCubic,
      builder: (context, value, child) {
        final textOffset = Offset(0, (1 - value) * 42);
        final imageOffset = Offset(
          (1 - value) * (slide.textOnLeft ? 112 : -112),
          0,
        );
        return Row(
          children: slide.textOnLeft
              ? [
                  Expanded(
                    flex: 4,
                    child: Opacity(
                      opacity: value,
                      child: Transform.translate(
                        offset: textOffset,
                        child: text,
                      ),
                    ),
                  ),
                  Expanded(
                    flex: 4,
                    child: Opacity(
                      opacity: value,
                      child: Transform.translate(
                        offset: imageOffset,
                        child: image,
                      ),
                    ),
                  ),
                ]
              : [
                  Expanded(
                    flex: 4,
                    child: Opacity(
                      opacity: value,
                      child: Transform.translate(
                        offset: imageOffset,
                        child: image,
                      ),
                    ),
                  ),
                  Expanded(
                    flex: 4,
                    child: Opacity(
                      opacity: value,
                      child: Transform.translate(
                        offset: textOffset,
                        child: text,
                      ),
                    ),
                  ),
                ],
        );
      },
    );
  }
}

class _HomePromoText extends StatelessWidget {
  const _HomePromoText({required this.slide});

  final _HomePromoSlide slide;

  @override
  Widget build(BuildContext context) {
    final align = slide.textOnLeft ? TextAlign.left : TextAlign.right;
    final alignment = slide.textOnLeft
        ? Alignment.centerLeft
        : Alignment.centerRight;
    final crossAxis = slide.textOnLeft
        ? CrossAxisAlignment.start
        : CrossAxisAlignment.end;
    return Padding(
      padding: EdgeInsets.only(
        left: slide.textOnLeft ? 20 : 8,
        right: slide.textOnLeft ? 8 : 20,
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: crossAxis,
        children: [
          Align(
            alignment: alignment,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: alignment,
              child: Text(
                slide.lineOne,
                textAlign: align,
                maxLines: 1,
                softWrap: false,
                style: const TextStyle(
                  color: Color(0xFFEAF4FF),
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  height: 1.1,
                ),
              ),
            ),
          ),
          const SizedBox(height: 6),
          Align(
            alignment: alignment,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: alignment,
              child: Text(
                slide.lineTwo,
                textAlign: align,
                maxLines: 1,
                softWrap: false,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  fontStyle: FontStyle.italic,
                  height: 0.98,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HomePromoImage extends StatelessWidget {
  const _HomePromoImage({required this.slide});

  final _HomePromoSlide slide;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: slide.textOnLeft
          ? Alignment.bottomRight
          : Alignment.bottomLeft,
      child: SizedBox(
        height: 128,
        width: double.infinity,
        child: Transform.scale(
          scale: 0.96,
          alignment: slide.textOnLeft
              ? Alignment.bottomRight
              : Alignment.bottomLeft,
          child: Image.asset(
            slide.imageAsset,
            fit: BoxFit.contain,
            alignment: slide.textOnLeft
                ? Alignment.bottomRight
                : Alignment.bottomLeft,
            filterQuality: FilterQuality.high,
            semanticLabel: slide.lineOne,
          ),
        ),
      ),
    );
  }
}

class LocationPickerSheet extends StatefulWidget {
  const LocationPickerSheet({super.key, required this.api});

  final WhyxApi api;

  @override
  State<LocationPickerSheet> createState() => _LocationPickerSheetState();
}

enum _LocationSettingsTarget { locationServices, appPermissions }

class _LocationPickerSheetState extends State<LocationPickerSheet> {
  final _formKey = GlobalKey<FormState>();
  final _controller = TextEditingController();
  final _areaController = TextEditingController();
  final _autocompleteSessionToken =
      'whyx_${DateTime.now().microsecondsSinceEpoch}_location';
  Timer? _areaDebounce;
  bool _locating = false;
  bool _searchingAreas = false;
  bool _resolvingArea = false;
  String? _error;
  _LocationSettingsTarget? _settingsTarget;
  List<LocationSuggestion> _suggestions = const [];

  void _areaChanged(String value) {
    _areaDebounce?.cancel();
    final input = value.trim();
    if (input.length < 3) {
      setState(() {
        _suggestions = const [];
        _searchingAreas = false;
      });
      return;
    }
    _areaDebounce = Timer(const Duration(milliseconds: 350), () {
      _searchAreas(input);
    });
  }

  Future<void> _searchAreas(String input) async {
    if (!mounted || _areaController.text.trim() != input) return;
    setState(() {
      _searchingAreas = true;
      _error = null;
    });
    try {
      final raw = await widget.api.get(
        '/locations/autocomplete',
        query: {'input': input, 'sessionToken': _autocompleteSessionToken},
      );
      if (raw is! List<dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_AUTOCOMPLETE_RESPONSE',
          message: 'WhyX returned an unexpected area search response.',
        );
      }
      if (!mounted || _areaController.text.trim() != input) return;
      setState(() {
        _suggestions = raw
            .whereType<Map<String, dynamic>>()
            .map(LocationSuggestion.fromApi)
            .where((suggestion) => suggestion.placeId.isNotEmpty)
            .take(6)
            .toList(growable: false);
      });
    } on ApiFailure catch (error) {
      if (!mounted || _areaController.text.trim() != input) return;
      setState(() {
        _suggestions = const [];
        _error = '${error.message} You can enter a pincode below instead.';
      });
    } finally {
      if (mounted && _areaController.text.trim() == input) {
        setState(() => _searchingAreas = false);
      }
    }
  }

  Future<void> _selectArea(LocationSuggestion suggestion) async {
    if (_resolvingArea) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _resolvingArea = true;
      _error = null;
    });
    try {
      final raw = await widget.api.get(
        '/locations/places/${Uri.encodeComponent(suggestion.placeId)}',
        query: {'sessionToken': _autocompleteSessionToken},
      );
      if (raw is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_PLACE_RESPONSE',
          message: 'WhyX returned an unexpected place response.',
        );
      }
      final pin = raw['pincode']?.toString().trim() ?? '';
      if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
        if (!mounted) return;
        setState(() {
          _controller.text = '';
          _error =
              'That place did not include a valid pincode. Enter its 6-digit pincode below.';
        });
        return;
      }
      final latitude = _asDouble(raw['latitude']);
      final longitude = _asDouble(raw['longitude']);
      if (!mounted) return;
      Navigator.of(context).pop(
        ResolvedLocation(
          label: raw['label']?.toString().trim().isNotEmpty == true
              ? raw['label'].toString().trim()
              : suggestion.label,
          city: raw['city']?.toString().trim() ?? '',
          pincode: pin,
          latitude: latitude,
          longitude: longitude,
        ),
      );
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = '${error.message} Enter a pincode below to continue.';
      });
    } finally {
      if (mounted) setState(() => _resolvingArea = false);
    }
  }

  Future<void> _currentLocation() async {
    setState(() {
      _locating = true;
      _error = null;
      _settingsTarget = null;
    });
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled()
          .timeout(const Duration(seconds: 4));
      if (!serviceEnabled) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location services are off. Turn them on in device settings, or enter your pincode below.';
          _settingsTarget = _LocationSettingsTarget.locationServices;
        });
        return;
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location permission is blocked for WhyX. Open app settings to allow it, or enter your pincode below.';
          _settingsTarget = _LocationSettingsTarget.appPermissions;
        });
        return;
      }
      if (permission == LocationPermission.denied) {
        if (!mounted) return;
        setState(() {
          _error =
              'Location access was not allowed. You can still enter your area pincode below.';
        });
        return;
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 12),
        ),
      ).timeout(const Duration(seconds: 13));
      final resolved = await widget.api.get(
        '/locations/reverse-geocode',
        query: {
          'latitude': position.latitude.toStringAsFixed(6),
          'longitude': position.longitude.toStringAsFixed(6),
        },
      );
      if (resolved is! Map<String, dynamic>) {
        throw const ApiFailure(
          code: 'INVALID_LOCATION_RESPONSE',
          message: 'WhyX could not read the resolved address.',
        );
      }
      final pin = resolved['pincode']?.toString().trim() ?? '';
      if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
        if (!mounted) return;
        setState(() {
          _error =
              'Your position was found, but it did not include a valid Indian pincode. Enter the pincode manually below.';
        });
        return;
      }
      final label = resolved['label']?.toString().trim() ?? '';
      final city = resolved['city']?.toString().trim() ?? '';
      if (!mounted) return;
      Navigator.of(context).pop(
        ResolvedLocation(
          label: label.isEmpty
              ? '${city.isEmpty ? 'Pincode' : city}, $pin'
              : label,
          city: city,
          pincode: pin,
          latitude: position.latitude,
          longitude: position.longitude,
          deviceLocation: true,
        ),
      );
    } on TimeoutException {
      if (!mounted) return;
      setState(() {
        _error =
            'Location lookup timed out. Move to an open area and retry, or enter your pincode below.';
      });
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() {
        _error = '${error.message} Enter your pincode below to continue.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error =
            'We could not determine your location. Retry or enter your pincode below.';
      });
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _openSettings() async {
    final target = _settingsTarget;
    if (target == null) return;
    final opened = target == _LocationSettingsTarget.locationServices
        ? await Geolocator.openLocationSettings()
        : await Geolocator.openAppSettings();
    if (!mounted) return;
    if (!opened) {
      setState(() {
        _error =
            'Settings could not be opened automatically. Open device settings manually, or enter your pincode below.';
      });
    }
  }

  void _submitPincode() {
    FocusScope.of(context).unfocus();
    final pin = _controller.text.trim();
    if (_formKey.currentState?.validate() != true) return;
    Navigator.of(
      context,
    ).pop(ResolvedLocation(label: 'Pincode $pin', city: '', pincode: pin));
  }

  @override
  void dispose() {
    _areaDebounce?.cancel();
    _controller.dispose();
    _areaController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
        20,
        18,
        20,
        MediaQuery.viewInsetsOf(context).bottom + 24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: WhyxColors.blueSoft,
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                ),
                child: const Icon(
                  Icons.near_me_outlined,
                  color: WhyxColors.blue,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Where do you need help?',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 5),
                    const Text(
                      'Your pincode determines which teams and services can reach you.',
                      style: TextStyle(
                        color: WhyxColors.textMuted,
                        height: 1.45,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          TextField(
            controller: _areaController,
            enabled: !_resolvingArea,
            textInputAction: TextInputAction.search,
            onChanged: _areaChanged,
            decoration: InputDecoration(
              labelText: 'Search city or area',
              hintText: 'e.g. Vijayanagar, Mysuru',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchingAreas || _resolvingArea
                  ? const Padding(
                      padding: EdgeInsets.all(14),
                      child: SizedBox.square(
                        dimension: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    )
                  : null,
            ),
          ),
          if (_areaController.text.trim().length >= 3 &&
              !_searchingAreas &&
              _suggestions.isEmpty &&
              _error == null)
            const Padding(
              padding: EdgeInsets.only(top: 10),
              child: Text(
                'No matching areas found. Try another name or enter a pincode below.',
                style: TextStyle(color: WhyxColors.textMuted),
              ),
            ),
          if (_suggestions.isNotEmpty) ...[
            const SizedBox(height: 8),
            Semantics(
              label: '${_suggestions.length} area suggestions',
              child: Material(
                color: WhyxColors.surface,
                clipBehavior: Clip.antiAlias,
                shape: RoundedRectangleBorder(
                  side: const BorderSide(color: WhyxColors.border),
                  borderRadius: BorderRadius.circular(WhyxRadii.medium),
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 220),
                  child: ListView.separated(
                    shrinkWrap: true,
                    itemCount: _suggestions.length,
                    separatorBuilder: (_, _) => const Divider(height: 1),
                    itemBuilder: (_, index) {
                      final suggestion = _suggestions[index];
                      return ListTile(
                        enabled: !_resolvingArea,
                        leading: const Icon(Icons.location_on_outlined),
                        title: Text(suggestion.primaryText),
                        subtitle: suggestion.secondaryText == null
                            ? null
                            : Text(suggestion.secondaryText!),
                        onTap: () => _selectArea(suggestion),
                      );
                    },
                  ),
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          OutlinedButton.icon(
            onPressed: _locating ? null : _currentLocation,
            icon: _locating
                ? const SizedBox.square(
                    dimension: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location),
            label: Text(
              _locating ? 'Finding your location…' : 'Use current location',
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Row(
              children: [
                Expanded(child: Divider()),
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: 12),
                  child: Text('OR'),
                ),
                Expanded(child: Divider()),
              ],
            ),
          ),
          const Text(
            'ENTER PINCODE MANUALLY',
            style: TextStyle(
              color: WhyxColors.textMuted,
              fontSize: 11,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.65,
            ),
          ),
          const SizedBox(height: 10),
          Form(
            key: _formKey,
            child: TextFormField(
              controller: _controller,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textInputAction: TextInputAction.done,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              onFieldSubmitted: (_) => _submitPincode(),
              validator: (value) {
                final pin = value?.trim() ?? '';
                if (pin.isEmpty) return 'Enter your 6-digit pincode.';
                if (!RegExp(r'^[1-9]\d{5}$').hasMatch(pin)) {
                  return 'Enter a valid 6-digit Indian pincode.';
                }
                return null;
              },
              decoration: const InputDecoration(
                labelText: 'Area pincode',
                hintText: 'e.g. 570001',
                prefixIcon: Icon(Icons.pin_drop_outlined),
                counterText: '',
              ),
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            _Notice(message: _error!, tone: _NoticeTone.error),
            if (_settingsTarget != null)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: _openSettings,
                  icon: const Icon(Icons.settings_outlined),
                  label: Text(
                    _settingsTarget == _LocationSettingsTarget.locationServices
                        ? 'Open location settings'
                        : 'Open app settings',
                  ),
                ),
              ),
          ],
          const SizedBox(height: 16),
          FilledButton(
            onPressed: _submitPincode,
            child: const Text('Show services here'),
          ),
        ],
      ),
    );
  }
}

class _ServiceShowcase extends StatelessWidget {
  const _ServiceShowcase({
    required this.categories,
    required this.compact,
    required this.location,
    required this.availabilityVerified,
    required this.session,
  });

  final List<ServiceCategory> categories;
  final bool compact;
  final ResolvedLocation location;
  final bool availabilityVerified;
  final CustomerSession session;

  @override
  Widget build(BuildContext context) {
    final children = <Widget>[];
    for (var index = 0; index < categories.length; index += 3) {
      final featured = categories[index];
      children.add(
        SizedBox(
          height: compact ? 214 : 244,
          child: ServiceCard(
            category: featured,
            location: location,
            availabilityVerified: availabilityVerified,
            session: session,
            featured: true,
            caption: _serviceCaption(featured),
          ),
        ),
      );

      final paired = categories.skip(index + 1).take(2).toList();
      if (paired.isEmpty) continue;
      children.add(const SizedBox(height: 10));
      if (compact || paired.length == 1) {
        for (final category in paired) {
          children
            ..add(
              SizedBox(
                height: 188,
                child: ServiceCard(
                  category: category,
                  location: location,
                  availabilityVerified: availabilityVerified,
                  session: session,
                  mediaAsset: index == 0
                      ? _serviceVideoAsset(category)
                      : category.image,
                  caption: _serviceCaption(category),
                ),
              ),
            )
            ..add(const SizedBox(height: 10));
        }
        if (children.isNotEmpty) children.removeLast();
      } else {
        children.add(
          SizedBox(
            height: 198,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (var pairIndex = 0; pairIndex < paired.length; pairIndex++)
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(
                        right: pairIndex == 0 ? 6 : 0,
                        left: pairIndex == 0 ? 0 : 6,
                      ),
                      child: ServiceCard(
                        category: paired[pairIndex],
                        location: location,
                        availabilityVerified: availabilityVerified,
                        session: session,
                        mediaAsset: index == 0
                            ? _serviceVideoAsset(paired[pairIndex])
                            : paired[pairIndex].image,
                        caption: _serviceCaption(paired[pairIndex]),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        );
      }

      if (index + 3 < categories.length) children.add(const SizedBox(height: 14));
    }

    return Column(children: children);
  }
}

String _serviceVideoAsset(ServiceCategory category) {
  return switch (category.slug) {
    'plumbing' => 'assets/services/plumbing-service-video.webp',
    'electrical' => 'assets/services/electrical-service-video.webp',
    _ => category.image,
  };
}

String _serviceCaption(ServiceCategory category) {
  return switch (category.slug) {
    'home-cleaning' => 'Fresh rooms, zero weekend stress',
    'plumbing' => 'Stop leaks before they spread',
    'electrical' => 'Clean wiring, safer everyday living',
    'furniture-repair' => 'Restore the pieces you still love',
    'appliance-repair' => 'Quick checks for daily-use machines',
    _ => 'Trusted help for your home',
  };
}

class ServiceCard extends StatelessWidget {
  const ServiceCard({
    super.key,
    required this.category,
    required this.location,
    required this.availabilityVerified,
    required this.session,
    this.featured = false,
    this.mediaAsset,
    this.caption,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final bool availabilityVerified;
  final CustomerSession session;
  final bool featured;
  final String? mediaAsset;
  final String? caption;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(WhyxRadii.medium);
    final resolvedCaption = caption ?? _serviceCaption(category);
    final resolvedMediaAsset = mediaAsset ?? category.image;
    return Semantics(
      button: true,
      enabled: true,
      label:
          '${category.name}. ${category.description}. ${availabilityVerified ? 'Live options available for the verified location.' : 'Category preview; choose a verified location for live options.'}',
      child: InkWell(
        borderRadius: radius,
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => ServiceDetailScreen(
              category: category,
              location: location,
              session: session,
              availabilityVerified: availabilityVerified,
            ),
          ),
        ),
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: WhyxColors.surface,
            borderRadius: radius,
            border: Border.all(color: WhyxColors.border),
          ),
          child: featured
              ? _featuredContent(resolvedCaption, resolvedMediaAsset)
              : _compactContent(resolvedCaption, resolvedMediaAsset),
        ),
      ),
    );
  }

  Widget _featuredContent(String resolvedCaption, String resolvedMediaAsset) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _ServiceCardHeader(
          category: category,
          caption: resolvedCaption,
          featured: true,
        ),
        Expanded(
          child: _ServiceMedia(
            asset: resolvedMediaAsset,
            fallbackAsset: category.image,
            semanticLabel: '${category.name} service',
            fit: BoxFit.cover,
          ),
        ),
      ],
    );
  }

  Widget _compactContent(String resolvedCaption, String resolvedMediaAsset) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _ServiceCardHeader(
          category: category,
          caption: resolvedCaption,
          featured: false,
        ),
        Expanded(
          child: _ServiceMedia(
            asset: resolvedMediaAsset,
            fallbackAsset: category.image,
            semanticLabel: '${category.name} service',
            fit: BoxFit.cover,
          ),
        ),
      ],
    );
  }
}

class _ServiceCardHeader extends StatelessWidget {
  const _ServiceCardHeader({
    required this.category,
    required this.caption,
    required this.featured,
  });

  final ServiceCategory category;
  final String caption;
  final bool featured;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(12, featured ? 12 : 10, 10, 9),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  caption,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: WhyxColors.blue,
                    fontSize: featured ? 12 : 10,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  category.name,
                  maxLines: featured ? 1 : 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: WhyxColors.text,
                    fontSize: featured ? 17 : 13,
                    fontWeight: FontWeight.w900,
                    height: 1.08,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  category.priceLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: featured ? 12 : 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            width: featured ? 34 : 30,
            height: featured ? 34 : 30,
            alignment: Alignment.center,
            decoration: const BoxDecoration(
              color: WhyxColors.blueSoft,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.arrow_forward_rounded,
              size: 17,
              color: WhyxColors.blue,
            ),
          ),
        ],
      ),
    );
  }
}

class _ServiceMedia extends StatelessWidget {
  const _ServiceMedia({
    required this.asset,
    required this.fallbackAsset,
    required this.semanticLabel,
    required this.fit,
  });

  final String asset;
  final String fallbackAsset;
  final String semanticLabel;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      asset,
      width: double.infinity,
      fit: fit,
      gaplessPlayback: true,
      filterQuality: FilterQuality.medium,
      semanticLabel: semanticLabel,
      errorBuilder: (_, _, _) {
        if (asset != fallbackAsset) {
          return Image.asset(
            fallbackAsset,
            width: double.infinity,
            fit: fit,
            filterQuality: FilterQuality.medium,
            semanticLabel: semanticLabel,
          );
        }
        return const ColoredBox(
          color: WhyxColors.blueSoft,
          child: Center(
            child: Icon(Icons.home_repair_service_outlined),
          ),
        );
      },
    );
  }
}

class ServiceDetailScreen extends StatefulWidget {
  const ServiceDetailScreen({
    super.key,
    required this.category,
    required this.location,
    required this.session,
    this.availabilityVerified = true,
    this.api,
  });

  final ServiceCategory category;
  final ResolvedLocation location;
  final CustomerSession session;
  final bool availabilityVerified;
  final WhyxApi? api;

  @override
  State<ServiceDetailScreen> createState() => _ServiceDetailScreenState();
}

class _ServiceDetailScreenState extends State<ServiceDetailScreen> {
  late final WhyxApi _api;
  bool _loading = false;
  String? _error;
  List<FixedServiceOption> _services = const [];

  ServiceCategory get category => widget.category;
  ResolvedLocation get location => widget.location;

  @override
  void initState() {
    super.initState();
    _api = widget.api ?? WhyxApi(session: widget.session);
    if (widget.availabilityVerified) _loadServices();
  }

  Future<void> _loadServices() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw = await _api.get(
        '/services',
        query: {
          'pincode': location.pincode,
          'categorySlug': category.slug,
          'page': '1',
          'pageSize': '50',
        },
      );
      final services = _parseCatalogueServices(raw);
      if (services.isEmpty) {
        throw const ApiFailure(
          code: 'NO_LIVE_SERVICES',
          message:
              'No live services are enabled for this category and pincode.',
        );
      }
      if (!mounted) return;
      setState(() => _services = services);
    } on ApiFailure catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openService(FixedServiceOption service) async {
    if (service.pricingType == 'FIXED') {
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        builder: (_) => NativeBookingSheet(
          category: category,
          location: location,
          session: widget.session,
          api: _api,
          initialServices: _services
              .where((candidate) => candidate.pricingType == 'FIXED')
              .toList(growable: false),
          initialServiceId: service.id,
        ),
      );
      return;
    }
    if (service.pricingType == 'CUSTOM_QUOTE') {
      if (service.slug.isEmpty) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text(
              'This live service is missing its quote route. Refresh the catalogue or choose another service.',
            ),
          ),
        );
        return;
      }
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        builder: (_) => NativeQuoteSheet(
          category: category,
          serviceSlug: service.slug,
          location: location,
          session: widget.session,
          api: _api,
        ),
      );
      return;
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          '${service.name} uses an unsupported pricing type (${service.pricingType}). Refresh the catalogue or contact WhyX support.',
        ),
      ),
    );
  }

  String get _pricingSummary {
    final kinds = _services.map((service) => service.pricingType).toSet();
    if (kinds.contains('FIXED') && kinds.contains('CUSTOM_QUOTE')) {
      return 'FIXED + CUSTOM';
    }
    if (kinds.length == 1 && kinds.single == 'CUSTOM_QUOTE') {
      return 'CUSTOM QUOTES';
    }
    if (kinds.length == 1 && kinds.single == 'FIXED') return 'FIXED PRICE';
    return 'LIVE SERVICES';
  }

  String get _primaryActionLabel {
    if (_loading) return 'Loading live services…';
    if (_error != null || _services.isEmpty) return 'Retry live services';
    if (_services.length > 1) return 'Choose a live service';
    return _services.single.pricingType == 'CUSTOM_QUOTE'
        ? 'Start quote request'
        : 'Choose service options';
  }

  Future<void> _handlePrimaryAction() async {
    if (_error != null || _services.isEmpty) {
      await _loadServices();
      return;
    }
    if (_services.length == 1) {
      await _openService(_services.single);
      return;
    }
    final selected = await showModalBottomSheet<FixedServiceOption>(
      context: context,
      useSafeArea: true,
      builder: (sheetContext) => ListView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
        shrinkWrap: true,
        children: [
          const _SheetHeader(
            icon: Icons.home_repair_service_outlined,
            title: 'Choose a live service',
            copy:
                'Fixed-price bookings and custom quotations can live together in one category.',
          ),
          const SizedBox(height: 12),
          ..._services.map(
            (service) => ListTile(
              key: ValueKey('pick-service-${service.id}'),
              contentPadding: EdgeInsets.zero,
              leading: Icon(
                service.pricingType == 'CUSTOM_QUOTE'
                    ? Icons.edit_note_outlined
                    : Icons.sell_outlined,
                color: WhyxColors.blue,
              ),
              title: Text(service.name),
              subtitle: Text(service.customerPriceLabel),
              trailing: const Icon(Icons.arrow_forward_rounded),
              onTap: () => Navigator.pop(sheetContext, service),
            ),
          ),
        ],
      ),
    );
    if (selected != null && mounted) await _openService(selected);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(category.name)),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          color: WhyxColors.surface,
          border: Border(top: BorderSide(color: WhyxColors.border)),
        ),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 14),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  !widget.availabilityVerified
                      ? 'Choose a verified service location to see live options.'
                      : widget.session.isAuthenticated
                      ? 'Your account is ready for checkout.'
                      : 'Browse freely — OTP is only needed when you submit.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: !widget.availabilityVerified || _loading
                      ? null
                      : _handlePrimaryAction,
                  icon: Icon(
                    _services.length == 1 &&
                            _services.single.pricingType == 'CUSTOM_QUOTE'
                        ? Icons.edit_note_outlined
                        : Icons.tune_outlined,
                  ),
                  label: Text(_primaryActionLabel),
                ),
              ],
            ),
          ),
        ),
      ),
      body: ListView(
        children: [
          AspectRatio(
            aspectRatio: 16 / 10,
            child: Image.asset(
              category.image,
              fit: BoxFit.cover,
              semanticLabel: '${category.name} service',
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 34),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _StatusPill(
                      icon: Icons.sell_outlined,
                      label: _pricingSummary,
                      tone: _StatusTone.blue,
                    ),
                    _StatusPill(
                      icon: Icons.location_on_outlined,
                      label: location.pincode.isEmpty
                          ? 'LOCATION NEEDED'
                          : location.pincode,
                      tone: widget.availabilityVerified
                          ? _StatusTone.success
                          : _StatusTone.warning,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  category.name,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 8),
                Text(
                  category.priceLabel,
                  style: const TextStyle(
                    color: WhyxColors.blue,
                    fontWeight: FontWeight.w800,
                    fontSize: 17,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  category.description,
                  style: const TextStyle(
                    height: 1.55,
                    color: WhyxColors.textMuted,
                  ),
                ),
                if (!widget.availabilityVerified) ...[
                  const SizedBox(height: 18),
                  const _Notice(
                    message:
                        'You can explore this category now. Return to Home and verify a serviceable pincode to load live options or start a request.',
                  ),
                ],
                const SizedBox(height: 24),
                if (widget.availabilityVerified) ...[
                  Text(
                    'Live services',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Every currently enabled service and option for this pincode appears here.',
                    style: TextStyle(color: WhyxColors.textMuted, height: 1.45),
                  ),
                  const SizedBox(height: 14),
                  if (_loading)
                    const _LoadingPanel(message: 'Loading live services…')
                  else if (_error != null)
                    _Notice(
                      message: _error!,
                      tone: _NoticeTone.error,
                      actionLabel: 'Retry',
                      onAction: _loadServices,
                    )
                  else
                    ..._services.map(
                      (service) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _LiveCatalogueServiceCard(
                          service: service,
                          onOpen: () => _openService(service),
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                ],
                const _ServiceAssurance(
                  icon: Icons.fact_check_outlined,
                  title: 'The right path for every job',
                  copy:
                      'Choose fixed-price work for an upfront total or a custom quotation when the scope needs assessment.',
                ),
                const SizedBox(height: 28),
                Text(
                  'The WhyX promise',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 16),
                const _Feature(
                  icon: Icons.verified_outlined,
                  title: 'WhyX quality checks',
                  copy:
                      'Clear scope, trained professionals and a traceable service timeline.',
                ),
                const _Feature(
                  icon: Icons.payments_outlined,
                  title: 'No surprise additions',
                  copy:
                      'Additional work needs your approval before it becomes chargeable.',
                ),
                _Feature(
                  icon: widget.availabilityVerified
                      ? Icons.location_on_outlined
                      : Icons.travel_explore_outlined,
                  title: widget.availabilityVerified
                      ? 'Live availability verified'
                      : 'Explore before you commit',
                  copy: widget.availabilityVerified
                      ? 'This category is enabled for the selected pincode. Exact serviceability is checked again at checkout.'
                      : 'Category details remain open to guests. Live options appear after a pincode is verified.',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LiveCatalogueServiceCard extends StatelessWidget {
  const _LiveCatalogueServiceCard({
    required this.service,
    required this.onOpen,
  });

  final FixedServiceOption service;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final custom = service.pricingType == 'CUSTOM_QUOTE';
    final unsupported = !custom && service.pricingType != 'FIXED';
    return Semantics(
      container: true,
      label:
          '${service.name}. ${service.customerPriceLabel}. ${service.reviewCount > 0 ? '${service.rating.toStringAsFixed(1)} stars from ${service.reviewCount} reviews. ' : ''}${service.variants.length} options and ${service.addOns.length} add-ons.',
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: WhyxColors.surface,
          border: Border.all(color: WhyxColors.border),
          borderRadius: BorderRadius.circular(WhyxRadii.medium),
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
                        service.name,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      if (service.description.isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          service.description,
                          style: const TextStyle(
                            color: WhyxColors.textMuted,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                _StatusPill(
                  icon: custom ? Icons.edit_note_outlined : Icons.sell_outlined,
                  label: custom
                      ? 'CUSTOM QUOTE'
                      : unsupported
                      ? service.pricingType.replaceAll('_', ' ')
                      : 'FIXED PRICE',
                  tone: unsupported ? _StatusTone.warning : _StatusTone.blue,
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              service.customerPriceLabel,
              style: const TextStyle(
                color: WhyxColors.blue,
                fontWeight: FontWeight.w800,
              ),
            ),
            if (service.reviewCount > 0) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: WhyxColors.success,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          service.rating.toStringAsFixed(1),
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w900,
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(width: 2),
                        const Icon(
                          Icons.star_rounded,
                          size: 13,
                          color: Colors.white,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Flexible(
                    child: Text(
                      '${service.reviewCount} review${service.reviewCount == 1 ? '' : 's'}',
                      style: const TextStyle(
                        color: WhyxColors.textMuted,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            ],
            if (service.variants.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text(
                'Service options',
                style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
              ),
              const SizedBox(height: 5),
              ...service.variants.map(
                (variant) => Text(
                  '${variant.name} · ${_rupees(variant.pricePaise)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
            if (service.addOns.isNotEmpty) ...[
              const SizedBox(height: 10),
              const Text(
                'Available add-ons',
                style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
              ),
              const SizedBox(height: 5),
              ...service.addOns.map(
                (addon) => Text(
                  '${addon.name} · ${_rupees(addon.pricePaise)}',
                  style: const TextStyle(
                    color: WhyxColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
            if (service.reviews.isNotEmpty) ...[
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.only(top: 12),
                decoration: const BoxDecoration(
                  border: Border(top: BorderSide(color: WhyxColors.border)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '"${service.reviews.first.comment}"',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: WhyxColors.textMuted,
                        height: 1.35,
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      service.reviews.first.customerName,
                      style: const TextStyle(
                        color: WhyxColors.navy,
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 14),
            Align(
              alignment: Alignment.centerRight,
              child: FilledButton.tonalIcon(
                key: ValueKey('open-service-${service.id}'),
                onPressed: unsupported ? null : onOpen,
                icon: Icon(
                  custom ? Icons.edit_note_outlined : Icons.tune_outlined,
                ),
                label: Text(
                  custom ? 'Build quote request' : 'Configure booking',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<bool> _requireAuthenticationAtBoundary(
  BuildContext context, {
  required CustomerSession session,
  required String title,
  required String description,
  required String completionLabel,
  String? initialMobile,
  String? initialName,
}) async {
  if (session.isAuthenticated) return true;
  final authenticated = await showModalBottomSheet<bool>(
    context: context,
    useRootNavigator: true,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => CheckoutAuthSheet(
      session: session,
      title: title,
      description: description,
      completionLabel: completionLabel,
      initialMobile: initialMobile,
      initialName: initialName,
    ),
  );
  return authenticated == true && session.isAuthenticated;
}
