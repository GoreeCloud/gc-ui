# Content-first composition primitives

**Status:** deferred preview, not Stable or released. A reusable opt-in stylesheet extracted from Workflow Atlas, separate from the accepted release baseline. No new dependencies or JavaScript runtime.

## Consumption

Import `@goreecloud/ui/tokens.css`, `@goreecloud/ui/components.css`, then `@goreecloud/ui/compositions.css` in a consumer built from this reviewed candidate. The last import is not available in the published Stable baseline. Use `gc-composition` on an ancestor of the layout; the rules do not apply without that explicit opt-in. Retain native semantic elements, labels, focus, contextual actions and app-specific identity. The preview can be removed without altering the legacy foundation imports.

| Class | Purpose |
| --- | --- |
| gc-compose-toolbar | Wrapping contextual actions and aligned output |
| gc-compose-split | Two-pane layout, stacked on narrow screens |
| gc-compose-detail | Continuous detail pane with logical separator |
| gc-compose-rows | Flat semantic list with dividers |
| gc-compose-row-action | Full-width row button and selected state |
| gc-compose-table | Semantic table typography and wrapping |
| gc-compose-timeline | Chronological layout, compact single column |
| gc-compose-controls | Wrapping action controls with touch-minimum token |
| gc-compose-metrics | Three aligned unboxed metric regions |
| gc-compose-media-strip | Three-column media selection strip |
| gc-compose-stage | Bounded continuous visualization surface |
| gc-compose-reading | Readable content measure |

Example (requires the explicit styles above):

```html
<div class="gc-app gc-composition">
  <div class="gc-compose-split">
    <nav aria-label="Documents"><ul class="gc-compose-rows">
      <li><button class="gc-button gc-button--quiet gc-compose-row-action"
        type="button" aria-pressed="true">Garden notes</button></li>
    </ul></nav>
    <article class="gc-compose-detail"><h2>Garden notes</h2><p>Sample content.</p></article>
  </div>
</div>
```

The button is a markup illustration; actual consumers must supply selection behavior, focus restoration, permission checks and honest availability. The stylesheet does not implement them. Use existing qualified controllers when appropriate. Split behavior is viewport-based, not a container-query guarantee; dense tables, very long translations, different metric counts and embedded surfaces require consumer-specific validation.

## Evidence

Behavioral revision `68063589179b4763fe78a8831a7722ea994e885e` was independently retrieved and tested on the authorized laptop. Three Node contract tests passed. Chromium, Firefox and WebKit each passed all 120 Atlas layout combinations (360 total), functional assertions, and explicit scope-isolation plus responsive split checks. All 90 newly captured light-mode screenshots (390 and 1440 CSS px, 15 specimens, 3 engines) were byte-identical to matching previous checkpoint screenshots. This supports visual preservation in the measured states, not general VFS or VQ-11 acceptance. No new screenshot review, physical-device, assistive-technology, full RTL, real zoom, or native-adapter acceptance is implied.

The previous Atlas draft #233 passed six hosted checks at b99af06281d6a80dc942cf59a017d3711caab610. This separate stacked branch changes the candidate package export map and classifies the new path as deferred preview; the frozen Stable exports and all release gates remain unchanged. No publication, consumer migration or deployment. Exact-head hosted CI and offline package qualification remain pending.

## Compact collection/detail reference

The Atlas Library specimen now presents one focused destination on compact
viewports: collection first, selection opens detail, Back restores the selected
row, and detail/selection survive switching workflow examples. On wide screens
the list and detail coexist; narrowing preserves the focused pane and widening
restores both panes without retaining focus on a hidden Back control. Native
buttons, explicit hidden semantics, and heading focus preserve keyboard access.
This lab implementation does not change the shared CSS primitive contract or
published runtime API. Consumer integration must implement its own route/history,
authorization, scroll continuity, native accessibility and real content validation.
