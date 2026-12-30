#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -x frontend/node_modules/.bin/vite ]]; then
  echo "缺少前端依赖，请先运行 npm ci --prefix frontend" >&2
  exit 1
fi

# Do not terminate another project's process if a development port is busy.
python3 - <<'PY'
import socket
import sys

for port in (3001, 5174):
    with socket.socket() as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            sock.bind(('127.0.0.1', port))
        except OSError as error:
            sys.exit(f'无法使用端口 {port}，请检查现有服务。{error}')
PY

cleanup() {
  for pid in "${frontend_pid:-}" "${backend_pid:-}"; do
    if [[ -n "$pid" ]]; then
      kill "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || true
    fi
  done
}
trap cleanup EXIT
trap 'exit 130' INT TERM

python3 backend/server.py &
backend_pid=$!
(cd frontend && exec ./node_modules/.bin/vite --host 127.0.0.1 --strictPort) &
frontend_pid=$!

# macOS ships with Bash 3, which does not support wait -n.
while kill -0 "$backend_pid" 2>/dev/null && kill -0 "$frontend_pid" 2>/dev/null; do
  sleep 1
done
echo "服务意外退出，请查看上方日志。" >&2
exit 1
