# Roadmap - PortOS

> This roadmap tracks every step of the project development, from setup to complete OS functionality. Each step has subtasks and a detailed description. Completed tasks can be marked with [x].

---

## 1. Project Initialization

**Description:** This step sets up the foundation of the project. It ensures the environment, libraries, and project structure are correctly configured to avoid future problems.

* [x] Create Next.js project with latest version

  * [x] Choose App Router

    * **Description:** Determines the routing strategy for the project.
  * [x] Enable Tailwind

    * **Description:** Sets up the utility-first CSS framework for styling.
  * [x] Set up ESLint

    * **Description:** Configures code linting to maintain code quality and consistency.
  * [x] Create src/ directory

    * **Description:** Organizes all source code in a single directory.
* [x] Initialize Git repository

  * **Description:** Allows version control for tracking changes and collaborating if needed.
* [x] Install required libraries

  * [x] clsx (utility for class name management)
  * [x] tailwind-merge (merge Tailwind classes without conflicts)
  * [x] framer-motion (animations)
  * [x] zustand (state management)
  * [x] lucide-react (icons)
* [x] Set up `cn` utility for classNames

  * **Description:** Combines clsx and tailwind-merge to handle dynamic classNames efficiently.
* [x] Verify dev server runs correctly

  * **Description:** Ensures that the development environment is ready and the app runs without errors.

---

## 2. Project Structure Setup (FSD)

**Description:** Organizing the project using Feature-Sliced Design under `src/` to keep the code modular, scalable, and maintainable.

* [x] Create main folders:

  * [x] /src/app (Next.js application layer)
  * [x] /src/processes (system core logic)
  * [x] /src/widgets (UI components like Taskbar, Window)
  * [x] /src/features (user actions and interactions)
  * [x] /src/entities (core entities: windows, apps, processes)
  * [x] /src/shared (shared utilities and UI)
  * [x] /src/apps (application modules)
* [x] Set up OS runtime folder structure

  * [x] /src/processes/os/model

    * **Description:** Contains models for window manager, process manager, and app registry.
* [x] Create `docs/` folder structure

  * [x] /docs/README.md
  * [x] /docs/style

    * [x] README.md (UI and style guidelines)
  * [x] /docs/roadmap

    * [x] README.md (this roadmap)
* [x] Add folder documentation for this step

  * [x] Every created source folder includes a `README.md`
  * [x] Every created folder README explains what the folder owns and what its direct children do

---

## 3. System Core - OS

**Description:** Build the main operating system logic that controls windows, apps, and processes, providing the framework for the entire OS simulation.

* [x] Implement Window Manager

  * [x] Create typed window state model and open/focus/close runtime helpers

  * **Description:** Handles all windows' open/close actions, focus, and layering.
* [x] Implement Process Manager

  * [x] Create typed process state model with process lifecycle helpers

  * **Description:** Tracks active applications and processes in the system.
* [x] Implement App Registry

  * [x] Register typed apps from `src/apps/`
  * [x] Load app UI lazily through the registry

  * **Description:** Dynamically loads applications from the `src/apps/` folder and keeps metadata.
* [x] Implement runtime integration shell for verification

  * [x] Connect the runtime to the homepage through a desktop shell widget
  * [x] Validate the runtime with an example app module

---

## 4. First Applications Setup

**Description:** Create the first modular app to test OS integration, ensuring that applications load correctly and behave as expected.

* [x] Create example application template

  * index.js with exportable appConfig
  * UI folder
  * Model folder
  * Icon file
* [x] Test app load in system

  * **Description:** Ensures the OS can dynamically load and render the app.
* [x] Implement drag functionality

  * [x] Mousedown, Mousemove, Mouseup
  * [x] Offset calculation
  * [x] Performance optimization
  * **Description:** Provides realistic window dragging behavior with smooth animations and minimal performance impact.

---

## 5. Styling and Design

**Description:** Define a consistent visual style using Tailwind CSS and CSS variables. Ensure all UI components adhere to the defined style guide.

* [x] Define CSS variables in globals.css
* [x] Map CSS variables into the Tailwind theme layer
* [x] Ensure all UI follows `docs/style/README.md`
* [x] Implement `cn` utility for consistent class management
* [x] Add Framer Motion animations for window transitions and interactions

  * **Description:** Smooth animations improve user experience and make the OS feel realistic.

---

## 6. Window Manager Enhancements

**Description:** Enhance window system behavior to feel more like a real OS.

* [x] Track multiple open windows
* [x] Implement layering (bring to front)
* [x] Persist temporary window positions
* [x] Ensure smooth drag experience
* [x] Add minimize/maximize/close buttons
* [x] Support launch-maximized apps where needed

---

## 7. Applications Expansion

**Description:** Populate the OS with multiple apps, ensuring modularity, isolation, and proper functionality.

* [ ] Add first batch of apps
  - [x] (easy-medium) system info (displays runtime state and allows real process termination)
  - [x] (easy) terminal (runs basic commands, basic navigation, and can open OS apps with `open <app-id>`)
  - [x] (easy) docs (project documentation viewer)
  - [x] (easy) calculator (simple calculator app)
  - [x] (easy) notes (note-taking app)
  - [ ] (medium) weather (weather forecast app)
  - [x] (easy) clock (world clock app)
* [x] Test dynamic loading and removal for the easy app set
* [x] Implement app-specific features for the easy app set
* [x] Icons and visual representation
* [ ] Ensure app isolation

Current installed app reality:

- implemented: terminal, files, editor, notes, docs, system-info, calculator, clock, settings
- not implemented yet: weather

---

## 8. AI Agent Integration (removed)

The AI agent, the AI command palette, and every AI action inside apps were taken out of the product.

---

## 9. Final Polishing

**Description:** Refine interactions, ensure style consistency, optimize performance, and finalize documentation.

* [ ] Review window animations and interactions
* [ ] Ensure style consistency across apps with different personalities
* [ ] Test responsiveness and performance
* [ ] Clean up code and interaction edge cases
* [x] Document development decisions in Roadmap

Current in-progress runtime upgrade:

- [ ] Phase 1 spaces rollout
  - [x] dynamic fullscreen workspaces can now be created from the green window control
  - [x] fullscreen state is persisted in the session snapshot and migrated from older snapshots
  - [x] workspace navigation now supports desktop and fullscreen spaces in one ordered strip
  - [x] shell chrome can auto-hide in fullscreen and reveal from top/bottom screen edges
  - [ ] split view and Mission Control remain pending phases

---

## macOS redesign

- [x] macOS-style menu bar, Dock, windows, and overlays
- [x] All nine apps restyled, with new original icons
- [x] Desktop shell split into small hooks and components
- [x] macOS 27 look: edge-to-edge sidebars, one window radius, glass controls, Liquid Glass slider, bridge wallpapers
- [x] Vulnerable and unused packages updated or removed
- [x] Apps launcher and a Dock that shrinks for many apps
- [x] Dark by default, Finder-style Files with Recents, Spotlight-style Apps panel, Downloads in the Dock
- [x] Liquid glass across menus, panels and controls
- [x] Automated tests for files, documents and the shell

## Filesystem-first foundation

- [x] One file service with stable ids, atomic writes and change events
- [x] Files, Editor, Desktop, Notes and Terminal on that service
- [x] Apps keep running when hidden; failed loads can be retried
- [x] Terminal shell with pipes, redirects, completion and app commands
- [x] Public app API and one app registry, enforced by lint, tests and the build
- [x] Faster window dragging with glass on (Dock glass no longer redraws on pointer moves)
- [x] Watch Together: host-controlled YouTube rooms that wait for everyone (`src/apps/watch-together`)
- [x] Real Bash: Linux boots with PortOS inside the browser, is the default Terminal and has PortOS files mounted
- [x] Startup screen that shows what is loading
- [x] Apps can run Linux commands (`runInLinux`); the Editor runs shell scripts
- [x] PortOS on phones: home screen, full-screen apps, app switcher, back gesture, installable
- [x] App SDK (`@portos/sdk`): apps as npm packages from their own repositories
- [ ] Publish `@portos/sdk` to npm and move the first app into its own repository
- [ ] New concept feature (not decided)

---

## 10. Production Readiness

**Description:** Prepare the system for production release by addressing critical issues in error handling, data persistence, security, and performance.

* [ ] Follow the [Publish Roadmap](./PUBLISH-ROADMAP.md) for detailed implementation steps
* Current system score: **58/100** → Target: **~78/100**
* Estimated effort: ~14 hours

**Quick Reference:**

| Phase | Priority | Issues | Effort |
|-------|----------|--------|--------|
| Phase 1 | CRITICAL | CR-1 to CR-6 (release blockers) | ~8h |
| Phase 2 | HIGH | H-1 to H-13 (race conditions, silent failures) | ~4h |
| Phase 3 | MEDIUM | 19 issues (security, UX, code quality) | ~3h |
| Phase 4 | ARCHITECTURAL | God component, flat store (post-launch) | 8h+ |
| Phase 5 | LOW | 9 items (polish) | ~2h |

---

## 11. Settings App Overhaul

**Description:** Replace the stub Settings app with a fully functional, production-quality preferences panel with real behavior for every control.

* [x] Fix wallpaper rendering bug — `DesktopWallpaper` was using `-z-10` which placed it behind the solid parent background. Fixed by removing `-z-10` so the wallpaper renders above the parent background color.
* [x] Add custom wallpaper support — file input with `FileReader`, stored as Data URL in IDB metadata store under key `custom-wallpaper`.
* [x] Define `OSSettings` type and `DEFAULT_OS_SETTINGS` in `src/apps/settings/model/settings.types.ts`.
* [x] Add IDB persistence layer in `src/apps/settings/model/settings.idb.ts` (`loadSettings`, `saveSettings`, `loadCustomWallpaper`, `saveCustomWallpaper`).
* [x] Extend `useOSStore` with `osSettings`, `customWallpaperDataUrl`, `hydrateSettings()`, `updateSettings()`, `setCustomWallpaper()`.
* [x] Add `applySettingsToDOM()` helper — applies color scheme (`data-theme`), accent color (`--accent`), dock icon size (`--dock-icon-size`), and reduced transparency (`data-reduced-transparency`) to `document.documentElement`.
* [x] Wire `hydrateSettings()` during boot sequence in `use-desktop-shell.ts`.
* [x] Add dark mode CSS variant and dark token block to `globals.css` using `@custom-variant dark`.
* [x] Add `--dock-icon-size` CSS variable and map into Tailwind `@theme inline`.
* [x] Update `DockAppButton` to use `h-[var(--dock-icon-size)] w-[var(--dock-icon-size)]` instead of hardcoded `h-14 w-14`.
* [x] Update `MacDock` to accept and apply `autohide` prop.
* [x] Wire `autohide` from `osSettings.dockAutohide` in `desktop-root.tsx`.
* [x] Create `use-settings-app.ts` hook — reads store, exposes typed updaters, `exportVfs`, `clearVfs`, `resetSettings`.
* [x] Build 6 real settings sections:
  * `WallpaperSection` — predefined grid + custom image upload tile
  * `AppearanceSection` — Light/Dark/Auto scheme pills, 6 accent swatches, reduce transparency toggle
  * `DockSection` — icon size segmented control + autohide toggle
  * `AccessibilitySection` — reduce motion + reduce transparency toggles
  * `StorageSection` — VFS stats, export to JSON, clear all with confirm dialog
  * `GeneralSection` — live runtime stats, reset settings to defaults
* [x] Rebuild `settings-app.tsx` with sidebar navigation and Framer Motion section transitions.
* [x] Increase settings window to 900×600 (min 680×480).



* Use `[x]` for done steps
* Add notes for subtasks where needed
* Update roadmap as new features or apps are added
