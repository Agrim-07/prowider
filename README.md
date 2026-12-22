# PROWIDER
Lead capture and automatic distribution. Next.js, PostgreSQL (`pg`), Tailwind, Zod.

Live demo: https://prowider-flax-six.vercel.app

## Setup
1. `cp .env.example .env.local` and fill in DATABASE_URL, DASHBOARD_PASSWORD, WEBHOOK_SECRET.
2. `npm install`
3. With DATABASE_URL exported in your shell, on an empty database: `npm run db:setup` (schema and seed; needs `psql`).
4. `npm run dev`, or `npm run build && npm start`.

`npm test` **wipes data** and refuses to run unless DATABASE_URL names a database ending in `_test` (create it, run `npm run db:setup` against it, export WEBHOOK_SECRET).
`npx tsc --noEmit` checks types.

## Deploy (for example Vercel + Neon)
Create a PostgreSQL database, run step 3 against it, push to GitHub, import the repository in the host, set the three variables (use a pooled connection string), deploy, then try `/test-tools`.

## API
Protected routes use Basic auth (any username, DASHBOARD_PASSWORD).

| Endpoint | Auth | Request | Responses |
|---|---|---|---|
| POST /api/enquiries | none | name, mobile (10 digits), city, serviceId 1-3, description | 201 allocated, 202 pending, 400, 409 duplicate, 500 |
| GET /api/dashboard | Basic | q, service, provider, page | 200 providers, leads, count, enquiries, distributed; 500 |
| POST /api/subscribe | Basic | JSON providerId 1-8 | 201 paymentId, 400, 415, 500 |
| POST /api/webhook/payment-success | `x-signature` | eventId, paymentId, type (payment.success or payment.failed) | 200 outcome, 400, 401, 404, 500 |
| POST /api/test-tools | Basic | JSON action, providerId | 200 result, 400, 415 |

## Database design
providers and services are linked by provider_services (`mandatory` flag). enquiries has UNIQUE (mobile, service_id). assignments has a primary key on (enquiry_id, provider_id). quota_usage is per provider per UTC month. rotation_state holds the last pick per service. payments and webhook_events keep payment history; notifications and notification_attempts keep delivery history.

## Lead distribution and concurrency
Mandatory providers first; remaining places rotate by provider id after the last pick, skipping inactive or full providers. If three cannot be chosen, the enquiry stays PENDING with a reason. Each allocation is one transaction holding a single advisory lock, so allocations are serialized: quotas cannot be overrun, at the cost of throughput.

## Webhook security and duplicates
The signature is HMAC-SHA256 (hex) of the raw body, compared in constant time. event_id is a primary key, and only a PENDING payment can change, so quota resets once per payment.

## Notifications
A trigger queues one per assignment. Sending is **simulated**. Retry locks unsent rows and never touches assignments. A real email service would need idempotency keys.

## Known limitations
No rate limiting. One shared password for the dashboard and test tools. Notification sending is simulated.
