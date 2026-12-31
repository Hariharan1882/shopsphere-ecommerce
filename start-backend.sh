#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "============================================"
echo "  Starting ShopSphere Backend on port 8080"
echo "============================================"

command -v java >/dev/null 2>&1 || { echo "[ERROR] Java 21 is required."; exit 1; }
command -v mvn  >/dev/null 2>&1 || { echo "[ERROR] Apache Maven is required."; exit 1; }

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ROOT_DIR/.env"
  set +a
else
  echo "[ERROR] Missing .env file. Copy .env.example to .env and configure DB credentials."
  exit 1
fi

cd "$ROOT_DIR/backend"
exec mvn spring-boot:run
