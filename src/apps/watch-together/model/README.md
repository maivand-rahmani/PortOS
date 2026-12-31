# model

- `protocol.ts`: what the server and viewers agree on, and the limits.
- `media.ts`: the sources a room can watch and how their links are read.
- `players/`: one interface over YouTube, Vimeo, Twitch and video files.
- `sync.ts`, `player-sync.ts`: where a video should be, and how one player is moved there.
- `use-watch-room.ts`, `room-client.ts`: joining and leaving, the live stream and requests.
- `use-player.ts`: this viewer's player.
- `use-theater.ts`, `use-shortcuts.ts`, `use-wake-lock.ts`, `share.ts`, `touch.ts`: device comforts.
- `local-files.ts`, `session.ts`, `invite.ts`: own files, app data and invite links.
