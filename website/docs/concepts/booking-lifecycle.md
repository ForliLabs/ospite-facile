---
title: Booking Lifecycle
sidebar_position: 3
description: The finite-state machine that drives every reservation from inquiry to checkout, and the side effects fired along the way.
---

# Booking Lifecycle

Every reservation in Ospite Facile moves through an explicit state machine. Side-effects — compliance filings, guest messages, cleaning tasks — fire on transitions, not from page handlers. This is what keeps the system predictable as it grows.

## The states

```mermaid
stateDiagram-v2
  [*] --> INQUIRY
  INQUIRY --> CONFIRMED: paymentCaptured / channelConfirm
  CONFIRMED --> CHECKED_IN: arrivalConfirmed
  CHECKED_IN --> CHECKED_OUT: departureConfirmed
  CONFIRMED --> CANCELED: cancel
  CHECKED_IN --> CANCELED: cancelMidStay
  CHECKED_OUT --> [*]
  CANCELED --> [*]
```

| State | Meaning |
|---|---|
| `INQUIRY` | A potential booking awaiting confirmation or payment. |
| `CONFIRMED` | Money / channel commitment in hand. Compliance work begins. |
| `CHECKED_IN` | Guest has arrived. Smart-lock codes active. |
| `CHECKED_OUT` | Stay completed. Cleaning + review request fire. |
| `CANCELED` | Reservation voided. Refund + calendar release run. |

## Side effects per transition

```mermaid
sequenceDiagram
  participant LC as Lifecycle
  participant DB as Prisma
  participant J as Job Engine
  participant A as Alloggiati
  participant C as Comms
  participant CL as Cleaning

  LC->>DB: booking.status = CONFIRMED
  LC->>J: schedule schedina.file (T-0)
  LC->>J: schedule comms.preArrival (T - 48h)
  LC->>J: schedule comms.checkIn (T - 3h)
  LC->>J: schedule pricing.recompute (immediate)
  J->>A: file schedina
  J->>C: send pre-arrival email
  J->>CL: create task for checkout day
```

## Calling it

The lifecycle is a single API on `src/lib/booking-lifecycle.ts`. It is the **only** path that mutates booking status — handlers, schedulers and import jobs all flow through it.

```typescript
import { bookingLifecycle } from "@/lib/booking-lifecycle";

// 1. New booking arrived via Airbnb iCal sync
const booking = await bookingLifecycle.createFromChannel({
  channel: "airbnb",
  externalId: "HMABCXY12",
  propertyId: "prp_01HXYZ",
  checkIn: "2025-08-12",
  checkOut: "2025-08-18",
  guests: [{ firstName: "Anna", lastName: "Müller", country: "DE" }],
  totalPrice: 612.0,
});

// 2. Owner verifies and confirms
await bookingLifecycle.transition(booking.id, "CONFIRMED", {
  actor: "owner",
  reason: "payment_received",
});

// 3. Guest arrives — confirmed via smart lock or owner
await bookingLifecycle.transition(booking.id, "CHECKED_IN", {
  actor: "smartlock",
  reason: "first_unlock",
});

// 4. Stay ends — auto on checkout date or owner-confirmed
await bookingLifecycle.transition(booking.id, "CHECKED_OUT", {
  actor: "system",
});
```

Every transition records a `BookingEvent` row with `from`, `to`, `actor`, `reason`, and a JSON `payload` — making the timeline reproducible and audit-friendly.

## Why a state machine?

Most rental tools store status as a free-form string and check it ad-hoc. The problems show up at scale:

- Side-effects fire twice when two handlers see the same status change.
- A booking transitions from `CHECKED_OUT` back to `CONFIRMED` because a re-sync rewrote it.
- Compliance filings vanish because a refund flipped status before `schedina.file` ran.

The lifecycle enforces:

- **Allowed transitions only** — illegal moves throw, surfacing bugs early.
- **Idempotent side-effects** — re-emitting the same event is a no-op.
- **One audit log** — `BookingEvent` is the single source of truth for "what happened".

## Extending it

To add a new side effect (e.g., issue a smart-lock code at `CONFIRMED`):

1. Add a handler in `src/lib/booking-lifecycle.ts` under the matching `on<Transition>` hook.
2. Use `jobEngine.schedule()` rather than awaiting external calls inline.
3. Add a test in `__tests__/booking-lifecycle.test.ts` for the new emission.

The pattern is consistent: lifecycle decides *when*, the job engine decides *how* to retry.
