#!/usr/bin/env bash
set -euo pipefail

# Idempotent host-Nginx static SPA deploy script for low-RAM VPS (<= 1 GB RAM, no Docker daemon).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WEB_ROOT="${WEB_ROOT:-/var/www/voktra/dist}"
ENV_FILE="${REPO_DIR}/.env.production"
HEALTH_PORT="${APP_PORT:-8080}"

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

echo "[deploy-static] Installing dependencies..."
npm ci --no-audit --no-fund

echo "[deploy-static] Building production bundle..."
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

echo "[deploy-static] Validating & reloading Nginx..."
sudo nginx -t
sudo systemctl reload nginx

echo "[deploy-static] Checking http://127.0.0.1:${HEALTH_PORT}/healthz ..."
curl -sf "http://127.0.0.1:${HEALTH_PORT}/healthz" >/dev/null
echo "[deploy-static] Healthy! Current commit: $(git rev-parse --short HEAD)"
