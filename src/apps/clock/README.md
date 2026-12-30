# clock

World clock, meeting planner, stopwatch, and timer.

- `index.ts`: app metadata and lazy loader.
- `model/`: time zone data, saved cities, and section state.
- `ui/`: the four sections.

Other apps open it on a city with `openClockWithFocus({ timeZone, source?, highlight? })`.
