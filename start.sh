#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
if [ ! -x .venv/bin/python ]; then
    python3 -m venv .venv
fi
if [ ! -f .venv/.requirements-installed ] || [ requirements.txt -nt .venv/.requirements-installed ]; then
    .venv/bin/python -m pip install -r requirements.txt
    touch .venv/.requirements-installed
fi
if [ ! -x node_modules/.bin/vite ] || ! cmp -s package-lock.json node_modules/.installed-lock; then
    npm ci
    cp package-lock.json node_modules/.installed-lock
fi
# Rebuild even when an extracted update preserves older source timestamps.
npm run build
echo 'ApplyMentor workspace at http://127.0.0.1:8765/#/start'
exec .venv/bin/python -m uvicorn server.main:app --host 127.0.0.1 --port 8765 --no-access-log --no-proxy-headers
