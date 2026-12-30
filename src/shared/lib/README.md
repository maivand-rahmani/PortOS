# lib

Non-visual shared utilities, organized into focused subfolders.

## Subfolders

- `cn/`: class name merging utility (clsx + tailwind-merge).
- `fs/`: filesystem paths, events, actions, storage adapters, and migration helpers.
- `app-data/`: static app content and logic: docs helpers, the terminal command runner, and wallpapers.
- `portfolio-site/`: the address of the portfolio website that may show PortOS inside itself, and the message that tells it that PortOS runs.

## Key file

- `index.ts`: barrel that re-exports the public surface of the first five subfolders.

Utilities here remain framework-light and reusable across features, widgets, and apps.
