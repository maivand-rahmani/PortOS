# os-events

Typed window-level event bridges for cross-app communication.

## Files

- `window-request-bus.ts`: shared in-memory request queue used by all window-level request bridges.
- `clock-os-events.ts`: window-level request bridge for focusing a timezone inside the active Clock window.
- `notes-os-events.ts`: window-level request bridge for creating or updating notes from other apps.
- `system-info-os-events.ts`: typed window-level requests for steering System Info toward a process, window, or incident snapshot.
- `index.ts`: re-exports the public surface of all os-events.
