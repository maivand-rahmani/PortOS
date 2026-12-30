# Style guide

PortOS looks and behaves like a macOS desktop. When in doubt, do what a Mac does. All artwork is original: never ship Apple logos, icons, or wallpapers.

## Tokens

All colours and sizes are CSS variables in `src/app/globals.css`, mapped into Tailwind. Use the classes, not literal values or `var()` in class names.

| Token class | Used for |
| --- | --- |
| `mac-window`, `mac-content` | window and document backgrounds |
| `mac-sidebar`, `mac-toolbar` | sidebars and toolbars |
| `mac-label`, `mac-secondary`, `mac-tertiary` | text, from strongest to faintest |
| `mac-separator` | hairlines |
| `mac-control`, `mac-fill` | controls, hover and grouped backgrounds |
| `mac-menu` | translucent menus and popovers |
| `accent` | selection and primary actions |

Every token has a light and a dark value. The font is the system stack (`--font-mac`), 13px by default.

## Shell

- A 28px menu bar with the system menu, the active app's menus, and status items. Status items show only real values.
- A centred Dock with magnification and a dot under running apps. Apps live in the Dock, not on the desktop.
- The desktop holds only files and folders.

## Windows

- Traffic lights top left, grey when the window is inactive.
- `chrome: "titlebar"`: a 32px title bar (Terminal, Editor).
- `chrome: "unified"`: the app draws its own sidebar and toolbar, and the traffic lights sit on top of them. Mark draggable areas with `data-window-drag`.
- 10px corners and a soft deep shadow. No inner padding around app content.

## Apps

Build from `@/shared/ui/mac`: `Toolbar`, `Sidebar`, `IconButton`, `Button`, `Segmented`, `SearchField`, `Switch`, `Group`, `Row`. Follow the matching Mac app's layout (Finder, Notes, System Settings, Activity Monitor, Calculator, Clock, Terminal). Every control must do something real.

## Icons

Full squircle tile on a 24x24 canvas, vertical gradient, soft top-left light, and one clear original glyph. See `AGENTS.md` for the component pattern.

## Motion and accessibility

Short, functional animations. Respect Reduce Motion and Reduce Transparency. Keep visible focus rings and label icon-only buttons.
