# Feature Depth Audit — Iteration 2

## Scope
Deep re-audit focused on:
- API consistency
- security and owner scoping
- test coverage / validation
- performance / operational resilience
for the same operational areas targeted in the UX pass.

## Executive summary
Iteration 2 found that several high-risk operational endpoints were still missing authentication or owner scoping, and multiple dashboard surfaces still depended on placeholder generation paths that could break action flows. The pass hardened those APIs, migrated key workflows to Prisma-backed data, restored runnable Jest coverage, and added resilient in-memory fallbacks for job/dead-letter utilities when database tables are unavailable.

## Findings

### 🔴 Critical
1. **`/api/compliance-engine` was writable without auth**
   - Impact: unauthenticated users could exercise a sensitive operational endpoint.
   - Status: fixed.

2. **`/api/communications` allowed unauthenticated writes**
   - Impact: guest communication logs / sends could be manipulated without session ownership checks.
   - Status: fixed.

3. **`/api/integrations` exposed mutable integration state without auth**
   - Impact: integration configuration state could be inspected or changed outside an owner session.
   - Status: fixed.

4. **Dashboard auth was inconsistent with API protection expectations**
   - Impact: sensitive operational pages could render before auth enforcement.
   - Status: fixed.

### 🟠 High impact
5. **Property, calendar, pricing, and communications flows lacked consistent owner scoping**
   - Several routes needed shared property ownership filtering and input validation.
   - Status: fixed.

6. **Pricing suggestions were not reliably persisted before actioning**
   - The UI could render generated IDs that the pricing API could not mutate safely.
   - Status: fixed.

7. **Job engine and dead-letter queue degraded badly without migrated tables**
   - When `Job` / `JobExecution` tables were unavailable, queue features and tests became non-functional.
   - Status: fixed with in-memory fallback behavior.

8. **Repository test command was broken**
   - `npm test` existed, but Jest was not installed/configured to run successfully.
   - Status: fixed.

### 🟡 Medium
9. **Lifecycle transition helper returned inconsistent empty-state semantics**
   - Invalid transitions returned `null` instead of the expected undefined-style absence used by callers/tests.
   - Status: fixed.

10. **Pricing rule defaults were too permissive for malformed weekend rules**
   - A `weekend_uplift` rule without explicit weekday conditions could apply on weekdays.
   - Status: fixed.

11. **Playwright fixture naming triggered a false-positive hooks lint error**
   - Lint noise blocked full validation even though the fixture code was not React logic.
   - Status: fixed.

## Implemented fixes
- Added shared API auth/ownership helpers in `src/lib/api-auth.ts`.
- Hardened `properties`, `calendar`, `pricing`, `communications`, `compliance-engine`, and `integrations` APIs with auth, validation, and owner scoping.
- Gated dashboard routes with `requireAuth()` in the shared layout.
- Persisted pricing suggestions before dashboard actioning and limited hydration to the active decision window.
- Installed/configured Jest dependencies and updated `jest.config.ts` for Next 16 compatibility.
- Restored unit-test reliability by updating async tests and adding in-memory fallback behavior to `job-engine` and dead-letter queue flows.
- Tightened pricing and lifecycle helper semantics so unit coverage matches real runtime behavior.
- Fixed remaining lint blockers in dashboard client pages and Playwright fixtures.

## Validation
- `npm test -- --runInBand` ✅
- `npm run lint` ✅ (warnings remain in untouched OCR / smart-lock mock code)
- `npm run build` ✅

## Residual non-blocking follow-up
- Optional OCR dependency still warns during build because `tesseract.js` is intentionally absent and the code falls back to mock OCR.
- Some untouched mock/provider modules still emit unused-parameter lint warnings.

## Outcome
The major remaining red/yellow depth issues from these workflows were closed: sensitive endpoints are now authenticated and owner-scoped, pricing/communications actions are durable, tests run again, and the job/integration plumbing fails more gracefully in incomplete local environments.
