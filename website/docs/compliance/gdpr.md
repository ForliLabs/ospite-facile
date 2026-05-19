---
title: GDPR
sidebar_position: 6
description: How Ospite Facile protects, exports and deletes personal data — and what your obligations as a controller look like.
---

# GDPR

Ospite Facile collects sensitive personal data — passports, contact details, payment metadata — and is built to keep you on the right side of the GDPR.

## Roles

In GDPR terms:

- **You (the host or agency)** are the **data controller**.
- **ForliLabs / your self-hosted Ospite Facile instance** is the **data processor**.

When you sign up for the hosted plan you'll receive a Data Processing Agreement (DPA) by default. When self-hosting, you control the full stack and become both controller and processor.

## What's stored

| Category | Examples | Encryption | Retention |
|---|---|---|---|
| Identity | Name, email, phone | At-rest (DB-level) | Account lifetime |
| Identification | Document type, document number | App-level (`ENCRYPTION_KEY`) | 90 days post-checkout |
| Document images | Passport scans | R2 at-rest + signed URLs | 90 days post-checkout |
| Messaging | Email / WhatsApp / SMS bodies | App-level | 24 months |
| Booking + tax data | Dates, prices, taxes | DB-level | 10 years (Italian tax law) |
| Audit logs | `BookingEvent`, admin actions | DB-level | 24 months |

Retention windows are configurable per tenant in `src/lib/data/retention.ts`.

## Export

A guest (or their legal representative) can request a full export:

```bash
curl -X POST http://localhost:3000/api/gdpr/export \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "subjectEmail": "anna.mueller@example.com" }'
```

The response is a job id. When ready, the host downloads a ZIP containing every record where that guest appears — bookings, messages, documents — in JSON plus a human-readable PDF.

## Deletion (right to be forgotten)

```bash
curl -X POST http://localhost:3000/api/gdpr/delete \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "subjectEmail": "anna.mueller@example.com", "reason": "subject_request" }'
```

Deletion is **two-stage**:

1. **Pseudonymize** — names, contacts and documents are replaced with `__redacted__` immediately.
2. **Hard delete** — after a 30-day legal grace period the rows are removed.

Booking, tax and accounting records remain (Italian tax law requires 10-year retention) but stripped of identifiers — they show "Guest #3F2A" instead of a name.

## Consent

Direct-site checkout collects two consents separately:

- **Mandatory**: TOS + privacy policy + tax / compliance processing.
- **Optional**: Marketing follow-ups (post-stay newsletter, return offers).

The optional toggle is **off by default**, as required by the GDPR.

## Subprocessor list

The hosted Ospite Facile uses the following subprocessors. Self-hosters can opt out of any by removing the relevant `.env` keys.

| Subprocessor | Purpose | Region |
|---|---|---|
| Vercel | Edge hosting | EU (fra1) |
| Turso (libSQL) | Database | EU |
| Stripe | Payments | EU |
| Resend | Transactional email | EU |
| Twilio | SMS / WhatsApp | EU routing |
| Cloudflare R2 | Document storage | EU |
| OpenAI / Anthropic | AI concierge | US — disabled by default |
| Sentry / Axiom | Error tracking, logs | EU |

When self-hosting, the platform never sends data anywhere you haven't explicitly configured.
