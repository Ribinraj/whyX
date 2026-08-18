# WhyX customer web

Customer-facing Next.js App Router application for service discovery, location serviceability, fixed-price bookings, custom quote requests, checkout, and booking tracking.

The customer account links quoted requests to a protected full-page commercial ledger. Customers may request a new immutable revision, accept the current revision with an idempotent booking decision, or decline after a confirmed reason. Private evidence is fetched with Bearer authorization through opaque media identifiers and rendered from short-lived object URLs.

## Run locally

```bash
cp .env.example .env.local
npm install
npm run dev
```

The browser uses the same-origin `NEXT_PUBLIC_API_URL=/api/whyx` route. Set the server-only `WHYX_API_INTERNAL_URL` to the Nest API base URL; this keeps local previews working whether the website is opened with `localhost`, `127.0.0.1`, or a LAN hostname. In development, catalogue preview content is clearly labelled when the API cannot be reached; authentication, carts, bookings, quotations, and all mutations remain live-API-only.

When `NEXT_PUBLIC_APP_ENV=development`, fixed-price checkout also shows explicitly labelled card/debit-card and UPI demonstrations. They accept only the displayed sample values and never send those inputs to the API. A demo receipt is rendered only after the development payment endpoint returns `CAPTURED`; production continues to hide these controls until a real provider is configured.

Google Places autocomplete is proxied through the API so the server credential never enters the browser bundle. The location control also supports current-location lookup and manual pincode entry.

Development OTP values are generated per request and only displayed when `NEXT_PUBLIC_APP_ENV=development` and `NEXT_PUBLIC_SHOW_DEV_OTP=true`.

## Checks

```bash
npm run typecheck
npm test
npm run build
```
