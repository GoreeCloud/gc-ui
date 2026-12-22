# Component families

Design direction, December 10, 2026: choose buttons, composers, search bars, menus, toolbars and surfaces by purpose instead of using one treatment everywhere. Novelty alone is not a reason. Shared tokens, accurate glyphs, app-owned colors, rounded geometry and the prohibition on generic cards still apply.

| Family | Required repertoire and intended uses |
| --- | --- |
| Buttons | Primary, secondary, outline, quiet, destructive, icon-only, text/icon, pill, raised, toggle, split primary/action menu and grouped controls. Use clear hierarchy; icon-only needs a name. |
| Composers | Chat/message, AI prompt, correspondence, notes/document, media/attachment and contextual reply. Preserve text, explicitly name fields and actions; do not claim to send/upload/generate without a real authorized service. |
| Search bars | Compact inline, pill, scoped/filterable, global search, command palette, searchable combobox, contextual list filter. Use native search inputs; search and command semantics differ. |
| Navigation | Floating top, bottom viewport/window dock, compact/stacked dock, collapsible rail, segmented route, breadcrumbs; native panel tabs retain tab semantics. See [navigation patterns](NAVIGATION_VARIANTS.md). |
| Context menus | Compact action, descriptive, grouped, split-trigger, selection-specific and keyboard-accessible context actions. Do not require right-click as sole access; native popover/menu controller is the preferred web preview. |
| General components | Lists, trees, tables, inspectors, toolbars, timeline, disclosure, status, segmented choices, dialogs, drawers, content-first workspace, media and forms. Select according to real objects and workflows. |
| Styles | Solid Surface, tonal, outline, quiet Canvas, optional Cloud Lens, compact/comfortable scale, semantic states and app-specific accents. Never use glass or cards as universal wrappers. |

## Rules

Use native controls, visible labels, accessible names, keyboard and focus support, 44px targets, right-to-left layouts, light, dark and forced colors. Never show fake actions, uploads or success. Record why each choice fits the product's main task.

## Status

`lab/component-families.html` shows working examples with local data. Its styles (`lab/component-family-styles.css`), attachment model and adaptive pane controller stay in `lab/`; they are not package exports, because no application uses them yet. The attachment model keeps selected files in memory only. It does not read, upload or validate them.

The shipped action menu accepts `openAt(x, y)` in viewport coordinates for right-click menus. Keep a visible trigger and keyboard access as well.
