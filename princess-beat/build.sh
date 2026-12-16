#!/bin/sh
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$HERE" && "$PY" analyze.py && "$PY" timeline.py && "$PY" mix.py
cd "$LIB" && node core/render/video.mjs "$HERE" --fps 30 --workers 6 --out "$HERE/out/video.mp4"
cd "$HERE"
# ffmpeg 7+: sh "$LIB/core/render/mux.sh" out/video.mp4 out/mix.wav princess-beat.mp4 30 0
ffmpeg -y -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -c:v copy -c:a aac -b:a 256k -shortest princess-beat.mp4
