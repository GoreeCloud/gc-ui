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
| Viewport floating bottom dock | Mobile primary navigation; use existing bottom controller and safe-area clearance |
| Window-owned floating dock | Multi-panel application windows; existing window-mode implementation |

## Rules

Use one primary navigation pattern per screen. Secondary tabs and breadcrumbs may appear when their level is clear. Prefer three to five main destinations on phones. Use real links with `aria-current` set by the router; use the tab controller for in-page panels. Selection is not authorization. Never hide a focused destination.

## Status

`lab/navigation.html` shows all eight patterns with `lab/navigation-variants.css`. The styles are not a package export. The bottom bar, window bar and collapsible rail use the existing shipped controllers. Native adapters are separate work.
