#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "================================================"
echo "  Launching ShopSphere (Backend + Frontend)"
echo "================================================"

cleanup() {
  echo ""
  echo "Stopping ShopSphere servers..."
  kill "${BACK_PID:-}" "${FRONT_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

"$ROOT_DIR/start-backend.sh" &
BACK_PID=$!

echo "Waiting for backend (http://localhost:8080/actuator/health)..."
for i in $(seq 1 60); do
  if curl -sf http://127.0.0.1:8080/actuator/health >/dev/null 2>&1; then
    echo "Backend is UP!"
    break
  fi
  sleep 2
done

"$ROOT_DIR/start-frontend.sh" &
FRONT_PID=$!

echo ""
echo "  Storefront  : http://localhost:5173"
echo "  Backend API : http://localhost:8080"
echo "  Swagger Docs: http://localhost:8080/swagger-ui.html"
echo "Press Ctrl+C to stop both servers."

wait
