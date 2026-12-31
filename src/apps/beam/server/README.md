# server

Lets two devices find each other. It holds a pairing code and passes connection details between
exactly two members until they are connected; files never come here.

- `hub.ts`: the rooms, in memory. A room nobody polls is dropped.
- `index.ts`: the HTTP face, `POST /api/apps/beam`.
