# @portos/sdk

Build a [PortOS](https://github.com/maivand-rahmani/portos) app in its own repository and
publish it as an npm package. PortOS picks it up when it is installed; no PortOS code changes.

## An app package

Start from `templates/portos-app` in the PortOS repository.

```json
{
  "name": "my-app",
  "exports": {
    "./portos-app": "./src/portos-app.ts",
    "./portos-server": "./src/server.ts"
  },
  "portos": { "server": true, "csp": { "frame-src": ["https://player.example.com"] } },
  "peerDependencies": { "@portos/sdk": "^0.1.0", "react": "^19.0.0" }
}
```

- `./portos-app` default-exports `defineApp({ … })`.
- `./portos-server` (only with `"server": true`) default-exports `defineAppServer({ GET, POST })`,
  served at `/api/apps/<id>/…`. Use `appUrl(id, path)` in the app.
- `csp` names the outside hosts the app loads from. Whoever installs the app gives it these.
- Ship TypeScript source. PortOS compiles it, including its Tailwind classes.
- Outside styles: only what Tailwind classes and your own CSS imports provide.

## Installing into PortOS

```bash
npm install my-app   # in the PortOS repository
npm run build        # or `npm run dev`
```

An installed app is code that runs with the same access as PortOS itself: it can read
every file in it. Install only packages you trust.

## In the app

Import everything from `@portos/sdk`: `files`, `useDevice`, `useWindowState`, `useBackHandler`,
`useCloseGuard`, `notify`, `openApp`, and interface parts such as `Toolbar`, `Button` and `Sidebar`.
Lay out with container queries (`@max-xl:`), so the app fits a window and a phone alike.
For tests, `connectHost(createTestHost())` from `@portos/sdk/testing`.
