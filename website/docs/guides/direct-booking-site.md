---
title: Build a Direct Booking Site
sidebar_position: 2
description: Spin up a branded, commission-free booking page for every property in minutes.
---

# Build a Direct Booking Site

Channel commissions eat 15–20% of every booking. A direct booking site recovers that margin — and Ospite Facile generates one per property automatically.

## What you get

- A public page at `/book/[slug]` with photos, calendar, pricing and a checkout.
- Stripe-powered card payments — funds land in your bank, not a third party's.
- Automatic CIN display (mandatory by Italian law on any rental advertisement).
- Multi-language storefront (IT / EN / DE / FR), driven by the `messages/` translations.
- An OG-tag-friendly page so links shared on WhatsApp / Instagram look professional.

## Enable the site

In **Properties → [Your property] → Direct Booking**, toggle **Publish** and pick a slug.

Or via the API:

```bash
curl -X POST http://localhost:3000/api/properties/prp_01HXYZ/direct-site \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "slug": "casa-anna-bertinoro",
    "languages": ["it", "en", "de"],
    "currency": "EUR",
    "minimumStayNights": 2,
    "depositPercent": 30
  }'
```

The site is live at `https://your-domain.tld/book/casa-anna-bertinoro`.

## Custom domain

Most hosts want their own URL (`book.villarosa.it`). Two options:

1. **Vercel custom domain** — point a `CNAME` to `cname.vercel-dns.com` and Vercel terminates TLS.
2. **Reverse proxy** — front the site with Caddy / Nginx and proxy `/book/*` to your Ospite Facile origin.

Either way, set `NEXT_PUBLIC_DIRECT_SITE_HOST` in `.env` so canonical links resolve correctly.

## Payments

Direct bookings use Stripe Checkout. The flow:

```mermaid
sequenceDiagram
  participant G as Guest
  participant S as /book/[slug]
  participant API as /api/checkout
  participant ST as Stripe
  participant LC as booking-lifecycle

  G->>S: pick dates + submit form
  S->>API: POST /api/checkout
  API->>ST: create Checkout Session
  ST-->>G: redirect to Stripe
  G->>ST: pay deposit
  ST->>API: webhook checkout.session.completed
  API->>LC: createBooking(status=CONFIRMED)
  LC-->>G: confirmation email
```

The remaining balance can be auto-charged 7 days before arrival, or invoiced manually. Configure under **Settings → Payments**.

## SEO &amp; trust signals

Each direct site page is server-rendered with:

- Structured data (`schema.org/LodgingBusiness`) for rich Google results.
- Open Graph + Twitter tags using the property's hero photo.
- Reviews aggregated from the linked Airbnb / Booking listings via `src/lib/review-manager.ts`.
- The CIN code in the footer (mandatory under the 2024 Italian law).

## Promo codes

```bash
curl -X POST http://localhost:3000/api/promo-codes \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "code": "SUMMER10",
    "percentOff": 10,
    "validFrom": "2025-06-01",
    "validUntil": "2025-09-30",
    "minStayNights": 3
  }'
```

Codes are applied at checkout and recorded on the booking for revenue reporting.
