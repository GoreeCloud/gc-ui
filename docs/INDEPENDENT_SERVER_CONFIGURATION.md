# Independent server configuration — experimental design lab

| Document control | Value |
| --- | --- |
| Internal document revision | rev.1 |
| Last edited | 2026-12-09T09:49:43-06:00 |
| Status | Lab-only, not public package API |

Reuse the continuous first-run design, semantic tokens and native controls. Present an empty explicit server origin, distinguish configuration from optional processing permission, show the exact selected destination, and revoke consent on save or clear. No fallback, no automatic discovery, no credentials in server URL, no network or persistent state. Invalid input is rejected and cleared without echoing sensitive text. Local-only operation remains available where supported. The lab accepts a narrow HTTPS DNS origin subset and optional port, not IP literals, arbitrary paths or embedded userinfo. Production clients must use the appropriate source-owned canonicalization contract rather than assume this UI parser enforces security.

The host owns verified configuration commit, trusted instance identity, connection-time Mesh checks, Identity enrollment, GoreeShield purpose/recipient/notice consent and withdrawal, Open Sync recovery and Wardveil evidence. Server selection is not consent or access; UI state cannot authorize processing. Retain previous valid configuration on failed save; show truthful status and require fresh opt-in for a new destination. Never transfer old credentials or data on a server change. Do not store consent or private origin in portable UI preferences by default.

Run `node --test tests/independent-server.test.js` and the existing browser smoke runner. Tests use fictional domains and no requests to those domains. Native platform adapters, actual host persistence, full accessibility/human review, and release qualification remain separate.
