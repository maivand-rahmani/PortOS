import { SearchField } from "@/shared/ui/mac";

import type { useWorldClock } from "../model/use-world-clock";

export function CitySearch({ world }: { world: ReturnType<typeof useWorldClock> }) {
  return (
    <div className="relative ml-auto w-[190px] @max-xl:w-full @max-xl:min-w-[60%] @max-xl:flex-1">
      <SearchField
        placeholder="Add city"
        value={world.query}
        onChange={(event) => world.setQuery(event.target.value)}
      />
      {world.query.trim() ? (
        <ul className="absolute right-0 top-9 z-20 w-[240px] rounded-lg border border-mac-separator bg-mac-menu p-1 shadow-xl backdrop-blur-xl">
          {world.results.length === 0 ? <li className="px-2 py-1 text-mac-secondary">No matching cities</li> : null}
          {world.results.map((option) => (
            <li key={option.timeZone}>
              <button
                type="button"
                onClick={() => world.addCity(option.timeZone)}
                className="flex w-full justify-between gap-2 rounded-md px-2 py-1 text-left hover:bg-accent hover:text-white"
              >
                <span className="truncate">
                  {option.city}, {option.countryName}
                </span>
                <span className="shrink-0 opacity-60">{option.offsetLabel}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
