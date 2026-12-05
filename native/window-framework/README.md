# GoreeCloud Window Framework — experimental profile foundation

Mandatory subsystem of GC UI, founder direction 2026-12-05. Governance lives in OpenCloud Directive.md §11. This is a source-only initial profile contract, not a native window adapter or public Stable API.

The pure JS reference parser accepts bounded JSON text (4096 UTF-16 code units), schema version 1, six style roles, system/light/dark appearance, canonical nonzero radius roles, compact/comfortable density, toolbar/status visibility, system/solid effects and system/reduced motion. Unknown fields and invalid types fail closed. It does not accept arbitrary colors, executable content, window coordinates, control placement or permissions. Consumers retain approved product palette and mandatory command nodes. Import does not perform storage, sync, native actions or network calls. JSON duplicate names follow standard JSON.parse last-value semantics; a strict cross-language duplicate-key policy remains to be qualified before native import interoperability.

The resolver defaults to native chrome unless the trusted host adapter explicitly reports all action, movement/resizing and accessibility capabilities. Real host actions and actual state remain the adapter's responsibility. System reduction preferences override optional effects. No security authorization is derived from profile data.

Run `node --test tests/window-framework-profile.test.js` from a reviewed checkout. This source-only increment leaves Stable exports unchanged. Next: Qt Quick 6.12.0 implementation and independent Wayland/X11 runtime fixture; then Flutter/Slint adapters, Window Studio and migration evidence. Reuse issues #8 and #13, existing WCN and web shell, and release controls. No desktop compositor changes or release promotion.
