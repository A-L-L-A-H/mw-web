FROM oven/bun:1.4.5-alpine

WORKDIR /app

# Install all workspace dependencies (manifest layer first for cache reuse)
COPY package.json bun.lock turbo.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/adapters/package.json packages/adapters/
COPY packages/adapters/persistence-pocketbase/package.json packages/adapters/persistence-pocketbase/
COPY packages/adapters/auth-pocketbase/package.json packages/adapters/auth-pocketbase/
COPY packages/adapters/better-auth-pocketbase/package.json packages/adapters/better-auth-pocketbase/
COPY packages/adapters/file-local/package.json packages/adapters/file-local/
COPY packages/adapters/mail-console/package.json packages/adapters/mail-console/
COPY packages/adapters/mail-smtp/package.json packages/adapters/mail-smtp/
COPY packages/adapters/search-pocketbase/package.json packages/adapters/search-pocketbase/
COPY packages/application/package.json packages/application/
COPY packages/authorization/package.json packages/authorization/
COPY packages/config/package.json packages/config/
COPY packages/domain/package.json packages/domain/
COPY packages/i18n/package.json packages/i18n/
COPY packages/mail/package.json packages/mail/
COPY packages/ports/package.json packages/ports/
COPY packages/adapters/realtime-pocketbase/package.json packages/adapters/realtime-pocketbase/

RUN bun install --frozen-lockfile

# Copy source and build all apps
COPY . .
RUN bun run build

ENV NODE_ENV=production
ENV PORT=3001

# The API serves HTTP on 3001 with compiled bundles in apps/api/dist.
WORKDIR /app/apps/api
EXPOSE 3001
CMD ["bun", "dist/index.js"]
