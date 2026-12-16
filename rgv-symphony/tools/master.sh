#!/bin/sh
# Master and mux for ffmpeg 6 or newer: two-pass loudnorm on the WAV alone (−14 LUFS, TP −1.5) → check its length → mux with the picture.
# Usage: sh tools/master.sh picture.mp4 music.wav out.mp4
set -e
V="$1"; A="$2"; O="$3"; LC_ALL=C; export LC_ALL
TMP="${O%.mp4}.norm.wav"
M=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i "$A" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a pcm_s24le "$TMP"
da=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP"); dv=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
echo "audio $da s, picture $dv s"
ffmpeg -v error -y -i "$V" -i "$TMP" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$O.part.mp4"
mv "$O.part.mp4" "$O"; rm -f "$TMP"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:" | tr -s ' '
echo "$O"
