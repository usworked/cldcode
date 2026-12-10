#!/bin/sh
# The Space Beside Her — one-command build.
#   sh build.sh                  the whole film  → the-space-beside-her.mp4, stems/, poster.jpg
#   sh build.sh --scene maghrib  one scene       → out/scenes/maghrib.mp4 + out/scenes/maghrib/stems/
#   sh build.sh --shot M19       one shot        → out/shots/M19.mp4 + out/shots/M19/stems/
#   sh build.sh --list           list the scenes and shots (ids, times)
# Scenes: hook fajr dhuhr asr maghrib isha epilogue. The whole-film build renders scene by scene and skips
# scenes already rendered (delete out/scenes/*_video.mp4 to redo them).
# Env: LIB = the Lemo-Opuscar library folder; WORKERS (default 3); LEMO_ANGLE=swiftshader on machines without a GPU.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; W=${WORKERS:-3}; NAME=the-space-beside-her
SCENES="hook fajr dhuhr asr maghrib isha epilogue"
cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/audio/score.py" >/dev/null 2>&1 || true
node core/render/events.mjs "$HERE" >/dev/null
node "$HERE/tools/shotlist.mjs" --out "$HERE/shotlist.json" >/dev/null 2>&1 || true
range() { "$PY" -c "import json,sys; d=json.load(open('$HERE/shotlist.json')); k,i=sys.argv[1],sys.argv[2]; L=d['shots'] if k=='shot' else d['sections']; r=[x for x in L if x['id']==i]; print(r[0]['t0'], r[0]['t1']) if r else sys.exit(1)" "$1" "$2"; }
FFV=$(ffmpeg -version 2>/dev/null | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9][0-9]*\)\..*/\1/p')
mux() {   # video audio out
  if [ -n "$FFV" ] && [ "$FFV" -ge 7 ]; then sh core/render/mux.sh "$1" "$2" "$3" 24 0; else sh "$HERE/tools/master.sh" "$1" "$2" "$3" 24 0; fi
}
one() {   # kind id
  K=$1; I=$2; set -- $(range "$K" "$I") || { echo "no $K '$I' (see: sh build.sh --list)"; exit 1; }
  T0=$1; T1=$2; D="$HERE/out/${K}s"; mkdir -p "$D/$I"
  node core/render/video.mjs "$HERE" --fps 24 --workers "$W" --q "$K=$I" --out "$D/${I}_video.mp4"
  "$PY" "$HERE/mix.py" --from "$T0" --to "$T1" --out-dir "$D/$I"
  mux "$D/${I}_video.mp4" "$D/$I/mix.wav" "$D/$I.mp4"
  echo "→ $D/$I.mp4  (stems: $D/$I/stems/)"
}
case "$1" in
  --list) "$PY" -c "import json; d=json.load(open('$HERE/shotlist.json')); print('scenes:', ' '.join('%s(%g–%g)'%(s['id'],s['t0'],s['t1']) for s in d['sections'])); print('shots:'); [print('  %-5s %7.3f – %7.3f  %s'%(s['id'],s['t0'],s['t1'],s['sec'])) for s in d['shots']]"; exit 0;;
  --scene) one scene "$2"; exit 0;;
  --shot) one shot "$2"; exit 0;;
esac
# the whole film, scene by scene
mkdir -p "$HERE/out/scenes"; : > "$HERE/out/scenes/list.txt"
for S in $SCENES; do
  F="$HERE/out/scenes/${S}_video.mp4"
  [ -s "$F" ] || node core/render/video.mjs "$HERE" --fps 24 --workers "$W" --q "scene=$S" --out "$F"
  echo "file '${S}_video.mp4'" >> "$HERE/out/scenes/list.txt"
done
(cd "$HERE/out/scenes" && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c copy ../video.mp4)
"$PY" "$HERE/mix.py"
mux "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4"
# stems at the film's final gain (they sum to the mix before the limiter)
G=$(cat "$HERE/$NAME.mp4.gain" 2>/dev/null || echo 0)
"$PY" - "$HERE" "$G" <<'PYEOF'
import sys, os, soundfile as sf, numpy as np
here, g = sys.argv[1], float(sys.argv[2]); k = 10 ** (g / 20); os.makedirs(os.path.join(here, 'stems'), exist_ok=True)
for n in ['music', 'ambience', 'vocal', 'sfx']:
    x, sr = sf.read(os.path.join(here, 'out', 'stems', n + '.wav')); sf.write(os.path.join(here, 'stems', '%s.wav' % n), np.clip(x * k, -1, 1), sr, subtype='PCM_24')
print('stems → stems/ (gain %.2f dB)' % g)
PYEOF
rm -f "$HERE/$NAME.mp4.gain"
node core/render/still.mjs "$HERE" 85.5 --prefix poster_ --out "$HERE/out" >/dev/null && cp "$HERE/out/poster_85.5.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
