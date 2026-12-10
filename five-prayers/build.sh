#!/bin/sh
# Rebuild FIVE from scratch: picture, score + foley, master. Run from anywhere.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
sh "$HERE/tools/fonts.sh"
cd "$LIB"
node core/render/events.mjs "$HERE"                                    # cue list → events.json
"$LIB/.venv/bin/python" "$HERE/mix.py"                                 # synthesized score + foley → out/mix.wav
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
FFV=$(ffmpeg -version | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9][0-9]*\)\..*/\1/p')
if [ -z "$FFV" ] || [ "$FFV" -ge 7 ]; then
  sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/five-prayers.mp4" 24 0   # no grain: keeps knife edges crisp
else
  sh "$HERE/tools/master_ff6.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/five-prayers.mp4"
fi
ffmpeg -v error -y -ss 7.9 -i "$HERE/five-prayers.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
