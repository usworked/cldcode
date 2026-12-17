#!/bin/sh
# Fallback master for machines with ffmpeg 6 (the library's mux.sh wants 7+): two-pass loudnorm to −14 LUFS / −1.5 dBTP,
# audio padded and cut to the picture's length. Usage: mux6.sh video.mp4 mix.wav out.mp4
set -e
V=$1; A=$2; O=$3
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
J=$(ffmpeg -hide_banner -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
F="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,apad"
T="$O.tmp.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$V" -i "$A" -filter_complex "[1:a]$F[a]" -map 0:v -map "[a]" -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -ar 48000 -t "$D" -movflags +faststart "$T"
mv "$T" "$O"
ffmpeg -hide_banner -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tail -2
