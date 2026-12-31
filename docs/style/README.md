# Style guide

PortOS looks and behaves like a macOS 27 desktop. When in doubt, do what a Mac does. All artwork is original: never ship Apple logos, icons, or wallpapers.

## Tokens

All colours and sizes are CSS variables in `src/app/globals.css`, mapped into Tailwind. Use the classes, not literal values or `var()` in class names.

| Token class | Used for |
| --- | --- |
| `mac-window`, `mac-content` | window and document backgrounds |
| `mac-sidebar`, `mac-toolbar` | sidebars and toolbars |
| `mac-label`, `mac-secondary`, `mac-tertiary` | text, from strongest to faintest |
| `mac-separator` | hairlines |
| `mac-control`, `mac-fill` | controls, hover and grouped backgrounds |
| `mac-menu`, `mac-dock`, `mac-menubar` | Liquid Glass surfaces; their opacity follows `--glass` (Settings > Appearance) |
| `shadow-control`, `shadow-mac-active`, `shadow-mac-idle` | glass controls and window depth |
| `accent` | selection and primary actions |
| `status-ok`, `status-wait`, `status-error` | state dots and error text |

Every token has a light and a dark value, and dark is the default appearance. The font is the system stack (`--font-mac`), 13px by default.

## Shell

- A 28px menu bar with the system menu, the active app's menus, and status items. Status items show only real values.
- A centred Dock with magnification and a dot under running apps. Apps live in the Dock, not on the desktop. After the apps, a separator and the Downloads folder.
- The Apps panel is a centred glass panel: large search field, category chips, recently used apps, then every app A to Z.
- The desktop holds only files and folders.

## Windows

- Traffic lights top left, grey when the window is inactive.
- `chrome: "titlebar"`: a 32px title bar (Terminal, Editor).
- `chrome: "unified"`: the app draws its own sidebar and toolbar, and the traffic lights sit on top of them. Mark draggable areas with `data-window-drag`.
- One corner radius for every window (`rounded-mac-window`, 16px), a dark outer edge, a bright inner edge, and a much deeper shadow on the active window. No inner padding around app content.
- Sidebars run edge to edge. Their icons are coloured only in the active window.
- Toolbars share the content colour with no dividing line; related buttons sit together in a `ToolbarGroup` capsule. Controls are capsules.

## Apps

Build from `@/shared/ui/mac`: `Toolbar`, `ToolbarGroup`, `MacFolderIcon`, `MacDocumentIcon`, `Sidebar`, `IconButton`, `Button`, `Segmented`, `SearchField`, `Switch`, `Slider`, `Group`, `Row`. Follow the matching Mac app's layout (Finder, Notes, System Settings, Activity Monitor, Calculator, Clock, Terminal). Every control must do something real.

## Icons

Drawn on a 1024 grid scaled into the 24x24 viewBox: a continuous-corner tile with a small transparent margin, a drop shadow, a soft sheen and rim light, and detailed original art. See `AGENTS.md` for the component pattern.

## Liquid glass

Glass comes from the vendored kit in `src/shared/ui/liquid-glass` (never edited). Floating surfaces (Dock, menus, popovers, panels, notifications) get `data-glass-host` and `<GlassBackdrop />` as their first child. Switches, sliders and segmented controls come from `@/shared/ui/mac`, which uses the kit. Window content stays solid so it is easy to read.

## Motion and accessibility

Short, functional animations. Respect Reduce Motion and Reduce Transparency. Keep visible focus rings and label icon-only buttons.

## Phones

Below 700px PortOS becomes a phone system (`src/widgets/phone-shell`): a status bar, a home screen
of apps, one app at a time full screen, and a bottom bar for open apps, home and search.

- Apps lay out by their window's width (`@max-xl:`). Two panes become list, then detail, with `BackButton`.
- Anything tapped is at least 44px on touch (`pointer-coarse:`). Text fields are 16px, or iOS zooms.
- Touch and hold opens what a right click opens. Don't rely on hover or double click.
- The back gesture leaves a detail screen (`useBackHandler`), then the app.
