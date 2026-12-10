#!/bin/sh
# FIVE LIGHTS: one-command build. Everything (picture, score, foley, wordless vocals, ambience) is generated from code.
#
#   sh build.sh                    the whole film → five-lights.mp4, stems/{music,ambience,vocal,sfx}.flac (at film loudness),
#                                  five-lights_multitrack.mkv, poster.jpg, out/stems/*.wav (pre-master, they sum to out/mix.wav)
#   sh build.sh --scene <id>       one scene  → out/scenes/<id>/<id>.mp4 + its own four stems and mix (at the film's levels)
#   sh build.sh --shot <id>        one shot   → out/shots/<id>/<id>.mp4  + its own four stems and mix
#   sh build.sh --all-scenes       every scene, each to its own folder
#   sh build.sh --all-shots        every shot, each to its own folder (248 clips)
#   sh build.sh --list             scene and shot ids with their times
#   sh build.sh --audio            only the audio: four stems + mix for the whole film
#
# Scene ids: hook fajr dhuhr asr maghrib isha coda · shot ids: <scene>-NN (sh build.sh --list)
# In a browser, the page itself takes ?scene=<id>, ?shot=<id> or ?from=<s>&to=<s> (and ?t=<s> for one frame).
# Env: LIB = the Lemo-Opuscar library folder · WORKERS = render workers (default 3)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; W=${WORKERS:-3}
cd "$LIB"
events() { node core/render/events.mjs "$HERE" >/dev/null; }
audio()  { "$PY" "$HERE/audio/mix.py" "$@"; }
part() {   # part scene|shot <id>
  K=$1; ID=$2
  R=$(node "$HERE/tools/ranges.mjs" "$K" "$ID") || exit 2
  T0=${R% *}; T1=${R#* }
  D="$HERE/out/${K}s/$ID"; mkdir -p "$D"
  echo "▶ $K $ID ($T0–$T1 s)"
  node core/render/video.mjs "$HERE" --fps 24 --workers "$W" --q "$K=$ID" --out "$D/video.mp4"
  [ -f "$HERE/out/mix.wav" ] || audio   # the whole-film mix: parts keep the film's levels
  audio --from "$T0" --to "$T1" --out "$D"
  "$PY" "$HERE/audio/master.py" "$D/mix.wav" "$D/video.mp4" "$D/$ID.mp4" --stems "$D/stems" --ref "$HERE/out/mix.wav"
}
case "$1" in
  --list) node "$HERE/tools/ranges.mjs"; exit 0 ;;
  --audio) events; audio; exit 0 ;;
  --scene) [ -n "$2" ] || { echo "usage: sh build.sh --scene <id>"; exit 2; }; events; part scene "$2" ;;
  --shot) [ -n "$2" ] || { echo "usage: sh build.sh --shot <id>"; exit 2; }; events; part shot "$2" ;;
  --all-scenes) events; for s in $(node "$HERE/tools/ranges.mjs" ids scenes); do part scene "$s"; done ;;
  --all-shots) events; for s in $(node "$HERE/tools/ranges.mjs" ids shots); do part shot "$s"; done ;;
  ""|--film)
    events
    audio
    node core/render/video.mjs "$HERE" --fps 24 --workers "$W" --out "$HERE/out/video.mp4"
    "$PY" "$HERE/audio/master.py" "$HERE/out/mix.wav" "$HERE/out/video.mp4" "$HERE/five-lights.mp4" \
      --stems "$HERE/out/stems" --multitrack "$HERE/five-lights_multitrack.mkv"
    mkdir -p "$HERE/stems"
    for n in music ambience vocal sfx; do ffmpeg -y -loglevel error -i "$HERE/out/stems/${n}_master.wav" -c:a flac -sample_fmt s32 "$HERE/stems/$n.flac"; done
    node core/render/still.mjs "$HERE" 31.75 --out "$HERE/out/poster" >/dev/null
    cp "$HERE/out/poster/t_31.75.jpg" "$HERE/poster.jpg"
    echo "→ $HERE/five-lights.mp4" ;;
  *) echo "unknown option $1 (sh build.sh --help: see the top of build.sh)"; exit 2 ;;
esac
