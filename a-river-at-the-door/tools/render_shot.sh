#!/bin/sh
# Render the film one shot or one scene at a time, each with its slice of the soundtrack.
#
#   sh tools/render_shot.sh list                    # every shot and scene with its times
#   sh tools/render_shot.sh 25                      # shot 25 (by number) ...
#   sh tools/render_shot.sh prayer street           # ... or by name; several at once
#   sh tools/render_shot.sh sunset                  # a whole scene (several shots)
#   sh tools/render_shot.sh shots                   # every shot, one file each
#   sh tools/render_shot.sh scenes                  # every scene, one file each
#   options: --cut    take the picture from the finished film instead of rendering it again (fast)
#            --stems  also write the scene's slice of each stem (music, ambience, voice, sfx) as FLAC
#            --workers N  render workers (default 3)
# Output: out/shots/<number>-<name>.mp4 (shots) or out/shots/<scene>.mp4 (scenes); the audio comes from out/mix.wav and
# stems/ (run mix.py first). Parts start and end on the 24 fps frame grid, so consecutive shots join without a gap.
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
LIB=${LIB:-/root/lemo-opuscar}
[ -x /root/ffmpeg7/ffmpeg ] && PATH=/root/ffmpeg7:$PATH
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
CUT=0; STEMS=0; WK=3; KEYS=
while [ $# -gt 0 ]; do
  case "$1" in
    --cut) CUT=1 ;; --stems) STEMS=1 ;; --workers) shift; WK=$1 ;;
    list) node "$HERE/tools/shots.mjs" list; exit 0 ;;
    shots) KEYS="$KEYS $(node -e "import('$HERE/timeline.js').then(m=>console.log(m.SHOTS.map(s=>s.n).join(' ')))")" ;;
    scenes) KEYS="$KEYS $(node -e "import('$HERE/timeline.js').then(m=>console.log(m.SCENES.map(s=>s.name).join(' ')))")" ;;
    *) KEYS="$KEYS $1" ;;
  esac; shift
done
[ -n "$KEYS" ] || { sed -n 2,15p "$0"; exit 2; }
[ -s "$HERE/out/mix.wav" ] || { echo "no out/mix.wav: run mix.py first"; exit 1; }
mkdir -p "$HERE/out/shots"
for k in $KEYS; do
  set -- $(node "$HERE/tools/shots.mjs" "$k"); FROM=$1; TO=$2; LABEL=$3
  DUR=$(awk "BEGIN{printf \"%.6f\", $TO - $FROM}")
  OUT="$HERE/out/shots/$LABEL.mp4"; PIC="$HERE/out/shots/.$LABEL.picture.mp4"
  echo "$LABEL: $FROM - $TO s"
  if [ $CUT = 1 ]; then
    [ -s "$HERE/a-river-at-the-door.mp4" ] || { echo "--cut needs the finished film (build.sh)"; exit 1; }
    ffmpeg -y -loglevel error -ss "$FROM" -i "$HERE/a-river-at-the-door.mp4" -t "$DUR" -an -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p "$PIC"
  else
    rm -f "$PIC"
    (cd "$LIB" && node core/render/video.mjs "$HERE" --fps 24 --workers "$WK" --q "from=$FROM&to=$TO" --out "$PIC")
  fi
  ffmpeg -y -loglevel error -i "$PIC" -i "$HERE/out/mix.wav" -filter_complex "[1:a]atrim=start=$FROM:end=$TO,asetpts=N/SR/TB[a]" \
    -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest "$OUT"
  rm -f "$PIC"
  if [ $STEMS = 1 ]; then
    mkdir -p "$HERE/out/shots/${LABEL}_stems"
    for f in "$HERE"/stems/*.flac; do
      ffmpeg -y -loglevel error -i "$f" -af "atrim=start=$FROM:end=$TO,asetpts=N/SR/TB" -c:a flac -sample_fmt s32 "$HERE/out/shots/${LABEL}_stems/$(basename "$f")"
    done
  fi
  echo "  -> $OUT"
done
