# ADR 0001: Toolchain

Status: accepted
Date: 2026-12-02

## Context

The specification fixes the stack (section 3.1) and the version policy (section 3.8): npm caret ranges, a committed lockfile, `typescript` at the newest version inside the peer range of `typescript-eslint`, `@types/node` on the major of the `engines` floor. It asks this ADR to record the major versions retained for the libraries whose APIs break most often, the Node LTS line used by Docker and CI, and the nginx release line of the production image.

## Decision

Node 26, the active LTS line since October 2026, is used by `Dockerfile.dev`, the build stage of `Dockerfile.prod` (`node:26-alpine`) and every CI workflow (`node-version` input, default `"26"`). `package.json` keeps `"engines": { "node": ">=22" }` and `@types/node` stays on `^22`, so the type checker rejects APIs missing from Node 22.

The runtime stage of the production image is `nginxinc/nginx-unprivileged:1.30-alpine`, the nginx 1.30 stable line.

Retained versions, as resolved in `package-lock.json`:

| Package                            | Version |
| ---------------------------------- | ------- |
| `vue`                              | 3.5.46  |
| `vite`                             | 8.4.1   |
| `typescript`                       | 6.0.3   |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5   |
| `zod`                              | 4.6.7   |
| `pinia`                            | 4.1.0   |
| `vue-router`                       | 5.6.1   |
| `@codemirror/state`                | 6.7.6   |
| `@codemirror/view`                 | 6.44.2  |
| `@codemirror/commands`             | 6.11.2  |
| `@codemirror/language`             | 6.13.1  |
| `@codemirror/lang-markdown`        | 6.5.3   |
| `@codemirror/search`               | 6.7.3   |
| `@lucide/vue`                      | 1.86.0  |
| `vue-tsc`                          | 3.3.14  |
| `eslint`                           | 10.16.0 |
| `typescript-eslint`                | 8.74.0  |
| `eslint-plugin-vue`                | 10.13.0 |
| `vitest`, `@vitest/coverage-v8`    | 5.1.2   |
| `@playwright/test`                 | 1.65.2  |

`typescript` is 6.0.3: `typescript-eslint` 8.74 declares the peer range `>=4.8.4 <6.1.0`, and 6.0.3 is the newest release inside it.

`openapi-typescript` 7.13 declares the peer range `typescript ^5.x`. `package.json` overrides it with `"overrides": { "openapi-typescript": { "typescript": "$typescript" } }`, so the generator of section 5.1 runs on the project's TypeScript 6 instead of pulling a second compiler or failing the peer resolution.

## Consequences

- The `overrides` entry is removed as soon as `openapi-typescript` widens its peer range to TypeScript 6. `npm run api:types:check` in CI is the guard that the generator still produces the committed contract under TypeScript 6.
- Moving to TypeScript 7, the native port, waits for `typescript-eslint` to support it, and is recorded as its own ADR.
- Vite 8 bundles with Rolldown. The configuration uses no Rollup-only option.
- Vue Router 5 deprecates the `scrollBehavior` router option. `src/router.ts` resets the scroll position in an `afterEach` hook instead, where it also moves the focus to the view's `h1`.
- The development machine may run another Node line than CI: `engines` only warns. CI and the images are the reference.
