# Changelog

## 2026-08-20 — Employee registration approval

### Added

- Employee self-registration API creates inactive pending workforce profiles, queues in-app admin notifications, and keeps OTP login blocked until a Workforce approver accepts the request.
- Admin Workforce now includes a pending employee-registration queue with approve/reject actions and internal decision notes.
- Employee Flutter login now offers a registration form for contact, coverage, and qualified services sourced from live location/catalogue endpoints; employee code is assigned by Workforce admins during approval.

### Verified

- Applied the employee-registration approval migration locally, regenerated Prisma, passed API Workforce unit tests, API typecheck, admin web typecheck, admin Workforce registration test suite, employee Flutter analyze/tests, and a live API smoke covering pending login denial, admin approval, and post-approval OTP access.

## 2026-08-18 — Bootstrap verification and audit remediation

### Corrected

- Added root Prisma CLI/client declarations so root-level schema generation works with the schema stored under `database/`.
- Added an explicit `deepmerge-ts@8.0.1` pnpm override to remediate GHSA-ggr8-5vv4-36mx in Prisma's transitive configuration dependency.
- Prevented the saved-address dialog's deferred autofocus from stealing focus after a user has already moved into another field.
- Normalized Flutter-generated iOS support files and the employee mobile lockfile with the current stable Flutter toolchain.

### Verified

- Frozen install, Prisma generation, disposable MySQL migration/seed/status, root `pnpm verify`, API e2e, Flutter analyze/tests, the 15-checkpoint live smoke, and `pnpm audit --prod` passed on 18 August 2026 without exposing local secret values.

## 2026-08-14 — Mobile redesign and workflow completion

### Added

- Responsive fixed-layout admin tables for bookings, workforce, customers, notifications, system users, audit, catalogue, pricing, payments, and serviceability. Low-value list fields move to routed detail pages, and every row action now lives in one accessible Actions menu.
- Dedicated routed create/view/edit workspaces for categories, services, pricing options, workforce professionals, customers, notifications, audit events, and system users. Serviceability retains its focused dialog workflow.
- Authoritative pricing-option, notification, and audit-event detail reads for refresh-safe admin detail pages.
- Customer quotation decisions with current paise totals in the account, authenticated private evidence, a complete immutable revision ledger, customer-requested revisions, idempotent acceptance recovery, and confirmed rejection with a required reason.
- A compact responsive cart, realistic labelled form examples, brand-blue search focus treatment, and a development-only card/UPI checkout demonstration whose receipt appears only after authoritative capture.
- A complete customer Flutter redesign with unauthenticated live service/variant/add-on discovery, generic API-defined quote forms and uploads, final-boundary OTP, saved addresses, booking/quote ledgers, completion, invoices, reviews, and additional-work decisions.
- A complete employee Flutter redesign covering resilient assignments, job execution, evidence, history, schedule, commercial-integrity states, and live profile data.
- Crop-safe customer discovery imagery and a realistic damaged-chair WebP used as byte-verifiable quotation evidence in the live workflow smoke.

### Corrected

- Fixed checkout retries now bind one idempotency key to the complete address, schedule, payment method, service/variant/quantity, and add-on fingerprint. A saved-but-uncaptured booking resumes only its capture; exact saved addresses are reused instead of duplicated.
- Development card/UPI values remain browser-memory-only and never enter transport or storage. Production frontend and API guards independently fail closed.
- Fixed the employee dashboard endpoint override and all-or-nothing record parser; valid assignments remain usable when one future or malformed record is returned.
- Workforce search now ANDs location/text constraints and requires every requested service mapping. Admin multi-service assignment discovery sends the complete service set.
- Additional-work decisions now lock and claim atomically, replay the same decision without a duplicate total/history write, reject the opposite replay, and include only approved additional-work lines in the final invoice.
- Production Next builds now use isolated output directories, preventing live development previews from corrupting release verification chunks.

### Verified

- API: 158 unit tests across 33 suites, 1 HTTP e2e suite / 4 tests, typecheck, and production build. Customer web: 88 tests across 24 files, typecheck, and a 27-page production build. Admin web: 71 tests across 23 files and a 29-page production build. Flutter: 62 tests with both analyzers clean; both release-web and debug-APK builds passed. The API exposes 148 route decorators, and the expanded isolated MySQL smoke passed all 15 checkpoints.

## 2026-08-13 — Initial end-to-end foundation

### Added

- Monorepo controls, shared WhyX design tokens, living architecture/workflow/security documentation.
- Preserved source logo plus extracted brand assets based on navy/blue/orange palette.
- Five original production service-image sets generated for the requested categories.
- Dedicated Google Cloud project with Maps/Places/Geocoding/Android/iOS services and separated restricted development keys.
- NestJS/Prisma API with 54 domain models and four committed migrations (initial, reviews, media assets, notification attempts), generated OTP sessions, live role/permission rehydration, catalogue, pincode serviceability, cart, checkout, bookings, payments, invoices, quotes, media, reviews, workforce, notifications, and audited admin operations.
- Customer Next.js application with server-proxied Places search, pincode availability, fixed-price checkout, quote uploads, booking/invoice tracking, account history, and completed-booking reviews.
- Admin Next.js operations console with live catalogue/pricing/serviceability/workforce/customer/booking/quote/payment/notification/audit/settings resources and authenticated rotating sessions.
- Admin-wide Helvetica typography; a live-only operations dashboard with accessible Highcharts demand, pipeline, and service-inventory charts; readable resource tables with authoritative detail reads; and no dummy counter or record fallback.
- Super Admin Administration workspaces for live role detail, atomic permission sets, compatible multi-role user assignments, safe media claim-state inventory, and notification-template management. Role and user safety guards prevent self-lockout and removal of the last active Super Admin.
- Persisted notification delivery attempts and an in-app transport; email/SMS/WhatsApp/push attempts are truthfully queued as provider-not-configured until production transports and retry workers are supplied.
- Dedicated quotation request list/detail pages with private uploaded-evidence viewing, complete customer answers and timelines, linked bookings, immutable revision history, and a multi-line integer-paise quotation builder.
- Realistic idempotent operations seed data covering customers and addresses, six same-day booking stages, payments, assignments, notifications, audit activity, and an under-review furniture quote with private claimed evidence.
- Flutter customer and employee apps with native secure sessions, Maps location, booking/quote/history, strict job workflow, photo evidence, and additional-work boundaries.
- Pincode-first serviceability decision, integer-paise money model, immutable commercial snapshots, and seeded master admin mobile `7756873424`.
- Atomic cart replacement, CASH assignment semantics, private media storage with uploader/purpose/checksum provenance and one-time claims, and one-review-per-completed-booking enforcement.
- Customer account saved-address management with Google-assisted/manual entry, create/edit, explicit default selection, and confirmed soft deletion while historical commercial snapshots remain immutable.

### Corrected

- Appliance diagnosis is now the authoritative live catalogue service with Washing machine (₹349), Refrigerator (₹399), and Television (₹449) options. The customer service page selects the lowest-priced option by default and updates its estimated total and cart line from the selected live variant.
- Admin form focus is now stable across rerenders; quotation preparation no longer uses the generic modal and typing never moves focus to its close button.

### Verified

- Final root `pnpm verify` passed at the initial-foundation checkpoint: 138 API unit tests across 30 suites, 1 API HTTP e2e suite / 4 tests, 60 customer-web tests across 17 files, 64 admin-web tests across 22 files, and 44 Flutter tests (20 customer, 24 employee). API/admin/customer production builds and both Flutter analyzers passed; the API exposed 144 route decorators at that checkpoint.
- Fresh disposable MySQL 8 applied all four migrations, seeded twice without duplication, and passed all 15 live workflow checkpoints with real media uploads. The temporary API, database, and uploads were cleaned afterward.
- Live Google Places/autocomplete and reverse geocoding, customer location selection, and authenticated admin QA across all 14 destinations, private quote evidence, chart accessibility, stable form focus, and category create/edit/detail/soft-delete.
- The canonical seed contains 25 permissions with exact role links and completed two consecutive runs without duplication.
- Signed Android debug APK builds for customer and employee apps; iOS property-list/config validation.

### Security

- Local provider secrets are excluded from version control and stored with owner-only permissions.
- Maps keys are separated by server/web/customer-Android/employee-Android/customer-iOS/employee-iOS restrictions; server requests are proxied and values are never placed in source.
- Fixed/fallback OTPs and browser-local fake admin authentication, counters, mutations, and commercial records were removed. Explicit development payment transitions remain environment-gated. Customer discovery alone may use a clearly labelled read-only catalogue when the API is unreachable in development.
