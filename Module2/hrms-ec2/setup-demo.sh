#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
if [[ -e .env ]]; then
    printf '%s\n' 'An .env file already exists. Keeping existing credentials.'
    exit 0
fi

sudo -v
read -rsp 'Choose a showcase password (at least 12 characters): ' password
printf '\n'
if (( ${#password} < 12 )); then
    printf '%s\n' 'Choose a password with at least 12 characters.' >&2
    exit 1
fi
hash=$(printf '%s\n' "$password" | sudo docker run --rm -i caddy:2-alpine caddy hash-password --algorithm bcrypt)
unset password
if [[ "$hash" != '$2'* ]]; then
    printf '%s\n' 'Could not produce a Caddy password hash.' >&2
    exit 1
fi
umask 077
{
    printf 'MYSQL_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    printf 'MYSQL_PASSWORD=%s\n' "$(openssl rand -hex 24)"
    printf "SHOWCASE_HASH='%s'\n" "$hash"
    printf '%s\n' 'HRMS_SITE=:80' 'HRMS_BIND=127.0.0.1'
} > .env
