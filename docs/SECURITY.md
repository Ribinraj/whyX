# Security

## Identity and authorization

- OTPs are generated cryptographically, stored as digests, expire, have attempt limits and resend cooldown, and are consumed once.
- Development OTP response is returned only when `APP_ENV=development` and `SHOW_DEV_OTP=true`; production never discloses it.
- Access tokens are signed and short-lived. Refresh validates actor state and the stored refresh session, rotates tokens, and logout revokes the session. Replacing a system user's role assignments also revokes that user's refresh sessions.
- After token verification, every protected request rehydrates the actor and active roles/permissions from the database. Deactivated/deleted customers and system users are rejected, inactive roles are excluded, and authorization changes therefore take effect on the next protected request rather than waiting for JWT expiry.
- API policies enforce roles, explicit permissions, and resource ownership/assignment. `SUPER_ADMIN` bypasses an explicit permission requirement but not any separately declared role requirement. UI visibility is only a usability layer.
- Catalogue, serviceability, user/customer, captured-payment reconciliation, and allowlisted settings changes use audit records; assignment, quotation, and booking lifecycle retain their own domain histories.
- Role description/state, atomic role-permission replacement, atomic user multi-role replacement, and notification-template changes are audited. The API rejects self-removal of `SUPER_ADMIN`, deactivation of that protected role, and removal of the last active Super Admin.

## API and data

- Global validation strips/rejects unexpected input. Prisma parameterization prevents string-built SQL.
- Helmet/security headers, explicit CORS origins, throttling, safe error envelopes, and body/upload limits are configured.
- Uploads validate claimed and detected type, extension, size, configured count, and generated storage filename. Quote form media and employee evidence additionally validate uploader, purpose, and unclaimed state atomically.
- Super Admin media inventory exposes only safe metadata and claim state; provider storage keys and checksums are omitted. Private bytes are served only through the existing opaque-id, ownership/role-authorized content route, and incomplete claims cannot be opened from the inventory.
- Notification templates are allowlisted non-secret configuration, protected by `notifications.manage`, and audited. External channel attempts remain queued as provider-not-configured until an approved transport is deployed; the UI does not simulate delivery or retry.
- Provider failures and public errors are sanitized; application code avoids logging request bodies, OTPs, authorization/cookies, provider keys, or payment-sensitive values.
- Financial and lifecycle writes use transactions, unique constraints, transition guards, and idempotency where the contract exposes it.

## Google Maps

Maps runs in the dedicated GCP project `whyx-home-services-aj260813`. Development key separation is browser, customer Android, employee Android, customer iOS, employee iOS, and server geocoding/Places. Keys are restricted to required APIs and referrers/package SHA-1/bundle IDs where supported. Customer-web browser calls use a same-origin Next route, which forwards to the API; Google autocomplete, place resolution, and reverse geocoding then run server-side, so the server key is never returned to the browser. Local values are mode `0600` in ignored app files and `.secrets/gcp-maps.env`.

Before production: create new keys (do not promote development keys), restrict production origins, the API key to known egress IPs, and native keys to release signing SHA-1s/bundle IDs; configure budget/usage alerts and rotation.

## Production checklist

- Disable dev OTP and development payment provider.
- Use managed secrets, TLS, least-privilege DB user, encrypted backups, and object storage with private access/signed URLs.
- Pin CORS to deployed origins and move browser refresh tokens from local storage to an HttpOnly `Secure`/`SameSite` session or BFF strategy. Mobile refresh tokens already use platform secure storage.
- Validate payment webhook signature and replay window.
- Run dependency audit and authorization regression suite.
- Document retention, customer data export/deletion, incident response, and operator access review.
