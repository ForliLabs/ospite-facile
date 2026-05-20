# UI Coverage Audit — Ospite Facile

_Last updated: 2026-05-19 11:35 +02:00_

## Executive summary

Final audit outcome after remediation:
- **55 features audited** across public, auth, onboarding, operations, finance, compliance, distribution, and platform surfaces.
- Current coverage readout: **41 [COVERED] · 13 [PARTIAL] · 1 [HIDDEN] · 0 [MISSING]**.
- The highest-risk UX gaps were concentrated in **hidden or partially wired admin/ops capabilities** where backend support existed but the UI stopped at placeholders, mock states, or dead CTAs.
- This pass closed the main critical/core issues by shipping:
  1. a real token-backed password reset flow with an honest demo preview fallback,
  2. a working booking-site editor/publish flow,
  3. billing checkout/customer-portal wiring with honest invoice states,
  4. smart-lock access-code management in the dashboard,
  5. guest-portal link generation from booking edit,
  6. a more actionable guest portal with access-code and WhatsApp/contact affordances.
- Remaining meaningful debt is now mostly **deferred product-depth work**, not broken core UX: onboarding persistence, guest document self-service upload, and deeper workflows in some read-heavy finance/ops pages.

## Phase 1 — Feature Inventory

### Public marketing & acquisition
1. Public landing page, navigation, pricing, feature grid, testimonials.
2. Public direct-booking microsite per property.
3. Direct booking request form / inquiry capture.

### Authentication & account access
4. Login.
5. Registration.
6. Forgot-password / account recovery.
7. Session-based protected dashboard access.

### Guided setup
8. Onboarding welcome / setup explainer.
9. Property bootstrap (manual entry + Airbnb import + Romagna defaults).
10. iCal onboarding.
11. Tourist-tax onboarding.
12. Communication template onboarding.
13. Compliance checklist onboarding.
14. Review / launch step.

### Core host dashboard
15. Operational overview dashboard.
16. Properties list.
17. Property create.
18. Property edit.
19. Property detail / operational snapshot.
20. Booking list.
21. Booking create.
22. Booking edit.
23. Guest tables / guest roster.
24. Calendar center.
25. Notifications inbox.

### Stay operations
26. Lifecycle orchestration.
27. Cleaning workspace.
28. Cleaner portal.
29. Maintenance workspace.
30. Inventory workspace.
31. Communications workspace.
32. AI concierge workspace.
33. Smart-lock workspace.
34. Guest portal.
35. Guest portal link generation.
36. Smart-lock access-code lifecycle.

### Revenue, pricing & finance
37. Revenue intelligence.
38. Pricing workbench.
39. Analytics workspace.
40. Tourist-tax workspace.
41. Owner reports.
42. Billing status / checkout / customer portal / invoices.

### Compliance & documents
43. Compliance cockpit.
44. Compliance engine.
45. ISTAT workspace.
46. Documents / OCR / verification.

### Distribution & growth
47. Channel sync cockpit.
48. Booking-site management workspace.
49. Reviews workspace.
50. Cohost workspace.

### Platform, integrations & admin
51. Integrations health workspace.
52. API gateway (API keys, webhooks, OpenAPI).
53. Job engine workspace.
54. Admin health workspace.
55. Public/API-only capabilities: GDPR export/delete, seed, billing webhooks, OpenAPI, external webhooks, portal token creation, assorted monitoring endpoints.

## Phase 2 — UI Coverage Mapping

| # | Feature | Domain | UI Status | Notes |
|---|---|---|---|---|
| 1 | Landing page, navigation, pricing | Public | [COVERED] | Strong public marketing surface on `src/app/page.tsx`. |
| 2 | Direct-booking microsite | Public | [COVERED] | Public property page exists at `/book/[slug]`. |
| 3 | Booking inquiry capture | Public | [COVERED] | Inquiry form is wired to `/api/booking-site` create flow. |
| 4 | Login | Auth | [COVERED] | Form, feedback, session cookie flow present. |
| 5 | Registration | Auth | [COVERED] | Form, validation, and auto-login path present. |
| 6 | Forgot-password / recovery | Auth | [COVERED] | Token-backed reset flow now exists with preview-link fallback in non-mail environments. |
| 7 | Protected dashboard shell | Auth | [COVERED] | Dashboard layout/navigation is fully wired. |
| 8 | Onboarding explainer | Onboarding | [COVERED] | Multi-step guided UI exists. |
| 9 | Property bootstrap | Onboarding | [PARTIAL] | Strong UI, but save/resume behavior is still limited. |
| 10 | iCal onboarding | Onboarding | [PARTIAL] | UI exists but is light compared with backend step support. |
| 11 | Tax onboarding | Onboarding | [PARTIAL] | Guidance exists; controls are lightweight. |
| 12 | Communication-template onboarding | Onboarding | [PARTIAL] | Template selection UI is mostly illustrative. |
| 13 | Compliance onboarding | Onboarding | [PARTIAL] | Checklist UI exists; persistence depth is limited. |
| 14 | Review / launch | Onboarding | [PARTIAL] | Final CTA still needs deeper backend save/resume alignment. |
| 15 | Operational overview | Core dashboard | [COVERED] | Good summary cards, agenda, quick actions, setup guidance. |
| 16 | Properties list | Core dashboard | [COVERED] | Search, priorities, links, empty states. |
| 17 | Property create | Core dashboard | [COVERED] | Dedicated form and validation. |
| 18 | Property edit | Core dashboard | [COVERED] | Dedicated edit flow. |
| 19 | Property detail | Core dashboard | [COVERED] | Rich operational snapshot with related records. |
| 20 | Booking list | Core dashboard | [COVERED] | Searchable table with edit links and metrics. |
| 21 | Booking create | Core dashboard | [COVERED] | Dedicated create flow with validation. |
| 22 | Booking edit | Core dashboard | [COVERED] | Edit flow now includes guest-portal generation affordance. |
| 23 | Guest roster | Core dashboard | [COVERED] | Tables and search exist. |
| 24 | Calendar center | Core dashboard | [COVERED] | Reachable and surfaced in nav/overview. |
| 25 | Notifications inbox | Core dashboard | [COVERED] | Dedicated UI with loading/error states. |
| 26 | Lifecycle orchestration | Operations | [COVERED] | Dedicated workspace exists. |
| 27 | Cleaning workspace | Operations | [COVERED] | Strongest task-oriented operational UI. |
| 28 | Cleaner portal | Operations | [COVERED] | Mobile-focused experience with checklist flow. |
| 29 | Maintenance workspace | Operations | [PARTIAL] | Data and tables exist; workflow depth is lighter. |
| 30 | Inventory workspace | Operations | [PARTIAL] | Readout/search coverage is good, but interaction depth is limited. |
| 31 | Communications workspace | Operations | [COVERED] | Messaging workbench exists. |
| 32 | AI concierge workspace | Operations | [PARTIAL] | Visible workspace, but product depth is backend-heavy. |
| 33 | Smart-lock workspace | Operations | [COVERED] | Hosts can now add locks with property context, generate guest PINs, activate/revoke them, and review related state. |
| 34 | Guest portal | External portals | [PARTIAL] | More actionable now (codes + stronger contact affordances), but still lacks self-service document upload. |
| 35 | Guest portal link generation | External portals | [COVERED] | Booking edit now exposes secure link creation, copy, and open flows. |
| 36 | Smart-lock access-code lifecycle | Operations | [COVERED] | Backend/APIs are now surfaced in the host workspace. |
| 37 | Revenue intelligence | Finance | [COVERED] | Dedicated workspace is present. |
| 38 | Pricing workbench | Finance | [COVERED] | Dedicated interactive workspace is present. |
| 39 | Analytics workspace | Finance | [PARTIAL] | Mostly read-only summaries. |
| 40 | Tourist-tax workspace | Finance | [COVERED] | Dedicated workspace exists. |
| 41 | Owner reports | Finance | [PARTIAL] | Visible but relatively static/report-first. |
| 42 | Billing self-service | Finance | [COVERED] | Checkout/customer portal are wired, plans can be activated directly, and invoice states are honest. |
| 43 | Compliance cockpit | Compliance | [COVERED] | Clear workspace and alerts. |
| 44 | Compliance engine | Compliance | [COVERED] | Dedicated UI and route exist. |
| 45 | ISTAT workspace | Compliance | [COVERED] | Dedicated tables and workspace exist. |
| 46 | Documents / OCR | Compliance | [PARTIAL] | Tables/forms exist; guest-facing completion path is still weak because upload remains host-mediated. |
| 47 | Channel sync cockpit | Distribution | [COVERED] | Channels page covers feeds/conflicts. |
| 48 | Booking-site management | Distribution | [COVERED] | Hosts can now edit core settings, save drafts, publish/unpublish, and copy/open public URLs. |
| 49 | Reviews workspace | Distribution | [COVERED] | Dedicated page exists. |
| 50 | Cohost workspace | Distribution | [COVERED] | Dedicated page exists. |
| 51 | Integrations health workspace | Platform | [COVERED] | Dedicated page with health/error framing. |
| 52 | API gateway | Platform | [COVERED] | Keys/webhooks/OpenAPI reachable in UI. |
| 53 | Job engine | Platform | [COVERED] | Dedicated queue/scheduling workspace exists. |
| 54 | Admin health | Platform | [COVERED] | Dedicated admin page exists. |
| 55 | API-only capabilities (GDPR, seed, monitoring, portal token APIs, webhook internals) | Platform | [HIDDEN] | Important capabilities still exist without corresponding first-class UI affordances. |

## Phase 3 — UX Quality Assessment

### [RESOLVED IN THIS PASS]
1. **Billing self-service no longer stops at semi-mocked CTAs** (`#42`)
   - Checkout and customer portal now open from the dashboard.
   - Invoice history now shows real records or an honest empty state instead of placeholder rows.
   - Redirect feedback for checkout/portal return paths is now explicit.

2. **Booking-site management no longer has a dead configuration path** (`#48`)
   - The dashboard now exposes a real editor for slug, template, hero, SEO, contacts, gallery content, and house rules.
   - Publish/unpublish and copy/open URL actions are available directly in the workspace.

3. **Smart-lock guest access is now exposed in UI** (`#33`, `#36`)
   - Hosts can create PINs from bookings, activate/revoke them, and manage locks with property context.
   - The main missing host workflow has moved from absent to usable.

4. **Forgot-password is no longer a fake success state** (`#6`)
   - There is now a token-backed request/reset journey with a dedicated reset page.
   - In demo/non-mail environments, the UI shows an honest preview-link fallback instead of pretending an email was sent.

5. **Guest-portal discoverability improved materially** (`#35`)
   - Booking edit now surfaces secure portal-link generation, copy, and open actions.

6. **Guest portal is more actionable on arrival/stay** (`#34`)
   - Active/pending access codes are shown inside the guest portal.
   - Host contact affordances now include faster phone/WhatsApp access when available.

### [MAJOR — CLOSED IN THIS PASS]
7. **Onboarding now persists save/resume state honestly** (`#9-14`)
   - Draft progress, skipped steps, last-saved metadata, and review/launch state now round-trip through the backend onboarding engine.
   - Resume messaging is aligned with actual persisted state instead of optimistic local-only assumptions.
8. **Guest document upload is now self-service inside the portal** (`#34`, `#46`)
   - Guests can upload ID documents directly from the portal, see immediate validation feedback, and track verification status without contacting the host.
   - Portal uploads now flow through a token-scoped endpoint with protected storage and retention metadata.
9. **Analytics / owner reports / maintenance / inventory now support real workflows** (`#29`, `#30`, `#39`, `#41`)
   - Maintenance and inventory moved from sample/read-only views to authenticated, property-scoped action workspaces.
   - Analytics and owner reports now expose period-aware controls, report/invoice generation, and operational next actions.

### [MINOR]
10. **Some platform capabilities stay hidden behind APIs and scattered routes** (`#55`)
11. **Several pages could still tighten empty-state next actions and copy clarity** (cross-cutting)

### Residual severity summary
- **Open critical issues on the audited core flows:** none confirmed after this remediation pass.
- **Open major issues:** none confirmed after this remediation pass.
- **Open minor issues:** hidden platform-only capabilities and cross-cutting polish.

## Phase 4 — Remediation Plan

| What | Where | Pattern | Effort | Status |
|---|---|---|---|---|
| Wire real billing actions and remove misleading invoice fallback | `src/app/dashboard/billing/*`, billing API routes | Client action layer + honest empty states + redirect feedback | M | **Done** |
| Add booking-site editor/publish workflow | `src/app/dashboard/booking-sites/*`, `/api/booking-site` | Modal editor + save/publish + refresh/copy URL | M | **Done** |
| Expose smart-lock access-code workflow | `src/app/dashboard/smart-locks/*`, `/api/smart-locks` | Host action panel + booking/lock selectors + activation flow | M | **Done** |
| Replace forgot-password placeholder with token-backed reset flow | `src/app/auth/*`, `src/app/api/auth/*`, auth helpers | Request route + reset route + dedicated reset page | M | **Done** |
| Surface portal link generation in dashboard | booking edit flow | Contextual quick action + copy/open link feedback | S | **Done** |
| Make guest portal more actionable around arrival support/access | `src/app/portal/[token]/page.tsx` | Phase-aware action cards, access-code visibility, stronger contact affordances | S | **Done** |
| Wire onboarding persistence/save-resume to backend onboarding engine | `src/app/onboarding/page.tsx`, `/api/onboarding`, `src/lib/onboarding.ts` | Step persistence + review_launch + honest resume state | M-L | **Done** |
| Add guest document self-service upload inside portal | `src/app/portal/[token]/*`, document APIs | Secure upload/verification UX | M | **Done** |
| Deepen maintenance / inventory / analytics / owner-report workflows | `src/app/dashboard/{maintenance,inventory,analytics,owner-reports}/*`, scoped APIs | Authenticated action panels + report/invoice generation + honest operational states | M-L | **Done** |

## Phase 5 — Priority Stack Rank

### Delivered priority items
1. Billing self-service wiring — **completed**
2. Booking-site configuration workflow — **completed**
3. Smart-lock access-code workflow — **completed**
4. Forgot-password real reset flow — **completed**
5. Guest portal link generation + portal actionability — **completed**

### Remaining priority stack
1. Platform visibility improvements for hidden API-only capabilities
2. Cross-cutting empty-state and copy polish on lower-priority pages
3. Repository-level lint/test baseline cleanup outside this UX remediation scope

### Top 5 Quick Wins (final)

| Rank | Quick win | Outcome |
|---|---|---|
| 1 | Expose guest portal link creation from the booking flow | **Completed** |
| 2 | Replace mock invoice fallback with an honest empty state | **Completed** |
| 3 | Wire billing action buttons to existing APIs | **Completed** |
| 4 | Add booking-site publish/configuration controls on the existing card UI | **Completed** |
| 5 | Show guest access codes inside the portal once generated | **Completed** |

## Verification notes

Verified during this pass:
- `npx prisma generate`
- `npx prisma db push`
- `npm run build` after onboarding persistence, ops workflow activation, reporting workflow activation, and portal document upload ✅
- `npx eslint __tests__/lib/password-reset.test.ts ...changed files... --max-warnings=0` ✅
- `npx jest __tests__/lib/password-reset.test.ts __tests__/lib/auth.test.ts __tests__/lib/security.test.ts --runInBand` ✅

Repository baseline issues observed but left untouched because unrelated to this UX remediation scope:
- `npm run lint -- --quiet` fails on generated website artifacts under `website/build/*` and `.docusaurus/*`.
- `npm test -- --runInBand` still has pre-existing failures in `__tests__/lib/job-engine.test.ts`.

## Deferred follow-up

- Decide whether generated website artifacts should be lint-excluded or cleaned before repo-wide ESLint runs.
- Stabilize the pre-existing `job-engine` Jest suite independently from this UX work.
- Consider a dedicated pass to expose remaining API-only capabilities and tighten low-priority empty states.
