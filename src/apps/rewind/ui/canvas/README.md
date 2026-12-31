# canvas

One renderer for the screen and the saved card, so both look the same.

- `draw-slide.ts`: background, heading, block layout and entrance. `blocks.ts`: one painter per block.
- `text.ts`: fonts, wrapping, clipping.
- `slide-canvas.tsx`: the React element. `save-card.ts`: PNG, share sheet or download.
