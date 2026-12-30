# model

Notes data model and filesystem-backed persistence helpers.

## Files

- `notes-storage.ts`: note types and markdown files in `/Documents/Notes`, tracked by file id.
- `notes-saver.ts`: debounced saving, one write at a time.
- `notes-external-request.ts`: external Notes event contract and request application helpers for create, upsert, and in-place replace flows.
- `use-notes-app.ts`: notes state and actions.
- `notes-groups.ts`: date sections for the note list.
- `notes-checklist.ts`: reads and toggles `- [ ]` lines.
