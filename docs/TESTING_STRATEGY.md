# Testing Strategy

Verification is layered so business rules fail close to their source and full journeys still prove integration.

## Layers

- Domain/unit: money, OTP policy, serviceability precedence, price snapshots, status/payment transition graphs, quote acceptance, roles, and ownership.
- API integration: DTO validation, envelopes, database constraints/transactions, ownership and RBAC denial, idempotency.
- React component: location selector, catalogue/cart states, OTP, tables/filters/dialogs, unavailable/error states.
- Admin dashboard/quotation/Administration component: strict live-read-model validation, accessible Highcharts/zero states, secure Blob media retrieval, modal focus stability, multi-line paise conversion, revision confirmation, live-only unavailable states, role/permission safety contracts, media claim states, and notification-template transport.
- Browser E2E: customer fixed booking; custom quote acceptance; admin catalogue/serviceability/assignment; accessibility and responsive smoke.
- Flutter widget/unit: splash/onboarding preference, secure auth/refresh, guest live-catalogue routing, dynamic quotation fields/media, saved addresses, stable checkout idempotency, tolerant employee job parsing, lifecycle evidence, and confirmed-only action gating.
- Manual provider smoke: Maps suggestions/reverse geocode with restricted development keys; no credential values in logs/screenshots.

## Required scenario matrix

1. A serviceable `570001` customer sees enabled services; an unsupported pincode cannot add/checkout.
2. Disabling Plumbing for one pincode affects new discovery/checkout but not historic bookings.
3. Booking at ₹500, changing catalogue to ₹700, then viewing old/new requests preserves ₹500/₹700 respectively.
4. Duplicate checkout, quote acceptance, and explicitly development-gated payment transitions are idempotent; a mobile transport retry reuses the same checkout key for an unchanged full intent, and repeated assignment to the same employee is a domain no-op.
5. Customer cannot access admin endpoints; employee cannot change price; configured role and ownership scopes are honored.
6. Multiple quote RFI/reply/revision rounds preserve every immutable offer and uploaded evidence; accepting the latest revision produces exactly one booking with matching commercial snapshots.
7. Unapproved additional work does not change amount. Concurrent/replayed decisions apply an approval and total change once, reject an opposite replay, and snapshot only approved additional work into the completed invoice with reconciling subtotal and tax.
8. Employee cannot complete configured work without required evidence; customer sign-off reaches final completion.
9. A customer can review only their own completed booking, exactly once, with all ratings constrained to 1–5.
10. CASH checkout becomes assignable without a fake capture; online checkout remains payment-pending until provider confirmation.
11. Admin quote evidence requires an opaque asset id plus an authorized Bearer principal; another customer receives the same not-found response as an unknown asset.
12. Concurrent admin quotation revisions serialize or return retryable `QUOTATION_REVISION_CONFLICT`; they never overwrite an immutable revision.
13. A system user cannot remove their own Super Admin role, deactivate the protected role, or remove the last active Super Admin; successful multi-role/permission replacement is atomic, audited, and revokes affected refresh sessions.
14. Admin media inventory never returns storage keys/checksums and cannot open incomplete claims; notification-template writes require the documented role plus `notifications.manage` and remain audited.
15. Guest mobile discovery renders every live fixed/custom service, variant, and add-on; configured required text, selection, dimensions, checkbox, and single/multiple-image fields validate and serialize by field id before OTP is requested at submission.
16. One malformed or forward-compatible employee assignment cannot erase otherwise valid dashboard jobs; the app renders valid records with a partial-data warning and a wrong API endpoint produces an actionable diagnostic.

## Release gate

All lint/type checks, unit/integration suites, production web builds, Flutter analyze/tests, and browser critical-path checks must pass. Provider-only blockers must be documented with the exact untested boundary; they do not justify claiming provider functionality is tested.

The final 14 August 2026 root `pnpm verify` passed: 154 API unit tests across 32 suites, 88 customer-web tests across 24 files, and 65 admin-web tests across 22 files, plus lint, type checks, and API/admin/customer production builds. The API HTTP e2e suite passed 4/4. Both Flutter analyzers passed with 38 customer and 24 employee tests (62 total); release web and debug APK builds passed for both apps. A fresh disposable MySQL database applied all four migrations, the canonical seed ran twice without duplication, and all 15 live workflow checkpoints passed with the expanded workforce-filter, additional-work replay, invoice, and two-revision quotation assertions. The smoke uploaded a real WebP, verified byte-identical protected admin delivery, completed two admin-RFI/customer-reply rounds, preserved both offers, accepted exactly one booking, and completed both straight and quotation-created bookings through assignment, employee evidence, customer closure, invoice, and review. Owned isolated API/database/upload resources were cleaned afterward. Browser QA verified customer mobile responsiveness and guest catalogue/forms plus authenticated admin evidence/revisions/linked booking; Android-emulator QA covered both Flutter applications without an application crash.

Current unverified release boundaries are physical-device Maps/camera behavior, production payment/messaging/object-storage providers and notification retry workers, Android release signing, and iOS archive/device builds because full Xcode and Apple signing are not installed in this workspace. Employee earnings/payout and notes writes, public slot inventory, and production quotation-payment handoff also require new authoritative API contracts before those surfaces can be enabled.
