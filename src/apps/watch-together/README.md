# watch-together

Watch a YouTube video in sync. A host pastes a link, creates a room and shares an invite;
each viewer plays it in their own official YouTube embed.

- `index.ts`, `icon.tsx`: the app's registration and icon.
- `ui/`: the start screen and the room screen.
- `model/`: the connection to a room, the player, and what keeps them in step.
- `server/`: the rules of a room and the server that holds rooms.

## How a room behaves

- The server stores the video id, what the host wants (play or pause) and a clock: a position,
  the time it applies and whether it is running. Each player works out where it should be and
  seeks when it drifts.
- **Wait for everyone:** when a ready viewer buffers for more than 2 seconds, the clock stops
  where they stopped. That viewer loads with the sound off; the room resumes when their video
  moves. The host can continue without them.
- Not waited for: people who lost their connection (14 seconds of silence), people whose
  YouTube won't play the video, and people still loading after joining or rejoining.
- A pause by the host stays a pause.
- Minimizing changes nothing. Closing the window leaves the room; if the host closes it, the
  room pauses.

The limits are constants in `model/protocol.ts`.

## Where rooms live

In the memory of **one** process. A restart ends every room.

- PortOS on a long-running server (`npm start`): nothing to set up. Run one instance, and let
  the proxy pass Server-Sent Events without buffering.
- PortOS on a serverless host such as Vercel: run `npm run rooms` on a server of your own, with
  `WATCH_ALLOWED_ORIGINS` set to the site's address, behind HTTPS. Then build the site with
  `NEXT_PUBLIC_WATCH_SERVER` set to the room server's address.
