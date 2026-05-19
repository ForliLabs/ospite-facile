---
title: Data Model
sidebar_position: 2
description: The 63-model Prisma schema that powers Ospite Facile, grouped by domain.
---

# Data Model

The Ospite Facile schema is intentionally rich: 63 models across nine domains. Every workflow — booking, comms, cleaning, compliance — maps to first-class tables, which is what lets the platform reason about deadlines, send the right reminder, and produce defensible audit trails.

## Domain map

```mermaid
graph LR
  subgraph Identity
    User --- Tenant
    Tenant --- ApiKey
    Tenant --- Webhook
  end
  subgraph Property
    Tenant --- Property
    Property --- Listing
    Property --- Room
    Property --- HouseManual
  end
  subgraph Reservation
    Property --- Booking
    Booking --- Guest
    Booking --- BookingEvent
    Booking --- Payment
  end
  subgraph Compliance
    Booking --- Schedina
    Property --- CinRecord
    Booking --- TouristTaxLedger
    Tenant --- IstatReport
  end
  subgraph Operations
    Booking --- CleaningTask
    Property --- InventoryItem
    Property --- MaintenanceTicket
    Property --- SmartLock
  end
  subgraph Commerce
    Tenant --- Subscription
    Subscription --- Invoice
  end
```

## Core models

### `Tenant`

The root of multi-tenancy. Every other record carries a `tenantId` and queries are filtered by it server-side. Tenants represent a host account, an agency, or a co-host workspace.

```prisma
model Tenant {
  id           String   @id @default(cuid())
  name         String
  planTier     PlanTier @default(STARTER)
  stripeCustId String?  @unique
  createdAt    DateTime @default(now())
  properties   Property[]
  users        User[]
  apiKeys      ApiKey[]
}
```

### `Property` and `Listing`

A `Property` is a physical unit (one CIN, one municipality, one set of safety obligations). A `Listing` is its representation on a channel — a Property can have many Listings (Airbnb + Booking.com + your own direct site).

```prisma
model Property {
  id             String   @id @default(cuid())
  tenantId       String
  name           String
  municipality   String     // drives tax rules
  cin            String?    // Codice Identificativo Nazionale
  maxOccupancy   Int
  listings       Listing[]
  bookings       Booking[]
  safetyChecklist Json
}

model Listing {
  id          String @id @default(cuid())
  propertyId  String
  channel     Channel  // AIRBNB | BOOKING | VRBO | DIRECT
  externalId  String
  icalUrl     String?
  publishedAt DateTime?
}
```

### `Booking`

The center of gravity of the system. Every workflow either starts from a booking or ends at one.

```prisma
model Booking {
  id          String        @id @default(cuid())
  tenantId    String
  propertyId  String
  channel     Channel
  externalId  String?
  status      BookingStatus // INQUIRY | CONFIRMED | CHECKED_IN | CHECKED_OUT | CANCELED
  checkIn     DateTime
  checkOut    DateTime
  totalPrice  Decimal
  currency    String        @default("EUR")
  guests      Guest[]
  events      BookingEvent[]
  schedina    Schedina?
  taxLedger   TouristTaxLedger?
  cleanings   CleaningTask[]
}
```

### `Guest` and `Schedina`

Guests carry the data needed for Italian police filing. A `Schedina` is the XML record submitted to Alloggiati Web — one per guest per stay.

```prisma
model Guest {
  id           String @id @default(cuid())
  bookingId    String
  firstName    String
  lastName     String
  birthDate    DateTime
  country      String   // ISO-3166 alpha-2
  documentType DocumentType
  documentId   String   // encrypted at rest
  isHead       Boolean  @default(false)
}

model Schedina {
  id          String   @id @default(cuid())
  bookingId   String   @unique
  xmlPayload  String
  filedAt     DateTime?
  receiptId   String?
  status      SchedinaStatus // PENDING | FILED | REJECTED
}
```

## Conventions

- **All IDs are CUIDs.** Stable, URL-safe, sortable enough for cursors.
- **All timestamps are UTC.** Display layers localize.
- **Money is `Decimal`, not `Float`.** No `0.1 + 0.2 = 0.30000000000000004` bugs.
- **PII (`documentId`, `phone`) is encrypted at rest** via `ENCRYPTION_KEY`.
- **Soft delete on user-facing records.** `deletedAt` allows GDPR-safe restoration during the grace period.

## Where the models live

Every model is defined in [`prisma/schema.prisma`](https://github.com/ForliLabs/ospite-facile/blob/main/prisma/schema.prisma). Generated TypeScript types are imported as:

```typescript
import { Booking, Property, Schedina } from "@prisma/client";
```

Need a query helper that's reused across the app? Put it in `src/lib/data-service.ts` rather than scattering raw Prisma calls in route handlers.
