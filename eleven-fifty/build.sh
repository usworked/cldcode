#!/bin/sh
# One command: 11:50 (Pop Art). Picture, sound, master, poster.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/eleven-fifty.mp4" 24 1
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok"
node core/render/still.mjs "$HERE" 23.1 --out "$HERE/out/frame" --prefix p_
ffmpeg -v error -y -i "$HERE/out/frame/p_23.1.jpg" -q:v 4 "$HERE/poster.jpg"
echo "done: $HERE/eleven-fifty.mp4"
