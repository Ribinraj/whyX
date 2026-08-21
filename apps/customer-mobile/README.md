# WhyX customer mobile

Flutter customer experience for location-aware service discovery, customer OTP authentication, native fixed-service checkout, and native custom-quote requests.

## Architecture

The app is organized by clean architecture boundaries:

- `lib/core`: API configuration, Dio setup, envelope/error parsing, secure session storage, and shared theme tokens.
- `lib/domain`: customer entities, repository contracts, and use cases.
- `lib/data`: Dio-backed API/session implementations and repository adapters.
- `lib/presentation`: app composition, screens, widgets, and Bloc state management.

Runtime API traffic goes through Dio. The root `lib/main.dart` only performs Flutter/bootstrap wiring and exports the app entry library; models, repositories, screens, tokens, and Blocs live in their feature/layer folders.

## Implemented flows

- Animated branded splash and three skippable onboarding pages.
- First-open location chooser without automatically triggering OS permission. Customers can explicitly use current location, search an Indian city/area through the WhyX Google Maps backend, or enter a six-digit pincode.
- A successfully resolved location is stored locally and serviceability is revalidated with the API on subsequent launches.
- Polished, searchable discovery uses the approved home-service arrival hero, responsive service cards, and helpful live/preview loading, empty, and recovery states. Preview categories remain browsable when live pincode verification is unavailable; live options and submission stay disabled until serviceability is verified.
- OTP login and customer registration, OTP verification, access-token refresh after expiry/401, remote logout, and encrypted access/refresh-token storage. Guests can browse service details and fully configure fixed bookings or custom quote requests; OTP is requested only at the checkout/submission boundary and the in-progress form is preserved.
- Fixed-price categories expose live services, variants and add-ons before sign-in, then use secure address creation, an Asia/Kolkata visit slot, server-priced cart, checkout preview, idempotent checkout, and API-confirmed booking creation. Cash-after-service bookings enter the live assignment queue.
- Custom Furniture Repair supports a native live quote request: API-defined form fields and local JPG/PNG/WEBP repair-photo selection (up to five, 10 MiB each) before sign-in, followed by authenticated media upload, service-address creation, and API-confirmed quote submission.
- Bookings and Quotes show authenticated live API records with loading, empty, error, signed-out and session-expired states. Booking detail includes its server status timeline; quote detail shows its current revision and booking status.

## Configuration

The Android Google Maps key is read from `android/maps.properties`:

```properties
MAPS_API_KEY=your_android_restricted_key
```

The iOS key is read from `ios/Flutter/MapsSecrets.xcconfig`:

```xcconfig
GOOGLE_MAPS_API_KEY=your_ios_restricted_key
```

Both local files are ignored. Copy their adjacent `.example` templates or run the workspace Maps configuration script. Release builds fail when their native Maps key is missing; debug builds keep the pincode fallback usable.

Android release signing is intentionally external. Copy `android/key.properties.example` to the ignored `android/key.properties`, point it at a privately managed keystore, and provide credentials through that local file or the release pipeline. The build does not fall back to a debug signing key.

The API base URL is a compile-time Dart define:

```bash
flutter run \
  --dart-define=API_BASE_URL=http://10.0.2.2:4000/api/v1
```

`API_BASE_URL` is preferred; the legacy `API_URL` define remains supported.
When neither is provided, Android emulator builds retain the existing
`http://10.0.2.2:4000/api/v1` development default.

Use HTTPS production URLs for release builds. Android cleartext traffic is enabled only in the debug/profile manifests for local emulator development.

For a local web preview, build the release bundle and serve `build/web` from a
static server. The web preview deliberately uses the location label instead of
the native embedded Google map; autocomplete, place resolution and
serviceability still use the WhyX API, so no browser Maps key is exposed.

```bash
flutter build web --release \
  --dart-define=API_BASE_URL=http://127.0.0.1:4000/api/v1
python3 -m http.server 3002 --bind 127.0.0.1 --directory build/web
```

## Verification

```bash
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```

Current clean-architecture verification: `flutter analyze` and `flutter test` pass with 38 tests.

The APK is emitted at `build/app/outputs/flutter-apk/app-debug.apk`.

An iOS device/archive build requires full Xcode, CocoaPods, signing, and the restricted iOS Maps key on macOS.
