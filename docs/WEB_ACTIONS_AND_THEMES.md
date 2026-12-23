# Shared actions and theme studio

Lab source only. Nothing here is a package export, and no application uses it yet.

## Shared actions

`lab/action-workspace.html` is a sample review queue. Its toolbar, menu, keyboard shortcuts and command palette all use one list of actions, so an action has the same name, availability and result everywhere.

| File | Purpose |
| --- | --- |
| `action-registry.js` | The list of actions and their availability. An action cannot run twice at once |
| `action-surfaces.js` | Connects buttons, menus, the palette and shortcuts to that list |
| `action-history.js`, `action-trail.js` | Bounded undo and redo for local changes |
| `pulse.js`, `pulse-deadline.js` | Measured progress with cancel and a time limit |

The application must still check permission for every action, honor cancellation and confirm the real outcome. Undo covers local changes only. It is not an audit log.

## Theme studio

`lab/theme-studio.html` makes a matching light and dark palette. It checks 240 color pairs, including translucent surfaces, and blocks preview, saving and export until all pass. Text and status colors need 4.5:1; outlines and focus need 3:1.

`theme-atlas.js` holds nine optional starting palettes. They change surfaces and text only. App accents, status colors and window controls stay as each application set them. The neutral default does not change.

Themes are saved only when asked, in the browser, up to 12. Damaged saved data is never overwritten. The contrast check does not replace review of real screens.

## Tests

`tests/browser-action-workspace.mjs` and `tests/browser-theme-studio.mjs` run in Chromium, Firefox and WebKit at desktop and phone widths, and right-to-left with 200% text. Screen readers and physical devices are not covered.
