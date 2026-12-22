# Official links in settings — experimental source contract

The founder requires GoreeCloud-controlled applications and services to offer their official website, GitHub profile, product-specific repository and all active official social profiles in settings. Use Settings → About → Official links or the equivalent operator settings for headless services. This repository owns presentation and a reviewable, versioned source projection, not account ownership.

## Status and evidence

The v1 registry is an experimental source-only artifact, not a published SDK or a Stable 1.1 feature. On 2026-12-08 the website domain, GitHub owner profile and the public Launcher and GC UI repositories were confirmed via their respective authoritative service metadata. Six social identities were confirmed in approved project records; only Pinterest had an explicit documented URL. Five destinations remain pending. A documented URL is not evidence of public reachability. Do not infer URLs from handles or present incomplete coverage as compliant.

## Consumption

Use reviewed, pinned source and the pure projectOfficialLinks function to derive nine rows for Launcher. Preserve pending entries with honest text, not fake clickable controls. Treat the registry as trusted, reviewed build-time input, not downloaded configuration or arbitrary user input. The validator checks shape and canonical URL forms; it does not authenticate ownership or establish reachability. Never activate a pending entry, and independently qualify documented destinations before enabling them. Prefer native platform links and explicit user activation, visible external-link semantics, keyboard/touch and assistive technology support. No automatic requests, embedded social content, tracking parameters, credential-bearing links or background sync. Keep the settings readable offline. Do not disclose private repository identity.

## About reference

`lab/application-about.js` renders build details and these links with host-supplied metadata; pair it with `lab/application-about.css`. `lab/about/` shows it with synthetic metadata. Chromium checks cover fit at 320, 390 and 1440 px, 44 px link targets and that only confirmed links are clickable.

## Release boundaries

This branch adds source registry, pure projection, and tests only. No package exports, installed artifacts, native SDKs, settings UI, production deployment, release plan or Stable acceptance scope are changed. Before any consumer migration, confirm all active destinations, review security and accessibility, qualify the real platform settings and add per-consumer acceptance evidence. New official accounts require a reviewed registry revision and matching tests. Unknown products remain explicitly pending until their public repository mapping is verified.

Run `node --test tests/official-links.test.js` for the focused source contract.
