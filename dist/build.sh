#!/bin/sh
# Publicatiebuild: dist/input/<site>/ -> dist/output/<site>/
# Gebruik: ./build.sh [sitenaam] [--light]
#          sh build.sh [sitenaam] [--light]
set -eu
DIST="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
REPO="$(CDPATH= cd -- "$DIST/.." && pwd)"
export PATH="${HOME}/.local/node/bin:${PATH}"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js ontbreekt. Download LTS van: https://nodejs.org/en/download"
  echo "Of plaats een Linux x64-build in: ~/.local/node/"
  exit 1
fi

if [ ! -d "$REPO/node_modules" ]; then
  echo "Eerste keer: npm install (in $REPO)..."
  ( cd "$REPO" && npm install )
fi

mkdir -p "$DIST/input" "$DIST/output"
node "$DIST/build.mjs" "$@"
