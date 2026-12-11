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
