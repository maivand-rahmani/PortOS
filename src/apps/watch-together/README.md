# watch-together (Couch)

Watch a video in sync with friends. A host pastes a link, creates a room and shares an invite;
each viewer plays it in their own player. The app's id stays `watch-together`; people see "Couch".

## Sources

| Source | Player | Notes |
| --- | --- | --- |
| YouTube | official IFrame Player API | |
| Vimeo | official `@vimeo/player` | |
| Twitch | official embed library | past broadcasts and live channels; Twitch asks for at least 400x300 |
| A direct `https` video link | the browser's `<video>` | the server never touches the file |
| Your own file | `<video>` | everyone picks their copy; nothing is uploaded |

Netflix, Disney+, Prime Video, Кинопоиск and similar services can't be added: their videos are
protected and they offer no player to other sites.

The page must be allowed to load them: `script-src` `https://www.youtube.com`
`https://player.twitch.tv`; `frame-src` `https://www.youtube.com` `https://player.vimeo.com`
`https://player.twitch.tv`; `media-src` `blob:` and `https:`.

## Its own app

Everything Couch takes from PortOS comes through `host.ts`, so it can move to its own
repository and package by repointing that file (and the registration in `index.ts`).

- `index.ts`, `icon.tsx`: the app's registration and icon.
- `host.ts`: the one door to the system it runs in.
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
  player won't play the video, people whose phone is locked, and people still loading after joining or rejoining.
- A pause stays a pause.
- Chat, reactions and a queue of what's next belong to the room and end with it.
- Only the host controls playback, unless they let everyone.
- On a phone: the screen stays on, the invite goes to the share sheet, and a browser that
  refuses sound starts muted with a button to turn it on.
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
