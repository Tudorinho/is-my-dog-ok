import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", ".astro", "test-results", "playwright-report"]),
  js.configs.recommended,
  ...ts.configs.recommended,
  ...astro.configs.recommended,
  { files: ["**/*.tsx"], ...reactHooks.configs.flat.recommended },
  { files: ["e2e/*.mjs", "*.config.*", "scripts/*"], languageOptions: { globals: globals.node } },
  {
    // The engine decides every verdict, so it stays free of anything that could change its answer.
    files: ["src/engine/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["react*", "astro*", "gsap*", "../*"] }],
      "no-restricted-globals": ["error", "window", "document", "localStorage", "navigator", "fetch", "Date"],
    },
  },
]);
