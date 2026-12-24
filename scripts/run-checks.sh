#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
for app in api mcp agent web; do
  echo "== $app: build =="
  (cd "$ROOT/apps/$app" && npm run build)
done
for app in api mcp agent; do
  echo "== $app: tests =="
  (cd "$ROOT/apps/$app" && npm test)
done
