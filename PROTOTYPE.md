# Configurator v0.3 candidate

Dependency-free ES modules. The public core contains no real client assets or pricing. The synthetic shed demo proves a second industry with the same estimator and browser wizard.

- src/estimate.mjs validates the complete catalog (including hidden fields) before calculation. USD integer cents; manual quote amounts are null or omitted, not zero. Fields are ordered, unique, and use number, choice, or multi types. Conditions may reference earlier number or choice fields, never later or multi fields. Numeric quantities are bounded nonnegative integers, with positive integer steps. Included quantities cannot exceed the minimum. For visible valid numeric selections, an omitted or null unitPrice requires a manual quote; explicitly set unitPrice:0 for deliberately nonpriced quantities. Hidden and invalid numeric selections do not add quote items. Unknown option IDs and malformed selections do not contribute to the subtotal.
- src/wizard.mjs mounts on the documented demo DOM IDs; accepts catalog, groups, titles, summaryTitle and optional onEstimate callback. Groups must cover every field exactly once and dependencies must not appear in later steps. Visibility follows the estimator's effective selections, including defaults.
- demo/ contains a standalone static demonstration with synthetic data. The two runtime modules in demo/ must match src/ byte for byte.
- Run node --test test/estimate.test.mjs (Node 22+) and node test/smoke.mjs with an installed Chromium-family browser (Edge, Chrome or Chromium); use BROWSER_PATH for an explicit executable, otherwise search supported installed locations and PATH. Smoke uses an isolated temporary profile, loopback HTTP and strict self-only script/style CSP.
- No backend, personal data, real quote requests, accounts or analytics. No release or deployment before independent exact-head review and required checks.

Not yet a general-purpose catalog editor, production quoting API, engineering validator, or international currency engine. Catalog contract is intentionally limited; future changes require migration and regression evidence.

Keyboard selection, focus on invalid input, accessible error association, and local summary export are implemented. Browser checks are targeted, not a complete WCAG conformance audit.
