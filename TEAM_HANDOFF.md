# WhyX team handoff

Prepared on 18 August 2026. This handoff covers the NestJS API, customer and admin Next.js applications, customer and employee Flutter applications, shared packages, assets, documentation, Prisma migrations, and a portable seeded MySQL dump.

## Start here

1. Extract the ZIP into a normal development folder.
2. Read `AGENTS.md`, this file, `README.md`, `docs/IMPLEMENTATION_STATUS.md`, and `docs/DEPLOYMENT.md` before changing code.
3. Keep all `.env`, Maps configuration, database passwords, signing keys, provider credentials, and uploads outside source control.
4. Use `CODEX_BOOTSTRAP_PROMPT.md` when handing the project to Codex.

## Repository map

| Product | Path | Local target |
| --- | --- | --- |
| Customer website | `apps/customer-web` | `http://localhost:3000` |
| Admin and operations web | `apps/admin-web` | `http://localhost:3001` |
| NestJS REST API and Swagger | `apps/api` | `http://localhost:4000`; Swagger at `/api/docs` |
| Customer mobile application | `apps/customer-mobile` | Android and iOS |
| Employee mobile application | `apps/employee-mobile` | Android and iOS |
| Prisma schema, migrations, seed, and dump | `database` | MySQL 8 |
| Shared API contracts | `packages/api-contracts` | TypeScript package |
| Shared brand tokens | `packages/design-tokens` | Web and mobile primitives |

The API base path is `/api/v1`. Money is integer paise. Storage timestamps are UTC, customer-facing schedules use `Asia/Kolkata`, and serviceability is pincode-first.

## What is and is not in the transfer

The transfer contains source, tests, lockfiles, native Android/iOS project shells, brand/service assets, documentation, all four committed migrations, the idempotent seed, and `database/dumps/whyx_seed_2026-08-18.sql`.

The ZIP intentionally excludes dependency folders, Next/Flutter/native build output, coverage, IDE state, `.tmp`, runtime uploads/logs, `.env` files, `.secrets`, native Maps files, Android keystores, Apple signing material, and Git metadata. These are generated locally or must be supplied securely by the owner.

The database dump was built from a fresh isolated MySQL 8.0.42 database by applying all committed migrations and running the canonical seed. It contains development/sample records only. At export time `otp_requests` and `refresh_sessions` had zero rows. See `database/dumps/README.md` for its checksum and restore options.

## Prerequisites

- Node.js 20.19 or newer.
- pnpm 11.19.0 through Corepack.
- MySQL 8.
- Flutter stable with Dart compatible with `^3.12.2`.
- Android Studio/SDK for Android work.
- macOS, Xcode, CocoaPods, and an Apple team for iOS distribution.
- Restricted Google Maps keys when provider-backed Maps features are required. Manual pincode entry remains available for basic development without Maps keys.

## Local database restore

Create a least-privilege MySQL user for normal use. For a simple local bootstrap, restore the supplied dump with an administrative account:

```bash
mysql -u root -p < database/dumps/whyx_seed_2026-08-18.sql
```

The dump creates and selects the `whyx` database. If the target provider does not permit `CREATE DATABASE`, create the database in its console and restore after removing only the dump's `CREATE DATABASE` and `USE` statements, or apply migrations and seed instead:

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

Never run the seed against production without reviewing every seeded development account and record. For production, use migrations as the release step and load only explicitly approved business data.

## Environment setup

From the repository root:

```bash
corepack enable
corepack prepare pnpm@11.19.0 --activate
pnpm install --frozen-lockfile
cp apps/api/.env.example apps/api/.env
cp apps/customer-web/.env.example apps/customer-web/.env.local
cp apps/admin-web/.env.example apps/admin-web/.env.local
```

Edit `apps/api/.env` and set `DATABASE_URL` to the restored database. Generate different random values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; do not reuse examples or send them in chat. The checked-in examples enumerate every required web/API variable.

For local development only, `APP_ENV=development` and `SHOW_DEV_OTP=true` allow the API to disclose the generated OTP in its development response. Both must be disabled in production. The seeded master admin mobile number is `7756873424`.

The customer web defaults to the same-origin `/api/whyx` route and forwards server-side through `WHYX_API_INTERNAL_URL`. The admin web talks to the versioned API URL directly. Set production URLs and `CORS_ORIGINS` to the actual HTTPS origins.

### Optional Google Maps setup

Create an ignored `.secrets/gcp-maps.env` containing these keys, without committing or placing values in the handoff ZIP:

```dotenv
GCP_PROJECT_ID=
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
GOOGLE_MAPS_SERVER_API_KEY=
WHYX_CUSTOMER_ANDROID_MAPS_KEY=
WHYX_EMPLOYEE_ANDROID_MAPS_KEY=
WHYX_CUSTOMER_IOS_MAPS_KEY=
WHYX_EMPLOYEE_IOS_MAPS_KEY=
```

Then run:

```bash
pnpm maps:configure
```

Use separate production keys restricted to deployed origins, API egress IPs, Android release certificate/package pairs, iOS bundle IDs, and only the required Google APIs.

## Generate, verify, and run

Generate Prisma and run the narrow database checks first:

```bash
pnpm db:generate
pnpm --filter @whyx/api exec prisma migrate status --schema=../../database/schema.prisma
```

Run the complete web/API gate and both Flutter gates:

```bash
pnpm verify
pnpm --filter @whyx/api test:e2e
pnpm mobile:analyze
pnpm mobile:test
pnpm audit --prod
```

As of this handoff, every command above except the audit passes. The audit reports one high-severity advisory, GHSA-ggr8-5vv4-36mx, in transitive `deepmerge-ts@7.1.5` through `@prisma/config@6.19.3`. The patched dependency line is 8.x. Treat a Prisma upgrade or package override as a compatibility change: test it through the complete gate and database workflows before production, rather than forcing an unverified major version solely to make the audit quiet.

Start the three server/web processes in separate terminals:

```bash
pnpm dev:api
pnpm dev:web
pnpm dev:admin
```

Use `pnpm dev:api:maps` when the server Maps key is configured.

Run either Flutter app from its directory. Android emulators reach the host API at `10.0.2.2`; iOS simulators can use `127.0.0.1`:

```bash
cd apps/customer-mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000/api/v1
```

```bash
cd apps/employee-mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000/api/v1
```

For iOS simulator commands, replace `10.0.2.2` with `127.0.0.1`. For a physical device, use an HTTPS development tunnel or the computer's reachable LAN address and configure CORS/network security appropriately.

## Production deployment sequence

The repository is development-ready, but production infrastructure and provider ownership are intentionally external. Before deployment, the owner must choose the cloud/region, domains, managed MySQL provider, private object storage, payment provider, notification providers, observability, Android application signing, and Apple developer/signing accounts.

Deploy in this order:

1. Provision managed MySQL 8 with private connectivity, backups, point-in-time recovery, encryption, and a least-privilege runtime user.
2. Back up, apply the four committed Prisma migrations as a release job, and verify migration status. Do not use `prisma migrate dev` in production.
3. Replace local `UPLOAD_DIR` storage with durable private object storage before running multiple API instances.
4. Configure production-only JWT secrets, `APP_ENV=production`, `SHOW_DEV_OTP=false`, real provider credentials, strict CORS, TLS, limits, health checks, structured logs, and alerts.
5. Deploy the NestJS API and verify health, Swagger access policy, `/api/v1` contracts, authorization denials, and database connectivity.
6. Deploy customer and admin Next.js builds against the compatible API. Use separate HTTPS origins and preserve the customer same-origin API proxy arrangement where practical.
7. Build signed Flutter release artifacts with `API_BASE_URL` set to the production versioned API. Use owner-managed Android keystores and Apple signing/provisioning; never add them to the repository.
8. Run booking, quotation, pincode denial, role/ownership denial, media claim/reuse denial, payment, assignment/evidence, completion, invoice, notification failure, and review uniqueness smoke tests.
9. Observe API errors, payment/notification failures, database health, and client crash reporting before completing rollout.

Production blockers already documented in `docs/IMPLEMENTATION_STATUS.md` remain real: payment gateway/webhooks/refunds, external messaging and retry workers, object storage, hardened browser refresh sessions, production Maps restrictions, signing, monitoring, Highcharts licensing, and several explicitly listed workflow gaps. Codex must not hide, bypass, or describe these as complete.

The transitive `deepmerge-ts` security advisory documented above is also a release blocker until remediated and the production audit is clean or an owner-approved risk record documents a justified exception.

## Team operating rules

- Treat `AGENTS.md` as binding for every change.
- Preserve `/api/v1`, API envelopes, integer-paise money, UTC/Asia-Kolkata handling, pincode-first serviceability, immutable commercial snapshots, and API-authoritative authorization.
- Add tests for workflow changes and denial/error paths.
- Update `docs/IMPLEMENTATION_STATUS.md` and relevant workflow/API/design docs after material changes.
- Never permanently delete booking, payment, quotation, invoice, audit, or status-history records.
- Use a Git repository immediately after extraction and checkpoint before and after each focused task.

## First Codex command

Open a terminal in the extracted repository and run:

```bash
codex "Read AGENTS.md, TEAM_HANDOFF.md, and CODEX_BOOTSTRAP_PROMPT.md completely. Follow CODEX_BOOTSTRAP_PROMPT.md, begin with read-only discovery, and do not expose or commit secrets."
```

Interactive Codex is preferred for the first deployment because infrastructure choices, credentials, billing, DNS, signing, and app-store actions require owner decisions. The official Codex CLI flow is to open the project directory, run `codex`, sign in, and describe the task.
