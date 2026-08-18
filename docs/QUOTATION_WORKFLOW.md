# Quotation Workflow

Furniture repairs and uncertain repair work use a custom-quotation path rather than a misleading fixed price.

```mermaid
stateDiagram-v2
  [*] --> Submitted
  Submitted --> UnderReview
  UnderReview --> MoreInfoRequested
  MoreInfoRequested --> CustomerResponded
  CustomerResponded --> UnderReview
  UnderReview --> Quoted
  Quoted --> MoreInfoRequested: customer requests changes
  MoreInfoRequested --> Quoted: new immutable revision
  Quoted --> Quoted: admin sends another immutable revision
  Quoted --> Accepted
  Quoted --> Rejected
  Accepted --> PaymentPending
  PaymentPending --> BookingCreated
  Rejected --> Closed
```

## Rules

- Dynamic answers are stored against field definitions/keys, not new columns per form.
- Upload metadata is validated for MIME, extension, size, count, and actor ownership.
- Admin requests for information and customer replies are append-only conversation events.
- Each quotation revision stores its own items, taxes, payment rule, expiry, author, and total.
- A customer change request records a required 10–4000 character message and moves the request back to review; it never edits or deletes the quoted revision that the customer saw. Further admin information requests, customer replies, and immutable revisions may repeat until the scope is agreed.
- Accepting a revision is idempotent and applies only to the latest eligible revision.
- Expiry is currently derived from the latest revision's `validUntil` value at acceptance time. An expired offer is rejected without inventing a persisted request transition; the stored request/revision statuses remain `QUOTED`/`SENT` for an auditable ledger until a later domain action supersedes them.
- Acceptance creates the payable obligation and service request transactionally; repeated requests cannot create duplicate bookings.
- Rejection requires a recorded 10–2000 character reason and a separate confirmation without mutating the quoted revision.
- The customer account shows the current server-priced total and links to a protected full-page ledger containing the request snapshot, private evidence, conversation, status history, every immutable revision, and any linked booking.
