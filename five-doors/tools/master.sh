#!/bin/sh
# master.sh <video.mp4> <mix.wav> <out.mp4>: two-pass loudnorm to -14 LUFS / -1.5 dBTP, audio padded/cut to the
# picture's length, muxed with the picture copied. Works with ffmpeg 6 (core/render/mux.sh wants ffmpeg 7).
set -e
V="$1"; A="$2"; O="$3"; TMP="${O%.mp4}.norm.wav"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
J=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | python3 -c "import sys,json; print(json.load(sys.stdin)['$1'])"; }
ffmpeg -hide_banner -loglevel error -y -i "$A" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000,apad,atrim=0:$D" -ar 48000 -c:a pcm_s24le "$TMP"
ffmpeg -hide_banner -loglevel error -y -i "$V" -i "$TMP" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O"
rm -f "$TMP"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|Peak:" | tr -s ' ' | sed 's/^/  /'
echo "$O"
