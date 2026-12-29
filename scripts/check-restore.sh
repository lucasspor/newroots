#!/usr/bin/env bash
# Restore only into an isolated disposable PostgreSQL container.
set -euo pipefail
: "${BACKUP_KEY_FILE:?Informe o caminho externo em BACKUP_KEY_FILE}"
test -s "$BACKUP_KEY_FILE"
test -s "${1:?Informe o arquivo de backup}"
container=$(docker run -d --rm --network none --tmpfs /var/lib/postgresql/data:rw,noexec,nosuid -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine)
trap 'docker stop "$container" >/dev/null' EXIT
for _ in {1..45}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
gpg --batch --pinentry-mode loopback --passphrase-file "$BACKUP_KEY_FILE" --decrypt "$1" |
 docker exec -i "$container" pg_restore --no-owner --no-privileges --exit-on-error -U postgres -d postgres
docker exec "$container" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c 'SELECT count(*) AS migrations FROM migrations; SELECT id FROM users LIMIT 0; SELECT id FROM applications LIMIT 0;'
echo "Restauração isolada verificada."
