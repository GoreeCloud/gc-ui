# GoreeCloud UI — web workspace 0.1.0 development preview

A standalone React 19.3.1 application built with Vite 8.4.2 and canonical GC UI tokens. Includes the revision-pinned identity inventory, two-slot local optical comparison, and eight semantic color roles. The existing Lab remains an engineering reference. No live endpoint, backend, authentication, native binary, synchronization, or release is introduced here.

## Independent local preview

From the repository root with Node.js 24 (or supported Node.js 22.12+):

    cd apps/ui-web
    npm ci --ignore-scripts --no-audit --no-fund
    npm run build
    npm test
    npm start

Open http://127.0.0.1:4173/ on the same machine. PORT is optional (1024–65535). The server listens on loopback only, allows the explicit host (default 127.0.0.1), and serves only the compiled root and exact assets plus /healthz. It is not an authentication or TLS gateway. The preview is not ready for exposure to a public network. Do not change that boundary before operator-specific authentication, TLS, ingress, runtime, rollback and independent deployment qualification. No owner instance is configured, and there are no service requests or uploads from the app.

SVG and PNG comparison operates on local browser files up to 1 MiB, with SHA-256 and image-only decoding. This is not an SVG sanitizer, native mask validator, or visual approval. Use trusted files. Source screening and human acceptance remain separate. The inventory is pinned metadata, not a live product deployment census.

## Browser qualification

From the repository root, after building:

    GC_UI_WEB_ONLY=1 node tests/browser-smoke.mjs

Set GC_CHROME_BIN to a trusted installed Chromium executable if needed. The separate UI web qualification workflow installs the exact lockfile, builds, runs server tests and exercises the compiled app in Chromium. Screenshots are nonpublishing development evidence.

Local evidence, December 13, 2026: compiled app exercised at 1440, 390 and 320 CSS px, including search, filtering, local SVG decoding and rejection, fingerprint display, mask/render changes, reset, token browsing, theme switching and horizontal fit. Inventory and comparison screenshots inspected; compact navigation and mobile inspector access refined and retested. Lower-page surfaces, full assistive-technology testing, native mobile, cross-engine application testing, authenticated deployment and public access remain unqualified.
