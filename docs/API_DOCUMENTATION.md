# API Documentation

Interactive OpenAPI documentation is served by the API at `/api/docs`, with JSON at `/api/docs/openapi.json`. All application endpoints are versioned below `/api/v1` and use JSON unless a documented upload endpoint uses multipart data.

The current Nest controllers contain 156 HTTP route decorators. OpenAPI remains the exhaustive machine-readable reference; the tables below highlight integration-critical groups rather than duplicating all routes.

## Envelope and errors

```json
{ "success": true, "data": {}, "meta": {} }
```

```json
{
  "success": false,
  "error": {
    "code": "SERVICE_NOT_AVAILABLE",
    "message": "This service is not available at the selected pincode.",
    "details": {}
  }
}
```

Error codes are stable integration contracts; messages may improve over time. Validation details identify fields without returning stack traces.

## Resource groups

| Group | Representative behavior |
| --- | --- |
| `/auth` | request/verify OTP, refresh/logout, current actor |
| `/locations` | place normalization, reverse-geocode proxy, cities/pincodes, serviceability check |
| `/categories` | location-filtered public catalogue and protected admin CRUD |
| `/services` | detail, variants/add-ons/custom fields, location-filtered search |
| `/cart` | anonymous token or customer cart, server-side price calculation, and atomic `PUT /cart/items` replacement |
| `/checkout` | revalidate location/price/slot, CASH or configured-provider handling, idempotent booking creation |
| `/quotes` | request/answers/files/messages, immutable revisions, customer change request/accept/reject |
| `/bookings` | customer history/timeline, invoice, lifecycle, and one review per completed customer-owned booking |
| `/employees` | public employee registration requests plus authenticated employee profile, availability/skills, assigned job actions |
| `/payments` | customer payment detail and explicit development-only capture/fail transitions; admin reads and captured-payment reconciliation are separate |
| `/media` | authenticated multipart uploads and authorized private reads with validated purpose/type/size and opaque identifiers |
| `/admin` | dashboard; RBAC-protected catalogue/location/workforce/operations/finance; Super Admin role, permission, user-role, and media inventory; audited notification templates |

## Admin operations contract

Representative routes below are relative to `/api/v1`, require an authenticated admin actor, use the standard response envelope, and enforce RBAC in the API. OpenAPI is the exhaustive route reference.

| Area | Routes |
| --- | --- |
| Catalogue | `GET/POST /admin/categories`, `PATCH/DELETE /admin/categories/:id`, `GET/POST /admin/services`, `PATCH/DELETE /admin/services/:id` |
| Pricing | `GET/POST /admin/catalogue/pricing-options`, `GET/PATCH /admin/catalogue/pricing-options/:id` |
| Serviceability | `GET /admin/serviceability/cities`, `GET/POST /admin/serviceability/pincodes`, `PATCH /admin/serviceability/pincodes/:id` |
| Operations | `GET /admin/dashboard`, `GET /admin/bookings`, `POST /admin/bookings/:id/assignments`, `GET /admin/quotes`, `GET /admin/operations/bookings/:id`, `POST /admin/operations/bookings/:id/notes`, `POST /admin/operations/bookings/:id/cancellation`, `GET /admin/operations/customers/:id`, `GET /admin/operations/payments/:id`; quote detail/actions remain under `/quotes/:id`, and booking status transitions remain on `POST /bookings/:id/status` |
| Workforce and accounts | `GET/POST /admin/employees`, `PATCH /admin/employees/:id`, `GET /admin/employees/registrations`, `POST /admin/employees/registrations/:id/approval`, `POST /admin/employees/registrations/:id/rejection`, `GET /admin/customers`, `PATCH /admin/customers/:id`, `GET/POST /admin/system-users`, `PATCH /admin/system-users/:id` |
| Catalogue/workforce detail | `GET/PATCH /admin/catalogue-workforce/services/:id`, nested variant/add-on/custom-option actions, `GET /admin/catalogue-workforce/pincodes/:id`, `PUT /admin/catalogue-workforce/pincodes/:id/mappings`, skill actions, `GET/PATCH /admin/catalogue-workforce/employees/:id`, `PUT /admin/catalogue-workforce/employees/:id/mappings` |
| Finance and messaging | `GET /admin/payments`, `POST /admin/payments/:id/reconcile`, `GET /admin/notifications`, `GET /admin/notifications/:id`, `GET/POST /admin/notification-templates`, `PATCH/DELETE /admin/notification-templates/:id` |
| Governance | `GET /admin/audit-logs`, `GET /admin/audit-logs/:id`, `GET/PUT /admin/settings` |
| System administration | `GET /admin/system/roles`, `GET/PATCH /admin/system/roles/:roleId`, `PUT /admin/system/roles/:roleId/permissions`, `GET /admin/system/permissions`, `GET /admin/system/permissions/:permissionId`, `GET /admin/system/users`, `PUT /admin/system/users/:userId/roles`, `GET /admin/system/media-assets`, `GET /admin/system/media-assets/:assetId` |

Transport payloads use record identifiers rather than display names. Pricing and quotation amounts are integer paise; assignment payloads are `{ "employeeId": "...", "reason": "..." }`; role and service selections are identifier arrays. `PUT /admin/settings` accepts only the non-secret business fields `companyName`, `supportPhone`, `supportEmail`, `gstNumber`, `slotDuration`, `bookingLeadMinutes`, `bookingWindowDays`, `cancellationHours`, `quotationExpiryDays`, `inAppEnabled`, `emailEnabled`, `smsEnabled`, `whatsappEnabled`, `pushEnabled`, `invoicePrefix`, and `cancellationPolicy`. Numeric scheduling values are range-validated, the write is stored under the public settings record, and audit action `PUBLIC_SETTINGS_UPDATED` includes the previous/new values. Runtime provider modes, credential/configuration presence, timezone, currency, and OTP policy are read-only facts.

Provider operations are exposed only when the domain and provider integration can perform them honestly. The current admin contract supports reconciliation of captured payments, but it does not expose an admin refund command or a notification retry command.

The `/admin/system/*` surface is Super Admin-only. Role names and permission keys are immutable. Role description/active state, complete permission replacement, and complete multi-role user assignment are transactional and audited; compatible role-name assignment payloads are accepted for the legacy system-user workflow. The API rejects deactivation of the protected `SUPER_ADMIN` role, self-removal of that role, and any mutation that would leave no active Super Admin. User-role changes revoke that user's refresh sessions.

Notification templates use the `notifications.manage` permission. Super Admin, Admin, and Manager may list; writes require Super Admin or Admin. Create fixes the event/channel identity, edit changes title/body/active state, and delete soft-deactivates. `{{variable_name}}` placeholders are substituted from event data, while unknown placeholders remain visible rather than being invented or silently dropped.

Employee self-registration uses `POST /employees/registrations` for applicant profile, coverage, and service details only. Employee code remains admin-owned, and the public form does not ask applicants to choose in-house or third-party classification. The API creates an inactive `SYSTEM_USER` plus pending `Employee` placeholder, records in-app notifications for active Super Admin/Admin/Manager users, and rejects OTP login while the account is pending or rejected. Workforce approvers use the admin approval/rejection routes above; approval requires the admin-assigned employee code and activates the system account and employee profile, while rejection keeps login unavailable.

`GET /admin/dashboard` supplies live Asia/Kolkata metrics plus database-derived three-hour booking demand, non-overlapping work-pipeline stages, recent booking status history, and the nearest unassigned booking queue. Currency summary values remain integer paise in the API; the admin presentation adapter converts them only for display.

## Location, media, and review contracts

- `GET /locations/reverse-geocode?latitude=&longitude=` returns a normalized `{ label, city, state, pincode, latitude, longitude }` object.
- `GET /locations/autocomplete?input=&sessionToken=` and `GET /locations/places/:placeId?sessionToken=` proxy Google Places server-side. When Place Details supplies coordinates but omits a postal code, the API completes the normalized place with coordinate reverse geocoding; it never guesses a pincode from a city name. Client applications never receive the server key.
- `POST /media/uploads` accepts one multipart `file` and one purpose (`QUOTE`, service evidence stages, catalogue, document, or employee). It returns a private `storageKey`, media metadata, and SHA-256 checksum—not a public URL or filesystem path. The server also persists uploader/purpose/checksum provenance; quote form media and employee evidence are atomically checked for owner, purpose, and one-time use before being claimed.
- `GET /media/assets/:assetId/content` accepts only an opaque media asset identifier plus Bearer authorization. It returns raw private bytes with the verified MIME type, byte length, `nosniff`, inline disposition, and private cache policy. Quote owners and authorized operations roles can read claimed quote evidence; unauthorized and unknown assets use the same opaque not-found response. Storage keys and access tokens are never placed in media URLs.
- `GET /admin/system/media-assets` and its detail route expose safe metadata and claim completeness only. They omit provider storage keys and checksums. The Administration UI opens only claimed content through the existing authorized `/media/assets/:assetId/content` route; incomplete claims are not presented as readable files.
- `GET /quotes/:id` accepts either the opaque id or reference and returns the authorized full request: customer and pincode context, immutable snapshots, typed answers, claimed media metadata, messages, actor-resolved status history, ordered quotation revisions, and linked bookings. Concurrent quotation revisions serialize on the request row and return retryable `QUOTATION_REVISION_CONFLICT` when another writer wins.
- `POST /quotes/:id/revision-request` is customer-owner-only and accepts a trimmed 10–4000-character change request while the quote is `QUOTED`. It records an append-only customer message and status event, returns the request to review, and leaves every prior commercial revision unchanged.
- `POST /quotes/:id/reject` is customer-owner-only, requires a trimmed 10–2000-character reason, and row-locks the decision against acceptance. Repeating the same completed rejection is a no-op; it never rewrites historic revision amounts.
- `GET/POST /bookings/:bookingId/review` is customer-only, ownership-checked, available only after `COMPLETED`, and enforces a single 1–5 review per booking.

CASH checkout creates an immediately assignable `AWAITING_ASSIGNMENT` booking with a pending CASH payment record. Online checkout remains `PAYMENT_PENDING` until a configured provider confirms capture.

## Conventions

- Auth header: `Authorization: Bearer <token>`.
- Anonymous cart correlation: `X-Cart-Token`.
- Pagination: `page` is one-based; `pageSize` is bounded; response metadata reports total/page/pageSize.
- Sorting: endpoints allow-list sort fields and direction; arbitrary SQL field names are rejected.
- Money: integer paise plus currency (`INR`).
- Dates: scheduled service fields use ISO 8601 instants and are presented in `Asia/Kolkata`.
- Mutation retries: checkout, quote acceptance, and explicit development payment capture/fail transitions accept idempotency keys; same-employee assignment is a domain no-op.
- Protected authorization: after signature verification, the API rehydrates the active system/customer actor and active role-permission set from the database on every protected request. Refresh also validates actor state and rotates the stored refresh session.

OpenAPI is generated from Nest decorators. `packages/api-contracts` is a manually maintained shared subset for cross-application status and transport boundaries.
