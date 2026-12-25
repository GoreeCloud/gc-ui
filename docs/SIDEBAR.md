# Phone sidebar

A floating sidebar for places that do not fit a bottom bar. The founder approved six layouts and four looks on December 25, 2026. An app picks what fits it; [bottom bar, sidebar or both](NAVIGATION_VARIANTS.md#phones-bottom-bar-sidebar-or-both) says when.

**Status:** in the source for the web and Android, not released, not used by an app yet. The web part is a preview: its names can still change. See [what was checked](#what-was-checked).

## Choose

| Layout | Fits | Web | Android |
| --- | --- | --- | --- |
| List | A fixed set of places and a few folders | `gc-sidebar` | `Tall` |
| Two columns | Several kinds of things, each with its own list | `gc-sidebar--columns` | `Columns` |
| Folder tree | Folders inside folders | `gc-sidebar__node` rows | `GoreeSidebarFolder` |
| Search on top | Long lists that keep growing | `gc-sidebar__search` | `GoreeSidebarSearch` |
| Slim | Up to about eight places, most of the page in view | `gc-sidebar--slim` | `Slim` |
| Low | One-hand use, above a bottom bar | `gc-sidebar--low` | `Low` |

| Look | Web | Android |
| --- | --- | --- |
| **Frosted glass, the default** | nothing to add | `Glass` |
| Plain | `gc-sidebar--plain` | `Plain` |
| The app's color | `gc-sidebar--color` | `Color` |
| Artwork at the top | `gc-sidebar--art` | `Artwork` |

An app that is unsure gets frosted glass. Glass turns solid when the person asks for more contrast or less transparency, in battery saver, where the device cannot blur, and when the app turned glass off.

The sidebar opens over the page. An app can let the page move aside instead.

## Web

Load `tokens.css`, `components.css` and `sidebar.css`.

```html
<button class="gc-sidebar-opener" id="menu" aria-label="Open sidebar">…</button>
<dialog class="gc-sidebar" id="sidebar" aria-label="Memos">
  <div class="gc-sidebar__head">
    <img class="gc-sidebar__icon" src="icon.svg" alt="">
    <div class="gc-sidebar__name"><h2>Memos</h2><p>64 memos</p></div>
    <button class="gc-sidebar__close" data-gc-sidebar-close aria-label="Close sidebar">…</button>
  </div>
  <nav class="gc-sidebar__places" aria-label="Memos">
    <a class="gc-sidebar__row" href="/memos" aria-current="page">
      <gc-icon name="grid"></gc-icon><span class="gc-sidebar__label">All memos</span><span class="gc-sidebar__count">64</span>
    </a>
    <div class="gc-sidebar__section"><h3>Labels</h3></div>
  </nav>
  <div class="gc-sidebar__end"><a class="gc-sidebar__row" href="/settings">…</a></div>
</dialog>
```

```js
import { initSidebar } from "@goreecloud/ui/sidebar";
const sidebar = initSidebar(dialog, button);          // opens over the page
initSidebar(dialog, button, { aside: true, page });   // the page moves aside
```

- **The app** sets `aria-current`, decides what a person may see, and calls `dispose()` when it removes the sidebar.
- **Folders:** a `<button data-gc-sidebar-branch aria-expanded aria-controls>` before the link shows and hides the list with that id.
- **Search:** `<input type="search" data-gc-sidebar-search aria-controls>` filters the links in that list. Wrap sections in `data-gc-sidebar-group`, so an empty one disappears, and add `<p role="status" data-gc-sidebar-empty="No label with that name">`.
- **Two columns:** put `gc-sidebar__tab` buttons in a `role="tablist"` inside `gc-sidebar__rail` and use `initTabs`.
- **Low:** put the button and the bar together in `gc-bottom-dock`. The sidebar finds the bar and stays above it.
- **Page aside:** the app sits in a `gc-sidebar-page` element beside the dialog and scrolls in a [scroll frame](COMPONENTS.md#keep-the-bar-still-while-scrolling) inside it. Add `gc-sidebar--aside` to the dialog.
- **Colors:** the app's color comes from its accent. `--gc-sidebar-color`, `--gc-sidebar-on-color`, `--gc-sidebar-selected` and `--gc-sidebar-on-selected` replace it. Keep each pair at 4.5:1 contrast.
- **Back:** current browsers close a dialog with the back action. In older ones the sidebar uses one history entry while it is open. `back: false` turns that off for a router that cannot live with it.

`lab/sidebar.html?layout=tree&theme=dark` shows every layout with sample content. The query also takes `look`, `accent`, `aside=1`, `bar=1`, `dir=rtl` and `open=1`.

## Android

```kotlin
val sidebar = rememberGoreeSidebarState()
GoreeSidebar(sidebar, name = "Memos", sidebar = {
    GoreeSidebarHeader("Memos", detail = "64 memos", icon = { AppIcon() })
    GoreeSidebarList {
        item { GoreeSidebarItem("All memos", onClick = ::showAll, selected = true, count = "64") { AllIcon() } }
        item { GoreeSidebarSection("Labels", addLabel = "New label", onAdd = ::addLabel) }
    }
    GoreeSidebarEnd { GoreeSidebarItem("Settings", ::showSettings) { SettingsIcon() } }
}) {
    MemosPage(menu = { GoreeSidebarButton(sidebar) })
}
```

`layout`, `look`, `pageAside` and `colors` change it. With `Low`, use `GoreeSidebarBar` as the bottom bar: it holds the button and tells the sidebar how high it is. For two columns, put a `GoreeSidebarColumns` in the sidebar. An entry with `opensPage = true`, such as Home, is a place of its own: choosing it closes the sidebar.

## Rules both follow

- A button that people can see opens it. A swipe alone is not enough.
- The close button, a tap beside it, a swipe toward the edge, the back action and Escape close it. A tap on a place goes there and closes it. Slim has no room for a visible close button; the keyboard and a screen reader still find one.
- While it is open, touch, the keyboard and a screen reader cannot reach the page behind it. Focus returns to the button.
- Rows are at least 52 px high, 8 px stay free at the edges, and at least 56 px of the page stay free to tap.
- Names wrap with large text and are never cut off. Only the list scrolls.

## What was checked

**Web, December 25, 2026,** with `tests/browser-sidebar.mjs` in Chromium, Firefox and WebKit: all six layouts in light and dark at 390 and 320 px, every way to close, history steps, search, folders, two columns, right to left, text at 200%, the four looks, the page moving aside, and every solid stand-in for glass. The colors of every look are tested for at least 4.5:1 contrast.

**Android:** `GoreeSidebarOnDeviceTest` runs on an Android 16 emulator: every layout with every look, back, a tap beside it, swipes in both directions, the page behind it, the bar under a low sidebar, large text and rotation. One test reads the real pixels, so missing glass fails.

**A real phone, December 25, 2026:** a OnePlus N200 with Android 17. Pictures of every layout and look in light and dark, the page moving aside, and text at 200%. The button, back, a tap beside it, a swipe, a small drag, the X and choosing a place all did what they should, and every target was at least 48 dp. Opening and closing it: 4.5% late frames with glass and 3.5% with the plain look. Text at 200% showed that long names in the narrow column of two columns had too little room. They now stay whole; that fix was tested on the emulator, not on the phone.

**Not checked:** TalkBack, VoiceOver and other screen readers, a hardware keyboard on Android, Safari on an iPhone, and the back action pressed by a person in a phone browser.
