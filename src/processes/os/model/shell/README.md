# shell

The command language behind Terminal. It uses the same file service and app registry as the desktop.

- `parse.ts`: quotes, variables, pipes, redirects, `;`, `&&`, `||`.
- `shell.ts`: runs a parsed line with stdin, stdout, stderr, exit codes and abort.
- `paths.ts`: resolving paths. Home is `/Documents`.
- `complete.ts`: tab completion.
- `commands/`: built-in commands.
- `index.ts`: the shared `shell`, including commands that apps register.

Pipes pass whole output from one command to the next; they don't stream.
There is no native Bash. That would be a separate PTY backend with an explicit way to import or mount files.
