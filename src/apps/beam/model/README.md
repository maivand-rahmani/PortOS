# model

- `protocol.ts`: what the two devices and the server say to each other; codes and links.
- `signaling.ts`: the client of the pairing post box.
- `connection.ts`: pairs two devices and opens the WebRTC data channel.
- `transfer.ts`: sends text and files over that channel. Knows nothing about WebRTC.
- `use-beam.ts`: the app's state, and saving what arrives.
