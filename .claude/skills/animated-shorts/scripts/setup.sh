#!/usr/bin/env bash
# Create (or repair) the Remotion project the shorts are made in. Safe to re-run: your own files are never overwritten.
# usage: setup.sh [studio-dir]   (default: ./studio)
set -euo pipefail
skill="$(cd "$(dirname "$0")/.." && pwd)"
dir="${1:-studio}"
for c in node npm python3 ffmpeg curl; do command -v $c >/dev/null || { echo "missing: $c"; exit 1; }; done
mkdir -p "$dir"; cd "$dir"
mkdir -p src/videos shorts scripts public/bridge/kenney template models
cp -n 2>/dev/null "$skill"/templates/studio/{package.json,package-lock.json,tsconfig.json,requirements.txt,remotion.config.ts} . || true
[ -f .gitignore ] || cp "$skill/templates/studio/gitignore" .gitignore
[ -f src/index.tsx ] || cp "$skill/templates/studio/src/index.tsx" src/
cp -n 2>/dev/null "$skill"/templates/studio/scripts/* scripts/ || true
cp -rn 2>/dev/null "$skill"/templates/{bridge,audio,SCRIPT_example.md,script_example.txt} template/ || true
[ -d node_modules ] || npm ci --no-audit --no-fund
if [ ! -x .venv/bin/python ]; then
  if command -v uv >/dev/null; then uv venv -q .venv; else python3 -m venv .venv; fi
fi
if command -v uv >/dev/null; then uv pip install -q --python .venv/bin/python -r requirements.txt; else .venv/bin/python -m pip install -q -r requirements.txt; fi
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in voices-v1.0.bin kokoro-v1.0.onnx; do
  [ -f "models/$f" ] || { curl -fL --retry 3 -sS -o "models/$f.part" "$base/$f" && mv "models/$f.part" "models/$f"; }
done
[ -n "$(ls public/bridge/kenney 2>/dev/null)" ] || echo "note: no Kenney .glb props in public/bridge/kenney (optional: flowers, carts, stalls, lantern, canoe, windmill)"
echo "studio ready: $PWD"
