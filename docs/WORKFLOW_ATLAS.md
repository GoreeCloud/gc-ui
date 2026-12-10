# Workflow Atlas — experimental content-first reference

This is a source-only laboratory extension of the [layout contract](CONTENT_FIRST_ADAPTIVE_LAYOUTS.md), not a separate product or runtime dependency. Open `lab/workflow-atlas.html` through the existing local Design Lab server. The page deliberately avoids generic cards, uses existing semantic tokens and native controls, and retains transient in-memory changes across view switches.

Five initial specimens: document editor with live word count, list with completion and filtering, semantic data table with sorting, timeline with event-type filtering, command search with real navigation and focus recovery. All sample data is fictional, and no edits are saved to disk or sent to a backend. No app integration, release, native SDK or consumer visual acceptance is asserted.

The browser smoke harness calls `tests/browser-workflow-atlas.mjs`. It checks five compositions at 320/390/900/1440 CSS px in light and dark, no document overflow, exactly one active view, no generic card class, sorting semantics, focus recovery, local editing, search and state retention. These are technical checks, not VQ-11 or VFS visual approval. Test physical devices, screen readers, real zoom, RTL, reduced effects, source-linked screenshot review and product-specific designs separately. Remaining ten catalogue compositions are not implemented by this fixture.

The prototype is stacked on the layout selection contract to avoid interfering with the prior workspace/media redesigns. Do not publish or merge ahead of protected review and exact-source checks.
