# beam

Sends files, photos, text and links between two devices. They pair by QR code or a short code,
then talk directly (WebRTC): nothing passes through the server. What arrives is saved to `/Downloads`.

- `model/`: pairing, the connection and the transfer protocol.
- `server/`: the pairing post box at `/api/apps/beam`.
- `ui/`: the screens.

It uses only `@portos/sdk`, so it can move to its own repository later.

## Limits

- The server must run as one long-lived process (`ops/portos`, `npm start`), so on Vercel it says
  it isn't set up.
- There is no relay (TURN). Devices on the same network connect; some pairs of networks, mostly
  mobile ones, can't reach each other directly.
- One file can be up to 1 GB.
