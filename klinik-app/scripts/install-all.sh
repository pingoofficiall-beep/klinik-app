#!/usr/bin/env bash
# Memasang library (npm install) untuk semua service dan frontend sekaligus.
set -e
cd "$(dirname "$0")/.."
for dir in services/auth-service services/clinic-service services/appointment-service services/notification-service frontend-web; do
  echo ">>> npm install di $dir"
  (cd "$dir" && npm install --no-audit --no-fund)
done
echo "Selesai."
