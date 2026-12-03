# A-L-L-A-H.COM — The Living Atlas (`mw-web`)

Multilingual ontology, knowledge, research, and community platform built as a Bun + Turborepo monorepo (`Next.js 15` web app, `Hono` API, `PocketBase 0.40.6` backend).

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) `1.4.5+`
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose v2+

### 1. Configure Environment

```bash
cp .env.example .env
# Edit .env and set strong values for POCKETBASE_ADMIN_TOKEN and BETTER_AUTH_SECRET
```

### 2. Local Development (Bun)

```bash
bun install --frozen-lockfile
bun run dev
```

### 3. Local Stack (Docker Compose)

```bash
docker compose up -d --build --wait
```

Services exposed locally via `docker-compose.override.yml`:

| Service    | URL                        | Health Endpoint                    |
| ---------- | -------------------------- | ---------------------------------- |
| Web        | `http://localhost:3000`    | `http://localhost:3000/`           |
| API        | `http://localhost:3001`    | `http://localhost:3001/health`     |
| PocketBase | `http://localhost:8090/_/` | `http://localhost:8090/api/health` |

## Quality Gates & Scripts

```bash
bun typecheck      # TypeScript checks across all apps & packages
bun lint           # Dependency direction, provider isolation, and workspace lint
bun test           # Unit & integration test suite
bun run build      # Production build (API + Next.js Web)
```

## Documentation

- [Docker & Compose Guide](docs/deployment/docker.md)
- [CI/CD, Release & Rollback Guide](docs/deployment/ci-cd-and-release.md)
- [Architecture & Platform Docs](docs/README.md)
