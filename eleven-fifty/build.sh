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
# master: two-pass loudnorm to -14 LUFS (works on ffmpeg 6, which mux.sh refuses), light grain, mux
O="$HERE/out"
J=$(ffmpeg -hide_banner -i "$O/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i "$O/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" "$O/master.wav"
ffmpeg -v error -y -i "$O/video.mp4" -i "$O/master.wav" -map 0:v -map 1:a -c:v libx264 -crf 20 -maxrate 10M -bufsize 20M -preset slow -pix_fmt yuv420p -r 24 -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/eleven-fifty.mp4"
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok"
ffmpeg -v error -y -ss 18.2 -i "$HERE/eleven-fifty.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/eleven-fifty.mp4"
