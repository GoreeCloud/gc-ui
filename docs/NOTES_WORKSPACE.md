# Notes workspace

`lab/notes-workspace.html` is a design-lab reference for writing: a searchable list beside a quiet page, and one at a time on phones. It uses invented notes, saves nothing and contacts nothing. It is not the GoreeCloud Notes app.

## What to reuse

- **One clear current note.** The open note uses the shared tonal selection color, not an edge stripe.
- **Pinned notes first.** The button says what it will do: Pin or Unpin.
- **Plain text only.** A title such as `<b>Hello</b>` appears exactly as typed.
- **A title that grows.** Long titles wrap instead of scrolling sideways. Enter moves to the note text.
- **Phones.** Opening a note moves to the title; All notes returns to the same row.
- **Any language.** Each note follows the direction of its own text.

A real app must add saving, conflict handling, undo and deletion. Checks: `tests/browser-notes-workspace.mjs`.
