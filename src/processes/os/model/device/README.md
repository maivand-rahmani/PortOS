# device

Tells the shell and apps whether PortOS is on a phone or a touch screen.

- `index.ts`: `useDevice` and `readDevice`. The answer is read once per page load, so that
  rotating or resizing never swaps the shell under running apps.
