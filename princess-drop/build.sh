#!/bin/sh
# One command: plan cuts from the track, render picture, mix SFX, master.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
"$LIB/.venv/bin/python" "$HERE/analyze.py"
cd "$HERE" && "$LIB/.venv/bin/python" plan.py && cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh "$HERE/master.sh"   # (with ffmpeg 7+ you can use: sh core/render/mux.sh out/video.mp4 out/mix.wav princess-drop.mp4 24 0)
