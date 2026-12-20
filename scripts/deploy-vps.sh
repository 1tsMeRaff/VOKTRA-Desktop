#!/usr/bin/env bash
set -euo pipefail

# Idempotent Docker Compose deployment script for VOKTRA-Desktop on VPS.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${REPO_DIR}/.env.production"

cd "${REPO_DIR}"

if [ -f "${ENV_FILE}" ]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

APP_PORT="${APP_PORT:-8080}"

echo "[deploy] Fetching latest commits..."
git pull --ff-only

echo "[deploy] Building container image..."
if [ -f "${ENV_FILE}" ]; then
  docker compose --env-file "${ENV_FILE}" build --pull
  docker compose --env-file "${ENV_FILE}" up -d --remove-orphans
else
  docker compose build --pull
  docker compose up -d --remove-orphans
fi

echo "[deploy] Waiting for healthcheck on 127.0.0.1:${APP_PORT}/healthz ..."
for i in $(seq 1 15); do
  if curl -sf "http://127.0.0.1:${APP_PORT}/healthz" >/dev/null; then
    echo "[deploy] Healthy!"
    break
  fi
  if [ "${i}" -eq 15 ]; then
    echo "[deploy] ERROR: healthcheck failed after 15 attempts." >&2
    exit 1
  fi
  sleep 1
done

echo "[deploy] Pruning dangling images..."
docker image prune -f

echo "[deploy] Done! Current commit: $(git rev-parse --short HEAD)"
