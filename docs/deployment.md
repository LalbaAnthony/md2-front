# Deployment

One environment, production: `https://md2.dev-it.app`, calling `https://md2-api.dev-it.app`. The production image serves static files only: nginx and the minified bundle, no Node, no `node_modules`, no source.

## Production image

`Dockerfile.prod` builds in two stages. The `build` stage runs `npm ci` and `npm run build` on `node:26-alpine` with the build arguments `VITE_API_BASE_URL`, `VITE_MAX_REQUEST_BYTES` and `VITE_APP_COMMIT`. The runtime stage is `nginxinc/nginx-unprivileged:1.30-alpine`, which runs nginx as the unprivileged `nginx` user (uid 101) and listens on 8080. Both release lines are recorded in `docs/adr/0001-toolchain.md`.

The `VITE_*` values are inlined into the bundle at build time: they are public, and changing one requires a new image. `vite.config.ts` validates them before building, so a misconfigured build fails instead of shipping.

`front-prod` in `docker-compose.yml` runs the image read only, with `/tmp` as the only writable path (a tmpfs holding the nginx pid file and temporary paths), every capability dropped and `no-new-privileges`. It publishes on `127.0.0.1:${FRONT_PORT}` only, so Apache is the single public entry point. Keep the loopback bind: Docker's published ports bypass host firewalls such as ufw.

## nginx

`nginx.conf` is copied to `/etc/nginx/conf.d/default.conf`:

- `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` on success, `try_files $uri =404`. File names under `/assets/` carry a content hash, so they never change
- every other path: `try_files $uri /index.html` and `Cache-Control: no-cache`, so the client routes (`/legal`, `/privacy`, any unknown path) load the application and a new deployment is picked up at once
- `/index.html`, where `/` and every client route end: `Cache-Control: no-cache`, `sub_filter` replaces the `__CSP_NONCE__` placeholder of the `csp-nonce` meta element with `$request_id`, and the response carries no `ETag` (`etag off`) and no `Last-Modified` (dropped by `sub_filter`)
- `GET /healthz` answers `200 ok` in `text/plain`, without access log
- gzip for `text/html` (always on in nginx), `text/css`, `application/javascript` and `image/svg+xml`
- `server_tokens off`

### Security headers

nginx sends these headers on every response, error responses included:

| Header                       | Value                                                                                                                                                                                                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Content-Security-Policy`    | `default-src 'none'; script-src 'self' 'sha256-<hash>'; style-src 'self' 'nonce-$request_id'; img-src 'self' data:; font-src 'self'; connect-src 'self' https:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'` |
| `X-Content-Type-Options`     | `nosniff`                                                                                                                                                                                                                                                            |
| `Referrer-Policy`            | `strict-origin-when-cross-origin`                                                                                                                                                                                                                                    |
| `Permissions-Policy`         | `camera=(), microphone=(), geolocation=(), payment=(), usb=()`                                                                                                                                                                                                       |
| `Cross-Origin-Opener-Policy` | `same-origin`                                                                                                                                                                                                                                                        |

`add_header` in a `location` block discards every header inherited from the `server` block. The `/assets/`, `/index.html` and `/` locations set their own `Cache-Control`, so they repeat the five security headers; `/healthz` sets none and inherits them from the `server` block. Any change to a security header is made in the four places.

`<hash>` is the SHA-256 of the only inline script, the appearance script of `index.html`. Any change to that script changes the hash: print the new value with `node tools/inline-script-hash.mjs index.html` and paste it in the four CSP lines of `nginx.conf`. A unit test compares the hash computed from `index.html` with `nginx.conf`, and the `docker-build` CI job checks the served CSP against the same computation.

`'nonce-$request_id'` admits the `<style>` element CodeMirror injects for its themes, which `style-src 'self'` alone blocks: without it the editor loses its layout, and on screens 640 px wide or more its text is pushed below the line numbers, out of sight. `$request_id` is 32 hexadecimal characters drawn from 16 random bytes, new for every response. nginx writes the same value into the `csp-nonce` meta element of `index.html`, and `src/editor/setup.ts` hands it to CodeMirror (`docs/architecture.md`). The header and the page must come from the same response: `/index.html` carries no validator, so a revalidation never pairs a cached page with the nonce of a new header. A unit test checks the placeholder of `index.html` against the `sub_filter` of `nginx.conf`, an end to end test serves the page with the policy of `nginx.conf` and checks the editor in every browser, and the `docker-build` CI job checks that the served nonce matches the page and changes between responses.

`connect-src` allows `'self'` and any `https:` origin, because the URL import may target any host. It allows no `http:` origin: a production image built with an `http://` `VITE_API_BASE_URL` (for example `http://localhost:3000` from `.env.example`) cannot call its API from the browser. To try the production image locally against a local API, serve the API over HTTPS or use the development profile, which sends no CSP.

`Strict-Transport-Security` is set by Apache, not by nginx.

## Apache

`apache.conf` is the reference virtual host for `md2.dev-it.app`, maintained by hand and not deployed by CI. Port 80 serves the Certbot ACME webroot and redirects everything else to HTTPS with a 301. Port 443 terminates TLS (Let's Encrypt, TLS 1.2 and above, HTTP/2), sets `Strict-Transport-Security`, and proxies `/` to `http://127.0.0.1:4346/`. Required modules: `http2 ssl rewrite proxy proxy_http headers`.

Apache writes `md2-front_access.log` in the `combined` format, with the client IP address. The privacy page states a retention of 14 days for it (ADR 0003): logrotate on the host must keep no more, which `daily` with `rotate 13` in `/etc/logrotate.d/apache2` does.

`4346` is `FRONT_PORT`, distinct from the API's `4345`. It is recorded in `apache.conf`, `.env.prod.example` and the `ENV_PROD` secret: keep the three in sync when changing any of them. Apache sets no other security header, so the headers of nginx reach the browser unchanged.

## Continuous deployment

`deploy.flow.yml` runs on every push to `main`, on the second day of each month at 03:00 UTC to pick up base image patches, and on demand (`workflow_dispatch`):

1. The whole CI runs (`ci.inc.yml`): lint, typecheck, unit, api-contract, e2e, audit, docker-build.
2. In `docker-build`, `.env` is written from the `ENV_PROD` secret, then `VITE_APP_COMMIT` and `IMAGE_TAG` are set to the commit cut to 7 characters. The production image is built with those values, started read only, probed on `/healthz`, checked for the security headers on `/`, on an asset, on `/legal` and on `/healthz` and for the per-response style nonce on `/` and `/legal`, then pushed as `${IMAGE_REGISTRY}/md2-front:sha-<commit>` and `:latest`.
3. The `deploy` job copies `docker-compose.yml` and that `.env` to `~/md2-front` on the server over SSH, then runs `docker compose --project-name md2-front --profile prod pull front-prod` and `up --detach --wait --wait-timeout 120 front-prod`. The job fails if the container is not healthy within 120 seconds.

`release.flow.yml`, on a `v*` tag, points `:<tag>` at the `sha-<commit>` image already built from `main`. It builds nothing and fails if that commit was never deployed.

### Secrets

| Secret               | Content                                                       |
| -------------------- | ------------------------------------------------------------- |
| `DOCKERHUB_USERNAME` | Docker Hub account pushing `docker.io/lalbaanthony/md2-front` |
| `DOCKERHUB_TOKEN`    | Docker Hub access token                                       |
| `SSH_HOST`           | production host                                               |
| `SSH_PORT`           | SSH port of the production host                               |
| `SSH_USER`           | deployment user, allowed to run `docker compose`              |
| `SSH_PRIVATE_KEY`    | private key of that user                                      |
| `ENV_PROD`           | the full production `.env`, shaped like `.env.prod.example`   |

`.env.prod.example` holds the production values of `ENV_PROD`: `FRONT_PORT=4346`, `VITE_API_BASE_URL=https://md2-api.dev-it.app`, `VITE_MAX_REQUEST_BYTES` equal to the API's `MAX_MARKDOWN_BYTES` (`2000000`), `IMAGE_REGISTRY=docker.io/lalbaanthony`. It has no `IMAGE_TAG` and no `VITE_APP_COMMIT`: CI appends both, set to the commit. Compose interpolates every service whatever the profile, so `API_PORT` and `MD2_API_TAG` are present too, even though the `api` service never runs in production.

## Rollback

On the server, set `IMAGE_TAG=sha-<previous commit>` in `~/md2-front/.env` and run the same command:

```bash
cd ~/md2-front
docker compose --project-name md2-front --profile prod pull front-prod
docker compose --project-name md2-front --profile prod up --detach --wait --wait-timeout 120 front-prod
```

The next deployment overwrites `.env` and returns to the new commit.

## Prerequisites on the API side

The front calls the API cross-origin. Before the conversion flow works in production, `md2-api` must list `https://md2.dev-it.app` in `CORS_ORIGINS`, expose the response headers the front reads, send `Access-Control-Allow-Origin` on error responses too, and keep preflight requests out of its rate limit and conversion queue (specification section 1, P1 to P4). In development, the `api` service of `docker-compose.yml` runs the published `md2-api` image pinned by `MD2_API_TAG`, with `CORS_ORIGINS=http://localhost:5173`.
