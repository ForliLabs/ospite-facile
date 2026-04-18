# 🏠 Ospite Facile — Repository Analysis & Next-Gen Feature Planning

---

## Part 1: Core Feature Extraction

### Primary Purpose

Ospite Facile is a SaaS platform that automates short-term rental management for Italian hosts in Romagna — unifying multi-channel listing sync (Airbnb, Booking.com, direct), Italian regulatory compliance (CIN, Alloggiati Web, tassa di soggiorno, ISTAT), guest communication, cleaning coordination, and dynamic pricing into a single Italian-first dashboard.

### Core Features

| # | Feature | Description |
|---|---------|-------------|
| 1 | **Multi-Channel Manager** | Synchronize availability, pricing, and listings across Airbnb, Booking.com, and a direct booking site from one dashboard. Prevents double-bookings via unified calendar. |
| 2 | **Italian Regulatory Compliance** | CIN code tracking, Alloggiati Web filing status, tassa di soggiorno collection/remittance, ISTAT reporting, and safety checklist management — all specific to Italian/Emilia-Romagna law. |
| 3 | **Guest Communication & Check-in** | Automated pre-arrival messages, document collection, self-check-in instructions, and a full communication log per booking. Supports multi-language workflows. |
| 4 | **Cleaning Coordination** | Automatic cleaning task assignment after checkout with per-property checklists, cleaner contacts, and real-time coverage status. |
| 5 | **Dynamic Pricing** | Smart pricing adjustments for weekends, local events, last-minute bookings, and seasonal demand — configured per property. |
| 6 | **Property Portfolio Dashboard** | Real-time stats (occupancy %, monthly revenue, ADR), 10-day calendar overview, and per-property detail pages with booking history, photos, channels, and compliance status. |
| 7 | **Direct Booking Website** | Enables hosts to accept commission-free direct bookings with payment processing and branded experience. |

### Technical Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16.2.6 (App Router) |
| **Language** | TypeScript 5 (strict mode) |
| **UI** | React 19.2, Tailwind CSS 4, Lucide React icons |
| **CSS Utilities** | clsx + tailwind-merge (via `cn()` helper) |
| **Component Variants** | class-variance-authority (CVA) |
| **ORM (declared)** | Prisma 7.8 with SQLite (schema has only User model) |
| **Data Layer (actual)** | In-memory stores (`InMemoryStore<T>`) seeded with static data |
| **API** | Next.js Route Handlers (GET /api/properties, GET /api/bookings) |
| **Fonts** | Geist Sans + Geist Mono via `next/font` |
| **Build** | npm scripts: `dev`, `build`, `start`, `lint` |

**Architectural Patterns:**
- Server-side rendering for all dashboard pages (only Navbar and DashboardShell are client components)
- Strongly-typed domain models (`Property`, `Booking`, `PropertyCompliance`, `Cleaner`)
- Shared sidebar shell layout via `DashboardShell` component
- Route params with `notFound()` for property detail pages
- Italian locale throughout (currency formatting, date formatting, UI copy)

### Target Users

| Segment | Description | Est. Size (Forlì-Cesena) |
|---------|-------------|--------------------------|
| **Individual Hosts** | Non-professional owners with 1–3 properties, side-income focus | 500–800 |
| **Small Property Managers** | Local agencies managing 5–50 properties | 10–20 firms |
| **New Entrants** | People considering listing but overwhelmed by complexity | Growing (post-2025 regulation) |

### Unique Differentiators

1. **Italian Regulatory Moat** — No competitor integrates Alloggiati Web auto-filing + CIN registration + tassa di soggiorno + ISTAT reporting in one platform
2. **Romagna-First Localization** — UI entirely in Italian, pricing in EUR, Forlì-Cesena seed data, local municipality tax rules
3. **Compliance-as-Marketing** — Every new regulation (2025 regional law, CIN mandate) creates organic demand
4. **Affordable for Individual Hosts** — €19–79/month vs. enterprise PMS tools costing €200+/month
5. **Mandatory Feature Lock-in** — Compliance features are legally required, not optional — driving high retention

---

## Part 2: Market Potential Analysis

### Market Size

| Level | Scope | Properties | Price Point | Revenue Potential |
|-------|-------|-----------|-------------|-------------------|
| **SOM Year 1** | Forlì-Cesena early adopters | 100 | €39/mo avg | **€47K ARR** |
| **SOM Year 2** | Romagna coast + hills expansion | 500 | €39/mo avg | **€234K ARR** |
| **SAM** | Emilia-Romagna region | 50,000 listings | €39/mo avg | **€23.4M ARR** |
| **TAM** | Italian national market | 500,000 listings | €39/mo avg | **€234M ARR** |

**Market Tailwinds:**
- Private accommodation arrivals: **+37% YoY** in Forlì-Cesena
- Total province tourism: 110,152 arrivals (+10.4%)
- Mountain/rural tourism: **+21.7%** growth
- New Ryanair routes (London, Cagliari) + Swiss rail connections expanding international demand
- 2025 Emilia-Romagna regional law + CIN mandate creating urgent compliance need

### Competitive Landscape

| Competitor | Origin | Strength | Weakness | Ospite Facile Advantage |
|-----------|--------|----------|----------|------------------------|
| **Lodgify** | Spain | Solid channel manager, direct booking sites | English-first; zero Italian compliance | Italian compliance is core differentiator |
| **Guesty** | Israel | Enterprise PMS, deep integrations | €200+/month; complex; English UI | 5x cheaper; simpler; Italian-native |
| **Smoobu** | Germany | Good Booking.com integration | Basic compliance; no Italian focus | Full Alloggiati Web + CIN + tassa workflow |
| **Your Porter** | Italy (Milan) | Italian market awareness | Targets professional managers only | Serves individual owners (80%+ of market) |
| **Manual (spreadsheets)** | — | Free; familiar | Error-prone; compliance risk; time-consuming | Automated; compliant; professional |

**Competitive Position:** Strong in the underserved "individual Italian host" niche. No competitor combines Italian regulatory automation with affordable pricing for non-professional operators. The compliance moat deepens with every regulatory change.

### Current Traction

| Metric | Status |
|--------|--------|
| **Codebase Maturity** | Early MVP — ~1,955 lines of TypeScript |
| **Data Layer** | In-memory stores with static seed data (no production DB) |
| **Auth** | Not implemented (Prisma User model declared but unused) |
| **Pages Built** | 8 pages: landing + 4 dashboard sections + property detail + 2 API routes |
| **Components** | 6 shared components (Navbar, Hero, Features, Pricing, Footer, DashboardShell) |
| **Test Coverage** | None |
| **Deployment** | Not deployed (local dev only) |

### Adoption Barriers

| Barrier | Severity | Notes |
|---------|----------|-------|
| No authentication or user accounts | Critical | Cannot onboard real users |
| In-memory data (no persistence) | Critical | All data lost on restart |
| No actual channel API integrations | High | Core promise not yet delivered |
| No Alloggiati Web automation | High | Key differentiator is UI-only |
| No payment processing | High | Cannot collect subscriptions |
| No mobile responsiveness testing | Medium | Hosts manage on-the-go |
| Italian-only UI | Low (by design) | Limits international PM adoption |

### Growth Opportunities

1. **Compliance urgency** — 2025 regulatory deadline creates a "compliance panic" acquisition window
2. **Coastal Romagna** — Rimini alone has 5x the short-term rental volume of Forlì
3. **Cleaning marketplace** — Connect hosts with local cleaning services (10% referral commission)
4. **Insurance partnerships** — Lead gen for property/liability insurance providers
5. **Agritourism segment** — Rural Romagna properties growing +21.7% with minimal tech adoption

---

## Part 3: Next-Gen Feature Proposals

| # | Feature Name | Description | Why Implement | Complexity | Impact |
|---|--------------|-------------|---------------|------------|--------|
| 1 | **Authentication & Multi-Tenant System** | Implement NextAuth.js with email/password + Google OAuth, role-based access (owner, manager, cleaner), and per-account property scoping. Enable SPID integration for Italian government portal auth. | Foundation for every other feature — cannot onboard users without it. Blocks all monetization and real-world usage. | High | **10** |
| 2 | **Persistent Database Layer** | Migrate from InMemoryStore to Prisma with PostgreSQL. Implement full schema for Properties, Bookings, Guests, Compliance, Cleaners, CleaningTasks, Communications, and Payments. Add migration pipeline and seed scripts. | Data persistence is non-negotiable for a production SaaS. Current in-memory approach loses all state on restart. | High | **10** |
| 3 | **Alloggiati Web Auto-Filing** | Build a Puppeteer/Playwright-based automation service that collects guest passport/ID data through the app and auto-submits the mandatory police registration within 24h of check-in. Include retry logic, submission receipts, and error notifications. | This is THE key differentiator cited in the business plan. No competitor does this. Hosts currently spend 15-20 min per guest on a terrible government portal. Automate this = instant product-market fit. | High | **9** |
| 4 | **iCal Channel Sync Engine** | Implement bi-directional iCal import/export for Airbnb and Booking.com calendars. Poll external calendars every 15 minutes, merge availability, and push updates. Build conflict detection and double-booking prevention with instant host alerts. | Multi-channel sync is the #1 promised feature. iCal is the fastest path to integration (no API partnerships needed). Prevents the most feared host problem: double-bookings. | Medium | **9** |
| 5 | **Automated Guest Communication Pipeline** | Build a trigger-based messaging system with templates for 6 key moments: booking confirmation, pre-arrival (48h), check-in instructions (day-of), mid-stay check, checkout reminder, and review request. Support Italian, English, German, French. Include WhatsApp via Twilio and email via Resend. | Saves hosts 30+ min per booking on repetitive messages. Multi-language support critical for international guests (new Ryanair/Swiss rail routes). High-value automation that justifies subscription. | Medium | **8** |
| 6 | **Tassa di Soggiorno Calculator & Tracker** | Auto-calculate tourist tax per guest per night based on municipality rules (Forlì, Cesena, Bertinoro each have different rates/exemptions). Track collection status per booking, generate quarterly remittance reports, and send deadline reminders. | Legally mandatory. Hosts fear penalties. Municipality-specific rules are confusing. Automating this removes a real anxiety point and creates compliance lock-in. | Low | **8** |
| 7 | **Stripe Subscription Billing** | Integrate Stripe for SaaS subscription management with 3 tiers (Starter €19, Host €39, Professional €79). Support free 30-day trials, annual discounts, and usage-based Agency pricing (€5/property/month). Add billing dashboard and invoice generation. | Cannot monetize without payment processing. Subscription billing enables the entire business model. 30-day trial reduces adoption friction. | Medium | **8** |
| 8 | **Dynamic Pricing Engine** | Build an ML-lite pricing recommendation system using local event calendars (Fiera di Forlì, Romagna festivals), historical occupancy data, day-of-week patterns, and competitor rate scraping. Suggest optimal nightly rates with one-click apply. | Revenue optimization is the Professional tier's primary upsell. Even a rules-based system (+15% weekends, +25% events) delivers immediate ROI that hosts can see in their next booking. | High | **7** |
| 9 | **Cleaning Operations Mobile App** | Build a mobile-optimized PWA (or React Native app) for cleaners with: push notifications on checkout, photo-verified checklists, GPS-based arrival confirmation, and estimated time tracking. Hosts see real-time cleaning status in their dashboard. | Cleaning coordination is a daily pain point. Cleaners don't use dashboards — they need a mobile-first experience. Photo verification builds trust with remote-managed properties. | Medium | **7** |
| 10 | **Direct Booking Website Builder** | Provide hosts a branded, SEO-optimized micro-site with property gallery, availability calendar, Stripe payment integration, and guest inquiry form. Auto-generate from existing property data. Include custom domain support. | Reduces 15-20% OTA commissions on direct bookings. At €149 one-time setup + ongoing subscription, it's a high-margin add-on. Differentiates Professional tier. | Medium | **7** |

---

## Part 4: Implementation Roadmap

### Feature 1: Authentication & Multi-Tenant System
- **Effort Estimate**: 3–4 person-weeks
- **Prerequisites**: PostgreSQL database (Feature 2 dependency — implement together), NextAuth.js or Auth.js library
- **Implementation Phases**:
  1. **Auth Foundation** (Week 1): Install Auth.js, configure email/password + Google OAuth providers, build login/register pages, set up JWT session management
  2. **Role & Tenant Model** (Week 2): Implement User → Account → Property scoping, define roles (owner, manager, cleaner), build middleware for route protection
  3. **SPID Integration & Polish** (Week 3–4): Research SPID OpenID Connect integration for Italian government portal auth, implement profile management, build invitation flow for cleaners/managers
- **Success Metrics**: User can register, log in, see only their own properties; cleaners can access only assigned tasks; 0 unauthorized data leaks in security audit
- **Risks & Mitigations**:
  - *SPID complexity*: SPID integration requires accreditation — defer to Phase 2 and use email auth initially
  - *Session management at scale*: Use JWT with short expiry + refresh tokens; Redis for session store if needed

### Feature 2: Persistent Database Layer
- **Effort Estimate**: 2–3 person-weeks
- **Prerequisites**: PostgreSQL hosting (Supabase, Neon, or Hetzner self-hosted for EU data residency), Prisma CLI
- **Implementation Phases**:
  1. **Schema Design** (Week 1): Expand Prisma schema to full domain model (12+ models), run initial migration, create seed scripts from existing `data.ts`
  2. **Data Access Layer** (Week 1–2): Replace `InMemoryStore` with Prisma client calls, update all page data-fetching functions, add error handling
  3. **API Expansion** (Week 2–3): Add CRUD endpoints for all entities, implement input validation with Zod, add pagination for list endpoints
- **Success Metrics**: All dashboard pages render from PostgreSQL; seed data migrated; API response times < 200ms; zero data loss on restart
- **Risks & Mitigations**:
  - *EU data residency for passport data*: Use Hetzner or OVH (EU) hosting; avoid US-based providers for guest PII
  - *Migration complexity*: Start with SQLite for local dev, PostgreSQL for staging/prod via Prisma's multi-provider support

### Feature 3: Alloggiati Web Auto-Filing
- **Effort Estimate**: 4–5 person-weeks
- **Prerequisites**: Database layer (Feature 2), guest document upload infrastructure, Playwright/Puppeteer automation service
- **Implementation Phases**:
  1. **Document Collection UI** (Week 1–2): Build guest document upload flow (passport/ID photo + form fields), OCR integration (Tesseract or Google Vision) for auto-extraction of name/DOB/document number
  2. **Automation Engine** (Week 2–4): Implement Playwright-based browser automation for Alloggiati Web portal, handle login, form filling, submission, and receipt capture. Build retry logic and error handling for portal downtime
  3. **Status Tracking & Notifications** (Week 4–5): Build filing status dashboard (pending → submitted → confirmed), automated email/WhatsApp notification to host on success/failure, audit trail for compliance records
- **Success Metrics**: 95%+ auto-filing success rate; < 5 min from guest check-in data entry to police submission; host receives confirmation receipt within 1 hour
- **Risks & Mitigations**:
  - *Portal UI changes break automation*: Build a resilient selector strategy with fallback paths; monitor portal changes weekly; maintain a manual-filing fallback mode
  - *Legal/TOS concerns with automation*: Consult Italian legal counsel; the host is still the submitter, tool is an assistant; keep audit logs

### Feature 4: iCal Channel Sync Engine
- **Effort Estimate**: 3–4 person-weeks
- **Prerequisites**: Database layer (Feature 2), background job processing (cron or Bull queue)
- **Implementation Phases**:
  1. **iCal Import** (Week 1–2): Parse iCal feeds from Airbnb/Booking.com, store external events, detect conflicts with local bookings, build calendar merge logic
  2. **iCal Export** (Week 2–3): Generate iCal feeds per property for external platforms to consume, implement webhook/polling for real-time updates, add rate limiting
  3. **Conflict Resolution & Alerts** (Week 3–4): Build double-booking detection algorithm, instant push/email alerts to host, auto-block conflicting dates, conflict resolution UI
- **Success Metrics**: Calendar sync latency < 15 min; zero double-bookings in production; 99.9% sync uptime
- **Risks & Mitigations**:
  - *iCal polling delay*: 15-min polling is standard; document this limitation; upgrade to API-based sync in Phase 2
  - *Platform-specific iCal quirks*: Build platform-specific parsers; test against real Airbnb/Booking.com feeds

### Feature 5: Automated Guest Communication Pipeline
- **Effort Estimate**: 3 person-weeks
- **Prerequisites**: Database layer (Feature 2), Twilio account (WhatsApp Business API), Resend or SendGrid account
- **Implementation Phases**:
  1. **Template Engine** (Week 1): Build multi-language template system with variable interpolation (guest name, property, check-in time, etc.), template editor UI, preview mode
  2. **Trigger System** (Week 1–2): Implement event-based triggers (booking created → welcome msg; T-48h → pre-arrival; check-in day → instructions), cron-based scheduler for time-relative triggers
  3. **Multi-Channel Delivery** (Week 2–3): Integrate WhatsApp (Twilio), email (Resend), and in-app messaging; delivery status tracking; host override/manual send option
- **Success Metrics**: 90%+ message delivery rate; host saves 30+ min per booking; guest satisfaction score improvement (measurable via review ratings)
- **Risks & Mitigations**:
  - *WhatsApp Business API approval*: Apply early; have email/SMS fallback ready
  - *Spam perception*: Allow guests to opt out; limit message frequency; make content genuinely useful

### Feature 6: Tassa di Soggiorno Calculator & Tracker
- **Effort Estimate**: 1.5–2 person-weeks
- **Prerequisites**: Database layer (Feature 2), municipality tax rate database
- **Implementation Phases**:
  1. **Tax Rules Engine** (Week 1): Build configurable tax rule system per municipality (rate per person per night, exemptions for children/residents, max nights), seed with Forlì-Cesena province data
  2. **Booking Integration & Reporting** (Week 1–2): Auto-calculate tax per booking, track collection status (collected from guest / pending), generate quarterly PDF reports for municipal submission, deadline reminders via email
- **Success Metrics**: 100% accurate tax calculation for supported municipalities; quarterly report generation in < 5 seconds; zero missed filing deadlines for active users
- **Risks & Mitigations**:
  - *Municipality rule changes*: Build admin UI for rule updates; monitor municipal websites quarterly
  - *Edge cases (exemptions, partial stays)*: Work with a local commercialista to validate all calculation logic

### Feature 7: Stripe Subscription Billing
- **Effort Estimate**: 2–3 person-weeks
- **Prerequisites**: Auth system (Feature 1), Stripe account, webhook endpoint
- **Implementation Phases**:
  1. **Stripe Integration** (Week 1): Set up Stripe products/prices for 3 tiers, implement Checkout Sessions for subscription creation, configure webhooks for payment events
  2. **Billing Management** (Week 1–2): Build billing dashboard (current plan, usage, invoices), implement plan upgrades/downgrades, handle failed payments with grace period
  3. **Trial & Metering** (Week 2–3): Implement 30-day free trial flow, property-count enforcement per tier, Agency tier usage-based billing (€5/property/month)
- **Success Metrics**: MRR tracking accuracy; < 2% involuntary churn from payment failures; trial-to-paid conversion > 15%
- **Risks & Mitigations**:
  - *Italian VAT/invoicing requirements*: Use Stripe Tax or integrate with Italian e-invoicing (fatturazione elettronica)
  - *Trial abuse*: Require valid payment method for trial; fingerprint prevention

### Feature 8: Dynamic Pricing Engine
- **Effort Estimate**: 4–5 person-weeks
- **Prerequisites**: Database layer (Feature 2), historical booking data (minimum 3 months), local event calendar data source
- **Implementation Phases**:
  1. **Rules-Based Pricing** (Week 1–2): Implement configurable pricing rules (weekend uplift, minimum stay adjustments, last-minute discounts, seasonal rates), build price preview calendar UI
  2. **Event & Market Data** (Week 2–3): Integrate local event calendars (Fiera di Forlì, Notte Rosa, Sangiovese festival), scrape competitor rates from public Airbnb listings, build market context dashboard
  3. **ML Recommendations** (Week 3–5): Train a simple demand forecasting model on historical occupancy + pricing data, generate daily rate recommendations, A/B test against manual pricing, build one-click apply UI
- **Success Metrics**: 10-15% RevPAR improvement for hosts using dynamic pricing; recommendation acceptance rate > 60%; zero pricing errors (rate below minimum floor)
- **Risks & Mitigations**:
  - *Insufficient training data at launch*: Start with rules-based system; ML layer only after 6+ months of booking data
  - *Host trust in automated pricing*: Always show reasoning; never auto-apply without host confirmation; allow manual override

### Feature 9: Cleaning Operations Mobile App
- **Effort Estimate**: 3–4 person-weeks
- **Prerequisites**: Auth system with cleaner role (Feature 1), Database layer (Feature 2), push notification infrastructure
- **Implementation Phases**:
  1. **PWA Foundation** (Week 1): Build mobile-optimized cleaning dashboard as a Progressive Web App, implement service worker for offline support, push notification via Web Push API
  2. **Task Workflow** (Week 2–3): Build checkout-triggered task creation, photo upload for checklist verification, GPS-based arrival confirmation, estimated time tracking
  3. **Host Visibility** (Week 3–4): Real-time cleaning status in host dashboard (notified → in-progress → photos uploaded → verified), cleaner performance metrics (average time, rating)
- **Success Metrics**: Cleaner task acknowledgment within 30 min of notification; 100% photo-verified cleanings; host visibility into cleaning status eliminates "is it ready?" messages
- **Risks & Mitigations**:
  - *Cleaner tech literacy*: Keep UI extremely simple; support WhatsApp fallback for notifications
  - *Offline scenarios (rural properties)*: PWA with offline queue; sync when connection returns

### Feature 10: Direct Booking Website Builder
- **Effort Estimate**: 3–4 person-weeks
- **Prerequisites**: Database layer (Feature 2), Stripe integration (Feature 7), property photo management
- **Implementation Phases**:
  1. **Template System** (Week 1–2): Build 3 responsive booking site templates with property gallery, availability calendar, and guest inquiry form. Auto-populate from existing property data
  2. **Booking & Payment Flow** (Week 2–3): Implement date selection → guest details → Stripe payment → booking confirmation flow, email notifications, iCal feed update on new booking
  3. **Custom Domain & SEO** (Week 3–4): Support custom domain mapping (via Vercel or Cloudflare), generate SEO meta tags, structured data (Schema.org/LodgingBusiness), Google Business Profile integration
- **Success Metrics**: Direct booking conversion rate > 3%; host saves 15-20% OTA commission per direct booking; site loads in < 2s (Core Web Vitals pass)
- **Risks & Mitigations**:
  - *Low direct traffic initially*: Provide SEO guide + Google Business integration; this is a long-term channel
  - *Payment security/PCI compliance*: Use Stripe Elements (PCI handled by Stripe); never store card data

---

## Part 5: Executive Summary

```
┌─────────────────────────────────────────────────────────┐
│ PROJECT VIABILITY SCORECARD                             │
├─────────────────────────────────────────────────────────┤
│ Current Market Fit:        8/10  ████████░░             │
│ Growth Potential:          9/10  █████████░             │
│ Technical Foundation:      6/10  ██████░░░░             │
│ Community Health:          3/10  ███░░░░░░░             │
│ Competitive Position:      8/10  ████████░░             │
├─────────────────────────────────────────────────────────┤
│ OVERALL SCORE:             7/10  ███████░░░             │
└─────────────────────────────────────────────────────────┘
```

**Score Justification:**

| Dimension | Score | Reasoning |
|-----------|-------|-----------|
| **Current Market Fit** | 8 | The problem is real and urgent: +37% arrivals + 2025 regulatory mandate creates a "must-have" compliance need. The product vision directly addresses pain points that 500-1,000 hosts in Forlì-Cesena experience daily. |
| **Growth Potential** | 9 | Clear geographic expansion path (Forlì → Rimini coast → Emilia-Romagna → national). TAM of €234M ARR. Every new Italian regulation increases product value. Southern European expansion (Spain, Portugal, Greece) adds long-term optionality. |
| **Technical Foundation** | 6 | Modern stack (Next.js 16, React 19, TypeScript, Tailwind 4, Prisma 7) is excellent. But the app is a UI prototype: in-memory data, no auth, no tests, no real integrations. ~1,955 LOC across 44 files. Needs 10-15x more code to reach MVP. |
| **Community Health** | 3 | Solo project with no external contributors, no public deployment, no documentation beyond boilerplate README. Pre-community stage — this is expected for an early-stage idea. |
| **Competitive Position** | 8 | Italian regulatory compliance is a genuine competitive moat that international PMS tools (Lodgify, Guesty, Smoobu) cannot easily replicate. The only Italian competitor (Your Porter) targets professional managers, leaving individual hosts underserved. |

---

### Bottom Line

**Ospite Facile has exceptional product-market fit potential** — it targets a fast-growing market (+37% arrivals) with a mandatory compliance need that no competitor adequately serves, and the 2025 regulatory deadline creates genuine urgency. The current codebase is a well-structured UI prototype that proves the concept but requires significant engineering investment (auth, database, channel sync, Alloggiati Web automation) before it can onboard real users. **The single most important next step is implementing Features 1+2 (auth + database) simultaneously — this 5-6 week sprint transforms the prototype into a platform that can onboard beta users and validate willingness-to-pay before investing in the higher-complexity differentiators (Alloggiati Web automation, channel sync).**
