# apps-launcher

The Apps panel opened from the Dock: every installed app in a searchable grid.

- `apps-launcher.tsx`: the panel. It reads the app list it is given and asks the shell to open one.
- `apps-icon.tsx`: its Dock artwork.
- `index.ts`: public exports.
- `app-tile.tsx`: one icon and name in the grid.
- `app-categories.ts`: which filter chip each app belongs to.
- `use-recent-apps.ts`: remembers the last apps in front, shown above the grid.
