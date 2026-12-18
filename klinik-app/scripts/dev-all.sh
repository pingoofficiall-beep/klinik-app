#!/usr/bin/env bash
# Menjalankan 4 service + frontend sekaligus tanpa Docker. Hentikan semuanya dengan Ctrl + C.
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "File .env belum ada. Jalankan: cp .env.example .env"; exit 1; }

# Mengembalikan 0 (butuh pemasangan) jika folder node_modules belum ada atau ada library di package.json yang belum terpasang.
# Ini terjadi, misalnya, setelah file proyek diperbarui dan menambah library baru.
needs_install() {
  [ -d "$1/node_modules" ] || return 0
  (cd "$1" && node -e '
    const fs = require("fs");
    const p = require("./package.json");
    const miss = Object.keys({ ...p.dependencies, ...p.devDependencies }).filter((d) => !fs.existsSync("node_modules/" + d));
    if (miss.length) console.log("    " + process.cwd().split("/").pop() + ": library belum terpasang (" + miss.join(", ") + ")");
    process.exit(miss.length ? 1 : 0);
  ') || return 0
  return 1
}

for dir in services/auth-service services/clinic-service services/appointment-service services/notification-service frontend-web; do
  if needs_install "$dir"; then
    echo ">>> Memasang library di $dir (hanya perlu sekali) ..."
    (cd "$dir" && npm install --no-audit --no-fund) || { echo "GAGAL memasang library di $dir. Periksa koneksi internet lalu coba lagi."; exit 1; }
  fi
done

pids=()
trap 'echo; echo "Menghentikan semua..."; kill "${pids[@]}" 2>/dev/null' EXIT INT TERM

for svc in auth clinic appointment notification; do
  (cd services/$svc-service && npm start 2>&1 | sed "s/^/[$svc] /") &
  pids+=($!)
done
(cd frontend-web && npm run dev 2>&1 | sed "s/^/[web] /") &
pids+=($!)

echo "Frontend: http://localhost:5173"
wait
