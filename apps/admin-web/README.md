# WhyX Admin Web

Responsive operations console for the WhyX home-services platform. It is a standalone Next.js App Router application and connects to `NEXT_PUBLIC_API_URL` (default: `http://localhost:4000/api/v1`).

## Local setup

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Open `http://localhost:3001`. In development, use admin mobile `7756873424`. Authentication is always performed by the live API. When the API runs with `APP_ENV=development` and `SHOW_DEV_OTP=true`, its generated `developmentOtp` is displayed by the login screen; the browser has no fixed or fallback OTP.

## API behaviour

- Authentication uses `/auth/otp/request` and `/auth/otp/verify`.
- Stored sessions are validated with `/auth/me` before the console renders. Expired access tokens use a single-flight `/auth/refresh` exchange and retry once; failed validation or refresh signs the browser out. Explicit sign-out calls `/auth/logout` to revoke the refresh token.
- Management screens call the `/admin/*` REST collections with `page`, `pageSize`, `search`, `sortBy`, `sortDirection`, and typed active filters. Form adapters translate UI values into the API contract, including integer paise, enum values, identifiers, role arrays, and ISO dates.
- The console is live-data only. Unreachable, invalid, or rejected API responses render loading/error/retry states; no dashboard counter, resource row, or mutation is substituted from browser fixtures.
- The operations dashboard uses accessible, responsive Highcharts for database-derived booking demand, workflow pipeline, and active service inventory. Highcharts is loaded client-side and must be covered by the deployer's applicable licence.
- Quote requests use dedicated list and detail pages. The detail workspace shows the customer brief, immutable address and service snapshots, messages, status history, revisions, linked bookings, and authorized private evidence. Quotations are built as itemised integer-paise revisions and are sent only after explicit review.
- Pricing, serviceability, payments, notifications, and settings are backed by live admin read models. Provider-bound controls without an honest server operation, such as issuing a payment refund or retrying a notification delivery, are disabled with an explanatory state.
- `/admin/settings` persists only allowlisted, non-secret operational settings: company/support/GST identity, scheduling and cancellation windows, quotation expiry, channel-enabled flags, invoice prefix, and cancellation policy. Values are validated and audited as `PUBLIC_SETTINGS_UPDATED`. Provider mode, Maps configuration, timezone, currency, and OTP policy are read-only runtime facts; secrets are never accepted by the settings DTO.
- Permissions come from the authenticated user session. Navigation and actions use those permissions; API authorization remains authoritative.
- Administration is fully live: `/administration/roles`, `/administration/permissions`, and `/administration/users` expose Super Admin role/permission/multi-role governance; `/administration/media` shows safe metadata/claim state; `/administration/notification-templates` manages audited event/channel templates for users with `notifications.manage`. Role assignment changes prevent self-lockout/last-Super-Admin removal and revoke the affected user's refresh sessions.
- Private media bytes remain behind `/media/assets/:assetId/content`; the inventory never displays provider storage keys or checksums and refuses to open incomplete claims.
- Notification-template management does not imply external delivery readiness. In-app delivery is persisted; email/SMS/WhatsApp/push providers and retry controls remain unavailable and the UI never fakes them.

The interface uses the native Helvetica stack (`Helvetica Neue`, `Helvetica`, `Arial`, sans-serif) throughout.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm build
```

The final root verification completed 22 admin test files / 64 tests, TypeScript checking, and the Next.js production build. The source contains 31 `page.tsx` routes (including dynamic, login, and root pages); the build generated 24 pages.
