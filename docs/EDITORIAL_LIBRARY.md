# Editorial library reference (deferred lab)

A content-first editorial discovery and read-later reference, not a released
Bookmarks, Music or App Store consumer. Reuses GC UI semantic tokens,
composition rows and reading measure. One original local vector feature,
secondary flat article rows, responsive container-driven stacking, search by
fictional title/topic, separate Discover/Saved preferences, and continuous
reader with explicit text size and return focus. Saved state is only in memory;
reload discards changes. Removing an item while viewing Saved returns focus
to the library heading if its row no longer exists. No actual bookmarks,
remote fetches, indexing, accounts, persistence or production integration.

Run lab/editorial-library.html on the existing loopback Design Lab server.
The existing browser smoke and unfiltered portable cross-engine suites run
the same 12 layout/theme cases with search, filtering, saving/removal,
reader typography, focus and reload assertions. Physical devices, official
Safari, actual screen-reader use and independent visual acceptance are separate.

Find/filter controls use a native optional disclosure; active search and topic
remain disclosed in the result count even when the controls are closed.
