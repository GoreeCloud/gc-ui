# Document workspace reference

`lab/workspace-preview.html` combines the navigation and component families in one fictional document library: search, a list with details, local notes, archive with undo, and a menu. On narrow screens it shows either the list or the details, and Back returns focus to the opened row.

`lab/adaptive-pane.js` controls which pane is visible and where focus goes. It holds no application state, allows one owner per pane, and restores the original state on `destroy()`.

Everything is local sample data. Notes and archive changes last until the page is reloaded. Chromium, Firefox and WebKit run the workflow in continuous integration. Screen readers, physical devices and application adoption are not covered.
