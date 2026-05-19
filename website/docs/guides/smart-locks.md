---
title: Smart Locks
sidebar_position: 6
description: Issue one-time codes per booking and revoke them automatically. Integrates with Nuki, Yale and TTLock.
---

# Smart Locks

Self check-in eliminates key-handover logistics and unlocks late-arrival markets. Ospite Facile orchestrates Nuki, Yale and TTLock through a single interface.

## How it works

```mermaid
sequenceDiagram
  participant LC as Lifecycle
  participant SL as smart-locks.ts
  participant Vendor as Lock API
  participant Comms

  LC->>SL: booking.confirmed
  SL->>Vendor: createCode(validFrom, validUntil)
  Vendor-->>SL: code = 4827
  SL->>Comms: schedule "check-in" message with {{lock.code}}
  LC->>SL: booking.checkedOut
  SL->>Vendor: revokeCode
```

Codes are valid only for the booking window plus a configurable grace period.

## Connect a lock

```bash
curl -X POST http://localhost:3000/api/smart-locks \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "propertyId": "prp_01HXYZ",
    "vendor": "nuki",
    "credentials": {
      "apiToken": "nuki_xxxxxxxxxxxxx",
      "smartlockId": 12345678
    },
    "graceMinutesBefore": 60,
    "graceMinutesAfter": 120
  }'
```

The credentials are encrypted with `ENCRYPTION_KEY` before persistence.

## Supported vendors

| Vendor | Models | Notes |
|---|---|---|
| **Nuki** | Smart Lock 3.0, 4 Pro | Most popular in Italy; Web API |
| **Yale** | Linus, Doormaster Pro | Via Yale Access cloud API |
| **TTLock** | Keypad locks | Bluetooth + cloud bridge |

Adding a new vendor requires a single adapter in `src/lib/smart-locks/`. See `src/lib/smart-locks.ts` for the interface contract.

## Failure handling

What happens when the lock API is down at check-in time? The integration bus retries with exponential backoff up to a configurable limit, then:

1. Fires a `CRITICAL` notification to the owner.
2. Generates a fallback message to the guest with the owner's phone number.
3. Marks the booking with an `OPS_ALERT` flag so the dashboard surfaces it.

Self check-in should not be a single point of failure for the guest's arrival.
