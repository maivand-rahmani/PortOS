import assert from "node:assert/strict";
import { test } from "node:test";

import { DIR_IDS } from "../src/processes/os/model/files/defaults";
import { createFileService } from "../src/processes/os/model/files/file-service";
import { createMemoryStorage } from "../src/processes/os/model/files/memory-storage";
import { coreCommands } from "../src/processes/os/model/shell/commands/core";
import { fileCommands } from "../src/processes/os/model/shell/commands/files";
import { textCommands } from "../src/processes/os/model/shell/commands/text";
import { completeLine } from "../src/processes/os/model/shell/complete";
import { createShell, type ShellSession } from "../src/processes/os/model/shell/shell";

async function setup() {
  const files = createFileService(createMemoryStorage());

  await files.init();

  const shell = createShell({ files, builtins: [...coreCommands, ...fileCommands, ...textCommands] });
  const session: ShellSession = { cwdId: DIR_IDS.documents, env: { USER: "guest" }, status: 0 };
  const run = async (line: string, typed: string[] = [], signal = new AbortController().signal) => {
    let out = "";
    let err = "";
    const code = await shell.run(
      line,
      session,
      {
        stdout: (text) => (out += text),
        stderr: (text) => (err += text),
        readLine: async () => typed.shift() ?? null,
      },
      signal,
    );

    return { code, out, err };
  };

  return { files, shell, session, run };
}

test("redirects to a quoted path and reads it back", async () => {
  const { run, files } = await setup();

  assert.equal((await run('echo "hello" > "My Note.md"')).code, 0);
  assert.equal((await run("cat 'My Note.md'")).out, "hello\n");
  assert.equal((await run('echo more >> My\\ Note.md; wc -l < "My Note.md"')).out, "2\n");
  assert.ok(await files.resolve("/Documents/My Note.md"));
});

test("pipes, exit codes, && || and stderr", async () => {
  const { run } = await setup();

  assert.equal((await run("echo b > f; echo a >> f; cat f | sort | head -n 1")).out, "a\n");
  assert.equal((await run("cat nope || echo $?")).out, "1\n");
  assert.equal((await run("false && echo no || echo yes")).out, "yes\n");
  assert.equal((await run("nothing")).code, 127);
  assert.equal((await run("cat nope 2> errors; cat errors")).out, "cat: nope: No such file or directory\n");
  assert.equal((await run("cat nope 2>&1 | grep -n such")).out, "1:cat: nope: No such file or directory\n");
  assert.equal((await run("echo 'a")).code, 2);
  assert.equal((await run("echo |")).code, 2);
});

test("variables and the working directory belong to the session", async () => {
  const { run, files } = await setup();

  assert.equal((await run('export NAME=port; X=os; echo "$NAME${X}" \'$NAME\' $MISSING end')).out, "portos $NAME end\n");
  assert.equal((await run('mkdir "My Work" && cd "My Work" && pwd')).out, "/Documents/My Work\n");

  const folder = await files.resolve("/Documents/My Work");

  // The shell follows its directory through a rename.
  await files.rename(folder!.id, "Renamed");
  assert.equal((await run("pwd")).out, "/Documents/Renamed\n");
});

test("interactive input ends at Ctrl+D and Ctrl+C gives 130", async () => {
  const { run } = await setup();

  assert.equal((await run("cat > typed; cat typed", ["one", "two"])).out, "one\ntwo\n");

  const controller = new AbortController();

  setTimeout(() => controller.abort(), 20);

  const result = await run("sleep 30; echo after", [], controller.signal);

  assert.deepEqual([result.code, result.out], [130, ""]);
});

test("mv and cp keep ids and refuse to destroy folders", async () => {
  const { run, files } = await setup();

  await run("echo x > a; mkdir box");

  const before = await files.resolve("/Documents/a");

  assert.equal((await run("mv a box/b")).code, 0);
  assert.equal((await files.resolve("/Documents/box/b"))?.id, before?.id);
  assert.equal((await run("cp box copy")).code, 1);
  assert.equal((await run("cp -r box copy && cat copy/b")).out, "x\n");
  assert.equal((await run("rm box")).code, 1);
});

test("tab completes commands and quoted paths", async () => {
  const { run, shell, session, files } = await setup();

  await run('echo x > "My Note.md"; echo x > "My Plan.md"');

  const complete = (line: string) => completeLine(line, shell, session, files);

  assert.equal((await complete("ech")).line, "echo ");
  assert.equal((await complete("cat My")).line, 'cat "My ');
  assert.deepEqual((await complete('cat "My ')).options, ["My Note.md", "My Plan.md"]);
  assert.equal((await complete('cat "My N')).line, 'cat "My Note.md" ');
  assert.equal((await complete("ls /Doc")).line, "ls /Documents/");
});
