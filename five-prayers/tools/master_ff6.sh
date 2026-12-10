#!/bin/sh
# Fallback master for ffmpeg 6 (the library's mux.sh needs 7+): two-pass loudnorm to -14 LUFS / -1.2 dBTP, mux, no grain.
set -e
V="$1"; A="$2"; O="$3"; D=$(dirname "$O")
J=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i "$A" -af "loudnorm=I=-14:TP=-1.2:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=192000,alimiter=limit=0.8:level=false,aresample=48000" -ar 48000 "$D/out/master.wav"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
ffmpeg -v error -y -i "$V" -i "$D/out/master.wav" -map 0:v -map 1:a -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -c:a aac -b:a 256k -t "$DUR" -movflags +faststart "$O.part.mp4"
mv "$O.part.mp4" "$O"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:"
echo "$O"
