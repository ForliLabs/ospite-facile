---
title: Architecture
sidebar_position: 1
description: How Ospite Facile is structured — the App Router frontend, the lib/ domain layer, Prisma persistence, and integration bus.
---

# Architecture

Ospite Facile is a **Next.js 16 App Router** application with a domain-driven library layer and a Prisma ORM on top of SQLite (libSQL / Turso in production). The architecture is built around three principles:

1. **Compliance is a first-class domain.** Filing the schedina, computing tax, and reporting to ISTAT are core models, not afterthoughts.
2. **Integrations are pluggable.** Channels, comms, AI, OCR, smart locks — each lives behind an adapter so they can be swapped or stubbed.
3. **State changes flow through a lifecycle.** Bookings move through explicit states; side-effects fire from one place.

## System diagram

```mermaid
graph TB
  subgraph Clients
    OWNER[Owner Dashboard]
    GUEST[Guest Portal]
    CLEAN[Cleaner App]
    BOOK[Direct Booking Site]
  end

  subgraph App["Next.js 16 App Router"]
    PAGES[Server / Client Components]
    API[/api routes/]
  end

  subgraph Domain["src/lib — Domain Layer"]
    LC[booking-lifecycle.ts]
    PRICE[pricing-engine.ts]
    TAX[tax-calculator.ts]
    COMP[compliance-engine.ts]
    ALLOG[alloggiati.ts]
    ISTAT[istat-reporting.ts]
    COMMS[communication.ts]
    AI[ai-concierge.ts]
    JOBS[job-engine.ts]
    BUS[integration-bus.ts]
    GW[api-gateway.ts]
  end

  subgraph Data
    PRISMA[Prisma Client]
    DB[(SQLite / Turso libSQL)]
    REDIS[(Upstash Redis)]
    R2[(Cloudflare R2)]
  end

  subgraph External
    AIRBNB[Airbnb iCal]
    BOOKING[Booking.com]
    STRIPE[Stripe]
    RESEND[Resend Email]
    TWILIO[Twilio SMS / WhatsApp]
    QUEST[Questura · Alloggiati Web]
    ISTATGOV[ISTAT Regional API]
    LOCKS[Smart Locks]
  end

  OWNER --> PAGES
  GUEST --> PAGES
  CLEAN --> PAGES
  BOOK --> PAGES
  PAGES --> API
  API --> Domain
  Domain --> PRISMA
  PRISMA --> DB
  Domain --> REDIS
  Domain --> R2
  BUS --> AIRBNB
  BUS --> BOOKING
  BUS --> STRIPE
  COMMS --> RESEND
  COMMS --> TWILIO
  ALLOG --> QUEST
  ISTAT --> ISTATGOV
  Domain --> LOCKS
```

## The three layers

### 1. Presentation — `src/app/`

Next.js App Router pages and route handlers. Server Components fetch via the domain layer; Client Components handle interactivity. Each surface has its own folder:

- `app/dashboard/*` — owner / manager surface (30+ pages)
- `app/portal/[token]/*` — guest self-service
- `app/book/[slug]/*` — direct booking site (one per property)
- `app/cleaner/*` — cleaner mobile-friendly task list
- `app/api/*` — 50+ route handlers grouped by domain

Pages never talk to Prisma directly. They call functions from `src/lib`.

### 2. Domain — `src/lib/`

The library layer is where all business logic lives. Every file is a focused module:

| Module | Responsibility |
|---|---|
| `booking-lifecycle.ts` | Finite-state machine for reservation status |
| `pricing-engine.ts` | Apply pricing rules to compute nightly rates |
| `tax-calculator.ts` | Per-municipality tassa di soggiorno |
| `compliance-engine.ts` | Orchestrates Alloggiati / ISTAT / CIN obligations |
| `alloggiati.ts` | XML schedina generation + Questura submission |
| `istat-reporting.ts` | ISTAT C/59 monthly aggregation |
| `communication.ts` | Template rendering + multi-channel delivery |
| `ai-concierge.ts` | LLM-powered guest assistant |
| `job-engine.ts` | Background scheduler (cron + queue) |
| `integration-bus.ts` | Retry / dead-letter / circuit breaker for external calls |
| `api-gateway.ts` | API keys, rate limiting, webhook signatures |
| `security.ts` | CSRF, encryption, password hashing, session tokens |

### 3. Persistence — `prisma/schema.prisma`

A single Prisma schema with **63 models** captures the domain. Highlights:

- `User`, `Tenant`, `Property`, `Listing`
- `Booking`, `BookingEvent`, `Guest`, `Schedina`
- `Message`, `MessageTemplate`, `Notification`
- `CleaningTask`, `InventoryItem`, `MaintenanceTicket`
- `PricingRule`, `PriceOverride`, `RateSnapshot`
- `Invoice`, `Subscription`, `StripeEvent`
- `ApiKey`, `Webhook`, `WebhookDelivery`
- `IstatReport`, `TouristTaxLedger`, `CinRecord`

See [Core Concepts → Data Model](./data-model).

## Request flow

A typical "create a booking" request:

```mermaid
sequenceDiagram
  participant C as Client
  participant API as /api/bookings
  participant LC as booking-lifecycle
  participant DB as Prisma
  participant BUS as integration-bus
  participant Q as Job queue

  C->>API: POST /api/bookings
  API->>LC: createBooking(input)
  LC->>DB: prisma.booking.create(...)
  LC->>BUS: emit("booking.confirmed", booking)
  BUS->>Q: schedule compliance.filing
  BUS->>Q: schedule comms.checkInEmail
  BUS->>Q: schedule cleaning.taskCreate
  LC-->>API: { booking, events }
  API-->>C: 201 Created
```

Side-effects never block the response. The job engine picks them up and runs them with retries, dead-letter handling, and observability built in.

## Where to look next

- [Data Model](./data-model) — the 63 models and how they relate.
- [Booking Lifecycle](./booking-lifecycle) — the state machine in detail.
- [Multi-Tenancy](./multi-tenancy) — how Ospite Facile isolates hosts and agencies.
