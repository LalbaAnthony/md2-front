import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import vueParser from "vue-eslint-parser";
import moduleBoundaries from "./tools/eslint-rules/module-boundaries.js";
import noArbitraryTailwindValues from "./tools/eslint-rules/no-arbitrary-tailwind-values.js";
import noComments from "./tools/eslint-rules/no-comments.js";
import noForbiddenCharacters from "./tools/eslint-rules/no-forbidden-characters.js";
import typesLiveInTypesDir from "./tools/eslint-rules/types-live-in-types-dir.js";

const SOURCE = ["src/**/*.{ts,vue}", "tests/**/*.ts"];
const TOOL_CONFIGS = ["vite.config.ts", "vitest.config.ts", "playwright.config.ts"];
const TYPES = ["src/types/**/*.ts", "tests/types/**/*.ts"];
const GENERATED_CONTRACT = ["src/types/api-contract.ts"];
const AMBIENT = ["src/types/**/*.d.ts"];
const VALIDATION = ["src/validation/**/*.ts"];
const PERSISTENCE = ["src/persistence/**/*.ts"];
const PLAIN_JAVASCRIPT = ["**/*.{js,mjs}"];

const localPlugin = {
  rules: {
    "module-boundaries": moduleBoundaries,
    "no-arbitrary-tailwind-values": noArbitraryTailwindValues,
    "no-comments": noComments,
    "no-forbidden-characters": noForbiddenCharacters,
    "types-live-in-types-dir": typesLiveInTypesDir,
  },
};

const ALWAYS = [
  {
    selector: "TSEnumDeclaration",
    message: "enum is banned: declare a union type in src/types/.",
  },
  {
    selector: ":matches(PropertyDefinition, AccessorProperty, VariableDeclarator)[definite=true]",
    message: "Definite assignment is banned: initialize the value, or make it optional.",
  },
  {
    selector: 'TSModuleDeclaration[kind="module"]:not([body])',
    message: "Shorthand declare module types the whole module as any.",
  },
  {
    selector:
      "CallExpression[callee.property.name=/^(querySelector|querySelectorAll|closest)$/][typeArguments]",
    message: "A type argument on a DOM query is an unchecked cast: narrow with instanceof.",
  },
  {
    selector: 'ImportSpecifier[importKind="type"], ExportSpecifier[exportKind="type"]',
    message: "Use a top-level import type or export type statement, not an inline type modifier.",
  },
  {
    selector: 'CallExpression[callee.type="Identifier"][callee.name="require"]',
    message: "ESM only: use import.",
  },
  {
    selector: 'MemberExpression[object.name="module"][property.name="exports"]',
    message: "ESM only: use export.",
  },
  {
    selector: "Identifier[name=/^__(dirname|filename)$/]",
    message: "ESM only: use import.meta.dirname and import.meta.filename.",
  },
];

const OUTSIDE_VALIDATION = [
  {
    selector:
      "TSUnknownKeyword:not(TSTypeParameter TSUnknownKeyword, CatchClause > Identifier > TSTypeAnnotation > TSUnknownKeyword)",
    message: "unknown is only allowed in src/validation/, catch clauses and generic constraints.",
  },
  {
    selector: 'MemberExpression[object.type="MetaProperty"][property.name="env"]',
    message: "Read import.meta.env in src/validation/ and expose a typed config.",
  },
];

const RAW_INPUT_MESSAGE = "Read raw input in src/validation/ and expose a typed value.";

const VUE_LAYOUT_RULES_LEFT_TO_PRETTIER = {
  "vue/max-attributes-per-line": "off",
  "vue/singleline-html-element-content-newline": "off",
  "vue/multiline-html-element-content-newline": "off",
  "vue/html-self-closing": "off",
  "vue/html-indent": "off",
  "vue/html-closing-bracket-newline": "off",
  "vue/html-closing-bracket-spacing": "off",
  "vue/first-attribute-linebreak": "off",
};

export default defineConfig([
  {
    ignores: [
      "dist/**",
      "coverage/**",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
  },
  {
    files: PLAIN_JAVASCRIPT,
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node } },
    plugins: { local: localPlugin },
    rules: {
      "local/no-forbidden-characters": "error",
    },
  },
  {
    files: [...SOURCE, ...TOOL_CONFIGS],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      pluginVue.configs["flat/recommended"],
    ],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: [".vue"],
      },
      globals: { ...globals.browser },
    },
    plugins: { local: localPlugin },
    rules: {
      ...VUE_LAYOUT_RULES_LEFT_TO_PRETTIER,
      "no-console": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-check": true, "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true },
      ],
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-explicit-any": [
        "error",
        { fixToUnknown: false, ignoreRestArgs: false },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: true },
      ],
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: false, allowBoolean: false, allowNullish: false },
      ],
      "vue/no-v-html": "error",
      "vue/component-api-style": ["error", ["script-setup"]],
      "vue/block-lang": ["error", { script: { lang: "ts" } }],
      "vue/define-props-declaration": ["error", "type-based"],
      "vue/require-explicit-emits": "error",
      "vue/multi-word-component-names": ["error", { ignores: ["App"] }],
      "local/no-forbidden-characters": "error",
    },
  },
  {
    files: SOURCE,
    rules: {
      "local/no-comments": "error",
      "local/types-live-in-types-dir": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "node:module", importNames: ["createRequire"], message: "ESM only." },
            { name: "module", importNames: ["createRequire"], message: "ESM only." },
            { name: "node:process", importNames: ["env", "argv"], message: RAW_INPUT_MESSAGE },
            { name: "process", importNames: ["env", "argv"], message: RAW_INPUT_MESSAGE },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "JSON", property: "parse", message: RAW_INPUT_MESSAGE },
        { object: "process", property: "env", message: RAW_INPUT_MESSAGE },
        { object: "process", property: "argv", message: RAW_INPUT_MESSAGE },
        { object: "window", property: "localStorage", message: RAW_INPUT_MESSAGE },
        { object: "window", property: "sessionStorage", message: RAW_INPUT_MESSAGE },
        { object: "location", property: "search", message: RAW_INPUT_MESSAGE },
        { object: "location", property: "hash", message: RAW_INPUT_MESSAGE },
      ],
      "no-restricted-globals": [
        "error",
        { name: "localStorage", message: RAW_INPUT_MESSAGE },
        { name: "sessionStorage", message: RAW_INPUT_MESSAGE },
      ],
      "no-restricted-syntax": ["error", ...ALWAYS, ...OUTSIDE_VALIDATION],
    },
  },
  {
    files: ["src/**/*.{ts,vue}"],
    rules: {
      "local/module-boundaries": "error",
    },
  },
  {
    files: ["src/**/*.vue"],
    rules: {
      "local/no-arbitrary-tailwind-values": "error",
    },
  },
  {
    files: VALIDATION,
    rules: {
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "allow" },
      ],
      "no-restricted-imports": "off",
      "no-restricted-properties": "off",
      "no-restricted-globals": "off",
      "no-restricted-syntax": ["error", ...ALWAYS],
    },
  },
  {
    files: PERSISTENCE,
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "JSON", property: "parse", message: RAW_INPUT_MESSAGE },
        { object: "window", property: "sessionStorage", message: RAW_INPUT_MESSAGE },
      ],
      "no-restricted-globals": ["error", { name: "sessionStorage", message: RAW_INPUT_MESSAGE }],
    },
  },
  {
    files: GENERATED_CONTRACT,
    rules: {
      "no-restricted-syntax": ["error", ...ALWAYS],
      "@typescript-eslint/no-redundant-type-constituents": "off",
    },
  },
  {
    files: [...TYPES, ...AMBIENT],
    ignores: GENERATED_CONTRACT,
    rules: {
      "no-restricted-syntax": ["error", ...ALWAYS, ...OUTSIDE_VALIDATION],
    },
  },
  {
    files: ["tests/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  },
]);
