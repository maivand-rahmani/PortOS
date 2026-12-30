# PortOS

An operating system in the browser, built with Next.js.

## Folders

- `ops/`: run PortOS on your own server with one command (`ops/portos start`, see `ops/README.md`).
- `docs/`: project documentation, roadmap, and style rules.
- `public/`: static assets served directly by Next.js.
- `src/`: application source code, runtime layers, and app modules.
- `scripts/`: tools run by hand, such as the builder for Linux's boot files.
- `tests/`: unit tests, run with `npm test`.

## Notes

- The project follows a modified Feature-Sliced Design structure under `src/`.
- Folder-level documentation is required for project-owned, non-generated folders.
- Project-owned source files use TypeScript (`.ts` and `.tsx`).
- Implementation order is tracked in `docs/roadmap/README.md`.
