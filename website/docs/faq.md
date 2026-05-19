---
title: FAQ
sidebar_position: 92
description: Answers to common questions about Ospite Facile.
---

# FAQ

## Product

### Who is Ospite Facile for?

Italian short-term rental hosts and small property managers (1–50 units). Developers and agencies can also use it as a programmable rental management backend.

### Is it specific to Romagna?

The product is **born in Romagna** but works everywhere in Italy. Municipality-specific rules (tassa di soggiorno, max nights) ship for major Romagna comuni out of the box; adding new ones is a one-file change in `src/lib/data/municipalities.ts`.

### Can I use it outside Italy?

Yes for the non-compliance features (multi-channel sync, direct site, dynamic pricing, smart locks, AI concierge). The Italian compliance layer doesn't apply abroad — Spain / Portugal / Greece adapters are on the [roadmap](./roadmap).

### Is there a free trial?

The hosted plan offers a 30-day free trial — no credit card required. Self-hosting is free forever (license terms aside).

## Pricing

### Why €19 / €39 / €79?

These are the price points individual Italian hosts told us work. The cost of getting Alloggiati right *once* exceeds a year of Ospite Facile at any tier — that's the value framing.

### What if I have one property?

The Starter plan at €19/mo covers up to 2 properties.

### What about agencies?

The Agency plan bills €5 / property / month with custom features (white-label, advanced API quotas). Contact **hello@ospitefacile.it**.

## Technical

### Can I self-host?

Yes. The codebase is public and ships with a Dockerfile, Compose file, and Vercel config. See [Deployment](./configuration/deployment).

### What runtime does it need?

Node.js 20+ for the application, SQLite (or libSQL) for the database. That's it.

### Is the database really SQLite?

Yes, via libSQL / Turso in production. SQLite handles tens of thousands of bookings per tenant comfortably, and Turso adds replication and point-in-time recovery without changing the API.

### Will you support Postgres?

Possibly. Prisma makes the porting straightforward, but SQLite has been a deliberate optimization for ops simplicity. Track [issue #42](https://github.com/ForliLabs/ospite-facile/issues/42) for status.

### How is data isolated between tenants?

A wrapper around the Prisma client filters every query by `tenantId`. Cross-tenant reads are impossible at the data-access layer. See [Multi-Tenancy](./concepts/multi-tenancy).

## Compliance

### Are you affiliated with Polizia di Stato / ISTAT / a municipality?

No. Ospite Facile is an independent product that automates obligations imposed by those authorities. The host (you) remains the legal filer.

### What if Alloggiati Web is down?

Filings queue automatically and retry. If the portal is down for more than 24 hours, you stay legally compliant — late filings due to portal outages are routinely accepted.

### Who is liable if a filing is wrong?

You are, as the legal accommodation provider. The platform's job is to make the right filing *easy* — including a full audit trail of what was submitted and when. The DPA terms of the hosted plan cover platform-level failures.

### What about VAT / IVA?

Ospite Facile produces clean exports for your commercialista (CSV/PDF) but does not file VAT returns directly. We export in formats compatible with the major Italian accounting tools.

## Privacy &amp; security

### Where is data stored?

Hosted: Vercel `fra1` (Frankfurt) + Turso EU + Cloudflare R2 EU. Self-hosted: wherever you put it.

### Are passports encrypted?

Yes. Document numbers are encrypted at the application layer with `ENCRYPTION_KEY`. Document images are stored in R2 with server-side encryption and accessed via signed URLs.

### How long is guest data kept?

Identification data and document scans: **90 days post-checkout**. Booking and tax records: **10 years** (Italian tax law). Retention windows are configurable per tenant.

### Can I get my data out?

Yes — full export via `/api/gdpr/export`, plus per-domain endpoints for bookings, transactions and tax ledgers. No vendor lock-in.

## Roadmap

### When will Airbnb API sync ship?

We're in the application queue. iCal sync covers 99% of use cases today; full API is targeted for late 2025.

### What's coming next?

See the live [roadmap](./roadmap).

### Can I sponsor a feature?

Yes — write to **hello@ospitefacile.it**.
