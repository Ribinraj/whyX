# Notification Workflow

Domain services dispatch notification intents as non-critical work. A notification failure is recorded and does not undo a valid booking, quotation, or lifecycle transaction.

## Channels

`IN_APP`, `EMAIL`, `SMS`, `WHATSAPP`, and `PUSH` share the persisted `Notification` and `NotificationAttempt` records. Channel enablement is controlled by runtime settings. Active templates are private `SystemSetting` values keyed by event/channel; the Administration console can create, edit, and soft-deactivate them with `notifications.manage` authorization and audit records.

`IN_APP` uses the persisted `whyx-in-app` transport and marks a successful attempt `SENT`. The current EMAIL/SMS/WHATSAPP/PUSH transport is deliberately deferred: it creates a queued attempt with `provider_not_configured`. There is no production external transport, retry worker, or admin retry command yet.

## Currently wired events

- `BOOKING_CREATED`
- `SERVICE_COMPLETED`
- `BOOKING_CANCELLED`
- `QUOTATION_RECEIVED`
- `ADDITIONAL_INFORMATION_REQUESTED`
- `QUOTATION_CREATED`

The seed contains 17 in-app templates, including events planned for broader lifecycle coverage. A seeded template does not by itself mean the corresponding domain event or external channel is wired.

## Reliability and privacy

- A non-critical notification failure does not undo a valid booking or payment transaction.
- The parent notification stores recipient, event, channel, rendered title/body, and status. Each attempt stores its attempt number, provider, status, provider message id, safe error/metadata, and attempt/completion timestamps.
- Production logs never include OTP values, access tokens, or unnecessary message bodies.
- Templates replace `{{variable_name}}` tokens from event data. Unknown variables remain verbatim so a configuration error is visible; template authors must not place secrets in either templates or payloads.
