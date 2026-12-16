#!/bin/sh
# One command: render picture, mix music + neon foley, master to -14 LUFS.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh "$HERE/master.sh"     # (core/render/mux.sh needs ffmpeg 7; this does the same two-pass loudnorm on ffmpeg 6)
