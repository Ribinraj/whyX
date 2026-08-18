# Payment Workflow

Payments are provider-neutral. The local development provider is visibly identified and is not a simulation of a real bank settlement.

The checked-in operational boundary is CASH plus an explicitly development-gated capture/fail provider. Captured-payment reconciliation is available to authorized admin users. No real bank gateway/webhook, settlement integration, or admin refund command is implemented yet; the refund states below are domain states, not a claim of provider execution.

The customer checkout exposes card/debit-card, non-scannable UPI QR, and UPI-app demonstrations only when `NEXT_PUBLIC_APP_ENV=development`. Those controls accept only displayed sample values, retain them in component memory, and never send card or UPI input to the API. The customer sees a development payment receipt only after the API returns authoritative `CAPTURED`; the next explicit action opens the separate booking confirmation. CASH bypasses that receipt because no payment was captured.

```text
PENDING → INITIATED → AUTHORIZED → CAPTURED
                    ↘ FAILED | CANCELLED
CAPTURED → REFUND_PENDING → REFUNDED | PARTIALLY_REFUNDED
```

## Invariants

- Server derives amount and currency from the cart, quotation revision, booking, or approved additional work.
- Client-submitted totals are ignored.
- Provider transaction ID and webhook/event identity are uniquely constrained.
- A future production provider callback must be authenticated according to that provider's rules and processed idempotently; no production callback is claimed by the current development provider.
- Full card or bank credentials are never stored or logged.
- Booking creation and captured-payment acknowledgement are coordinated transactionally/idempotently to avoid paid-but-duplicated orders.
- A browser retry reuses its checkout key only when the canonical cart, address, schedule, and payment choice are unchanged. A changed checkout receives a new key, while a saved payment-pending development booking retries only its original capture.
- Manual/cash entries require permission, recorded collector, reference/notes, and audit history.
- Refund eligibility and amount are isolated policy decisions; a cancellation does not automatically fabricate a refund.

Invoice line items use booking and approved-additional-work snapshots, never current catalogue prices.
