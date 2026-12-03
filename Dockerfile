# syntax=docker/dockerfile:1.7

# -----------------------------------------------------------------------------
# Stage 1: Base runtime image
# -----------------------------------------------------------------------------
FROM oven/bun:1.4.5-alpine AS base
WORKDIR /app

# -----------------------------------------------------------------------------
# Stage 2: Install workspace dependencies (manifest-only layer for cache reuse)
# -----------------------------------------------------------------------------
FROM base AS deps

COPY package.json bun.lock turbo.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/adapters/package.json packages/adapters/
COPY packages/adapters/auth-pocketbase/package.json packages/adapters/auth-pocketbase/
COPY packages/adapters/better-auth-pocketbase/package.json packages/adapters/better-auth-pocketbase/
COPY packages/adapters/file-local/package.json packages/adapters/file-local/
COPY packages/adapters/mail-console/package.json packages/adapters/mail-console/
COPY packages/adapters/mail-smtp/package.json packages/adapters/mail-smtp/
COPY packages/adapters/persistence-pocketbase/package.json packages/adapters/persistence-pocketbase/
COPY packages/adapters/realtime-pocketbase/package.json packages/adapters/realtime-pocketbase/
COPY packages/adapters/search-pocketbase/package.json packages/adapters/search-pocketbase/
COPY packages/api-client/package.json packages/api-client/
COPY packages/api-contracts/package.json packages/api-contracts/
COPY packages/application/package.json packages/application/
COPY packages/auth/better-auth/package.json packages/auth/better-auth/
COPY packages/authorization/package.json packages/authorization/
COPY packages/config/package.json packages/config/
COPY packages/domain/package.json packages/domain/
COPY packages/i18n/package.json packages/i18n/
COPY packages/mail/package.json packages/mail/
COPY packages/ports/package.json packages/ports/

RUN bun install --frozen-lockfile

# -----------------------------------------------------------------------------
# Stage 3: Build monorepo applications
# -----------------------------------------------------------------------------
FROM deps AS builder

ARG API_URL_INTERNAL=http://api:3001
ARG NEXT_PUBLIC_API_URL
ENV API_URL_INTERNAL=${API_URL_INTERNAL}
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY . .
RUN bun run build \
 && rm -rf apps/web/.next/cache

# -----------------------------------------------------------------------------
# Stage 4a: API production runtime
# -----------------------------------------------------------------------------
FROM base AS api

ENV NODE_ENV=production
ENV PORT=3001

COPY --from=builder --chown=bun:bun /app/package.json /app/bun.lock ./
COPY --from=builder --chown=bun:bun /app/node_modules ./node_modules
COPY --from=builder --chown=bun:bun /app/apps/api/package.json ./apps/api/
COPY --from=builder --chown=bun:bun /app/apps/api/dist ./apps/api/dist

USER bun
WORKDIR /app/apps/api
EXPOSE 3001

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3001/health || exit 1

CMD ["bun", "dist/index.js"]

# -----------------------------------------------------------------------------
# Stage 4b: Web (Next.js) production runtime
# -----------------------------------------------------------------------------
FROM base AS web

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=bun:bun /app/package.json /app/bun.lock ./
COPY --from=builder --chown=bun:bun /app/node_modules ./node_modules
COPY --from=builder --chown=bun:bun /app/apps/web/package.json ./apps/web/
COPY --from=builder --chown=bun:bun /app/apps/web/next.config.ts ./apps/web/
COPY --from=builder --chown=bun:bun /app/apps/web/next.config.prod.ts ./apps/web/
COPY --from=builder --chown=bun:bun /app/apps/web/.next ./apps/web/.next
COPY --from=builder --chown=bun:bun /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=bun:bun /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=builder --chown=bun:bun /app/packages ./packages

USER bun
WORKDIR /app/apps/web
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3000/ || exit 1

CMD ["bun", "node_modules/.bin/next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
