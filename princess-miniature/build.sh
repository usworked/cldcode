#!/bin/sh
# One-command build: audio analysis → cut list → picture → master.  Usage: sh build.sh [path/to/track.wav]
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
TRACK=${1:-"$HERE/out/track.wav"}
PY="$LIB/.venv/bin/python"
cd "$HERE"
"$PY" tools/analyze.py "$TRACK" out/analysis.json > /dev/null
"$PY" tools/envelope.py "$TRACK" audio.json
"$PY" tools/cuts.py
cd "$LIB"
# software WebGL on machines without a GPU; drop LEMO_ANGLE on a Mac or a GPU box
LEMO_ANGLE=${LEMO_ANGLE:-swiftshader} node core/render/video.mjs "$HERE" --fps 24 --workers ${WORKERS:-2} --out "$HERE/out/video.mp4"
sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$TRACK" "$HERE/rani-mahal.mp4"
