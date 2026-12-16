#!/bin/sh
# One-command build: cut list → events → picture → mix → master
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
"$LIB/.venv/bin/python" "$HERE/tools/ana.py" "$HERE/audio/track.wav" >/dev/null && mv ana.json "$HERE/tools/ana.json"
"$LIB/.venv/bin/python" "$HERE/tools/cuts.py"
cd "$LIB"
node core/render/events.mjs "$HERE"
# SSAA: 1 on software WebGL (no GPU); use 2 on a machine with a GPU
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --q "ssaa=${SSAA:-1}" --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/brick-princess-drop.mp4" 24 2
