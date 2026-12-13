#!/usr/bin/env bash
set -euo pipefail
backup_arg=${1:?Usage: scripts/check-restore.sh backups/fichier.dump}
test -f "$backup_arg"
backup="$(cd "$(dirname "$backup_arg")" && pwd)/$(basename "$backup_arg")"
cd "$(dirname "$0")/.."
restore_db="mastercota_restore_$(date -u +%Y%m%d%H%M%S)"
db_created=0
cleanup() {
  if [ "$db_created" -eq 1 ]; then
    docker compose exec -T db sh -c 'dropdb --if-exists -U "$POSTGRES_USER" "$1"' sh "$restore_db" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT
docker compose exec -T db sh -c 'createdb -U "$POSTGRES_USER" "$1"' sh "$restore_db"
db_created=1
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$1" --exit-on-error' sh "$restore_db" < "$backup"
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$1" -v ON_ERROR_STOP=1 -c "SELECT count(*) AS users FROM users; SELECT count(*) AS cotisations FROM cotisations; SELECT count(*) AS contributions FROM contributions; SELECT count(*) AS platform_payments FROM platform_payments; SELECT count(*) AS schema_migrations FROM schema_migrations;"' sh "$restore_db"
echo "Restauration vérifiée dans $restore_db puis supprimée. La base principale est inchangée."
