# rewind

A year in review of a Telegram or WhatsApp chat: full-screen stories, cards to save or share,
and a "Who wrote this?" game made of real messages.

The chat is read and counted in this browser tab. It is never uploaded or stored: the app makes
no requests and writes no files except the cards the person saves. Keep it that way. Tests use
made-up chats only; this repository is public, so never commit a real export.

- `index.ts`: app metadata and lazy loader. `?open=rewind` opens it directly.
- `model/`: export parsers, statistics, the story as data, and the game.
- `ui/`: screens and the canvas renderer.
