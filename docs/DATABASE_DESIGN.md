# Database Design

The implemented Prisma schema in `database/schema.prisma` is authoritative. This document records the invariants it is intended to preserve.

The current schema contains 54 models and 23 enums. Seven migrations are committed: the initial schema followed by additive reviews, media-assets, notification-attempt, review moderation, review rejection, and employee registration approval migrations.

## Domain relationships

```mermaid
erDiagram
  STATE ||--o{ CITY : contains
  CITY ||--o{ PINCODE : contains
  CATEGORY ||--o{ SERVICE : groups
  CATEGORY ||--o{ CATEGORY_SERVICEABILITY : available_in
  PINCODE ||--o{ CATEGORY_SERVICEABILITY : enables
  SERVICE ||--o{ SERVICE_SERVICEABILITY : available_in
  PINCODE ||--o{ SERVICE_SERVICEABILITY : enables
  CUSTOMER ||--o{ CUSTOMER_ADDRESS : saves
  CUSTOMER ||--o{ CART : owns
  CART ||--o{ CART_ITEM : contains
  SERVICE ||--o{ CART_ITEM : selected
  CUSTOMER ||--o{ QUOTE_REQUEST : submits
  QUOTE_REQUEST ||--o{ QUOTATION : receives
  CUSTOMER ||--o{ SERVICE_REQUEST : books
  SERVICE_REQUEST ||--o{ SERVICE_REQUEST_ITEM : snapshots
  SERVICE_REQUEST ||--o{ STATUS_HISTORY : records
  EMPLOYEE ||--o{ ASSIGNMENT : accepts
  SERVICE_REQUEST ||--o{ ASSIGNMENT : has
  SERVICE_REQUEST ||--o{ PAYMENT : settles
  NOTIFICATION ||--o{ NOTIFICATION_ATTEMPT : records
  SYSTEM_USER ||--o{ SYSTEM_USER_ROLE : receives
  ROLE ||--o{ SYSTEM_USER_ROLE : grants
  ROLE ||--o{ ROLE_PERMISSION : contains
  PERMISSION ||--o{ ROLE_PERMISSION : assigned
```

## Data rules

- IDs are opaque database identifiers; human references such as `WHYX-SR-2026-000001` have unique indexes but are not primary keys.
- Monetary columns use integer paise (`Int` / `BigInt` as appropriate). Currency defaults to `INR`.
- Catalogue prices are current configuration. Booking items, quotation revisions, approved additional work, and invoices store their own name/price/tax/quantity snapshots.
- Historic business records are retained. Catalogue/workforce records use active/archive flags or controlled soft deletion.
- Employee self-registration is represented on `Employee` with an explicit approval status and decision timestamps. Pending or rejected profiles keep the linked `SystemUser` inactive, so OTP login remains blocked until approval. Self-registered applicants do not choose employee codes; Workforce admins assign the final code when approving the profile.
- Many-to-many relationships use join tables; comma-separated identifiers are prohibited.
- Pincode serviceability has uniqueness across location + subject and indexes supporting customer catalogue queries.
- OTP records store a one-way digest, purpose, expiry, attempt count, cooldown, and consumed time; plain OTPs are never persisted.
- Payment gateway references and idempotency keys are uniquely constrained.
- Status and assignment history are append-only in normal operation.
- Each notification can retain multiple delivery attempts. An attempt records its ordinal, provider, status, provider message id/error/metadata, and attempt/completion timestamps; recipient, event, channel, and rendered content remain on the parent notification.
- Notification templates are allowlisted private `SystemSetting` records keyed by event and channel; they are not a separate schema model. Event/channel identity is immutable after creation, while title/body/active state can be audited.
- `MediaAsset` stores private provider metadata and claim provenance. Admin inventory responses intentionally omit storage keys and checksums; access to claimed bytes goes through the authorized media endpoint.

## Migration and seed policy

Migrations are committed and applied in order; deploy all seven before starting the current API. Seeds are idempotent by stable codes/slugs/mobile numbers, include Mysuru locations, the five initial categories, 17 in-app notification templates, and 25 canonical permissions with exact role links, and create the master admin `7756873424` without embedding an OTP or production secret. The final verification ran the seed twice without duplication.
