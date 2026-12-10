#!/bin/sh
# ONE MINUTE — a Brick Toy film. One command builds it.
#
#   sh build.sh                      the whole film  → one-minute.mp4, poster.jpg, stems/ (music, ambience, vocal, sfx)
#   sh build.sh --shot 27            one shot        → out/shots/shot_27.mp4 + out/stems_<from>-<to>/
#   sh build.sh --scene maghrib      one scene       → out/scenes/maghrib.mp4 + its stems
#                                    (scenes: cold fajr dhuhr asr maghrib isha dawn)
#   sh build.sh --from 68 --to 110   any span of film seconds
#   sh build.sh --list               the shot list (number, start, end, scene, what happens)
#   WORKERS=4 sh build.sh            parallel render workers (default 3)
#
# Rendering is resumable: frames already in out/frames*/ are kept, so an interrupted build picks up where it stopped.
# Delete out/ to start clean. Needs the Lemo-Opuscar library (LIB, default ~/lemo-opuscar) with its core tier installed,
# its HDRI pack (sh $LIB/tools/fetch.sh hdri) and ffmpeg. The sampled instruments download on first use.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
W=${WORKERS:-3}
NAME=one-minute

SEL=""; KIND=film; TAG=""
case "$1" in
  --list)  node "$HERE/tools/render.mjs" list 2>/dev/null; exit 0 ;;
  --shot)  SEL="--shot $2"; KIND=shots; TAG="shot_$2" ;;
  --scene) SEL="--scene $2"; KIND=scenes; TAG="$2" ;;
  --from)  SEL="--from $2 --to $4"; KIND=spans; TAG="span_$2-$4" ;;
  "") ;;
  *) sed -n '3,14p' "$0"; exit 2 ;;
esac

# 0. assets the build needs: the HDRI pack and the sample libraries of the score (downloaded once)
[ -f "$LIB/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr" ] || (cd "$LIB" && sh tools/fetch.sh hdri)
"$PY" "$LIB/core/audio/sampler.py" --need glockenspiel hand_chimes harp frame_drum cellos_pizz violas_pizz cellos violas violins violins_trem contrabass horn timpani gran_cassa gong

# 1. the picture's sound events → events.json (absolute film time)
(cd "$LIB" && node core/render/events.mjs "$HERE")

# 2. sound: the four stems and the mastered mix, always for the whole film; a selection gets its own cut of them
if [ -n "$SEL" ]; then
  SPAN=$(node "$HERE/tools/render.mjs" span $SEL 2>/dev/null | tail -1); A=${SPAN% *}; B=${SPAN#* }
  "$PY" "$HERE/mix.py" --from "$A" --to "$B"
  AUDIO="$HERE/out/mix_$A-$B.wav"
else
  "$PY" "$HERE/mix.py"
  AUDIO="$HERE/out/mix.wav"
fi

# 3. picture: every 24 fps frame (characters step on twos; identical frames are reused, not re-rendered)
FR="$HERE/out/frames"; [ -n "$SEL" ] && FR="$HERE/out/frames_$TAG"
node "$HERE/tools/render.mjs" frames $SEL --workers "$W" --out "$FR"

# 4. encode and mux: H.264 with a little film grain, AAC 256k (the audio is already mastered to −14 LUFS)
if [ -n "$SEL" ]; then mkdir -p "$HERE/out/$KIND"; OUT="$HERE/out/$KIND/$TAG.mp4"; else OUT="$HERE/$NAME.mp4"; fi
ffmpeg -v error -y -framerate 24 -i "$FR/f_%05d.jpg" -i "$AUDIO" \
  -vf "noise=alls=3:allf=t,format=yuv420p" -c:v libx264 -preset slow -crf 19 -tune film -r 24 \
  -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "film: $OUT"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tr -s ' ' | sed 's/^/  loudness /'

# 5. whole film only: poster, and the stems next to the film
if [ -z "$SEL" ]; then
  ffmpeg -v error -y -ss 143.6 -i "$OUT" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
  mkdir -p "$HERE/stems"; cp "$HERE/out/stems/"*.wav "$HERE/stems/"; cp "$HERE/out/mix.wav" "$HERE/stems/master_mix.wav"
  echo "poster: $HERE/poster.jpg"; echo "stems:  $HERE/stems/ (music, ambience, vocal, sfx, master_mix)"
fi
