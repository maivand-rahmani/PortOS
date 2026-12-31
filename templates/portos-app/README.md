# portos-app-scratchpad

A PortOS app as an npm package. Copy this folder into a new repository, rename the package,
and publish it. To try it in a PortOS checkout without publishing:

```bash
npm install ../path/to/this-folder
npm run dev
```

- `src/portos-app.tsx`: the app's config, the package's entry point.
- `src/scratchpad.tsx`: its window.

The contract is described in `@portos/sdk`'s README.
