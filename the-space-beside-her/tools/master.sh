#!/bin/sh
# Master and mux with any ffmpeg (6 or newer): two-pass loudnorm to -14 LUFS (linear gain), a true-peak limiter,
# light film grain on the picture. Writes the applied gain in dB to <out>.gain.
# usage: sh tools/master.sh video.mp4 mix.wav out.mp4 [fps=24] [grain=3]
set -e
V=$1; A=$2; O=$3; FPS=${4:-24}; GR=${5:-3}
[ -f "$V" ] && [ -f "$A" ] || { echo "master.sh: missing input" >&2; exit 1; }
J=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
MI=$(g input_i); MTP=$(g input_tp); MLRA=$(g input_lra); MT=$(g input_thresh)
GAIN=$(awk -v i="$MI" 'BEGIN { printf "%.3f", -14 - i }')
echo "$GAIN" > "$O.gain"
TMP="$O.tmp.wav"
ffmpeg -y -loglevel error -i "$A" -af "volume=${GAIN}dB,alimiter=limit=0.7:attack=2:release=60:level=false,aresample=48000" -c:a pcm_s24le "$TMP"
VF="null"; [ "$GR" != 0 ] && VF="noise=alls=$GR:allf=t"
ffmpeg -y -loglevel error -i "$V" -i "$TMP" -map 0:v -map 1:a -vf "$VF" -c:v libx264 -preset slow -crf ${CRF:-19} -tune film -pix_fmt yuv420p -r "$FPS" \
  -c:a aac -b:a 256k -shortest -movflags +faststart "$O"
rm -f "$TMP"
ffmpeg -hide_banner -nostats -i "$O" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | head -2
echo "$O (gain ${GAIN} dB)"
