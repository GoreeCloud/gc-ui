# Cloud Lens optical materials — experimental preview

This is a lab-only extension of existing Cloud Lens materials, inspired by Glisse (https://github.com/0kzh/glisse). It adds soft, frosted, luminous and solid examples without altering the stable web candidate, public exports, default appearance or existing tokens. Open `lab/glass-preview.html` from the repository's local HTTP server.

The preview uses native CSS blur and token-derived optical rims, not true refraction or copied shaders. No React dependency, upstream code, telemetry, storage or external asset is added. Explicit transparency and resource preferences, OS increased contrast, reduced transparency, reduced data and forced colors suppress the enhanced treatment. No animated shader or motion is introduced. Existing semantic roles retain authority.

Glisse integration is deferred pending review of source, dependency integrity, license and shader provenance, and an isolated browser/performance/security evaluation. Its claimed performance is not a GoreeCloud benchmark. Native equivalents require separate Android/Linux acceptance. No Stable release, package publication or consumer deployment is implied.

Acceptance before production: exact candidate CI, real Chromium/Firefox/WebKit computed styles and visual review, contrast on varied backgrounds, keyboard and screen-reader review, unsupported-renderer fallback, GPU/power profiling and founder acceptance. Keep this preview separate from Stable 1.0 issue #85 and draft PR #156.
