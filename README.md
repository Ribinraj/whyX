# WhyX Home Services

WhyX is a location-aware home-services platform for customers, operations teams, and field professionals. This repository contains a shared NestJS/MySQL API, two Next.js web applications, and two Flutter applications. The first operating market is Mysuru, Karnataka.

## Applications

| Application | Path | Default URL / target |
| --- | --- | --- |
| Customer website | `apps/customer-web` | `http://localhost:3000` |
| Admin / operations | `apps/admin-web` | `http://localhost:3001` |
| REST API + Swagger | `apps/api` | `http://localhost:4000`, docs at `/api/docs` |
| Customer mobile | `apps/customer-mobile` | Android / iOS |
| Employee mobile | `apps/employee-mobile` | Android / iOS |

The catalogue starts with Home Cleaning, Plumbing, Electrical Services, Furniture Repairs, and Home Appliance Repairs. Availability is resolved by pincode, with city/state hierarchy and coordinates retained for later radius-based zones.

## Prerequisites

- Node.js 20.19 or newer and pnpm 11
- MySQL 8
- Flutter stable and platform SDKs for mobile builds
- Restricted Google Maps keys for provider-backed autocomplete, reverse geocoding, and native maps; manual pincode entry remains available if location permission is denied

## Local setup

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/customer-web/.env.example apps/customer-web/.env.local
cp apps/admin-web/.env.example apps/admin-web/.env.local
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

Set the MySQL connection in `apps/api/.env`. Secrets must stay in ignored local files. Restricted development Maps keys created for this workspace are stored locally in `.secrets/gcp-maps.env`; copy values into each app's ignored environment file as described in [Deployment](docs/DEPLOYMENT.md).

To populate the ignored web/native configuration from the local secret bundle without printing key values:

```bash
pnpm maps:configure
```

Run the API with `pnpm dev:api:maps` when testing server-proxied Google Places and reverse geocoding locally.

Run the services in separate terminals:

```bash
pnpm dev:api
pnpm dev:web
pnpm dev:admin
```

For Android emulators, pass the host API as `http://10.0.2.2:4000/api/v1`; iOS simulators can use `http://127.0.0.1:4000/api/v1`.

## Development access

- Seeded master admin mobile: `7756873424`
- Authentication uses generated OTPs, never a universal fixed code.
- The API may return `developmentOtp` only when both `APP_ENV=development` and `SHOW_DEV_OTP=true`.
- Fourteen seeded Mysuru pincodes are serviceable, including `570001`, `570005`, `570012`, and `570017`.

## Verification

```bash
pnpm verify
pnpm --filter @whyx/api test:e2e
pnpm mobile:analyze
pnpm mobile:test
pnpm audit --prod
```

See [Implementation status](docs/IMPLEMENTATION_STATUS.md) for verified scope and known gaps. Architecture, workflows, security expectations, and operational decisions live in `docs/` and should change with the code.

Verified Android debug APKs are produced at `apps/customer-mobile/build/app/outputs/flutter-apk/app-debug.apk` and `apps/employee-mobile/build/app/outputs/flutter-apk/app-debug.apk`. Production AAB/APK and iOS distribution builds intentionally require owner-managed signing credentials.

## Brand and generated assets

The supplied Illustrator PDF is preserved at `assets/brand/whyx-logo-source.pdf`. Extracted transparent logo assets live beside it. The five production service images are in `assets/services/`, with optimized WebP copies inside consuming applications. Their generation prompts and usage rules are documented in [UI/UX guidelines](docs/UI_UX_GUIDELINES.md).
