#!/bin/sh
# Render the picture in segments (frame-aligned at cuts), so a fix re-renders only its segment; then join them losslessly.
# usage: sh tools/render_segments.sh [segment numbers to (re)render, default: any missing]
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
LIB=${LIB:-/root/lemo-opuscar}
FR="0 425 965 1642 2539 3394 3994 4320"
mkdir -p "$HERE/out/seg"
set -- ${@:-}
i=0; prev=
for f in $FR; do
  if [ -n "$prev" ]; then
    i=$((i + 1)); seg="$HERE/out/seg/s$i.mp4"
    want=0; [ ! -s "$seg" ] && want=1; for n in "$@"; do [ "$n" = "$i" ] && want=1; done
    if [ $want = 1 ]; then
      from=$(awk "BEGIN{printf \"%.6f\", $prev/24}"); to=$(awk "BEGIN{printf \"%.6f\", $f/24}")
      echo "segment $i: frames $prev-$f ($from-$to s)"
      rm -f "$seg"
      (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers 3 --q "from=$from&to=$to" --out "$seg")
    fi
  fi
  prev=$f
done
: > "$HERE/out/seg/list.txt"; for n in 1 2 3 4 5 6 7; do echo "file 's$n.mp4'" >> "$HERE/out/seg/list.txt"; done
(cd "$HERE/out/seg" && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c copy "$HERE/out/video.mp4")
echo "picture: $HERE/out/video.mp4"
