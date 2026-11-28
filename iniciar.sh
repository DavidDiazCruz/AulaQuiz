#!/usr/bin/env bash
# AulaQuiz - inicio local para macOS / Linux. Requiere Java 21 y Node 20+.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

command -v java >/dev/null || { echo "[X] Instala Java 21: https://adoptium.net"; exit 1; }
command -v npm  >/dev/null || { echo "[X] Instala Node.js 20+: https://nodejs.org"; exit 1; }

if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "Instalando dependencias del frontend (solo la primera vez)..."
  (cd "$ROOT/frontend" && npm install)
fi

echo "Iniciando backend (Spring Boot + PostgreSQL embebido)..."
(cd "$ROOT/backend" && chmod +x mvnw && ./mvnw spring-boot:run) &
BACK=$!
echo "Iniciando frontend (Vite)..."
(cd "$ROOT/frontend" && npm run dev) &
FRONT=$!

trap 'kill $BACK $FRONT 2>/dev/null' INT TERM EXIT
until curl -sf http://localhost:8080/api/health >/dev/null; do sleep 3; done
echo ""
echo "AulaQuiz listo en http://localhost:5173  (Ctrl+C para detener)"
wait
