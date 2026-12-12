import js from "@eslint/js";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
import globals from "globals";

export default [
  { ignores: ["**/dist/**", "**/.astro/**", "**/.expo/**", "**/coverage/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ["eslint.config.js", "**/*.config.{js,cjs,mjs}"],
    languageOptions: { globals: globals.node },
  },
];
