# server

- `rooms.ts`: the rules of a room, as pure functions of the room and the time.
- `room-hub.ts`: every live room in this process, who may do what, and who is listening.
- `http.ts`: the hub over HTTP (POST a request, GET a Server-Sent Events stream).
- `standalone.ts`: the same as a server of its own (`npm run rooms`).

PortOS serves it at `/api/watch-together` through `src/app/api/watch-together/route.ts`.
