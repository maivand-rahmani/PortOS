# liquid-glass

Third-party code: glass components from https://github.com/bilalgursen/liquid-glass (commit `64e8148`, MIT, see `LICENSE`).

The files are copied byte for byte. Do not edit them; replace them with a newer copy instead. PortOS uses them through `../glass` and `../mac`. ESLint skips this folder.

- `glass-layer.tsx`, `engine.ts`, `dom-snapshot.ts`, `glass-adapt.ts`: the WebGL2 glass surface and its engine.
- `glass-surface.tsx`: which kind of glass is used.
- `glass-tabs.tsx`, `glass-lens.tsx`: segmented control with a travelling lens.
- `glass-counter.tsx`: rolling number used by the slider.
- `controls/`: switch and range slider, with their drawing code in `controls/glass/`.
