---
title: Introduction
slug: /
sidebar_position: 1
description: Ospite Facile is an Italian-first SaaS platform for short-term rental management — compliance, channel sync, guest comms, operations and revenue intelligence in one place.
---

# Welcome to Ospite Facile

**Ospite Facile** is the operating system for Italian short-term rental hosts. It
handles the parts of hosting that nobody wants to do — Alloggiati Web filings,
CIN paperwork, tassa di soggiorno math, ISTAT reports, multi-channel calendars,
guest messages at 2 AM — so you can focus on the parts that actually matter.

## Why it exists

Hosting in Italy is uniquely complicated:

- Every guest must be reported to the Questura within 24 hours via **Alloggiati Web** — a portal with no usable API.
- Every property needs a **CIN (Codice Identificativo Nazionale)** displayed on every listing.
- Every municipality sets its own **tassa di soggiorno** with its own rules, exemptions and remittance schedule.
- Regional authorities want **ISTAT C/59** statistics filed monthly.
- And on top of all that: Airbnb, Booking.com, VRBO, cleaning crews, smart locks, dynamic pricing and the commercialista.

Generic vacation rental platforms (Lodgify, Guesty, Smoobu) treat Italy as an afterthought. Ospite Facile treats Italy as the spec.

## What you get

| Capability | What it does |
|---|---|
| **Multi-channel sync** | Airbnb + Booking.com + VRBO iCal & API, unified calendar, conflict detection. |
| **Compliance engine** | Alloggiati Web XML filing, CIN tracking, tassa di soggiorno per municipality, ISTAT C/59. |
| **Guest comms** | Trigger-based templates (IT / EN / DE / FR) over email, WhatsApp, SMS, plus an AI concierge. |
| **Operations** | Cleaning tasks, inventory, maintenance, smart-lock orchestration (Nuki / Yale / TTLock). |
| **Revenue intelligence** | Dynamic pricing, RevPAR / ADR analytics, what-if scenarios, channel ROI. |
| **Public API** | Typed REST API with keys, rate limits, OpenAPI spec, and webhooks. |

## Who this is for

- **Individual hosts** with 1–10 properties who want to stop juggling spreadsheets.
- **Property managers** running 10–100 units who need compliance at scale.
- **Developers** who want a programmable, self-hostable rental management stack.
- **Accountants & PA partners** who want clean, exportable tax-ready reports.

## How to read these docs

1. **[Getting Started](./getting-started)** — clone, run and see the dashboard in five minutes.
2. **[Core Concepts](./concepts/architecture)** — the mental model: properties, bookings, lifecycle, multi-tenancy.
3. **[Guides](./guides/connect-airbnb)** — practical recipes (connect Airbnb, build your direct site, automate messaging).
4. **[Compliance](./compliance/overview)** — the Italian regulatory layer, with worked examples.
5. **[API Reference](./api/overview)** — every endpoint, with copy-pasteable `curl`.
6. **[Configuration](./configuration/environment)** — every environment variable and deployment target.

## A note on stability

Ospite Facile is in active development. The schema and APIs follow [semantic versioning](./changelog) starting at `v0.x`, and breaking changes are called out in the [changelog](./changelog).

> **Just want to try it?** Jump straight to the [Quick Start](./getting-started).
