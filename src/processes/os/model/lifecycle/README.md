# lifecycle

What happens before and after a window closes. Close, quit and force quit share it.

- `index.ts`: close guards (may keep a window open, for unsaved work) and cleanups (always run).
