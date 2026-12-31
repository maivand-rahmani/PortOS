# files

File manager app with tree navigation, grid and list views, search, clipboard operations, and inline text preview.

## Folders and files

- `index.ts`: app metadata and lazy loader.
- `icon.tsx`: SVG folder icon.
- `model/`: state management hook for navigation, selection, CRUD, and clipboard.
- `ui/`: visual components split by responsibility (sidebar, toolbar, breadcrumb, grid, list, preview, context menu).

Files that hold bytes (received photos, archives) get a picture preview when they are images, and Save to Device.
