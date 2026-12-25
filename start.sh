#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

echo "1. Checking MySQL on port 3307..."
if ! lsof -i :3307 >/dev/null 2>&1; then
  echo "   Starting Homebrew MySQL on 127.0.0.1:3307..."
  /opt/homebrew/opt/mysql/bin/mysqld \
    --datadir=/opt/homebrew/var/mysql \
    --port=3307 \
    --mysqlx-port=33070 \
    --socket=/tmp/mysql_3307.sock \
    --mysqlx-socket=/tmp/mysqlx_3307.sock \
    --bind-address=127.0.0.1 \
    >/tmp/campussphere-mysql.log 2>&1 &
  sleep 2
fi

echo "2. Starting Backend API on http://localhost:5000..."
cd "$ROOT_DIR/backend"
node server.js >/tmp/campussphere-backend.log 2>&1 &
BACKEND_PID=$!

echo "3. Starting Frontend on http://localhost:5173..."
cd "$ROOT_DIR/frontend"
./node_modules/.bin/vite --port 5173 >/tmp/campussphere-frontend.log 2>&1 &
FRONTEND_PID=$!

trap 'echo "Stopping CampusSphere..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; exit 0' INT TERM

sleep 3
echo ""
echo "CampusSphere is running!"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:5000/api/health"
echo "Press Ctrl+C to stop Backend and Frontend."
wait
