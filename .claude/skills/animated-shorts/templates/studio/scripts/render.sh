#!/usr/bin/env bash
# Render a short and mux its sound.  usage: scripts/render.sh <name> [width=1440] [concurrency=3]
#   width 1440 = 1440x2560 final, 1080 = Full HD, 540 = preview (also draws at half size, about 3x faster without a GPU)
#   FRAMES=0-282 renders only that range, with the matching piece of the sound.
# Output: out/<name>/final.mp4 (preview.mp4 for width 540)
set -euo pipefail
cd "$(dirname "$0")/.."
name=$1 width=${2:-1440} conc=${3:-3} range=${FRAMES:-}
scale=$(node -p "$width/1080") # exact fraction: Remotion rejects a rounded 1.3333 when the size is not whole
id=$(node -e 'console.log(process.argv[1].split("-").map(s=>s[0].toUpperCase()+s.slice(1)).join(""))' "$name")
kind=final extra=()
if [ "$width" -le 540 ]; then kind=preview; extra+=(--props '{"post":{"dpr":0.5}}'); fi
if [ -n "$range" ]; then extra+=(--frames "$range"); fi
mkdir -p "out/$name" tmp
mix="shorts/$name/audio/mix.wav" silent="out/$name/$kind-silent.mp4" out="out/$name/$kind.mp4"
TMPDIR="$PWD/tmp" npx remotion render src/index.tsx "$id" "$silent" --codec h264 --crf 16 --scale "$scale" --concurrency "$conc" --muted --log error ${extra[@]+"${extra[@]}"}
if [ -f "$mix" ]; then
  from=$(node -p "${range%%-*}/30" 2>/dev/null || echo 0)
  ffmpeg -y -v error -i "$silent" -ss "${from:-0}" -i "$mix" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$out"
  rm "$silent"
else
  echo "no $mix yet: the video is silent"; mv "$silent" "$out"
fi
rm -rf tmp/remotion-webpack-bundle-* tmp/puppeteer_dev_chrome_profile-*
echo "$out"
