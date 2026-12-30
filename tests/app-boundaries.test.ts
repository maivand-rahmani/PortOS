import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const appsDir = join(root, "src/apps");

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);

    return statSync(path).isDirectory() ? sources(path) : /\.tsx?$/.test(name) ? [path] : [];
  });

const imports = (code: string) =>
  [...code.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g)].map((match) => match[1]);

/** The doors into the rest of the system that an app may use. */
const ALLOWED = [/^@\/processes\/os\/sdk(\/(define-app|files|windows))?$/, /^@\/entities\//, /^@\/shared\//];

test("apps reach the system only through the SDK", () => {
  const broken: string[] = [];

  for (const file of sources(appsDir)) {
    for (const source of imports(readFileSync(file, "utf8"))) {
      const local = source.startsWith(".") && !relative(appsDir, resolve(dirname(file), source)).startsWith("..");
      const external = !source.startsWith(".") && !source.startsWith("@/");

      if (!local && !external && !ALLOWED.some((pattern) => pattern.test(source))) {
        broken.push(`${relative(root, file)} imports ${source}`);
      }
    }
  }

  assert.deepEqual(broken, []);
});

test("apps keep their data in the filesystem, not in browser storage", () => {
  const broken = sources(appsDir).filter((file) =>
    /\b(localStorage|sessionStorage|indexedDB)\b/.test(readFileSync(file, "utf8")),
  );

  assert.deepEqual(broken, []);
});

test("shared code and entities never depend on the running system", () => {
  const broken = [...sources(join(root, "src/shared")), ...sources(join(root, "src/entities"))].filter((file) =>
    imports(readFileSync(file, "utf8").replace(/^import type .*$/gm, "")).some((source) =>
      /^@\/(processes|apps|widgets|features)\b/.test(source),
    ),
  );

  assert.deepEqual(broken, []);
});

test("every app folder is registered and made with defineApp", () => {
  const registry = readFileSync(join(appsDir, "index.ts"), "utf8");

  for (const name of readdirSync(appsDir)) {
    const entry = join(appsDir, name, "index.ts");

    if (name === "shared" || !statSync(join(appsDir, name)).isDirectory()) {
      continue;
    }

    assert.match(readFileSync(entry, "utf8"), /= defineApp\(\{/, `${name} does not use defineApp`);
    assert.ok(registry.includes(`"./${name}"`), `${name} is not in the registry`);
  }
});
