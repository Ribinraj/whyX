# Codex bootstrap prompt for WhyX

You are taking ownership of the WhyX home-services monorepo. Continue development and prepare/deploy the complete system: customer website, admin/operations website, NestJS API, customer Flutter app, employee Flutter app, MySQL schema/data, shared contracts, assets, and documentation.

First read `AGENTS.md`, `TEAM_HANDOFF.md`, `README.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/DEPLOYMENT.md`, `docs/SECURITY.md`, and all workflow documents relevant to the task. Treat `AGENTS.md` and the master product brief as binding. Do not claim a workflow is complete merely because a screen renders or a route compiles.

Start with read-only discovery:

1. Confirm the archive is intact and inventory all five apps, shared packages, migrations, the seed, assets, docs, and `database/dumps/whyx_seed_2026-08-18.sql`.
2. Check prerequisites: Node 20.19+, pnpm 11.19.0, MySQL 8, Flutter/Dart compatibility, Android tooling, and macOS/Xcode requirements for iOS.
3. Inspect only environment variable names and example files. Never print, transmit, commit, or place real secrets, OTPs, tokens, provider payloads, Maps keys, signing keys, or local uploads in logs or source.
4. Ask me for missing deployment choices only when they become necessary: cloud/region, domains, managed MySQL, object storage, payment and messaging providers, monitoring, DNS/TLS ownership, Maps restrictions, Android signing, Apple team, and app-store accounts.

Then bootstrap and prove the local system:

1. Restore the supplied MySQL dump into a disposable/local database, or apply all committed migrations and run the idempotent seed.
2. Create ignored environment files from the checked-in examples and have me supply secrets through an approved secret manager or local ignored files.
3. Install locked dependencies, generate Prisma, and run `pnpm verify`, the API e2e suite, Flutter analyze/tests, and the production dependency audit.
4. Start the API on 4000, customer web on 3000, and admin on 3001. Run both mobile apps against `/api/v1` with the correct emulator/device host.
5. Exercise at least one complete customer booking and one quotation-created booking, including serviceability, authoritative paise pricing, OTP, payment state, assignment, employee evidence, customer completion, invoice, notifications, and review. Also prove denial/error cases for ownership, role/permission, unserviceable pincode, invalid status transitions, and media reuse.
6. Report exact pass/fail evidence and distinguish repository defects from missing external infrastructure.

The 18 August 2026 bootstrap remediated GHSA-ggr8-5vv4-36mx in transitive `deepmerge-ts@7.1.5` through `@prisma/config@6.19.3` with a tested `deepmerge-ts@8.0.1` override. Keep the override covered by frozen install, Prisma generation, the full workspace gate, API e2e, Flutter analyze/tests, and production audit whenever Prisma or pnpm dependency policy changes.

For production, prepare an explicit change plan before mutating external infrastructure. Preserve the safe release order in `TEAM_HANDOFF.md` and `docs/DEPLOYMENT.md`. Do not weaken production gates: development OTP disclosure and development payments must be off; browser sessions must be hardened; uploads require private durable object storage for multi-instance deployment; payments require signed webhooks and audited reconciliation/refunds; notification providers require retry/alerting; CORS/TLS/Maps restrictions and mobile signing must be production-specific.

When authorized deployment targets and credentials are available, deploy the database/migrations, API, customer web, and admin web; build signed customer and employee mobile releases against the compatible production API; run the documented smoke suite; verify monitoring and backups; and deliver URLs, build identifiers, migration status, evidence, rollback steps, remaining blockers, and no secret values.

For every code change, add or update success and denial tests, run the narrowest checks during development, run the full required gates before release, inspect the diff, and update `docs/IMPLEMENTATION_STATUS.md` plus relevant documentation. Create Git checkpoints before and after focused tasks. Never permanently delete protected financial, booking, quotation, invoice, audit, or status-history data.
