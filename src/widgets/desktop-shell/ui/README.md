# ui

Visual building blocks for the macOS-style desktop shell.

## Folders

- `desktop-root/`: top-level shell composition.
- `desktop-wallpaper/`: desktop background.
- `menu-bar/`: the top menu bar and Control Center.
- `workspace-track/`: the strip of spaces and their windows.
- `app-host/`: runs the app inside a window and recovers from load and render failures.
- `desktop-context-menu/`: desktop right-click menu.
- `desktop-marquee/`: drag-to-select rectangle.
- `desktop-rename-input/`: inline name editor.
- `file-drop-overlay/`: shows where a dragged file can be dropped.
- `mission-control-overlay/`: overview of spaces and windows.
- `desktop-icons/`: desktop icon field and icon composition.
- `window-surface/`: floating window frame and content surface, including edge-to-edge fullscreen presentation.
- `window-traffic-button/`: close/minimize/maximize control button.
- `mac-dock/`: dock container and open/minimized app indicators, including fullscreen overlay presentation.
- `dock-app-button/`: dock button for installed apps.
- `dock-minimized-button/`: dock restore button for minimized windows.
- `dock-menu/`: dock context menu for app and window commands.
- `boot-overlay/`: startup overlay shown before the desktop is ready.
- `snap-guide-overlay/`: live snap target preview shown while dragging windows near desktop edges.
- `notification-toasts/`: stacked transient toast surface for incoming system notifications.
- `notification-center-panel/`: right-side persistent notification history panel opened from the menu bar.
- `app-switcher-overlay/`: centered overlay for cycling between running apps from the shell.
- `split-view-picker/`: in-pane chooser for selecting the second app when entering split view.
- `split-view-divider/`: draggable divider for resizing left and right split panes.
- `overlay-shell/`: composes BootOverlay, AppSwitcherOverlay, MissionControlOverlay, and SpotlightOverlay into a single shell section.
- `desktop-icons-shell/`: wraps DesktopIcons in a chrome-gated desktop section.
- `dock-shell/`: animated motion wrapper around MacDock with slide-up entrance/exit.
- `notification-shell/`: composes NotificationToasts and NotificationCenterPanel into a single shell section.

Each UI folder should stay small and focused on one visible shell responsibility.
- `apps-launcher/`: searchable grid of every app, opened from the Dock.
