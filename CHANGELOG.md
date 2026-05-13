# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [Iteration 5] - 2026-05-15
### Added
- Added a first-class Playwright toolchain with npm scripts and CI smoke-test execution for critical routes.

### Improved
- Fixed the E2E health-check fixture import path and gated staging/production deploys on the new browser smoke suite.

## [Iteration 4] - 2026-05-15
### Added
- Added lazy-loaded wrappers for the pricing and communications workbenches to keep dashboard bundles lighter on first load.

### Improved
- Optimized package imports for `lucide-react`, enabled modern image formats, reduced pricing dashboard query fan-out, and removed the optional OCR build warning path.

## [Iteration 3] - 2026-05-15
### Added
- Added security-focused tests covering CSRF validation, rate limiting, legacy auth compatibility, and notification ownership scoping.

### Improved
- Hardened authenticated mutation endpoints with same-origin or CSRF validation and rate limiting on login and registration.
- Scoped notification read mutations to the current user, sanitized sensitive API errors, and tightened public health-check exposure.

## [Iteration 2] - 2026-05-15
### Added
- Added a keyboard-first dashboard command palette with quick navigation across the rental operations workspace.

### Improved
- Improved dropdown, modal, tabs, and data-table accessibility with better keyboard support, focus management, and ARIA semantics.

## [Iteration 1] - 2026-05-15
### Added
- Added repository housekeeping files: `LICENSE`, `.editorconfig`, and this changelog.
- Added targeted dashboard route loading and error boundaries for analytics, properties, compliance, tax, and ISTAT workspaces.
- Added the authenticated iCal sync trigger endpoint to advance channel sync automation.

### Improved
- Improved iCal parsing resilience for folded lines and feed normalization.
