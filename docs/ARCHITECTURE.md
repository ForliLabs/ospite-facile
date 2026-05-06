# 🏗 Architecture Overview

Ospite Facile is a **Next.js 16 App Router** application with a domain-driven library layer, Prisma ORM on SQLite/Turso, and Stripe-based subscription billing. The architecture is designed for Italian short-term rental compliance, multi-channel sync, and operational automation.

---

## High-Level System Architecture

```mermaid
graph TB
    subgraph Client["Browser / Mobile"]
        LP[Landing Page]
        DASH[Dashboard SPA]
        GP[Guest Portal]
        BP[Direct Booking Page]
        CP[Cleaner Portal]
    end

    subgraph NextJS["Next.js 16 App Router"]
        subgraph Pages["Server Components"]
            LP_PAGE["/"]
            AUTH_PAGE["/auth/*"]
            DASH_PAGE["/dashboard/*"]
            ONBOARD["/onboarding"]
            PORTAL["/portal/[token]"]
            BOOK["/book/[slug]"]
            CLEANER["/cleaner"]
        end

        subgraph API["API Route Handlers"]
            AUTH_API["/api/auth/*"]
            BILLING_API["/api/billing/*"]
            BOOKING_API["/api/bookings"]
            COMP_API["/api/compliance/*"]
            DASH_API["/api/dashboard/*"]
            GDPR_API["/api/gdpr/*"]
            PUB_API["/api/v1/*"]
            OTHER_API["... 40+ more routes"]
        end
    end

    subgraph Lib["Business Logic Layer (src/lib/)"]
        AUTH[auth.ts]
        SEC[security.ts]
        ICAL[ical.ts]
        PRICE[pricing-engine.ts]
        TAX[tax-calculator.ts]
        COMM[communication.ts]
        ALLOG[alloggiati.ts]
        ISTAT[istat-reporting.ts]
        COMPLY[compliance-engine.ts]
        BILLING[stripe-billing.ts]
        AI[ai-concierge.ts]
        LIFECYCLE[booking-lifecycle.ts]
        JOBS[job-engine.ts]
        LOCKS[smart-locks.ts]
        GATEWAY[api-gateway.ts]
        BUS[integration-bus.ts]
        OBS[observability.ts]
        MON[monitoring.ts]
        GDPR_LIB[gdpr.ts]
        I18N[i18n/]
    end

    subgraph Data["Data Layer"]
        PRISMA[Prisma Client]
        SQLITE[(SQLite / Turso)]
        INMEM[InMemoryStore\n- Legacy demo data]
    end

    subgraph External["External Services"]
        STRIPE[Stripe]
        RESEND[Resend Email]
        TWILIO[Twilio SMS]
        OPENAI[OpenAI / Anthropic]
        GVISION[Google Vision OCR]
        R2[Cloudflare R2]
        REDIS[Upstash Redis]
        SENTRY[Sentry]
        AXIOM[Axiom]
        SLACK[Slack]
        QUEST[Questura\nAlloggiati Web]
        ISTAT_GOV[ISTAT\nRegion API]
        NUKI[Smart Locks\nNuki/Yale/TTLock]
    end

    Client --> NextJS
    Pages --> Lib
    API --> Lib
    Lib --> PRISMA
    PRISMA --> SQLITE
    Lib --> INMEM

    BILLING --> STRIPE
    COMM --> RESEND
    COMM --> TWILIO
    AI --> OPENAI
    ALLOG --> QUEST
    ISTAT --> ISTAT_GOV
    LOCKS --> NUKI
    OBS --> SENTRY
    OBS --> AXIOM
    MON --> SLACK
    BUS --> External
```

---

## Data Flow: Booking Lifecycle

The booking lifecycle is an **event-driven finite state machine** that orchestrates all cross-feature actions from reservation through archival.

```mermaid
stateDiagram-v2
    [*] --> created: New booking
    created --> documents_pending: Send confirmation
    documents_pending --> documents_received: Guest uploads docs
    documents_received --> alloggiati_filed: Submit to Questura
    alloggiati_filed --> tax_calculated: Calculate tourist tax
    tax_calculated --> cleaning_scheduled: Schedule cleaning
    cleaning_scheduled --> checked_in: Check-in day
    checked_in --> mid_stay: Mid-stay message
    mid_stay --> checked_out: Checkout day
    checked_out --> cleaning_complete: Cleaning done
    cleaning_complete --> review_requested: Request review
    review_requested --> archived: Archive
    archived --> [*]
```

Each transition triggers a **feature action** (e.g., `alloggiati.submit()`, `tax.calculate()`, `cleaning.schedule()`). Transitions can run in `auto` or `suggest` mode.

---

## Data Layer Architecture

```mermaid
graph LR
    subgraph Runtime["Runtime Decision"]
        ENV{TURSO_DATABASE_URL\nset?}
    end

    subgraph Dev["Development"]
        BS[better-sqlite3\nAdapter]
        LOCAL[(dev.db\nLocal SQLite)]
    end

    subgraph Prod["Production"]
        LS[libSQL\nAdapter]
        TURSO[(Turso\nManaged SQLite)]
    end

    PRISMA_CLIENT[PrismaClient] --> ENV
    ENV -->|No| BS --> LOCAL
    ENV -->|Yes| LS --> TURSO

    style TURSO fill:#4f46e5,color:#fff
    style LOCAL fill:#16a34a,color:#fff
```

**Key design decisions:**
- **Single Prisma client** with adapter switching at runtime (`src/lib/prisma.ts`)
- **Global singleton** pattern prevents connection leaks in dev (hot reload)
- **Async initialization** for Turso (dynamic import of `@prisma/adapter-libsql`)
- **63 models** spanning 12 domain areas

---

## Domain Model Overview

```mermaid
erDiagram
    User ||--o{ Property : owns
    User ||--o{ Session : has
    User ||--o{ Subscription : subscribes
    User ||--o| CleanerProfile : "may be"

    Property ||--o{ Booking : receives
    Property ||--o| Compliance : tracks
    Property ||--o{ ICalFeed : syncs
    Property ||--o{ PricingRule : configures
    Property ||--o{ CleanerAssignment : assigns
    Property ||--o| BookingSite : "direct booking"
    Property ||--o{ CalendarBlock : blocks
    Property ||--o{ MaintenanceTicket : maintains

    Booking ||--o| AlloggiatiFilng : files
    Booking ||--o| TassaDiSoggiorno : taxes
    Booking ||--o{ CommunicationLog : messages
    Booking ||--o{ GuestDocument : collects
    Booking ||--o| BookingLifecycle : orchestrates

    BookingLifecycle ||--o{ BookingLifecycleEvent : transitions

    Subscription ||--o{ Invoice : generates

    ICalFeed ||--o{ ICalEvent : imports

    CleanerProfile ||--o{ CleaningTask : performs

    ConciergeConversation ||--o{ ConciergeMessage : contains

    Job ||--o{ JobExecution : executes

    WebhookSubscription ||--o{ WebhookDelivery : delivers

    AccessCode ||--o{ LockEvent : logs
```

---

## API Gateway & Integration Architecture

```mermaid
graph TB
    subgraph PublicAPI["Public API (v1)"]
        KEYS["/api/v1/keys\nAPI Key Management"]
        HOOKS["/api/v1/webhooks\nWebhook Subscriptions"]
        SPEC["/api/v1/openapi\nOpenAPI Spec"]
    end

    subgraph Gateway["API Gateway Layer"]
        AUTH_MW["API Key Auth\n+ Permission Check"]
        RATE["Rate Limiter\nPer-key limits"]
        VALIDATE["Request Validation"]
    end

    subgraph Bus["Integration Bus"]
        RETRY["Retry with\nExponential Backoff"]
        DLQ["Dead Letter Queue"]
        HEALTH["Health Monitor\nPer-provider"]
        WH_VERIFY["Webhook\nSignature Verify"]
    end

    subgraph Providers["External Providers"]
        S[Stripe]
        R[Resend]
        T[Twilio]
        A[Alloggiati]
    end

    PublicAPI --> Gateway
    Gateway --> Bus
    Bus --> Providers
    Bus -->|failures| DLQ
    DLQ -->|retry| Bus

    style DLQ fill:#dc2626,color:#fff
```

---

## Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as /api/auth/*
    participant AUTH as auth.ts
    participant DB as Prisma/SQLite

    B->>API: POST /api/auth/login {email, password}
    API->>AUTH: hashPassword(password)
    API->>DB: Find user by email
    DB-->>API: User record
    API->>AUTH: verifyPassword()
    AUTH-->>API: Match ✓
    API->>AUTH: createSessionToken(user)
    AUTH-->>API: Base64 session token
    API->>B: Set-Cookie: ospite_session=<token>

    Note over B,DB: Subsequent requests

    B->>API: GET /api/dashboard (with cookie)
    API->>AUTH: getSession()
    AUTH->>AUTH: decodeSession(token)
    AUTH-->>API: SessionData {userId, role, planTier}
    API->>AUTH: requireRole(['owner','manager'])
    API->>DB: Query user-scoped data
    DB-->>API: Results
    API->>B: Dashboard JSON
```

**Roles:** `owner` | `manager` | `cleaner`
**Plan tiers:** `starter` | `host` | `professional` | `agency` (each with property limits and feature gates)

---

## Billing Flow (Stripe Integration)

```mermaid
sequenceDiagram
    participant U as User
    participant APP as /api/billing/*
    participant STRIPE as Stripe
    participant DB as Database

    U->>APP: POST /api/billing/checkout {plan, interval}
    APP->>STRIPE: Create Checkout Session
    STRIPE-->>APP: Session URL
    APP->>U: Redirect to Stripe Checkout

    STRIPE->>APP: POST /api/billing/webhook
    APP->>APP: Verify webhook signature
    APP->>DB: Upsert Subscription
    APP->>DB: Update User.planTier

    U->>APP: POST /api/billing/portal
    APP->>STRIPE: Create Portal Session
    STRIPE-->>APP: Portal URL
    APP->>U: Redirect to billing management
```

**Plans:** Starter (€19) → Host (€39) → Professional (€79) → Agency (custom)

---

## Italian Compliance Pipeline

```mermaid
graph LR
    subgraph Input["Guest Check-in"]
        DOC[Document Upload]
        OCR[OCR Extraction]
        VALIDATE[Validation]
    end

    subgraph Compliance["Compliance Engine"]
        ALLOG[Alloggiati\nXML Schedina]
        TAX[Tassa di\nSoggiorno]
        ISTAT_R[ISTAT C/59\nMonthly Report]
        CIN[CIN Code\nValidation]
    end

    subgraph Authorities["Italian Authorities"]
        QUEST[Questura\nPolice HQ]
        COMUNE[Comune\nMunicipality]
        REGIONE[Regione\nEmilia-Romagna]
    end

    DOC --> OCR --> VALIDATE
    VALIDATE --> ALLOG --> QUEST
    VALIDATE --> TAX --> COMUNE
    VALIDATE --> ISTAT_R --> REGIONE
    VALIDATE --> CIN

    style QUEST fill:#1e40af,color:#fff
    style COMUNE fill:#1e40af,color:#fff
    style REGIONE fill:#1e40af,color:#fff
```

**Municipality-specific rules** are configured for Forlì-Cesena province:
- Forlì: €2.00/person/night, max 7 nights, children <14 exempt
- Cesena: €2.50/person/night, max 5 nights, children <12 exempt
- Bertinoro, Castrocaro Terme, Predappio, and more

---

## Observability Stack

```mermaid
graph TB
    APP[Application Code] --> LOGGER[Structured Logger\nobservability.ts]
    APP --> METRICS[Metrics Collector\nmonitoring.ts]

    LOGGER -->|Production| JSON[JSON stdout]
    LOGGER -->|Dev| PRETTY[Pretty console]

    JSON --> AXIOM[Axiom]
    JSON --> SENTRY_L[Sentry]

    METRICS --> ALERTS[Alert Engine]
    ALERTS --> SLACK_A[Slack Webhook]
    ALERTS --> EMAIL_A[Alert Email]

    APP --> HEALTH["/api/health\nHealth Check"]
    HEALTH --> DB_CHECK[DB Connectivity]
    HEALTH --> INT_CHECK[Integration Status]
```

**Log levels:** `debug` → `info` → `warn` → `error` → `fatal`
**Correlation IDs** propagate through request chains for distributed tracing.

---

## Deployment Architecture

```mermaid
graph TB
    subgraph GitHub["GitHub"]
        REPO[Repository]
        CI[GitHub Actions CI]
    end

    subgraph Vercel["Vercel (Primary)"]
        EDGE[Edge Network\nfra1 region]
        FUNC[Serverless Functions\n30s timeout]
        STATIC[Static Assets]
    end

    subgraph Docker["Docker (Self-Hosted)"]
        COMPOSE[docker-compose]
        CONTAINER[Node 20 Alpine\nStandalone build]
        VOLUME[(Data Volume\n/app/data)]
    end

    subgraph Turso["Turso"]
        TURSO_DB[(Managed SQLite\nfra region)]
    end

    REPO --> CI
    CI -->|main| Vercel
    CI -->|staging| Vercel

    FUNC --> TURSO_DB
    CONTAINER --> VOLUME
    CONTAINER --> TURSO_DB

    style Vercel fill:#000,color:#fff
    style TURSO_DB fill:#4f46e5,color:#fff
```

---

## Module Dependency Graph

```mermaid
graph TB
    subgraph Core["Core Infrastructure"]
        PRISMA_LIB[prisma.ts]
        AUTH_LIB[auth.ts]
        SEC_LIB[security.ts]
        OBS_LIB[observability.ts]
        VAL_LIB[validation.ts]
        I18N_LIB[i18n/]
    end

    subgraph Domain["Domain Logic"]
        BOOK_LIFE[booking-lifecycle.ts]
        PRICE_ENG[pricing-engine.ts]
        TAX_CALC[tax-calculator.ts]
        COMPLY_ENG[compliance-engine.ts]
        ALLOG_LIB[alloggiati.ts]
        ISTAT_LIB[istat-reporting.ts]
        COMM_LIB[communication.ts]
        ICAL_LIB[ical.ts]
        REV_INT[revenue-intelligence.ts]
        AI_LIB[ai-concierge.ts]
    end

    subgraph Platform["Platform Services"]
        JOB_ENG[job-engine.ts]
        INT_BUS[integration-bus.ts]
        STRIPE_LIB[stripe-billing.ts]
        GW_LIB[api-gateway.ts]
        MON_LIB[monitoring.ts]
        GDPR_L[gdpr.ts]
        LOCK_LIB[smart-locks.ts]
    end

    subgraph Data["Data Access"]
        DATA_SVC[data-service.ts]
        LIVE[live-data.ts]
    end

    BOOK_LIFE --> COMM_LIB
    BOOK_LIFE --> ALLOG_LIB
    BOOK_LIFE --> TAX_CALC
    STRIPE_LIB --> INT_BUS
    MON_LIB --> INT_BUS
    MON_LIB --> JOB_ENG
    GW_LIB --> PRISMA_LIB
    GDPR_L --> PRISMA_LIB
    DATA_SVC --> PRISMA_LIB
    LIVE --> PRISMA_LIB
    ALLOG_LIB --> PRISMA_LIB
    LOCK_LIB --> PRISMA_LIB
    JOB_ENG --> PRISMA_LIB

    style Core fill:#dbeafe,stroke:#1e40af
    style Domain fill:#dcfce7,stroke:#16a34a
    style Platform fill:#fef3c7,stroke:#ca8a04
    style Data fill:#fce7f3,stroke:#be185d
```

---

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **SQLite + Turso** | Zero-ops for solo developers; Turso provides managed replication for production without migration to Postgres |
| **In-memory stores alongside Prisma** | Legacy demo data coexists with real DB queries during migration; `data.ts` seeds demo properties |
| **Custom i18n (no library)** | Minimal overhead with Next.js App Router; JSON files + simple interpolation avoids heavy dependencies |
| **Custom validation (no Zod)** | Zero-dependency validation schema builder tailored to the API surface |
| **Base64 session tokens** | MVP simplicity; production should upgrade to signed JWTs or Auth.js |
| **Feature-per-file library** | Each `src/lib/*.ts` file owns one domain capability, simplifying navigation and testing |
| **Standalone output** | Enables Docker deployment with minimal image size (~150MB vs 1GB+ for full node_modules) |
