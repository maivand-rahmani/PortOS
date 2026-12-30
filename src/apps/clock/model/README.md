# model

- `content.ts`: searchable time zones from `@vvo/tzdb` and the default cities.
- `time.ts`: time zone math and labels.
- `clock-helpers.ts`: saved cities in `/System/apps/clock/preferences.json` and planner formatting.
- `use-world-clock.ts`: saved cities, search, and requests from other apps.
- `use-planner.ts`, `use-stopwatch.ts`, `use-timer.ts`: state for each section.
- `timer-store.ts`: the countdown, which keeps running while the window is minimized.
- `use-now.ts`: ticking current time.
- `format-duration.ts`: stopwatch and countdown text.
