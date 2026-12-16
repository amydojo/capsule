#!/usr/bin/env bash
# Builds the self-contained offline field kit (static PRESS app + vendored three.js + fonts + BORT fixture + launcher).
# Usage: npm run press:vendor && bash scripts/build-field-kit-038.sh [out.zip]
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:-docs/convergence-038/capsule-field-kit-038.zip}"
test -f public/press/vendor/LICENSE || { echo "run npm run press:vendor first" >&2; exit 1; }
tmp=$(mktemp -d);kit="$tmp/capsule-field-kit-038";mkdir -p "$kit"
cp -R public/press "$kit/press"
rm -rf "$kit/press/node_modules" "$kit/press/research/node_modules" 2>/dev/null || true
cp scripts/field-kit-038/serve.py scripts/field-kit-038/FIELD-TEST-002.md "$kit/"
cp scripts/fixtures/field-test-001-collection.json "$kit/"
echo "$(git rev-parse HEAD)" > "$kit/BUILD"
mkdir -p "$(dirname "$out")";rm -f "$out"
(cd "$tmp" && zip -qr -X - capsule-field-kit-038) > "$out"
rm -rf "$tmp";ls -l "$out"
