#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "============================================"
echo "  Starting ShopSphere Frontend on port 5173"
echo "============================================"

command -v node >/dev/null 2>&1 || { echo "[ERROR] Node.js 18+ is required."; exit 1; }
command -v npm  >/dev/null 2>&1 || { echo "[ERROR] npm is required."; exit 1; }

cd "$ROOT_DIR/frontend"
if [[ ! -d "node_modules" ]]; then
  echo "Installing frontend dependencies for the first time..."
  npm install
fi

exec npm run dev
