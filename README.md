# md2-front

Browser application converting Markdown into styled Word documents through the `md2` API. Anonymous, single screen, static, TypeScript and Vue.

## Quick start

Requires Docker with Compose v2.22 or later. First run: `cp .env.example .env`.

```bash
docker compose --profile dev up --build --watch
```

Open `http://localhost:5173`, the only origin the pinned API (`MD2_API_TAG`) allows in development. A change under `src/`, `public/`, `index.html` or `vite.config.ts` reaches the browser through hot module replacement; a change to `package-lock.json` or `Dockerfile.dev` rebuilds the image.

Without Docker: `npm ci`, then `npm run dev` with an `md2-api` instance reachable at `VITE_API_BASE_URL`.

## Scripts

| Script                    | Purpose                                                                    |
| ------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`             | Vite dev server on `0.0.0.0:5173`                                          |
| `npm run build`           | type check with `vue-tsc`, then production build into `dist/`              |
| `npm run preview`         | serve `dist/` on port 4173                                                 |
| `npm run typecheck`       | `vue-tsc -b` over the application, the tooling and the tests               |
| `npm run lint`            | ESLint, zero warning, local rules of `tools/eslint-rules/` included        |
| `npm run format`          | Prettier write; `npm run format:check` only checks                         |
| `npm run check:charset`   | no emoji, en dash or em dash in any tracked file                           |
| `npm run api:types`       | regenerate `src/types/api-contract.ts` from the production `/openapi.json` |
| `npm run api:types:check` | fail when the committed contract differs from the production API           |
| `npm run test:unit`       | unit, component and architecture tests (Vitest)                            |
| `npm run test:e2e`        | end to end and accessibility tests (Playwright, against `vite preview`)    |

Git hooks live in `.githooks/` and are activated by `npm run prepare` (run automatically by `npm ci`), which points `core.hooksPath` at that directory. `pre-commit` runs the character set check and the full lint; `commit-msg` runs the character set check on the message.

## Configuration

Every variable of `docker-compose.yml` is listed in `.env.example` with a working development value. `.env.prod.example` holds the production values, the shape of the `ENV_PROD` deployment secret (`docs/deployment.md`). The `VITE_*` variables are inlined into the bundle at build time and are public. `VITE_MAX_REQUEST_BYTES` must equal the API's `MAX_MARKDOWN_BYTES`.

## Documentation

- `docs/architecture.md`: layers, modules and the conversion sequence
- `docs/api-contract.md`: generated contract types and runtime validation
- `docs/accessibility.md`: manual accessibility checklist, measured contrast and the record of runs
- `docs/design.md`: design direction and the values of the design tokens
- `docs/deployment.md`: production image, deployment, rollback, Apache and security headers
- `docs/git.md`: branches, pull requests and commit messages
- `docs/adr/`: architecture decision records

The binding specification is `../md2-project/front/specifications.md`.
