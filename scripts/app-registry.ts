/**
 * Writes the two app lists from the folders in src/apps, so that adding an app is adding a
 * folder. Runs before `dev` and `build`; `npm run apps` runs it by hand.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const appsDir = join(root, "src/apps");

type AppPackage = { name: string; server: boolean; csp: Record<string, string[]> };

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

/** Installed dependencies whose package.json has a `portos` field: apps from other repositories. */
function appPackages(): AppPackage[] {
  return Object.keys(readJson(join(root, "package.json")).dependencies ?? {})
    .sort()
    .flatMap((name) => {
      const manifest = join(root, "node_modules", name, "package.json");
      const portos = existsSync(manifest) ? readJson(manifest).portos : undefined;

      return portos ? [{ name, server: Boolean(portos.server), csp: portos.csp ?? {} }] : [];
    });
}

/** A CSP source may only be a host or a scheme: nothing that would loosen the whole policy. */
function mergeCsp(packages: AppPackage[]) {
  const merged: Record<string, string[]> = {};

  for (const { name, csp } of packages) {
    for (const [directive, sources] of Object.entries(csp)) {
      const allowed = /^(connect|frame|img|media|script)-src$/.test(directive);
      const safe = sources.every((source) => /^((https|wss):\/\/(\*\.)?[\w-]+(\.[\w-]+)+|blob:)$/.test(source));

      if (!allowed || !safe) {
        throw new Error(`${name} asks for "${directive} ${sources.join(" ")}", which PortOS does not allow.`);
      }

      merged[directive] = [...new Set([...(merged[directive] ?? []), ...sources])];
    }
  }

  return merged;
}

const packageImport = (name: string) => `packageApp_${name.replace(/\W+/g, "_")}`;

const appNames = () =>
  readdirSync(appsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(appsDir, entry.name, "index.ts")))
    .map((entry) => entry.name)
    .sort();

const camel = (name: string) => name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

const HEADER = "// Written by scripts/app-registry.ts from the folders in src/apps. Do not edit.\n";

export function renderRegistry() {
  const apps = appNames().map((name) => {
    const exported = readFileSync(join(appsDir, name, "index.ts"), "utf8").match(/export const (\w+) = defineApp\(/);

    if (!exported) {
      throw new Error(`src/apps/${name}/index.ts must export its config, made with defineApp.`);
    }

    return { name, config: exported[1] };
  });
  const servers = appNames().filter((name) => existsSync(join(appsDir, name, "server/index.ts")));
  const packages = appPackages();
  const serverPackages = packages.filter((entry) => entry.server);

  return {
    "registry.generated.ts": [
      HEADER,
      'import type { AppConfig } from "@/entities/app";\n\n',
      ...apps.map(({ name, config }) => `import { ${config} } from "./${name}";\n`),
      ...packages.map(({ name }) => `import ${packageImport(name)} from "${name}/portos-app";\n`),
      "\nexport const appConfigs: AppConfig[] = [\n",
      ...apps.map(({ config }) => `  ${config},\n`),
      ...packages.map(({ name }) => `  ${packageImport(name)},\n`),
      "];\n",
    ].join(""),
    "servers.generated.ts": [
      HEADER,
      'import type { AppServer } from "@/entities/app-server";\n\n',
      ...servers.map((name) => `import ${camel(name)} from "./${name}/server";\n`),
      ...serverPackages.map(({ name }) => `import ${packageImport(name)} from "${name}/portos-server";\n`),
      ...serverPackages.map(({ name }) => `import ${packageImport(name)}_app from "${name}/portos-app";\n`),
      "\nexport const appServers: Record<string, AppServer> = {\n",
      ...servers.map((name) => `  "${name}": ${camel(name)},\n`),
      ...serverPackages.map(({ name }) => `  [${packageImport(name)}_app.id]: ${packageImport(name)},\n`),
      "};\n",
    ].join(""),
    "packages.generated.json": `${JSON.stringify({ packages: packages.map(({ name }) => name), csp: mergeCsp(packages) }, null, 2)}\n`,
    // Tailwind doesn't look inside node_modules unless told to.
    "packages.generated.css": [
      HEADER.replace("// ", "/* ").replace("\n", " */\n"),
      ...packages.map(({ name }) => `@source "../../node_modules/${name}/src";\n`),
    ].join(""),
  };
}

if (process.argv[1] === import.meta.filename) {
  for (const [file, content] of Object.entries(renderRegistry())) {
    writeFileSync(join(appsDir, file), content);
  }
}
