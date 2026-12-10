#!/bin/sh
# FIVE DOORS — one-command build.
#   sh build.sh                 the whole film → five-doors.mp4 (+ stems, subtitles, poster)
#   sh build.sh --shot S07      one shot  → out/shots/S07.mp4 with its own stems and subtitles
#   sh build.sh --scene asr     one scene → out/scenes/asr.mp4 (scenes: hook title fajr dhuhr asr maghrib wudu isha coda)
#   sh build.sh --all-shots     every shot as its own file, one after another
#   sh build.sh --list          list shots and scenes with their times
#   sh build.sh --audio         only voice check, score, mix and stems (no picture)
# Needs the Lemo-Opuscar library (LIB) with its core, voice and music tiers installed.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; WORKERS=${WORKERS:-4}
MODE=${1:-full}; ARG=$2

node "$HERE/tools/dump_timeline.mjs" >/dev/null
if [ "$MODE" = "--list" ]; then
  python3 -c "import json;d=json.load(open('$HERE/out/timeline.json'));[print(f\"{s['id']}  {s['scene']:8s} {s['t0']:6.1f}–{s['t1']:6.1f}  {s['name']}\") for s in d['SHOTS']]"; exit 0
fi

# voice: generate once, then check every line transcribes back (speech-to-text)
if [ ! -f "$HERE/audio/voice/dur.json" ]; then (cd "$LIB" && "$PY" core/tts/tts.py "$HERE/audio/lines.json" "$HERE/audio/voice"); fi
(cd "$LIB" && "$PY" core/tts/asr_check.py "$HERE/audio/lines.json" "$HERE/audio/voice" --lang en >/dev/null) || { echo "voice check failed"; exit 1; }
# score, events, mix (full length; spans are cut from it so every shot sounds as it does in the film)
"$PY" "$LIB/core/audio/sampler.py" --need "$HERE/audio/score.py" >/dev/null
"$PY" "$HERE/audio/score.py"
(cd "$LIB" && node core/render/events.mjs "$HERE" >/dev/null)
"$PY" "$HERE/audio/mix.py"
python3 "$HERE/tools/subs.py" >/dev/null
[ "$MODE" = "--audio" ] && exit 0

span() {   # span <query> <name> <t0> <t1> <outdir>
  Q=$1; NAME=$2; T0=$3; T1=$4; D=$5; mkdir -p "$D/$NAME"
  (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --q "$Q" --out "$D/$NAME.video.mp4")
  "$PY" "$HERE/audio/mix.py" --from "$T0" --to "$T1" --out "$D/$NAME"
  python3 "$HERE/tools/subs.py" "$T0" "$T1" "$D/$NAME/subtitles_en.srt" >/dev/null
  sh "$HERE/tools/master.sh" "$D/$NAME.video.mp4" "$D/$NAME/mix.wav" "$D/$NAME.mp4"
  rm -f "$D/$NAME.video.mp4"
}
range_of() { python3 -c "import json;d=json.load(open('$HERE/out/timeline.json'));s=[x for x in d['SHOTS'] if x['$1'].lower()=='$2'.lower()];assert s,'unknown $1 $2';print(s[0]['t0'],s[-1]['t1'])"; }

case "$MODE" in
  --shot)  set -- $(range_of id "$ARG");    span "shot=$ARG" "$ARG" "$1" "$2" "$HERE/out/shots" ;;
  --scene) set -- $(range_of scene "$ARG"); span "scene=$ARG" "$ARG" "$1" "$2" "$HERE/out/scenes" ;;
  --all-shots)
    for S in $(python3 -c "import json;print(' '.join(s['id'] for s in json.load(open('$HERE/out/timeline.json'))['SHOTS']))"); do
      set -- $(range_of id "$S"); span "shot=$S" "$S" "$1" "$2" "$HERE/out/shots"; done ;;
  full|--full)
    (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --out "$HERE/out/video.mp4")
    sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$HERE/audio/out/mix.wav" "$HERE/five-doors.mp4"
    mkdir -p "$HERE/stems" && cp "$HERE/audio/out/stems/"*.wav "$HERE/stems/"
    ffmpeg -hide_banner -loglevel error -y -ss 145 -i "$HERE/out/video.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg" ;;
  *) echo "usage: sh build.sh [--shot S07 | --scene asr | --all-shots | --list | --audio]"; exit 2 ;;
esac
