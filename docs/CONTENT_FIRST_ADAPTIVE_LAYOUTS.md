# Content-First Adaptive UI (CAUI) — layout selection contract

Status: development guidance under GoreeCloud UI; no independent design system, runtime API, released feature, or consumer acceptance. Governing authority: OpenCloud Directive.md §11, Purpose-Driven Application Interface Design, Exceptional UI Craftsmanship, and Professional Visual-Quality Audit standards. VQ-11 is mandatory and non-waivable.

## Compose around the task, not the container

Use the existing Cloud Canvas / Cloud Surface / Cloud Lens hierarchy, canonical typography, semantic tokens, native-first controls and applicable platform standards. Use the product's distinct approved color identity, explicit user appearance choices, neutral readable content, and purposeful depth. Content-first is the governing philosophy; list, table, workspace, timeline and other layouts are task-specific expressions, not competing themes. Rounded windows, controls and legitimate floating navigation remain required where applicable; they do not justify rounded containers around every content item.

See the [machine-readable layout catalogue](../registry/content-first-layouts.v1.json). Select a primary layout per workflow, not a single imposed layout per application. Combine layouts where they serve distinct tasks, preserve navigation and selection, and maintain keyboard, touch and assistive-technology access. On compact screens recompose into an equivalent workflow rather than merely shrinking desktop content.

| Primary task | Layout | Examples (illustrative; not verified adoption) |
|---|---|---|
| Read or write | Document / editorial | Notes, Documents |
| Browse or triage | List / split workspace | Drive, Mail, Vault, Keyring |
| Compare or administer records | Data | Finance, Projects, Database, Backup |
| Work on an artifact | Tool workspace | PDF, Code, Terminal |
| Connect or manipulate objects | Canvas / spatial | Mesh, Home |
| Follow events or schedule | Timeline / calendar | Health, Open Sync, Calendar |
| Communicate | Conversation | Teams |
| Browse media or capture/play | Gallery / immersive | Photos, Movies, Camera |
| Respond to system conditions | Monitoring | Wardveil, Gateway, Home |
| Find and invoke actions | Command | Terminal, Browser |

## Surface admission

Generic card dashboards, repetitive rounded tiles, nested cards, and boxed navigation are prohibited. Prefer meaningful headings, alignment, spacing, semantic list/table structure, dividers, contiguous workspaces and contextual actions. Do not evade the rule by calling cards panels, modules, bento blocks or widgets. Media thumbnails represent content and are not automatically cards.

A discrete surface is allowed only for documented functional purpose such as a modal, isolated security boundary, contextual popover or content preview. Identify the separation needed, why continuous layout is insufficient, the correct material role, accessible interaction and alternatives. This is not a waiver of VQ-11.

## Consumer workflow and evidence

1. Identify primary task, content type, supported devices, input methods and permission boundaries.
2. Select primary layout and justify secondary layouts, compact behavior, navigation, focus restoration and action hierarchy.
3. Reuse GC UI tokens and qualified components; retain required native framework and app-specific color identity. Do not weaken GoreeShield privacy, Wardveil security, Identity authorization, Mesh orchestration or Open Sync state continuity. Do not imply integration without evidence.
4. Build with meaningful content and all applicable empty, loading, failure, offline, recovery and permission states. Preserve user content and selection on layout transitions. Test keyboard, touch, screen-reader semantics, text scaling, forced colors, contrast, reduced effects and directionality.
5. Collect actual source-linked whole-workflow screenshots and functional evidence. Apply existing VFS and VQ-11 gates; no automated catalogue check can certify visual quality. Correct and recapture defects. Record unresolved states and independent human acceptance where required.

The catalogue is deliberately source-only and does not alter the frozen web package, approved release artifact, native SDK, existing layout CSS or independent release gates. Product examples are guidance, not a migration inventory. This contract does not supersede the pending workspace/media redesigns or resolve their visual rejection. See [issue #193](https://github.com/GoreeCloud/gc-ui/issues/193), [PR #194](https://github.com/GoreeCloud/gc-ui/pull/194), and [PR #195](https://github.com/GoreeCloud/gc-ui/pull/195). Adopt only after protected review and evidence; no release or deployment is implied.
