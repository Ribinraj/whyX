# Service Workflow

## Fixed-price booking

Location resolution → serviceable catalogue → service/variant/add-ons → cart → address → date/slot → OTP → authoritative review → payment policy → service request → assignment → execution → customer sign-off → invoice.

## Lifecycle

The transition service is the only normal path for status changes. Representative allowed transitions:

```text
CREATED → PAYMENT_PENDING | CANCELLED
PAYMENT_PENDING → CONFIRMED | CANCELLED
CONFIRMED → AWAITING_ASSIGNMENT | CANCELLED
AWAITING_ASSIGNMENT → ASSIGNED | CANCELLED | ON_HOLD
ASSIGNED → EMPLOYEE_ACKNOWLEDGED | AWAITING_ASSIGNMENT | CANCELLED | ON_HOLD
EMPLOYEE_ACKNOWLEDGED → VISIT_SCHEDULED | EN_ROUTE | CANCELLED | ON_HOLD
VISIT_SCHEDULED → EN_ROUTE | CANCELLED | ON_HOLD
EN_ROUTE → ARRIVED | ON_HOLD
ARRIVED → SERVICE_STARTED | ON_HOLD
SERVICE_STARTED → WORK_IN_PROGRESS | ON_HOLD
WORK_IN_PROGRESS → ADDITIONAL_WORK_APPROVAL_PENDING | SERVICE_COMPLETED_BY_EMPLOYEE | ON_HOLD
ADDITIONAL_WORK_APPROVAL_PENDING → WORK_IN_PROGRESS | ON_HOLD
SERVICE_COMPLETED_BY_EMPLOYEE → CUSTOMER_CONFIRMATION_PENDING | ON_HOLD
CUSTOMER_CONFIRMATION_PENDING → COMPLETED | ON_HOLD
CANCELLED → REFUND_PENDING
REFUND_PENDING → REFUNDED
ON_HOLD → AWAITING_ASSIGNMENT | ASSIGNED | WORK_IN_PROGRESS | CANCELLED
```

Refund states are coordinated with the payment transition service. Cancellation after captured payment creates refund eligibility/state; it must not directly invent a successful refund.

## Evidence and additional work

- Before photos are required before service start when the service configuration says so.
- After photos/checklist/final notes are required before employee completion when configured.
- Additional work records description, labor/material/parts/tax and evidence. It affects payable totals only after immutable customer approval or an authorized audited override.
- Customer decisions lock and re-read the booking and proposal in one transaction. Replaying the same decision is a no-op, an opposite replay conflicts, and concurrent callers cannot increment booking totals or history twice.
- Completion invoices preserve the immutable base-item snapshots and add separate lines only for approved additional work; approved additional subtotal and tax reconcile into the invoice summary, paid amount, and outstanding balance.
- Every transition records actor, from/to status, reason/notes, timestamp, and available request metadata.
