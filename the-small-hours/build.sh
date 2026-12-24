#!/bin/sh
# Rebuild "The Small Hours" from source: sh build.sh   (about an hour on 4 cores without a GPU; the picture is ray-marched)
# Needs the library (its core tools installed), Node, and ffmpeg 7 or newer first on PATH.
LIB=${LIB:-/root/lemo-opuscar}
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export LIB; PY="$LIB/.venv/bin/python"; W=${WORKERS:-4}
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder, e.g. LIB=~/lemo-opuscar sh build.sh"; exit 1; }
mkdir -p "$HERE/out"
$PY "$HERE/audio/score.py"                                             # 1. the score, from the film's own timeline (src/timeline.js) -> out/music.wav
$PY "$HERE/audio/foley.py"                                             # 2. the sound design: small sounds, and the same ones slowed down -> out/sfx.wav
$PY "$HERE/audio/mix.py"                                               # 3. balance, silences, mastering to -14 LUFS -> out/mix.wav
cd "$LIB"
node "$HERE/tools/render.mjs" --all --workers "$W"                     # 4. the picture, 4127 frames -> out/video.mp4
# 5. the sound: the library's two-pass loudness and true-peak guard, run against a blank picture of the same length
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$HERE/out/video.mp4")
ffmpeg -y -v error -f lavfi -i "color=black:s=64x36:r=24:d=$D" -c:v libx264 -preset ultrafast -pix_fmt yuv420p "$HERE/out/blank.mp4"
sh core/render/mux.sh "$HERE/out/blank.mp4" "$HERE/out/mix.wav" "$HERE/out/sound.mp4" 24 0
# 6. the film: a light grain, then standard bt709 video levels with exact rounding (this film lives in its blacks, and players that ignore a full-range flag crush them)
B709="-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -y -v error -i "$HERE/out/video.mp4" -i "$HERE/out/sound.mp4" -map 0:v -map 1:a -vf "noise=c0s=2:allf=t,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709" \
  -c:v libx264 -preset slow -crf 21 -x264-params "aq-mode=3:aq-strength=0.9:deblock=-1,-1" $B709 -c:a copy -movflags +faststart "$HERE/the-small-hours.mp4"
# 7. the poster: a frame of the film, with the title in its sky
node core/render/still.mjs "$HERE" 9.2 --q poster=1 --out "$HERE/out" --prefix poster_ && cp "$HERE/out/poster_9.2.jpg" "$HERE/poster.jpg"
