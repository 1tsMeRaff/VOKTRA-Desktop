#!/usr/bin/env bash
set -euo pipefail

# Idempotent host-Nginx static SPA + voktra-api deploy script for low-RAM VPS (<= 1 GB RAM, no Docker).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WEB_ROOT="${WEB_ROOT:-/var/www/voktra/dist}"
ENV_FILE="${REPO_DIR}/.env.production"
HEALTH_PORT="${APP_PORT:-8080}"
API_PORT="${API_PORT:-3001}"

cd "${REPO_DIR}"

if [ -f "${ENV_FILE}" ]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
  HEALTH_PORT="${APP_PORT:-${HEALTH_PORT}}"
fi

echo "[deploy-static] Fetching latest commits..."
git pull --ff-only

echo "[deploy-static] Building server (voktra-api)..."
(cd "${REPO_DIR}/server" && npm ci --no-audit --no-fund && npm run build && npm prune --omit=dev)

echo "[deploy-static] Installing frontend dependencies..."
npm ci --no-audit --no-fund

echo "[deploy-static] Building production SPA bundle..."
npm run build

echo "[deploy-static] Syncing dist/ to ${WEB_ROOT} ..."
sudo mkdir -p "${WEB_ROOT}"
if command -v rsync >/dev/null 2>&1; then
  sudo rsync -a --delete --exclude '.well-known' "${REPO_DIR}/dist/" "${WEB_ROOT}/"
else
  sudo rm -rf "${WEB_ROOT:?}"/*
  sudo cp -a "${REPO_DIR}/dist/." "${WEB_ROOT}/"
fi
sudo chown -R www-data:www-data "${WEB_ROOT}"
sudo chmod -R o+rX "${WEB_ROOT}"

if systemctl list-unit-files | grep -q '^voktra-api\.service'; then
  echo "[deploy-static] Restarting voktra-api..."
  sudo systemctl restart voktra-api
  echo "[deploy-static] Checking http://127.0.0.1:${API_PORT}/api/v1/healthz ..."
  for _ in 1 2 3 4 5; do
    if curl -sf "http://127.0.0.1:${API_PORT}/api/v1/healthz" >/dev/null; then
      break
    fi
    sleep 1
  done
  curl -sf "http://127.0.0.1:${API_PORT}/api/v1/healthz" >/dev/null
fi

echo "[deploy-static] Validating & reloading Nginx..."
sudo nginx -t
sudo systemctl reload nginx

echo "[deploy-static] Checking http://127.0.0.1:${HEALTH_PORT}/healthz ..."
curl -sf "http://127.0.0.1:${HEALTH_PORT}/healthz" >/dev/null
echo "[deploy-static] Healthy! Current commit: $(git rev-parse --short HEAD)"
