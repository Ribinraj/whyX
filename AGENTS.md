# WhyX Engineering Contract

This monorepo implements one home-services operating system across customer web, customer mobile, admin, employee mobile, and a shared API. The master product brief is the governing requirement; these rules are the implementation contract.

## Source of truth

- API base path: `/api/v1`.
- API envelopes: `{ "success": true, "data": ..., "meta": ... }` and `{ "success": false, "error": { "code": ..., "message": ..., "details": ... } }`.
- Money is integer paise at transport and domain boundaries. Never use floating-point rupees for authoritative calculations.
- Timestamps are UTC in storage and ISO 8601 over APIs. Customer-facing schedules use `Asia/Kolkata`.
- Serviceability is pincode-first within a city hierarchy. Latitude/longitude are retained for reverse geocoding and future geospatial zones.
- Historic quotation, booking, and invoice commercial values are immutable snapshots.
- Authentication is mobile number plus short-lived OTP. Development OTP disclosure is permitted only with `APP_ENV=development` and `SHOW_DEV_OTP=true`.
- API authorization is authoritative; hiding a control in the UI is not authorization.

## Application ownership

- `apps/api`: NestJS modular-monolith API and Prisma client.
- `apps/customer-web`: public discovery, booking, quotation, and customer-account experience.
- `apps/admin-web`: operations, catalogue, workforce, location, quotation, and finance console.
- `apps/customer-mobile`: Flutter customer application.
- `apps/employee-mobile`: Flutter field-professional application.
- `database`: Prisma schema, migrations, and realistic Mysuru seed data.
- `packages/api-contracts`: transport-neutral shared contracts.
- `packages/design-tokens`: WhyX brand primitives for web and mobile.
- `docs`: living product and engineering documentation.

## Change rules

1. Preserve module boundaries and shared contracts; do not invent a second response or money format.
2. Validate at every trust boundary. Recalculate prices, serviceability, and slots server-side.
3. Add or update tests with workflow changes, including denial/error cases.
4. Update `docs/IMPLEMENTATION_STATUS.md` and relevant workflow/API/design docs after material changes.
5. Never commit credentials, OTPs, access tokens, local uploads, or provider payloads containing sensitive data.
6. Do not permanently delete booking, payment, quotation, invoice, audit, or status-history records.
7. Use accessible semantic controls, visible focus, touch targets, loading/empty/error states, and reduced-motion handling.
8. Generated service imagery is stored in `assets/services`; consuming apps receive optimized copies.

## Verification expectation

Run the narrowest relevant checks during development and the root `pnpm verify` plus Flutter analyze/tests before release. A rendered screen or compiled route is not a completed workflow without server validation and tests.
