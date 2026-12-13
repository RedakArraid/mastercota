#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T backend wget -T 10 -q -O - http://127.0.0.1:4000/health
echo ""
docker compose exec -T frontend wget -T 10 -q --spider http://127.0.0.1:3000/
