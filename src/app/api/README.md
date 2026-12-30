# api

Route handlers for client-facing app data and server-side integrations.

## Folders

- `docs/`: serves repository documentation content.
- `watch-together/`: Watch Together's live rooms.

This layer owns API routes only. Filesystem reads and provider clients should stay in server utilities when the logic grows.
