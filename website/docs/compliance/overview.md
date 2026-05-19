---
title: Compliance Overview
sidebar_position: 1
description: The Italian short-term rental regulatory landscape and how Ospite Facile handles each obligation.
---

# Compliance Overview

Italian short-term rental compliance is famously fragmented: a national law, regional adjustments, and per-municipality tax rules. Ospite Facile maps every obligation to a concrete workflow.

## The obligation matrix

| Obligation | Who imposes it | Deadline | Ospite Facile handles |
|---|---|---|---|
| **Alloggiati Web** | Polizia di Stato (national) | Within 24h of check-in | [✅ Auto-filing](./alloggiati-web) |
| **CIN** | National law (Decree 145/2023) | Before publishing any listing | [✅ Tracking + display](./cin) |
| **Tassa di soggiorno** | Municipality | Quarterly (varies) | [✅ Per-comune rules](./tourist-tax) |
| **ISTAT C/59** | Region (via ISTAT) | Monthly, by day 5 | [✅ Auto-reporting](./istat) |
| **Cedolare secca / IRPEF** | Agenzia delle Entrate | Annual tax return | ✅ Export for commercialista |
| **GDPR** | EU | Continuous | [✅ Export, delete, retention](./gdpr) |
| **Safety equipment** | Regional law | Continuous | ✅ Checklist + reminders |
| **Max rental days/year** | Municipality | Continuous | ✅ Counter + alerts |

## The compliance engine

A single module — `src/lib/compliance-engine.ts` — owns the cross-cutting logic. Every other surface (dashboard widget, API endpoint, scheduled job) consumes it.

```typescript
import { complianceEngine } from "@/lib/compliance-engine";

// Returns the full compliance posture for a booking.
const posture = await complianceEngine.evaluateBooking("bkg_01HXYZ");

// posture = {
//   schedinaFiled: true,
//   schedinaDueAt: "2025-08-13T14:00:00Z",
//   touristTaxComputed: 15.0,
//   istatIncluded: false,        // not yet aggregated
//   safetyChecklistComplete: true,
//   maxDaysRemaining: 273,
//   blockers: [],
//   warnings: ["istat_pending"]
// }
```

The dashboard surfaces `blockers` in red and `warnings` in amber on every booking view, so nothing slips through.

## Per-municipality rules

Italian municipalities differ wildly on tassa di soggiorno: rates per night, exemptions for minors / business travelers / disabilities, max nights per stay, even seasonal toggles. Ospite Facile ships rules for the major Romagna comuni out of the box:

```mermaid
graph LR
  M[Municipality table]
  M --> Forli[Forlì · €2.50 · cap 7 nights]
  M --> Cesena[Cesena · €1.50–€2.50 by category]
  M --> Bertinoro[Bertinoro · €1.00 off-season · €2.00 peak]
  M --> Rimini[Rimini · €1.00–€5.00 by star rating]
  M --> Cervia[Cervia · €0.50–€2.50]
```

Add a custom comune in `src/lib/data/municipalities.ts` or via the API.

## When laws change

Italian regulation moves. The 2024 CIN law and the 2025 Emilia-Romagna regional law are recent reminders. Ospite Facile's strategy:

1. **Decouple law from code.** Rules live in `src/lib/data/` JSON; updates rarely touch logic.
2. **Versioned compliance schemas.** Each `Schedina` / `IstatReport` records the rule version it was built against — so historical reports stay reproducible.
3. **Changelog discipline.** Every regulatory update lands with a `compliance:` prefix in the [changelog](../changelog).

Start with the workflow that scares you most:

- Drowning in Alloggiati Web forms → [Alloggiati Web](./alloggiati-web).
- Confused about CIN → [CIN](./cin).
- Filing tassa di soggiorno by hand → [Tourist Tax](./tourist-tax).
- Forgot ISTAT last month → [ISTAT](./istat).
