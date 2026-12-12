# Fluid Experience — development integration plan

Owner-requested upgrade direction, December 11, 2026. Source-development plan only; authoritative project documentation and work management remain in their designated services. The published Stable web scope is unchanged. No new platform qualification or publication is implied.

| Track | Scope and existing work |
| --- | --- |
| FE-01 | Isolated 1.1.1 maintenance, #202 and #250; no feature expansion in the maintenance line. |
| FE-02 | Native experience, #8 and #252–258; Android Material 3 Expressive and shared Compose, Flutter, approved desktop and Apple adapters. |
| FE-03 | Adaptive workspaces, #222, #232–236, #248; responsive panes, inspectors, windows and restoration. |
| FE-04 | Shared action coordination across command palette, toolbar, menus, keyboard and bulk interactions. |
| FE-05 | AI composer, artifact and execution feedback, reuse #251. |
| FE-06 | Cross-device state and optional handoff via separately qualified Open Sync. |
| FE-07 | Relevant universal settings, About, support and onboarding; #224–226, #239–245. |
| FE-08 | Purposeful visualizations, real data, accessible alternatives and freshness. |
| FE-09 | Terminal experience, #200; machine output, NO_COLOR and bounded safe diagnostics. |
| FE-10 | Specialized media, file, editor, monitoring and productivity components driven by consumers. |
| FE-11 | Studio inspection, previews, icon atlas, theme and version comparisons, visual evidence. |
| FE-12 | Consumer pilots and adoption evidence, #13, #237–238. |

Preserve original design authority, content-first composition, compact floating navigation, rounded geometry, accurate glyphs, product-specific color defaults and explicit user preferences. Use meaningful motion with reduced-motion alternatives. Never equate UI state with Identity authorization or Mesh execution; preserve privacy, security, and service responsibilities. Native, consumer, browser and release evidence are separate.

## FE-04 — first source-only integration increment

`lab/action-registry.js` is a development-only module with types and automated tests. It uses the actual `matchesCommand` and the existing palette's `onSelect(button, {signal})` contract. Define actions with trusted IDs, labels, keywords, supported surfaces and host callbacks. Project only visible actions into native controls using textContent; put IDs in data-gc-command and search terms in data-gc-keywords. For non-enabled states and busy actions, use truthful status and disabled controls. Refresh projection on host state changes; do not treat stale controls as permission. The registry rechecks availability when invoked and maintains a shared lock until the host callback settles.

```js
const registry = createActionRegistry({actions, availability});
const palette = initCommandPalette(dialog, {
  onSelect: createPaletteActionHandler(registry)
});
```

The handler rejects non-completed results so the existing palette does not close as though work succeeded. Toolbar/menu integrations call registry.invoke with their own explicit surface and signal and present the returned status. The host must independently authorize each operation, honor cancellation, prevent durable duplicate side effects, and own recovery. Cancelling a presentation session does not prove an external operation stopped. Scope one registry to the owning application context; never share it across accounts. There is no network, storage, new dependency, package export or new UI styling. Tests use the real palette controller with a controlled DOM test double; native browser and consumer validation are not yet established. Rollback: remove this isolated development module, declarations and tests; no released package migration required.

The next increment should integrate a purpose-built reference workflow, inspect actual rendered evidence, add real browser/keyboard/RTL scenarios, and bind applicable feedback lifecycle roles without duplicating existing components. Only individually qualified APIs may be considered for release.

## FE-04 — functional action workspace increment (December 11, 2026)

Open `/lab/action-workspace.html` from the repository's local static server. This isolated reference uses fictional review-queue metadata, selectable rows, bulk mark/reopen, a native action popover and the existing searchable Ctrl+K command palette. Each surface dispatches through one registry. Availability reflects the live selection; refreshing is a bounded local task with explicit cancellation and preserves review decisions. Cross-device synchronization is visibly planned, not connected. The Lagoon accent is a reference-specific preset, not a universal brand choice. The layout uses one continuous list with compact controls and rounded functional overlays; no generic card grid or new tokens.

Local verification on Node 24.19.0 with existing Playwright Core 1.64.1: `npm run check` passed 381/381; the dedicated browser script passed 9/9 scenarios on Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2. Each engine exercised 1100×780 desktop/light, 390×844 phone/dark and 390×844 RTL with 200% CSS root font scaling. Checks include selection-dependent availability, bulk changes, native menu focus restoration, Ctrl+K and Enter, planned action state, cross-surface busy state, palette cancellation, retained review decisions, document overflow and absence of page errors. The 27 queue/menu/palette PNG captures were assistant-inspected in contact sheets. Refined mobile row geometry avoids forcing every review state onto its own row. Enlarged text naturally increases vertical scrolling; no human visual approval, native browser zoom, physical-device or assistive-technology certification is asserted. The dedicated browser test is now included in the existing three-engine hosted CI job using its existing pinned toolchain; hosted exact-head results remain independently required.

Remediation: the initial Chromium workflow exposed a real cancellation timing gap: Escape closed the dialog, but the local refresh sometimes finished before the existing deferred close handler delivered cancellation. The reference now handles non-composing Escape and the native cancel event by calling the palette's explicit close method; no shared controller or stable package change was needed. The cancellation regression passed in all nine scenarios. The prototype's cooperative abort does not guarantee cancellation of future external operations. Scope remains local-only advanced preview; no new package exports, dependencies, persisted state, network execution or released consumer changes. Rollback is a revert of the reference increment and its CI coverage, without modifying the published baseline.

## FE-04 — reusable action surfaces and scoped shortcuts (December 11, 2026)

The previous reference commit 5951fe37ba2e40b4f60329908ff5046bdc1357b6 passed all six hosted checks (run 48902059621). This successor extracts source-only `lab/action-surfaces.js` and its declarations. `createActionSurfaceAdapter` centralizes the start/settlement presentation refresh, shared menu/palette handler, and trusted control projection without introducing a second execution registry. Unknown or hidden actions clear labels and are disabled and hidden; absent palette items leave native command discovery until their action is visible again. Hosts own control creation, focus recovery when removing currently focused controls, state changes, and `palette.refresh()` after projection; existing controllers still own modal/menu behavior. A presentation observer exception cannot convert an operation's result to success or disrupt cleanup; hosts should diagnose presentation failures independently. No new runtime dependencies or public package exports.

`bindActionShortcuts` coordinates explicit Control/Meta chords inside an owning workspace. It rejects duplicate chords and the existing unshifted Ctrl/Meta+K palette binding, ignores default-prevented, repeated, composing, AltGraph/Alt, simultaneous Control+Meta and text-editing events, checks host overlay state and aborts its own pending operations on disposal. The reference exposes Mark reviewed via Ctrl/Command+Shift+Enter when focus is inside the queue, with an on-screen hint, aria-keyshortcuts and ordinary button/menu/palette alternatives. No global OS shortcuts, shortcut customization, persisted preferences, native keyboard-layout certification or durable side-effect cancellation are implied. Host authorization remains independent.

Review found two reuse risks: previously each surface duplicated projection/settlement logic, and hidden commands could remain in the palette's native discovery if only their labels were cleared. The adapter replaces duplicated logic and removes absent commands from discovery; explicit host refresh restores query-dependent visibility. Shortcut collisions and stale post-disposal feedback are covered by regressions. Rollback is revert of this source-only increment. All eight new focused tests and the complete 389/389 source/contract tests passed on Node 24.19.0. All nine dedicated Chromium/Firefox/WebKit scenarios passed, including both Control and Meta shortcut invocation and suppression while the palette search is focused. Twenty-seven final renders were reviewed via contact sheets; compact queue, functional overlays, dark appearance and enlarged RTL layout remain coherent at the tested sizes, with increased scrolling at enlarged text. Human acceptance, physical devices, translated RTL, OS-reserved shortcut behavior and native/consumer integration remain unqualified. Hosted exact-head checks are required for the successor.
