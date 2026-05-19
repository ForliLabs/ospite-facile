---
title: Automate Guest Messaging
sidebar_position: 3
description: Trigger-based templates in four languages, delivered over email, WhatsApp and SMS — with an AI concierge for the long tail.
---

# Automate Guest Messaging

Guest communication is the single biggest time sink for hosts. Ospite Facile handles it with two layers: **deterministic templates** for the predictable moments, and an **AI concierge** for everything else.

## The five touch points that matter

| Trigger | When | Channel |
|---|---|---|
| `booking.confirmed` | Immediately after CONFIRMED | Email |
| `booking.preArrival` | 48h before check-in | Email + WhatsApp |
| `booking.checkIn` | 3h before check-in | WhatsApp |
| `booking.midStay` | Morning of day 2 | WhatsApp |
| `booking.postCheckout` | 4h after CHECKED_OUT | Email |

Each is bound to a template per locale.

## Create a template

```bash
curl -X POST http://localhost:3000/api/templates \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "trigger": "booking.preArrival",
    "locale": "de",
    "channel": "EMAIL",
    "subject": "Willkommen bei {{property.name}} — Check-in Infos",
    "body": "Hallo {{guest.firstName}},\n\nin {{daysUntilCheckIn}} Tagen erwarten wir Sie. Die Adresse ist {{property.address}}. Der Türcode ist {{lock.code}} (gültig ab {{checkIn|date:HH:mm}}).\n\nBis bald,\n{{owner.firstName}}"
  }'
```

Templates use a Handlebars-style interpolation evaluated by `src/lib/communication.ts`. The available context is fully typed in the source.

## Per-language defaults

Out of the box, Ospite Facile ships translations for IT, EN, DE and FR — covering 90% of Romagna's inbound mix. The locale picker priority:

1. Locale stored on the guest record (if known).
2. Locale inferred from the guest's country via `src/lib/i18n/countryLocale.ts`.
3. Property default (`tenantSettings.defaultLocale`).
4. `en` as final fallback.

## Quiet hours

WhatsApp / SMS deliveries respect the tenant's `quietHoursStart` / `quietHoursEnd`. A message scheduled at 02:30 reschedules itself to the next allowed slot — guests don't wake up to a buzz, and you don't wake up to angry reviews.

## The AI concierge

Templates handle the moments you know about. The AI concierge handles the rest: "do you have a hairdryer?", "where's the closest supermarket?", "is parking free on Sundays?".

```typescript
import { aiConcierge } from "@/lib/ai-concierge";

// Wired automatically — but here's the contract:
const reply = await aiConcierge.respond({
  bookingId: "bkg_01H...",
  incomingMessage: "Hi, can we check in at 11am instead of 3pm?",
  channel: "whatsapp",
  locale: "en",
});

// reply.suggested → "Hi Anna, early check-in at 11am should be possible..."
// reply.confidence → 0.86
// reply.requiresHuman → false
```

Behaviour is governed by:

- The **house manual** stored on the property (free-text, indexed for retrieval).
- A **policy file** with hard rules ("never approve refunds", "never quote prices").
- A **handoff threshold** — replies below `0.7` confidence go to the owner inbox for review.

## Compliance guardrails

Guest comms touch personal data, so:

- All inbound and outbound messages are stored encrypted at rest.
- GDPR export (`/api/gdpr/export`) includes them.
- A guest can request deletion mid-stay; the next message-send call rechecks consent.

See [Compliance → GDPR](../compliance/gdpr) for the full data lifecycle.
