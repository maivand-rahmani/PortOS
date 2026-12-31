# players

`types.ts` is the interface; `youtube.ts`, `vimeo.ts`, `twitch.ts` and `video.ts` implement it,
and `index.ts` picks one by source. A new source needs one file here and its rules in `../media.ts`.
