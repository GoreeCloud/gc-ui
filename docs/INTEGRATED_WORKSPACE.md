# Atlas — integrated component workspace reference

Atlas is a fictional local document workspace, not a new GoreeCloud product or a service deployment. It demonstrates the component-diversity and navigation-family requirements in a coherent task-oriented interface.

- A single floating primary navigation surface with native hrefs and route-aware current state, same-document navigation and browser history.
- Flat document list and adjoining inspector, responsive to a stacked reading order on phones. No generic dashboard card grid.
- Pill search, IME-aware filtering, compact/comfortable floating view toolbar using the existing toggle controller, state-aware action menu, and local note composer.
- Document selection, archive/restore, undo of the last archive change, note/draft state retained across in-page routes, keyboard action activation, and focus returned to a reachable target after destructive state change.
- Lagoon accent in this reference; the independent Ember component laboratory remains distinct. No new dependency or Stable public export.

All sample records are synthetic, held in page memory. Reload, changing appearance, or opening a new tab resets them. No file service, upload, backend, account, persistent storage, actual product migration or production authorization is provided. The archive operation is reversible only within the current page. The reference is deliberately modest in scope and is not final consumer visual acceptance.

## Qualification record — December 11, 2026

Combined the green navigation source (PR #246, 6eb2133) and component source (PR #247, 9fa4ad5) on a separate integration branch; resolved six overlapping source/evidence conflicts without dropping either evidence family. Both parent branches independently passed six hosted CI jobs. The combined local targeted Chromium matrix passed 32 navigation, 24 component and four workspace scenarios, and generated 99 required new-family frames. The shell reported browser exit 0; the remote process wrapper reported inconsistent exit 1. Re-ran the four workspace cases after refinements; shell again reported 0. The source/contract suite passed 354 tests. Reviewed seven workspace frames, including revised mobile selected states showing the complete note, reduced header spacing, clearer search placeholder, and synthetic RTL/200% root-font-size. Verified in-page route state, note retention, archive visibility, undo and browser history. Evidence tests require all 32 navigation, 60 component and seven workspace frames; the previous gates remain intact. Hosted combined CI, actual browser zoom, translated UI, independent device and visual acceptance, native integration and downstream adoption remain unverified.
