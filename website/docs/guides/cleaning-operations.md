---
title: Cleaning & Operations
sidebar_position: 5
description: Coordinate cleanings, inventory and maintenance without WhatsApp chaos.
---

# Cleaning &amp; Operations

The operations layer turns the booking calendar into a coordinated schedule for the people who keep your property running.

## Cleaning tasks

A `CleaningTask` is auto-created when a booking enters `CONFIRMED`, dated for the morning of checkout day. It carries:

- The property, the booking, and the assigned cleaner.
- A checklist (configurable per property type).
- A status: `PENDING` → `IN_PROGRESS` → `COMPLETED` (photo-verified) → `INSPECTED`.

### Assign cleaners

```bash
curl -X POST http://localhost:3000/api/cleaning/assign \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "taskId": "clt_01HXYZ",
    "cleanerId": "usr_01HXYZ"
  }'
```

The cleaner receives a WhatsApp notification with a deep link to the cleaner portal at `/cleaner` — a mobile-first surface that shows only their assigned tasks, with offline support for spotty 4G in rural properties.

### Photo verification

When a cleaner marks a task `COMPLETED` they can upload photos. The OCR pipeline (`src/lib/ocr-pipeline.ts`) extracts visible inventory counts (towels, soap, capsules) so the owner gets a one-line summary instead of scrolling through a gallery.

## Inventory

Each property tracks consumables and durables. Low stock alerts fire when a count drops below the configured threshold.

```bash
curl -X PATCH http://localhost:3000/api/inventory/inv_01HXYZ \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "currentStock": 4, "thresholdLow": 6 }'
```

The next cleaning task auto-includes a "restock toilet paper" line item.

## Maintenance

Guests can report issues from the in-stay portal; cleaners and owners can log them from their apps. Each ticket has a priority (`LOW` / `MEDIUM` / `HIGH` / `URGENT`) and routes to a tradesperson via the integrations configured under **Settings → Maintenance Vendors**.

```mermaid
graph LR
  Guest -- portal --> Ticket
  Cleaner -- mobile --> Ticket
  Owner -- dashboard --> Ticket
  Ticket -- HIGH/URGENT --> Notify[Notify vendor + owner]
  Ticket -- LOW/MEDIUM --> Queue[Queue for next visit]
```

Tickets that touch safety equipment (smoke detector, CO sensor, fire extinguisher) are flagged and counted toward the property's safety compliance status — see [Compliance → Overview](../compliance/overview).
