#!/bin/sh
# Rio Grande Valley · One Day · Five Prayers — one-command build.
# imagery (fetch what is missing) → score → picture → reading-time check → subtitles → master → poster
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
NAME=rgv-symphony
cd "$HERE"
mkdir -p raw out audio stills work
python3 tools/fetch_imagery.py                   # NAIP, Black Marble, GOES loop (public domain). Commons photos and the page: see SOURCES.md
"$PY" tools/music.py audio/music.wav
"$PY" tools/render.py out/picture.mp4 -j 4
(cd "$LIB" && node core/render/readcheck.mjs "$HERE")
"$PY" "$LIB/core/render/srt.py" cues.json subtitles_en.srt
sh tools/master.sh out/picture.mp4 audio/music.wav out/master.mp4
# delivery encode (~11 Mbit/s, under GitHub's 100 MB file limit)
X="-c:v libx264 -preset slow -b:v 11M -maxrate 14M -bufsize 22M -passlogfile work/x264"
ffmpeg -v error -y -i out/master.mp4 $X -pass 1 -an -f null /dev/null
ffmpeg -v error -y -i out/master.mp4 $X -pass 2 -pix_fmt yuv420p -movflags +faststart -c:a copy "$NAME.mp4"
ffmpeg -v error -y -ss 30.5 -i "$NAME.mp4" -frames:v 1 -q:v 2 poster.jpg
echo "done: $HERE/$NAME.mp4"
