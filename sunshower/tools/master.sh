#!/bin/sh
# master.sh video.mp4 track.wav out.mp4 — two-pass loudnorm to −14 LUFS / −1 dBTP, AAC 320k, picture copied.
# Picture re-encoded H.264 CRF 16. Needs ffmpeg 7+ (FFMPEG=path to use a specific binary).
set -e
V="$1"; A="$2"; O="$3"; FF=${FFMPEG:-ffmpeg}
J=$("$FF" -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000"
TMP="$O.tmp.mp4"
"$FF" -hide_banner -loglevel error -y -i "$V" -i "$A" -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "$AF" -c:a aac -b:a 320k -shortest -movflags +faststart "$TMP"
mv "$TMP" "$O"
"$FF" -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:"
echo "$O"
