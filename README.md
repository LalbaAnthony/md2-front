# md2-front

Browser application converting Markdown into styled Word documents through `md2-api`. Anonymous, single screen, static, TypeScript and Vue.

Part of MD2, three repositories kept side by side in the same parent directory: `md2-api` (the conversion service), `md2-front` (this application) and `md2-project` (the specifications). The binding specification is `../md2-project/front/specifications.md`.

## Quick start

Requires Docker with Compose v2.22 or later. First run: `cp .env.example .env`.

```bash
docker compose --profile dev up --build --watch
```

Open `http://localhost:5173`, the only origin the pinned API (`MD2_API_TAG`) allows in development. A change under `src/`, `public/`, `index.html` or `vite.config.ts` reaches the browser through hot module replacement; a change to `package-lock.json` or `Dockerfile.dev` rebuilds the image.

Without Docker: Node.js 22 or later, `npm ci`, then `npm run dev` with an `md2-api` instance reachable at `VITE_API_BASE_URL`.

## Scripts

| Script                    | Purpose                                                                    |
| ------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`             | Vite dev server on `0.0.0.0:5173`                                          |
| `npm run preview`         | serve `dist/` on port 4173                                                 |
| `npm run build`           | type check with `vue-tsc`, then production build into `dist/`              |
| `npm run typecheck`       | `vue-tsc -b` over the application, the tooling and the tests               |
| `npm run lint`            | ESLint, zero warning, local rules of `tools/eslint-rules/` included        |
| `npm run format`          | Prettier write; `npm run format:check` only checks                         |
| `npm run check:charset`   | no emoji, en dash or em dash in any tracked file                           |
| `npm run api:types`       | regenerate `src/types/api-contract.ts` from the production `/openapi.json` |
| `npm run api:types:check` | fail when the committed contract differs from the production API           |
| `npm run brand:assets`    | regenerate the PNG icons and the link preview image from the favicon       |
| `npm test`                | the same Vitest suites as `npm run test:unit`                              |
| `npm run test:unit`       | unit, component and architecture tests (Vitest)                            |
| `npm run test:e2e`        | end to end and accessibility tests (Playwright, against `vite preview`)    |
| `npm run test:watch`      | Vitest in watch mode                                                       |

## Conventions

Enforced mechanically by ESLint, the architecture tests and the git hooks, not by review: no comment under `src/` or `tests/`, no emoji, en dash or em dash in any tracked file or commit message, every type under `src/types/`, no type assertion and no raw input read outside `src/validation/`, no import of `api/`, `import/` or `persistence/` from views and components, no arbitrary Tailwind value. The full list is in `docs/architecture.md`, branches and commit messages in `docs/git.md`.

Git hooks live in `.githooks/` and are activated by `npm run prepare` (run automatically by `npm ci`), which points `core.hooksPath` at that directory. `pre-commit` runs the character set check and the full lint; `commit-msg` runs the character set check on the message.

## Configuration

Every variable of `docker-compose.yml` is listed in `.env.example` with a working development value. `.env.prod.example` holds the production values, the shape of the `ENV_PROD` deployment secret (`docs/deployment.md`).

The `VITE_*` variables are validated by `vite.config.ts` when Vite starts, then inlined into the bundle at build time: they are public. `VITE_MAX_REQUEST_BYTES` must equal the API's `MAX_MARKDOWN_BYTES`.

## Deployment

One environment, production, at `https://md2.dev-it.app`. Every push to `main` runs the whole CI, pushes the image to `docker.io/lalbaanthony/md2-front` and redeploys it over SSH. Production image, nginx, Apache, security headers, pipeline, secrets, release tags and rollback: `docs/deployment.md`.

## Documentation

| File                    | Contents                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| `docs/architecture.md`  | layers, modules, enforced conventions and the conversion sequence         |
| `docs/api-contract.md`  | generated contract types and runtime validation                           |
| `docs/design.md`        | design direction, the values of the design tokens and the brand mark      |
| `docs/accessibility.md` | manual accessibility checklist, measured contrast and the record of runs  |
| `docs/deployment.md`    | production image, nginx, Apache, security headers, deployment, rollback   |
| `docs/git.md`           | branches, pull requests and commit messages                               |
| `docs/adr/`             | architecture decision records, deviations from the specification included |
