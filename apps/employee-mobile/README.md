# WhyX Professional mobile app

Flutter field application for assigned WhyX service professionals.

## Implemented workflows

- mobile OTP sign-in for `SYSTEM_USER` accounts;
- employee registration requests that remain pending until Workforce approval activates OTP login;
- access and rotating refresh tokens in platform-backed secure storage;
- expiry-aware refresh, one retry on HTTP 401, and local/remote sign-out;
- assigned jobs loaded from `GET /api/v1/employees/me/jobs` with no editable demo fallback;
- valid assigned jobs remain visible while malformed records are isolated and surfaced for operations support;
- active assigned visits grouped by Asia/Kolkata date from the live jobs endpoint;
- authoritative professional identity and availability loaded from `GET /api/v1/auth/me`;
- an explicitly read-only earnings screen until a payout API is available;
- the authoritative service-request transition graph, including `SERVICE_STARTED` and `SERVICE_COMPLETED_BY_EMPLOYEE`;
- actual server status history rendered from each booking snapshot;
- before, during, and after camera evidence uploaded to authenticated `POST /api/v1/media/uploads`, then registered against the job before it unlocks evidence-gated transitions;
- additional-work proposals sent in integer paise with tax expressed in basis points;
- Google Maps navigation handoff, job timeline, and server-confirmed status changes.

## Configuration

The Android emulator reaches the API through the default
`http://10.0.2.2:4000/api/v1`. Override it for a device or deployed API:

```sh
flutter run --dart-define=API_BASE_URL=https://api.example.com/api/v1
```

`API_URL` remains supported as a legacy fallback, but `API_BASE_URL` takes
precedence. Keep the `/api/v1` suffix in either value.

## Architecture

New employee app code follows a clean architecture split:

- `lib/core`: environment configuration, network setup, failures, and secure storage contracts.
- `lib/domain`: UI-independent entities, repository contracts, and use cases.
- `lib/data`: API-backed data sources such as the Dio-based employee auth session.
- `lib/presentation`: Flutter UI state management, including Bloc event/state flows.

API transport uses Dio. Presentation logic should prefer Bloc events and immutable
states instead of widget-local async request state. Root-level app code is limited
to `main.dart`; feature code lives inside the architecture folders.

The Android Google Maps key is read from `android/maps.properties`, and the iOS
key is read from `ios/Flutter/MapsSecrets.xcconfig`. Copy their adjacent
`.example` templates or run the repository Maps configuration script. The real
files are ignored. Release builds fail closed when their native Maps key is
missing; debug builds remain available for local development.

### Local web preview

Build a release bundle and serve it statically so the preview does not depend
on Flutter's debug WebSocket connection:

```sh
flutter build web --release \
  --dart-define=API_BASE_URL=http://127.0.0.1:4000/api/v1
python3 -m http.server 3003 --bind 127.0.0.1 --directory build/web
```

Open `http://127.0.0.1:3003/`. The API must allow that exact origin through
CORS. Web is a preview target; native Maps, camera capture, and secure-device
behavior still require an Android or iOS build.

Android release signing is intentionally external. Copy
`android/key.properties.example` to the ignored `android/key.properties`, point
it at a privately managed keystore, and inject the credentials through the
local file or release pipeline. A release build never falls back to the debug
signing key.

## Verification

```sh
flutter analyze
flutter test
flutter build apk --debug
```

The API currently persists media under `UPLOAD_DIR` through its local provider.
A production deployment must replace that provider with durable private object
storage. An iOS device/archive build additionally requires full Xcode,
CocoaPods, signing, and the restricted iOS Maps key on macOS.
