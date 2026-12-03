# CI/CD, Release Engineering & Rollback Guide

## Workflow Overview

```
Local Dev → Docker Compose → Push `dev` → Automated CI & Quality Gates → PR `dev` → `main` → Merge `main` → CI on `main` → Automated Release (SemVer Tag + Changelog + GHCR Images) → Production Deploy + Healthcheck
```

## Branch Strategy

- **`dev`**: Integration and development branch. All feature work integrates and passes CI here first.
- **`main`**: Production-ready branch. Receives verified Pull Requests from `dev` only after all CI quality gates pass.

## CI Pipeline (`.github/workflows/ci.yml`)

Runs automatically on pushes to `dev`, `main`, `feat/**` and on PRs targeting `dev` or `main`:

1. **Code Quality (`quality`)**: Plan contract validation, `bun typecheck`, `bun lint` (dependency direction & provider isolation).
2. **Testing (`test`)**: `bun test` across all workspaces.
3. **Security (`security`)**: Gitleaks CLI (`v8.28.0`) secret scan (blocking), tracked `.env` guard (blocking), `bun audit --audit-level=high` JSON report artifact.
4. **Build & Artifacts (`build`)**: Cached Turborepo `bun run build` + `api-dist` artifact upload.
5. **E2E (`e2e`)**: Playwright Chromium end-to-end suite (`apps/web`).
6. **Docker (`docker`)**: `docker compose config` validation (dev & prod), Buildx builds for `pocketbase` (`0.40.6`), `api`, and `web` with GHA cache, Trivy container scans on all 3 images, and live `docker compose up -d --no-build --wait` verification (health endpoints, internal Web→API `/health` rewrite across `mw_network`, and PocketBase restart volume persistence).
7. **Quality Gate (`ci-gate`)**: Aggregate gate that fails if any required stage fails.

## Automated Release Pipeline (`.github/workflows/release.yml`)

Triggered via `workflow_run` **only after** `CI` completes on `main` (plus manual `workflow_dispatch`):

1. **CI Gate Enforcement (`ci-verified`)**: Blocks release immediately if `CI` did not conclude with `success` for the exact commit SHA.
2. **Semantic Versioning (`version`)**: Computes next `vMAJOR.MINOR.PATCH` tag from Conventional Commits (`BREAKING CHANGE`/`!:` → major, `feat:` → minor, otherwise patch).
3. **Container Registry (`publish-images`)**: Builds and pushes `ghcr.io/<owner>/mw-web-pocketbase`, `ghcr.io/<owner>/mw-web-api`, and `ghcr.io/<owner>/mw-web-web` tagged with `vX.Y.Z`, `sha-<short>`, and `latest`.
4. **GitHub Release (`github-release`)**: Creates annotated Git tag on the verified SHA and publishes a GitHub Release with auto-generated changelog and image digests/tags.
5. **Production Deployment (`deploy-production`)**: Runs when repository variable `DEPLOY_ENABLED=true` is configured along with `PRODUCTION_URL`, `PRODUCTION_API_URL`, and secrets `DEPLOY_WEBHOOK_URL` / `DEPLOY_WEBHOOK_TOKEN`. Verifies `/health` and `/` after rollout.

### Configuring Production Auto-Deploy (Coolify / Webhook)

To enable automated production deployment after release:

1. **Repository Variables** (`Settings → Secrets and variables → Actions → Variables`):
   - `DEPLOY_ENABLED=true`
   - `PRODUCTION_URL=https://<your-web-domain>`
   - `PRODUCTION_API_URL=https://<your-api-domain>`
2. **Repository Secrets** (`Settings → Secrets and variables → Actions → Secrets`):
   - `DEPLOY_WEBHOOK_URL` (e.g., Coolify deploy webhook URL)
   - `DEPLOY_WEBHOOK_TOKEN` (bearer token for the webhook)

## Rollback Procedure (`.github/workflows/rollback.yml`)

### Automated Rollback (GitHub Actions)

1. Open **Actions → Rollback Production → Run workflow**.
2. Enter the target stable tag (e.g., `v0.2.0`).
3. The workflow validates the Git tag exists, triggers the deployment webhook with `rollback: true` (when `DEPLOY_ENABLED=true`), and verifies post-rollback healthchecks.

### Manual Docker Compose Rollback

```bash
# Export vars first so they apply to BOTH pull and up
export IMAGE_TAG=v0.2.0
export PB_IMAGE=ghcr.io/a-l-l-a-h/mw-web-pocketbase
export API_IMAGE=ghcr.io/a-l-l-a-h/mw-web-api
export WEB_IMAGE=ghcr.io/a-l-l-a-h/mw-web-web
docker compose -f docker-compose.yml pull && docker compose -f docker-compose.yml up -d --wait
```
