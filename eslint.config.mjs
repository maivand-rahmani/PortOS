import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Apps join the system through the SDK and nothing else.
  {
    files: ["src/apps/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^@/(processes(?!/os/sdk)|apps|widgets|features|app)(/|$)",
              message: "Apps use the public API in @/processes/os/sdk.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored files that are kept byte for byte.
    "src/shared/ui/liquid-glass/**",
    // Built by scripts/linux-image/build.py.
    "public/linux/**",
  ]),
]);

export default eslintConfig;
