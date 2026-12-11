#!/bin/sh
# Build: dist/input/<site>/ → dist/output/<site>/
# Gebruik: ./build.sh [sitenaam] [--light]
#          sh build.sh [sitenaam] [--light]
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
export PATH="${HOME}/.local/node/bin:${PATH}"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js ontbreekt. Download LTS van: https://nodejs.org/en/download"
  echo "Of plaats een Linux x64-build in: ~/.local/node/"
  exit 1
fi

cd "$ROOT"
if [ ! -d node_modules ]; then
  echo "Eerste keer: npm install…"
  npm install
fi

mkdir -p dist/input dist/output
node build.mjs "$@"
