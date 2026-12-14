#!/bin/sh
# FORTRESS — rebuild the whole film: sh build.sh
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd); PY="$LIB/.venv/bin/python"
sh "$HERE/tools/fonts.sh"
cd "$LIB"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/music/score.py" && "$PY" "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
# mux: two-pass loudnorm to -14 LUFS (installed ffmpeg is 6.x, so mux.sh is not used)
J=$(ffmpeg -hide_banner -i "$HERE/out/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
v() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -hide_banner -loglevel error -i "$HERE/out/video.mp4" -i "$HERE/out/mix.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true,aresample=48000" -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$HERE/fortress.mp4"
