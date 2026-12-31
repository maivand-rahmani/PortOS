# parse

`index.ts` picks the parser by content and opens zips (`zip.ts`, no dependency).

- `telegram-json.ts`: Telegram Desktop JSON, one chat or a full account export.
- `telegram-html.ts`: Telegram Desktop HTML, over several `messages*.html` pages.
- `whatsapp.ts`: iPhone and Android text exports, Russian and English.

Times are kept as the wall-clock time the export shows, stored as UTC.
