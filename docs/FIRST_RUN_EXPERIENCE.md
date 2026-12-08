# First-run setup and interactive guidance — experimental Design Lab

Every GoreeCloud app and service requires a first-use wizard and interactive tips. The wizard must be premium, elegant and non-card-based. The reference is [First-run Files demonstration](../lab/first-run.html), served from the existing local Design Lab server. It is a lab-only experimental vertical slice, not a public package API, release, production integration or certified design.

## Continuous setup composition

Use a single coherent canvas, with step progress, restrained product-specific identity, readable forms and native controls. Do not use stacked, nested, floating or carousel cards. A compact viewport reflows the same content; no separate card layout. Follow existing tokens, semantic colors and accessibility controls. The lab uses neutral tokens, not a new brand palette.

## Behavioral contract

The host determines fresh-profile eligibility and owns a versioned, minimal, profile-scoped setup record. Never persist credentials, permission grants or private data in UI state. Required setup cannot be skipped; optional choices can. Commit completion only after product-owned validation and successful application. Back, interruption and resume preserve legitimate completed inputs. Returning users are not forced through the wizard again. Provide settings access for optional replay, without changing live configuration or duplicating actions. Upgrade education is targeted and does not clear previous completion. A failure to read or save completion must not imply completion or relax security prerequisites.

The lab demonstrates required density selection, back/next, optional appearance, completion, and an interactive search/clear exercise with dismissal and replay. Its state is deliberately in-memory and resets on reload. No storage, remote requests, real files, accounts, identity or consent changes. This is not a production persistence adapter. Tips advance on actual user actions, not a fake tour overlay. Tips cannot grant permissions or replace actual authorization.

## Adoption and acceptance

Use existing GoreeCloud UI authority, Mesh integration boundaries, Identity authorization, Open Sync only for approved continuity, Wardveil validation and GoreeShield minimization. Native and headless products implement equivalent accessible, appropriately interactive flows. Verify fresh profile, resume, required/optional validation, completion write failures, returning profile, upgrades, tip replay, keyboard/touch, focus, themes, forced colors, text scaling and real rendered layouts. Record product-specific evidence. Unit tests cover the prototype reducer and static contract. The existing Chromium smoke harness now additionally exercises the actual first-run lab at desktop, mobile and compact forced-colors viewports, validating required-step feedback, focus, real filtering, clear, dismissal, replay, bounds and 200% text enlargement; source-bound screenshots are captured. A passing run is required before claiming browser acceptance. Human visual review, native adapters and product integration remain separate gates. Stable package exports, tokens, release plans, existing branches and deployment remain unchanged.
