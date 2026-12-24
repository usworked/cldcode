#!/bin/sh
LIB=/root/lemo-opuscar
# NIGHT LIGHT: rebuild the whole film from source with one command:  sh build.sh   (run from anywhere)
# Needs the Lemo-Opuscar library at $LIB (its Node renderer, Python venv and the CC0 sample packs vcsl, vsco2ce, karoryfer) and ffmpeg.
set -e
P="$(cd "$(dirname "$0")" && pwd)"
export LIB
cd "$LIB"; PY=.venv/bin/python
node core/render/events.mjs "$P"                                                     # 1. the picture's sound events -> events.json
$PY "$P/music/score.py"                                                              # 2. the score -> out/score.wav
$PY "$P/mix.py"                                                                      # 3. foley + ambience + score, mastered (-14 LUFS, <= -1.5 dBTP) -> out/mix.wav
node core/render/readcheck.mjs "$P"                                                  # 4. the title stays up long enough to read
node core/render/video.mjs "$P" --fps 24 --workers 3 --out "$P/out/video24.mp4"      # 5. the frames
# 6. picture + sound. The library's mux.sh needs ffmpeg 7; with an older ffmpeg the film is muxed here instead
#    (mix.wav is already mastered, so this step only adds a light grain and encodes).
if ! sh core/render/mux.sh "$P/out/video24.mp4" "$P/out/mix.wav" "$P/night-light.mp4" 24 3; then
  echo "build.sh: muxing with the installed ffmpeg instead"
  ffmpeg -y -v error -i "$P/out/video24.mp4" -i "$P/out/mix.wav" -filter_complex "[0:v]fps=24,noise=c0s=3:allf=t[v]" \
    -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 19 -r 24 -c:a aac -b:a 256k -movflags +faststart -shortest "$P/night-light.mp4.tmp.mp4"
  mv "$P/night-light.mp4.tmp.mp4" "$P/night-light.mp4"
fi
ffmpeg -hide_banner -nostats -i "$P/night-light.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -A 16 "Summary:" | grep -E "I:|LRA:|Peak:"
node core/render/still.mjs "$P" 54.4 --out "$P/out/poster"                           # 7. the poster: floor 11, the open door and its shadow
cp "$P/out/poster/t_54.4.jpg" "$P/poster.jpg"
echo "done: $P/night-light.mp4"
