#!/bin/sh
# PocketBase entrypoint: ensure a superuser exists and generate admin token file
# Usage: this script runs as the ENTRYPOINT in the Dockerfile

set -eu

# Configuration from environment
PB_DIR="/pb"
PB_DATA_DIR="${PB_DIR}/pb_data"
PB_MIGRATIONS_DIR="${PB_DIR}/pb_migrations"
PB_HOOKS_DIR="${PB_DIR}/pb_hooks"
TOKEN_FILE="${PB_DATA_DIR}/admin_token"

# Superuser credentials (required for setup)
ADMIN_EMAIL="${POCKETBASE_ADMIN_EMAIL:-}"
ADMIN_PASSWORD="${POCKETBASE_ADMIN_PASSWORD:-}"

# Optional encryption key
ENCRYPTION_KEY="${POCKETBASE_ENCRYPTION_KEY:-}"

# Build the serve command
SERVE_CMD="pocketbase serve --http=0.0.0.0:8090 --dir=${PB_DATA_DIR} --migrationsDir=${PB_MIGRATIONS_DIR} --hooksDir=${PB_HOOKS_DIR}"

if [ -n "${ENCRYPTION_KEY}" ]; then
  SERVE_CMD="${SERVE_CMD} --encryptionEnv=POCKETBASE_ENCRYPTION_KEY"
fi

# Validate required credentials
if [ -z "${ADMIN_EMAIL}" ] || [ -z "${ADMIN_PASSWORD}" ]; then
  echo "ERROR: POCKETBASE_ADMIN_EMAIL and POCKETBASE_ADMIN_PASSWORD must be set" >&2
  exit 1
fi

echo "Starting PocketBase entrypoint..."

# Create or update superuser (idempotent)
echo "Upserting PocketBase superuser: ${ADMIN_EMAIL}"
pocketbase superuser upsert "${ADMIN_EMAIL}" "${ADMIN_PASSWORD}" --dir=${PB_DATA_DIR} --migrationsDir=${PB_MIGRATIONS_DIR} --hooksDir=${PB_HOOKS_DIR}

# Start PocketBase in background to generate token
echo "Starting temporary PocketBase instance for token generation..."
${SERVE_CMD} >/tmp/pb-startup.log 2>&1 &
PB_PID=$!

# Wait for PocketBase to be ready
echo "Waiting for PocketBase to become healthy..."
for i in $(seq 1 30); do
  if wget -qO- http://127.0.0.1:8090/api/health 2>/dev/null | grep -q "200"; then
    echo "PocketBase is healthy!"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "ERROR: PocketBase failed to become healthy within 30s" >&2
    cat /tmp/pb-startup.log >&2 || true
    kill ${PB_PID} 2>/dev/null || true
    exit 1
  fi
  sleep 1
done

# Authenticate and obtain admin token
echo "Generating admin token..."
AUTH_RESPONSE=$(wget -qO- --header="Content-Type: application/json" \
  --post-data="{\"identity\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}" \
  http://127.0.0.1:8090/api/collections/_superusers/auth-with-password 2>/dev/null || true)

TOKEN=$(echo "${AUTH_RESPONSE}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')

if [ -z "${TOKEN}" ]; then
  echo "ERROR: Failed to obtain admin token from PocketBase" >&2
  echo "Auth response: ${AUTH_RESPONSE}" >&2
  kill ${PB_PID} 2>/dev/null || true
  exit 1
fi

# Write token to shared volume file
echo "${TOKEN}" > "${TOKEN_FILE}"
# API container runs as uid 1000; allow it to read the token from the shared volume.
chmod 0644 "${TOKEN_FILE}"
echo "Admin token written to ${TOKEN_FILE}"

# Also print token for manual copy if needed
echo ""
echo "=========================================="
echo "POCKETBASE_ADMIN_TOKEN=${TOKEN}"
echo "=========================================="
echo ""

# Stop temporary instance
echo "Stopping temporary PocketBase instance..."
kill ${PB_PID} 2>/dev/null || true
wait ${PB_PID} 2>/dev/null || true

# Start the main PocketBase server (replaces this shell process)
echo "Starting main PocketBase server..."
exec ${SERVE_CMD}