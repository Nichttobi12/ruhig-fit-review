#!/bin/bash
set -euo pipefail
umask 077
stamp=$(date -u +%Y%m%dT%H%M%SZ)
destination=/srv/ruhigfit/backups
mkdir -p "$destination"
staging=$(mktemp -d /srv/ruhigfit/backups/.staging-XXXXXX)
trap 'rm -rf "$staging"' EXIT HUP INT TERM
cd /srv/ruhigfit/backend
docker compose -f compose.json exec -T db pg_dump -U supabase_admin -d postgres --schema=public --schema=auth --schema=storage --no-owner | gzip > "$staging/database.sql.gz"
cp .env "$staging/backend.env"
cp /etc/ruhigfit/frontend.env "$staging/frontend.env"
tar -czf "$staging/storage.tar.gz" -C volumes storage
tar -czf - -C "$staging" . | /usr/local/bin/age -r age10e43x2ljcgvzrnrwd76d7lwmhdqv8zj2nklt9psjdxm5g6rc3cws7j46tc -o "$destination/selfhost-$stamp.tar.gz.age.tmp"
mv "$destination/selfhost-$stamp.tar.gz.age.tmp" "$destination/selfhost-$stamp.tar.gz.age"
find "$destination" -maxdepth 1 -type f -name 'selfhost-*.tar.gz.age' -mtime +29 -delete
printf '%s\n' "$destination/selfhost-$stamp.tar.gz.age"
