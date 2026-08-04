#!/usr/bin/env bash
# Deploy Quiz App only — does not touch other PM2 apps.
# Run on VPS from /var/www/Quiz-App after pulling/copying code.
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/Quiz-App}"
PM2_NAME="${PM2_NAME:-quiz-backend}"

cd "$APP_ROOT"

echo "==> Installing server deps"
npm install --prefix server --omit=dev

echo "==> Installing client deps + production build (same-origin API)"
npm install --prefix client
# Force empty Vite API/socket so nginx same-origin is used
VITE_API_URL= VITE_SOCKET_URL= npm run build --prefix client

echo "==> Restarting PM2 process: $PM2_NAME only"
if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  pm2 restart "$PM2_NAME" --update-env
else
  pm2 start server/index.js --name "$PM2_NAME" --cwd "$APP_ROOT/server"
fi
pm2 save

echo "==> Reloading nginx (config test first)"
nginx -t && systemctl reload nginx

echo "==> Health check"
sleep 2
curl -sS "http://127.0.0.1:5000/api/health" || true
echo
curl -sS "http://127.0.0.1:8082/api/health" || true
echo
echo "Done. Open http://203.215.161.245:8082/login"
