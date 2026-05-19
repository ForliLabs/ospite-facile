---
title: Multi-Tenancy
sidebar_position: 4
description: How Ospite Facile isolates data, billing and operations between hosts, agencies and co-hosts.
---

# Multi-Tenancy

Ospite Facile is multi-tenant from the schema up. A single deployment safely serves thousands of independent hosts and agencies.

## The model

```mermaid
graph TD
  Tenant -->|owns| Properties
  Tenant -->|has| Users
  Tenant -->|has| ApiKeys
  Tenant -->|has| Subscription
  User -->|role| Membership
  Membership -->|in| Tenant
```

| Concept | Description |
|---|---|
| `Tenant` | The billing & ownership boundary. One Stripe customer, one plan. |
| `User` | A person. Can belong to multiple tenants via `Membership`. |
| `Membership` | The join row carrying the user's `role` (owner, manager, cleaner, accountant). |
| `Property` | Always belongs to exactly one tenant. |

## Roles

| Role | Capabilities |
|---|---|
| `OWNER` | Full access including billing and deletion. |
| `MANAGER` | All operational features; no billing. |
| `ACCOUNTANT` | Read-only + export tax reports. |
| `CLEANER` | Access to assigned cleaning tasks only. |
| `GUEST` | Token-scoped portal access for their specific booking. |

Roles are checked centrally in `src/lib/auth.ts`. Every API route handler calls `requireRole(req, ["OWNER", "MANAGER"])` as its first line.

## Data isolation

Every queryable model carries a `tenantId`. The Prisma client is wrapped at `src/lib/prisma.ts` so that authenticated requests always run within a tenant scope:

```typescript
import { prismaFor } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await requireSession(req);
  const prisma = prismaFor(session.tenantId);

  // Every query is automatically filtered by tenantId.
  const bookings = await prisma.booking.findMany({ where: { status: "CONFIRMED" } });
  return Response.json(bookings);
}
```

Cross-tenant reads are impossible through this wrapper. Administrative tasks that need to span tenants use a separately exported `prismaAdmin` client, which is only available in CLI scripts and explicitly gated jobs.

## Co-host workspaces

A growing pattern in Italian hosting is **co-hosting**: an owner of one apartment partners with a local manager who handles a portfolio. Ospite Facile supports this without forcing the owner to give up data ownership:

1. The owner creates their tenant and adds their property.
2. They invite the co-host's email as a `MANAGER` membership.
3. Billing stays on the owner's account; the co-host sees the property inside their existing dashboard.

The co-host marketplace (`src/lib/cohost-marketplace.ts`) facilitates discovery between hosts and managers.

## Per-tenant configuration

Tenants can override defaults without code changes:

```typescript
await prisma.tenantSettings.update({
  where: { tenantId },
  data: {
    defaultLocale: "de",          // most guests are German
    quietHoursStart: "21:00",     // no SMS after 9 PM
    quietHoursEnd:   "08:00",
    timezone:        "Europe/Rome",
    currency:        "EUR",
    invoiceFooter:   "Grazie per averci scelto!",
  },
});
```

See [Configuration → Environment](../configuration/environment) for the global defaults these inherit from.
