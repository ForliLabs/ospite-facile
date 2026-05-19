---
title: Contributing
sidebar_position: 1
description: How to contribute to Ospite Facile — setup, conventions, PR process.
---

# Contributing

Pull requests are welcome — from typo fixes to new compliance modules. This guide walks you through the workflow.

## Setup

```bash
git clone https://github.com/ForliLabs/ospite-facile.git
cd ospite-facile
npm ci
cp .env.example .env
# fill in three secrets (see Getting Started)
npx prisma db push
npm run dev
```

## Pick something to work on

- **Good first issues** are labeled `good-first-issue` on GitHub.
- **Compliance contributions** (new municipality, new region) are especially welcome — the data lives in `src/lib/data/` and rarely needs code changes.
- **Documentation improvements** are first-class contributions; the docs site is in `website/`.

## Conventions

- **TypeScript strict mode.** Run `npx tsc --noEmit` before pushing.
- **ESLint clean.** `npm run lint` must pass.
- **Tests for new behaviour.** Use Jest (`__tests__/`) for unit/integration, Playwright (`e2e/`) for full flows.
- **Conventional commits.** `feat(compliance): add Ravenna tax rules` / `fix(api): handle missing CIN`.
- **Small PRs.** Aim for < 400 changed lines. Split big work into stacked PRs.

## Code style

We rely on ESLint + Prettier. The defaults you'll notice:

- 2-space indentation.
- Single quotes (`'`) for strings, double quotes only inside JSX.
- Trailing commas on multiline literals.
- `import type { ... }` for type-only imports.
- Named exports preferred; default exports only for Next.js pages.

## Testing

```bash
npm test                # Jest
npm run test:coverage   # with coverage
npm run test:e2e        # Playwright
```

A PR without tests for new behaviour will be asked to add them. Tests live next to the code they exercise (`__tests__/<module>.test.ts`).

## Adding a new municipality

1. Add an entry to `src/lib/data/municipalities.ts` with the tax rules.
2. Cite the source (link to the comune's official tariff page) in the JSDoc comment.
3. Add a fixture and a test in `__tests__/tax-calculator/`.
4. Run `npm test -- tax-calculator` and confirm it passes.
5. Open the PR with the `compliance` label.

## Reviews

We aim to respond to every PR within 3 business days. Reviews focus on:

- Correctness (does it do what it claims?)
- Compliance accuracy (for regulatory PRs, citation required)
- Test coverage
- Readability — code is read more than written

## Releasing

Maintainers handle releases. The release script tags `vX.Y.Z` on `main`, generates a changelog entry, and triggers the production deploy.

## Code of conduct

By participating you agree to the [Code of Conduct](./code-of-conduct).
