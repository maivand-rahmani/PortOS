# Editor Model

State management and pure logic for the Editor app.

## Files

| File | Purpose |
|------|---------|
| `editor.types.ts` | Editor types, mode detection, text stats, constants |
| `use-editor.ts` | React hook: undo/redo, auto-save, shortcuts, markdown helpers |
| `document-session.ts` | One open document: load, save and react to outside changes, one at a time |
| `document-sessions.ts` | The session for each window, saved when the window closes |
- `use-editor-start.ts`: new document and recent files for the start screen.
- `use-script-run.ts`: runs a `.sh` file in the system's Linux after saving it: start, stop (also on closing or switching files) and the output shown.
