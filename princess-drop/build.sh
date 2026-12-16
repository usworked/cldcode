#!/bin/sh
# One command: picture, sfx mix, two-pass loudnorm (-14 LUFS), mux. Needs Node, ffmpeg, Python with numpy/soundfile.
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
cd "$LIB"
(cd "$HERE" && "$LIB/.venv/bin/python" transients.py >/dev/null)
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
cd "$HERE/out"
J=$(ffmpeg -hide_banner -i mix.wav -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -hide_banner -loglevel error -i mix.wav -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a pcm_s24le mix_norm.wav
ffmpeg -y -hide_banner -loglevel error -i video.mp4 -i mix_norm.wav -map 0:v -map 1:a -c:v libx264 -crf 23 -preset slow -tune animation -pix_fmt yuv420p -r 24 -c:a aac -b:a 256k -shortest -movflags +faststart "$HERE/princess-drop.mp4"
ffmpeg -y -loglevel error -ss 40.5 -i "$HERE/princess-drop.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/princess-drop.mp4"
