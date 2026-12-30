# boot-overlay

Black startup screen with the PortOS mark, a progress bar and what is being loaded right now, including Linux's own messages. It is skipped when the same tab has already booted; Linux then starts behind the desktop.

- `boot-overlay.tsx`: the screen.
- `boot-details.tsx`: the current step, the last messages and the button that skips the wait.
- `boot-logo.tsx`: the mark.
- `index.ts`: public export.
