# System Architecture

## Shape

The system is a monorepo around a modular-monolith API. A single authoritative MySQL database and API avoid divergent pricing, location, and workflow logic across clients.

```mermaid
flowchart LR
  CW["Customer Next.js"] --> API["NestJS /api/v1"]
  AW["Admin Next.js"] --> API
  CM["Customer Flutter"] --> API
  EM["Employee Flutter"] --> API
  API --> DB[("MySQL via Prisma")]
  API --> ATTEMPTS["Notification engine and attempt records"]
  API --> MAPS["Maps abstraction"]
  API --> PAY["Payment provider abstraction"]
  API --> MSG["Notification provider abstraction"]
  API --> MEDIA["Media storage abstraction"]
```

## API module boundaries

- Identity: OTP issuance/verification, sessions/JWT, customers, system users, roles, permissions.
- Locations: states, cities, pincodes, normalized geocoding result, serviceability resolution.
- Catalogue: categories, services, variants, add-ons, custom-field definitions, commercial configuration.
- Commerce: anonymous/authenticated carts, authoritative totals, checkout idempotency, development payments.
- Quotations: dynamic answers/files, messages/RFI, immutable revisions, acceptance/rejection.
- Operations: service requests, status transition engine, scheduling, assignment history, evidence, additional work.
- Finance: payments, transactions, refunds, invoices, settlement-ready contractor earnings.
- Communication: domain events, notification attempts/templates, channel providers.
- Governance: settings, media metadata, audit logs, structured errors and logging.

## Runtime principles

- Controllers translate HTTP and DTOs; services own business rules; Prisma repositories provide persistence.
- Authoritative operations that create commercial or status history run in database transactions.
- External notification failure does not roll back an otherwise valid domain operation; the attempt is persisted. Retry workers and external messaging transports are production work, not an in-process queue already claimed as operational.
- The admin console has no fixture authentication, preview counter/row, or mutation fallback: unavailable, rejected, or invalid API data renders an error. Customer discovery alone may show a clearly labelled read-only catalogue when the API is unreachable in development; it never represents a completed server mutation.
- Public pages are server-rendered where indexability matters; location-specific interactive state hydrates on the client.

## Configuration

All secrets come from environment variables. Public browser/mobile Maps keys are platform-restricted and API-restricted. Server geocoding uses a separate API-restricted key. Deployment environments must use new restrictions and must not reuse local development referrer/application restrictions.
