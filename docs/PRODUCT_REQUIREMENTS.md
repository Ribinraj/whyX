# Product Requirements

## Product statement

WhyX gives a household one reliable place to discover locally available services, receive an authoritative price or quotation, schedule work, pay, and follow the job through customer sign-off. It gives WhyX operations one traceable system for catalogue, service areas, workforce, commercial decisions, and history.

## Launch market and catalogue

Launch geography is Mysuru, Karnataka, India. The initial category set is:

1. Home Cleaning — fixed-price packages and add-ons.
2. Plumbing — fixed-price common repairs, with custom quotes for uncertain work.
3. Electrical Services — fixed-price common jobs, with custom quotes where required.
4. Furniture Repairs — custom quotation by default because condition and materials vary.
5. Home Appliance Repairs — diagnosis / visit pricing plus appliance-specific work.

## Personas and outcomes

- Customer: find only purchasable services for the selected location; complete booking or quote request; track and confirm work.
- Admin / manager: configure catalogue and pincode availability; review quotes; assign qualified professionals; monitor exceptions.
- Employee / contractor: acknowledge assigned work; navigate, collect photo proof, record updates/additional work, and request closure.
- Accounts user: reconcile payments, refunds, invoices, and contractor obligations without editing unrelated operations.

## Launch acceptance criteria

- Location permission is optional. Current location, Google place search, saved address, and manual pincode all converge on the same normalized location model.
- Server-side serviceability prevents checkout when a category or service is disabled for the selected pincode.
- Server-side pricing uses integer paise and stores booking/quotation snapshots.
- OTP and role checks protect customer, admin, and employee data.
- Fixed-price and custom-quotation journeys create valid service requests.
- Status changes use an allow-listed transition graph with actor and timestamp history.
- Additional work is not chargeable before recorded customer approval or audited authorized override.
- Each major UI exposes loading, empty, validation, error, permission-denied, and unavailable states where applicable.

## Explicit non-goals for the first local release

- Automatic workforce dispatch, live background GPS tracking, production payment capture, production SMS/WhatsApp/email/push delivery, retry workers, and production object storage are not implemented launch capabilities. Domain interfaces/records exist, but each production integration still requires provider selection, credentials, implementation, operational agreements, and release verification.
- Programmatic city/service SEO pages are created only for genuinely serviceable combinations; the platform must not publish thin pages at scale.
