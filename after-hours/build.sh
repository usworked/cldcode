#!/bin/sh
# AFTER HOURS — one-command build.
#   ./build.sh                  whole film  → after-hours.mp4 (+ out/stems/{music,ambience,vocal,sfx}.wav)
#   ./build.sh shot X7         one shot    → out/shots/X7/{X7.mp4, music.wav, ambience.wav, vocal.wav, sfx.wav, mix.wav}
#   ./build.sh scene B8       one scene   → out/shots/B8/...
#   ./build.sh all-shots        every shot, one folder each
#   ./build.sh list             print shots and scenes with their times
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the lemo-opuscar library folder"; exit 1; }
WORKERS=${WORKERS:-4}

audio() {   # events → four stems + mix
  (cd "$LIB" && node core/render/events.mjs "$HERE")
  "$PY" "$HERE/mix.py"
}
slice() {   # $1 = shot|scene, $2 = id
  KIND=$1; ID=$2; OUT="$HERE/out/shots/$ID"; mkdir -p "$OUT"
  [ -f "$HERE/out/mix.wav" ] || audio
  RANGE=$(cd "$HERE" && node --input-type=module -e "
    import { SHOT, BLOCKS as SCENES } from './timeline.js';
    const s = '$KIND' === 'shot' ? SHOT['$ID'] : SCENES['$ID'];
    if (!s) { console.error('unknown $KIND $ID'); process.exit(1); }
    const t0 = s.t0, t1 = s.t1 ?? s.t0 + s.d; console.log(t0.toFixed(4), t1.toFixed(4));")
  set -- $RANGE
  (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --q "$KIND=$ID" --out "$OUT/video.mp4")
  "$PY" "$HERE/mix.py" --slice "$1" "$2" "$OUT"
  "$PY" "$HERE/master.py" "$OUT/video.mp4" "$OUT/mix.wav" "$OUT/$ID.mp4"
  echo "→ $OUT"
}
case "$1" in
  list) cd "$HERE" && node --input-type=module -e "
    import { SHOTS, SHOT, BLOCKS as SCENES } from './timeline.js';
    for (const s of Object.values(SCENES)) console.log('scene', s.id.padEnd(9), s.t0.toFixed(2).padStart(7), '→', s.t1.toFixed(2));
    for (const s of Object.values(SHOT)) console.log('shot ', s.id.padEnd(9), s.t0.toFixed(2).padStart(7), '+', s.d, ' ', 'B' + s.block);" ;;
  shot)  slice shot "$2" ;;
  scene) slice scene "$2" ;;
  all-shots) audio; for s in $(cd "$HERE" && node --input-type=module -e "import { SHOTS } from './timeline.js'; console.log(SHOTS.map(s => s[0]).join(' '))"); do slice shot "$s"; done ;;
  *)
    audio
    (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4")
    "$PY" "$HERE/master.py" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/after-hours.mp4"
    "$PY" "$HERE/srt.py" ;;
esac
