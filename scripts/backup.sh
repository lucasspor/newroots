#!/usr/bin/env bash
# Run from the repository root. Keep the passphrase outside the repository.
set -euo pipefail
umask 077
: "${BACKUP_KEY_FILE:?Informe o caminho externo em BACKUP_KEY_FILE}"
test -s "$BACKUP_KEY_FILE"
target=${1:?Informe o caminho do arquivo .gpg fora do projeto}
if [[ "$target" != *.gpg || -e "$target" ]]; then
  echo "Escolha um arquivo .gpg novo." >&2
  exit 1
fi
temp=$(mktemp "${target}.XXXXXX")
trap 'unlink "$temp"' EXIT
docker compose exec -T db pg_dump -U newroots -d newroots -Fc --no-owner --no-privileges |
  gpg --batch --pinentry-mode loopback --passphrase-file "$BACKUP_KEY_FILE" --symmetric --cipher-algo AES256 --output - >"$temp"
ln "$temp" "$target"
echo "Backup criptografado concluído."
