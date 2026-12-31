# model

No React except `use-rewind.ts`, so everything else is tested in Node (`tests/rewind.test.ts`).

- `parse/`: export files to chats.
- `stats/`: chats to numbers.
- `slides.ts`: numbers to the story, in Russian or English. `strings.ts`, `format.ts`: interface text.
- `game.ts`: questions for "Who wrote this?".
- `demo.ts`: the made-up sample chat.
- `use-rewind.ts`: screen and chat state, in memory only.
