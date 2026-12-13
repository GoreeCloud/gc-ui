# Self-hosted UI application — deployment contract

Status: architecture direction, not a deployed application or supported native binary. The existing UI laboratory and native foundation packages remain development and reusable component references.

## Application boundaries

- Proposed web frontend: React, using the shared GC UI design system. Choose and verify the actual dependency versions during implementation. The standalone browser laboratory is not the production frontend.
- Proposed Android client: Kotlin and Jetpack Compose, using the native GC UI foundation. Evaluate other supported native targets separately; web or PWA delivery is not a substitute for a required native client.
- A native client is installed on a device; operator-hosted web and service endpoints are accessed over HTTPS. Introduce backend endpoints only for features that require them; keep local tools operational offline.
- Use a deployment-specific origin supplied explicitly by the operator. Examples may use reserved domains such as https://ui.example.invalid. There must be no production origin default, owner infrastructure fallback, automatic enrollment, or implicit access entitlement in source, distributables or CI.

## Admission requirements

Implement deployable server components, documented configuration, least-privilege credentials and independent setup before claiming a supported self-hosted release. Prefer an appropriate qualified container runtime, with a documented supported fallback. Keep development/staging/production separate. Scope public ingress to authorized application flows, never administrative services. Verify trusted TLS, server-side authentication and authorization, independent installation, denied access, health, rollback, accessibility and actual web/native behavior. Do not expose the experimental lab or private development artifacts as a production application. No backend, host-specific configuration or deployed endpoint is introduced by this document.
