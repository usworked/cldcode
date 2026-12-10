#!/bin/sh
# Contact sheets: one still from the middle of every shot (or of the shots of one scene), tiled per scene.
#   sh tools/contact.sh [scene]      -> renders/contact/scene_<n>.jpg
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
LIB=${LIB:-/root/lemo-opuscar}
OUT="$HERE/renders/contact"; mkdir -p "$OUT"
SCENE=${1:-}
TIMES=$(node -e "
const src=require('fs').readFileSync('$HERE/src/timeline.js','utf8').replace(/export /g,'');
const m={}; new Function('m', src+';m.SHOTS=SHOTS;')(m);
const sc='$SCENE';
console.log(m.SHOTS.filter(s=>!sc||s.scene==+sc).map(s=>((s.t0+s.t1)/2).toFixed(3)).join(' '));
")
cd "$LIB"
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
rm -rf "$OUT/raw"; mkdir -p "$OUT/raw"
node core/render/still.mjs "$HERE" $TIMES --out "$OUT/raw" 2>&1 | grep -v "GL Driver" | grep -v '^\[note\]' | tail -3
for n in 1 2 3 4 5 6; do
  [ -n "$SCENE" ] && [ "$SCENE" != "$n" ] && continue
  FILES=$(node -e "
const src=require('fs').readFileSync('$HERE/src/timeline.js','utf8').replace(/export /g,'');
const m={}; new Function('m', src+';m.SHOTS=SHOTS;')(m);
console.log(m.SHOTS.filter(s=>s.scene==$n).map(s=>'$OUT/raw/t_'+((s.t0+s.t1)/2).toFixed(3)+'.jpg').join(' '));
")
  "$LIB/.venv/bin/python" core/render/sheet.py "$OUT/scene_$n.jpg" $FILES --cols 4 --w 480 >/dev/null
  echo "$OUT/scene_$n.jpg"
done
