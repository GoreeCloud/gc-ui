# Forced-colors progress maintenance evidence

PR #201 retains native progress elements and system Canvas/CanvasText colors
for empty, measured, complete and unknown progress. Vendor-specific
pseudo-elements are separated from the standard indeterminate selector so
an unsupported selector cannot invalidate the common rule. Normal theme
styles, JavaScript and public APIs are unchanged.

The existing Chromium feedback acceptance includes a temporary four-state
matrix with native positions 0, 0.3, 1 and -1, visible outlined tracks,
indeterminate pattern, accessible progress roles/names and an additional
320px screenshot. The original sample is restored afterwards.

Run the supplemental portable check with existing reviewed absolute
GC_PLAYWRIGHT_CORE_MODULE, GC_FIREFOX_BIN and GC_WEBKIT_BIN paths:

    node tests/browser-progress-portable.mjs

It uses a GET-only loopback server, blocks other requests, tests native roles
and positions in normal and forced colors, and explicitly fails if requested
forced-colors emulation is not active. Local captures go to qa/progress-portable.
No installation or network access is needed. Chromium, Firefox 159.0 and
WebKit 27.2 local rendered examples were inspected. This is development
verification, not physical high-contrast, AT, independent visual acceptance,
maintenance release qualification or WCAG certification. The published v1.1.0
artifact remains unchanged.
