#!/bin/sh
# two-pass loudnorm to -14 LUFS / -1.5 dBTP, then mux (works on ffmpeg 6)
set -e; cd "$(dirname "$0")"
J=$(ffmpeg -hide_banner -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -v error -i out/mix.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a pcm_s16le out/master.wav
ffmpeg -y -v error -i out/video.mp4 -i out/master.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -vf "noise=alls=2:allf=t" -c:a aac -b:a 256k -shortest -movflags +faststart neon-princesses.mp4
ffmpeg -hide_banner -i neon-princesses.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:"
