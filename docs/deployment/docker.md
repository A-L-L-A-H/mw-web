# Docker & Docker Compose Guide

## Architecture

The stack consists of three containerized services built from pinned, non-root Alpine images:

- **`pocketbase`** (`pocketbase/Dockerfile`, `alpine:3.21` + PocketBase `0.40.6` pinned in `pocketbase/version.lock`, multi-arch `amd64`/`arm64`): runs as non-root user `pocketbase` on port `8090` with persistent `/pb/pb_data`, read-only `/pb/pb_migrations`, and read-only `/pb/pb_hooks`.
- **`api`** (`Dockerfile` target `api`, `oven/bun:1.4.5-alpine`): runs the compiled Hono API bundle (`apps/api/dist/index.js`) on port `3001` as non-root user `bun`.
- **`web`** (`Dockerfile` target `web`, `oven/bun:1.4.5-alpine`): runs the Next.js 15 production server (`apps/web`) on port `3000` as non-root user `bun`, built with `API_URL_INTERNAL=http://api:3001` so same-origin `/api/*` and `/health` rewrites reach the internal `api` container across `mw_network`.

## Compose Files

- **`docker-compose.yml`**: Production-ready base stack (`pocketbase`, `api`, `web`) with:
  - Isolated bridge network (`mw_network`)
  - Persistent named volume (`pb_data` mounted at `/pb/pb_data`) for PocketBase data
  - Read-only bind mounts for `pocketbase/pb_migrations` and `pocketbase/pb_hooks`
  - Service healthchecks (`127.0.0.1`) and `depends_on` readiness (`service_healthy`)
  - `init: true`, `restart: unless-stopped`, and JSON log rotation (`10m` × 3)
  - Fail-fast required secret interpolation (`POCKETBASE_ADMIN_TOKEN` and `BETTER_AUTH_SECRET` — no hardcoded secrets)
- **`docker-compose.override.yml`**: Automatically loaded by `docker compose up` for local development to expose host ports (`3000`, `3001`, `8090`). Production/Coolify deployments should pass `-f docker-compose.yml` explicitly.

## Common Commands

```bash
# 1. Copy environment template and set strong secrets
cp .env.example .env

# 2. Validate merged (dev) and production-only compose configurations
docker compose config --quiet
docker compose -f docker-compose.yml config --quiet

# 3. Build and start all services, waiting until healthy
docker compose up -d --build --wait

# 4. Inspect status, health, and verify service connectivity
docker compose ps
curl -fsS http://127.0.0.1:8090/api/health
curl -fsS http://127.0.0.1:3001/health
curl -fsS -I http://127.0.0.1:3000/
curl -fsS http://127.0.0.1:3000/health   # Web -> API internal proxy

# 5. Follow logs
docker compose logs -f pocketbase api web

# 6. Stop and remove containers (preserves pb_data volume)
docker compose down

# 7. Stop and remove containers + volumes (destroys local PocketBase data)
docker compose down -v
```

## Troubleshooting

- **Missing required env vars**: Ensure `.env` exists (copied from `.env.example`) with non-empty `POCKETBASE_ADMIN_TOKEN` and `BETTER_AUTH_SECRET`.
- **Port conflicts**: Override `WEB_PORT`, `API_PORT`, or `PB_PORT` in `.env`.
- **Unhealthy container**: Run `docker compose logs <service>` and `docker inspect --format='{{json .State.Health}}' <container>`.
- **Next.js `/api/*` rewrite target**: Because Next.js writes rewrites into `.next/routes-manifest.json` at build time, pass `--build-arg API_URL_INTERNAL=<url>` if deploying the `web` image against a non-default API service hostname.
