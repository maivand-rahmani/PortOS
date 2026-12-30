# app

Next.js application layer.

## Files

- `layout.tsx`: root HTML shell, metadata, and offline-safe global font-variable setup.
- `page.tsx`: renders `PortOs`.
- `portos.tsx`: the entry point. Registers the app registry with the runtime and renders the shell.
- `globals.css`: global styles and design-token entrypoint.
- `api/`: route handlers for app data and server-side integrations.
- `favicon.ico`: browser tab icon.

This layer owns routing and page composition. System logic belongs in `src/processes/`, not here.
