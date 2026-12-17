#!/bin/sh
# One command rebuild of FLOOR SEVEN: timeline → events → score + foley → picture → master (−14 LUFS).
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
node "$HERE/dump_timeline.mjs"; node "$HERE/dump_srt.mjs"
cd "$LIB"
node core/render/events.mjs "$HERE"
"$LIB/.venv/bin/python" "$HERE/mix.py"
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/srt_cues.json" "$HERE/subtitles_en.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/floor-seven.mp4" 24 0 || sh "$HERE/mux6.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/floor-seven.mp4"
node core/render/still.mjs "$HERE" 58.2 --out "$HERE/out" --prefix poster_ && cp "$HERE/out/poster_58.2.jpg" "$HERE/poster.jpg"
