#!/bin/sh
# One-command build: audio analysis → cut list → picture → master.  Usage: sh build.sh [path/to/track.wav]
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
TRACK=${1:-"$HERE/out/track.wav"}
PY="$LIB/.venv/bin/python"
cd "$HERE"
"$PY" tools/analyze.py "$TRACK" out/analysis.json > /dev/null
"$PY" tools/envelope.py "$TRACK" audio.json
"$PY" tools/cuts.py && mv cues.json cuts.json
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers ${WORKERS:-3} --out "$HERE/out/video.mp4"
sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$TRACK" "$HERE/sunshower.mp4"
