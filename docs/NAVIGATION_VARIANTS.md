# Navigation bar patterns

Design direction, December 10, 2026: navigation bars look floating, inset, rounded and compact, and each product picks the pattern that fits. Floating describes the look, not fixed positioning.

| Pattern | Use |
| --- | --- |
| Floating top bar | Websites and broad section navigation |
| Inline compact dock | Short destinations in constrained workspaces |
| Stacked icon/label dock | Touch-first primary destinations |
| Segmented route bar | Peer views that genuinely have different routes |
| Contextual path | File and location hierarchy; native links plus current text |
| Floating collapsible rail | Desktop/tablet primary navigation; retain existing rail controller |
| Viewport floating bottom dock | A few main places on phones; use existing bottom controller and safe-area clearance |
| [Phone sidebar](SIDEBAR.md) | Many places, or lists that grow, on phones; twelve layouts and six looks |
| Window-owned floating dock | Multi-panel application windows; existing window-mode implementation |

## Phones: bottom bar, sidebar or both

Founder direction, December 25, 2026: a mobile app can use a bottom bar, a sidebar, or both, whichever makes sense for that app. None of them is the default.

- **Bottom bar:** a few places that people switch between often.
- **Sidebar:** many places, or lists that grow, such as chats, projects or folders.
- **Both:** the bar holds the few main places and the sidebar holds the rest. They do not repeat the same list.
- **One place only:** neither.

A phone sidebar opens from a visible button, not only from a swipe. It closes with the back action, Escape or a tap beside it. While it is open, the page behind it cannot be used, and focus returns to the button when it closes. It looks floating and rounded, like the bottom bar.

The shared web and Android libraries have both. [The phone sidebar](SIDEBAR.md) is frosted glass unless an app picks another look, and opens over the page unless the app lets the page move aside.

## Rules

Use one primary navigation pattern per screen. A bottom bar together with a sidebar counts as one when they hold different places. Secondary tabs and breadcrumbs may appear when their level is clear. Prefer three to five destinations in a phone bottom bar; a sidebar can hold more. Use real links with `aria-current` set by the router; use the tab controller for in-page panels. Selection is not authorization. Never hide a focused destination.

## Status

`lab/navigation.html` shows every pattern except the phone sidebar, which has `lab/sidebar.html`, with `lab/navigation-variants.css`. The styles are not a package export. The bottom bar, window bar and collapsible rail use the existing shipped controllers. Native adapters are separate work.
