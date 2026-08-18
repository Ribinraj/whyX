# Deployment

## Environments

Local, staging, and production use separate databases, provider credentials, storage prefixes, and Maps restrictions. Build artifacts are immutable between verification and deployment; environment variables supply runtime configuration.

## Local environment

1. Install root dependencies with `pnpm install`.
2. Copy each `.env.example` to its ignored local counterpart.
3. Create MySQL database/user and set `DATABASE_URL` in `apps/api/.env`.
4. Run `pnpm db:generate`, `pnpm db:migrate`, and `pnpm db:seed`. Confirm all four committed migrations (initial, reviews, media assets, notification attempts) are applied.
5. Run API (4000), customer web (3000), and admin (3001). Configure customer web with `NEXT_PUBLIC_API_URL=/api/whyx` and set its server-only `WHYX_API_INTERNAL_URL` to the API base; browser requests then remain same-origin while the Next server talks to Nest internally.
6. Run `pnpm maps:configure` to populate only the matching ignored web/native files. Start local provider-backed location lookup with `pnpm dev:api:maps`, which sources the server key for that process; never expose the full bundle to a client build.

The current GCP project is `whyx-home-services-aj260813`; enabled services are Maps JavaScript, Places, Geocoding, Maps SDK for Android, Maps SDK for iOS, and API Keys. The current web implementation sends autocomplete/reverse-geocode through the API and does not expose a Maps key to browser JavaScript. A restricted loopback-only web development key remains provisioned for future map rendering. Android keys use package IDs `com.whyx.customer` and `com.whyx.employee` plus the current debug certificate. iOS keys use matching bundle IDs.

## Production topology

- Next.js customer/admin builds behind HTTPS/CDN with distinct origins.
- NestJS API behind HTTPS load balancer/reverse proxy, health endpoint, structured logging, and controlled CORS.
- Managed MySQL 8 with private connectivity, migrations as a release step, automated backups and point-in-time recovery.
- Private object storage for uploads; the current implementation is local `UPLOAD_DIR` storage only, so an object-storage adapter is required before multi-instance production deployment.
- Production Maps keys restricted to deployed origins and release app signatures; server key accessible only to API runtime.
- Real payment and messaging providers with signed callbacks, idempotent retries, reconciliation, and alerting. Today, only persisted in-app delivery is operational; email/SMS/WhatsApp/push attempts remain queued with `provider_not_configured`, and there is no retry worker/admin retry command.
- Browser session termination using an HttpOnly `Secure`/`SameSite` cookie or BFF pattern instead of JavaScript-readable refresh credentials.
- An applicable Highcharts licence for commercial/production use. The admin app uses official `highcharts` and `@highcharts/react`; deployment owners must track the installed version and current licence terms.

## Safe release order

1. Back up and apply backward-compatible database migrations.
2. Deploy API and run health/contract smoke checks.
3. Deploy admin/customer web; publish mobile only against compatible API contracts.
4. Run fixed booking, quote, serviceability denial, role/ownership denial, media upload→claim→reuse denial, and completed-review uniqueness smoke tests.
5. Observe errors, payment/notification failures, and database health before completing rollout.

Payment release also requires a real online gateway, signed webhook verification, and audited refund/settlement operations. The checked-in implementation supports CASH and an explicitly development-gated capture/fail provider, but exposes no production refund command.

Android release tasks fail closed until an owner-managed keystore and ignored `android/key.properties` are supplied. iOS distribution requires full Xcode/CocoaPods and Apple signing. Development APKs are not release artifacts.

Rollback application artifacts independently. Never roll back a destructive migration; use a forward repair migration.
