# ADR 0002: Deviations recorded during the V1 implementation

Status: accepted
Date: 2026-12-02

The specification has binding status, so every departure from its letter is recorded here. Each choice below was made during the implementation of V1, on a point where following the letter would have broken another binding rule or had no implementation.

## 1. Files outside the tree of section 4

The tree of section 4 lists every file. The repository holds these in addition:

- `src/stores/status.ts`: the status region of sections 7.10 to 7.12 is written by the catalogue, document and conversion stores, and the countdown of section 7.12 gates both Convert and the catalogue "Try again" button. One store owns the current message, the countdown and the announcements, so the region never shows two messages and no store depends on another only to reach the status.
- `src/components/CopyButton.vue`: the "Copy reference" button of section 7.12 and the "Copy" buttons of the syntax guide (section 7.13) share the Clipboard API call, the "Copied" label held for `COPY_FEEDBACK_MS` and the failure label.
- `src/types/router.ts`: the augmentation of `RouteMeta` with the page `title`. Section 3.3 puts augmentations under `src/types/`; the domain list of that section has no file for the router.
- `src/types/vue-shim.d.ts`: a `declare module "*.vue"` block, so `.ts` files importing a single file component (`src/main.ts`, `src/router.ts`) type check under the type-aware ESLint configuration as well as under `vue-tsc`. Section 3.3 allows a `.d.ts` file under `src/types/` for this.
- `tools/forbidden-characters.mjs`: the single definition of the forbidden character set (emoji, en dash, em dash), imported by `tools/check-repository-charset.mjs` and by the ESLint rule `no-forbidden-characters`, so the two checks cannot drift apart.
- `tools/inline-script-hash.mjs`: prints the CSP hash of the inline appearance script of `index.html`. The `docker-build` job compares it with the CSP the image serves, and `docs/deployment.md` uses it in the procedure that updates `nginx.conf`.
- `.github/workflows/ci.inc.yml`: section 15 has `deploy.flow.yml` call `ci.flow.yml`. The project's workflow convention reserves `workflow_call` to `*.inc.yml` files and keeps flows free of it, so the ordered chain of section 15 (lint, typecheck, unit, api-contract, e2e, audit, docker-build) lives in `ci.inc.yml`, called by `ci.flow.yml` and by `deploy.flow.yml`.
- `.gitattributes`: line endings forced to LF, the Git hooks included, so hooks and the inline script hash are identical on Windows and Linux checkouts.
- `.prettierignore`: keeps Prettier off build output, reports and the lockfile.
- `docs/design.md`: the design direction and the token values of section 10, which the specification fixes by name only.

## 2. `@lezer/highlight` is a production dependency

Section 3.6 lists the CodeMirror packages and nothing from Lezer. `HighlightStyle.define` of `@codemirror/language` takes the `tags` exported by `@lezer/highlight`, which `@codemirror/language` does not re-export. `@lezer/highlight` is already a transitive dependency of `@codemirror/language`, at the same version, so declaring it adds no byte to the bundle. It is imported only from `src/editor/highlight.ts`, inside the boundary of section 2 that reserves `@codemirror/*` and `@lezer/*` to `src/editor/`.

## 3. One highlight style, switched by the colour tokens

Section 7.4 asks for a highlight style built from the colour tokens, one for each appearance, switched with the appearance. `src/editor/highlight.ts` defines one `HighlightStyle` whose colours are `var(--color-syntax-*)` references. The light values are declared in `@theme` and the dark values under `.dark` in `src/styles/main.css`, so the appearance switch of section 7.15 recolours the editor with the rest of the page. The editor's `EditorView.darkTheme` facet is still reconfigured through a compartment on each switch, for CodeMirror's own base theme.

The result is the one the specification asks for: token colours, one set per appearance, switched with it. Two styles with literal values would have duplicated the hexadecimal values of `main.css` in TypeScript, against section 10.1.

## 4. `ApiErrorBody` is inferred from the Zod schema

Section 3.3 has `src/types/api.ts` derive `ApiErrorBody` from the generated contract. The production OpenAPI document declares no error response on any route, so the contract has no error body to derive from. `ApiErrorBody` is `z.infer<typeof apiErrorBodySchema>`, with the schema of `src/validation/error-body.ts` following the error envelope of `md2-api` (`error.code`, `error.message`, optional `error.details.retryAfterSeconds`, optional `error.requestId`). When the API publishes its error responses, `ApiErrorBody` moves to the contract and the schema gets the mirror test of section 5.2.

## 5. The type generator replaces dangling references

The production OpenAPI document references `#/components/schemas/schema0` from two places (`theme.formats` of `GET /v1/themes/{id}` and `themeExtensionJsonSchema` of `GET /v1/formats/{id}`) and defines no `components.schemas`. `openapi-typescript` cannot resolve the reference and fails. `tools/generate-api-types.mjs` replaces every `$ref` that does not resolve inside the document with an unconstrained schema before generation, and prints each replacement on standard error. The two referenced schemas become `unknown` in the contract. The front never calls `GET /v1/formats/{id}`, and `src/validation/api.ts` mirrors the values of `theme.formats` with `z.unknown()`, which no module reads. The defect belongs to `md2-api`, which must emit the referenced schema; the replacement then stops happening by itself, and the generated contract types the two fields.
