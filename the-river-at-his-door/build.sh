#!/bin/sh
# The River at His Door — one command builds the film; options render any shot or scene on its own.
#
#   sh build.sh                    the whole film: picture (scene by scene, then joined) → events → sound (4 stems + 2 masters)
#                                  → the-river-at-his-door.mp4, the-river-at-his-door_no-music.mp4, stems/, subtitles, poster, checks
#   sh build.sh --list             every scene and shot with its times
#   sh build.sh --scene maghrib    one scene  → parts/scene_maghrib.mp4  (+ parts/scene_maghrib_stems/ with the 4 stems for that span)
#   sh build.sh --shot 24          one shot   → parts/shot_024.mp4       (+ parts/shot_024_stems/)
#   sh build.sh --per-scene        every scene to its own file in parts/
#   sh build.sh --per-shot         every shot to its own file in parts/
#   sh build.sh --picture | --sound   only the picture, or only the sound and the masters (picture already rendered)
#   options: --fps 60 (the style's rate) · --workers 3 · --force (render again even if a scene file exists)
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
NAME=the-river-at-his-door
PY="$LIB/.venv/bin/python"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder (sh setup.sh prints it)"; exit 1; }
export LIB

FPS=60; WK=3; FORCE=0; MODE=all; ARG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --list) MODE=list ;;
    --scene) MODE=scene; ARG=$2; shift ;;
    --shot) MODE=shot; ARG=$2; shift ;;
    --per-scene) MODE=perscene ;;
    --per-shot) MODE=pershot ;;
    --picture) MODE=picture ;;
    --sound) MODE=sound ;;
    --master) MODE=master ;;
    --fps) FPS=$2; shift ;;
    --workers) WK=$2; shift ;;
    --force) FORCE=1 ;;
    -h|--help) sed -n 2,14p "$0"; exit 0 ;;
    *) echo "unknown option $1 (sh build.sh --help)"; exit 2 ;;
  esac
  shift
done
mkdir -p "$HERE/out/scenes" "$HERE/parts"

# the timeline, as JSON, for this script and the sound (scenes, shots with times)
node --input-type=module -e "
import { SCENES, SHOT_LIST, DUR } from '$HERE/src/timeline.js';
import fs from 'fs';
fs.writeFileSync('$HERE/out/timeline.json', JSON.stringify({ dur: DUR, scenes: SCENES, shots: SHOT_LIST.map(s => ({ n: s.n, t0: s.t0, t1: s.t1, kind: s.kind })) }));
"
tl() { node -e "const T=require('$HERE/out/timeline.json'); $1"; }

if [ "$MODE" = list ]; then
  tl "for (const s of T.scenes) { console.log('scene ' + s.id.padEnd(9) + s.t0.toFixed(2).padStart(7) + ' – ' + s.t1.toFixed(2).padStart(7) + '  ' + s.name); for (const h of T.shots.filter(h => h.t0 >= s.t0 && h.t0 < s.t1)) console.log('   shot ' + String(h.n).padStart(3) + h.t0.toFixed(3).padStart(10) + ' – ' + h.t1.toFixed(3).padStart(8) + '  ' + h.kind); }"
  exit 0
fi

render_range() {   # $1 query, $2 out
  [ "$FORCE" = 0 ] && [ -s "$2" ] && { echo "· exists: $2 (--force to render again)"; return 0; }
  node "$LIB/core/render/video.mjs" "$HERE" --fps "$FPS" --workers "$WK" --q "$1" --out "$2"
}
picture() {
  for id in $(tl "console.log(T.scenes.map(s=>s.id).join(' '))"); do
    echo "▶ scene $id"; render_range "scene=$id" "$HERE/out/scenes/$id.mp4"
  done
  : > "$HERE/out/scenes/list.txt"
  for id in $(tl "console.log(T.scenes.map(s=>s.id).join(' '))"); do echo "file '$id.mp4'" >> "$HERE/out/scenes/list.txt"; done
  (cd "$HERE/out/scenes" && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c copy "$HERE/out/video.mp4")
  echo "picture: $HERE/out/video.mp4"
}
sound() {
  node "$LIB/core/render/events.mjs" "$HERE" --out "$HERE/out/events.json"
  "$PY" "$HERE/audio/mix.py"                      # → stems/*.wav, out/master.wav, out/master_nomusic.wav, out/cues.json
  "$PY" "$LIB/core/render/srt.py" "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
}
mux() {   # $1 video, $2 audio, $3 out   (H.264 two-pass ≈4.6 Mbit/s so each film stays under 100 MB; BT.709 limited range; AAC 256k)
  VF="scale=in_range=tv:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p"
  P="$HERE/out/x264pass_$(basename "$3" .mp4)"
  ffmpeg -y -loglevel error -i "$1" -vf "$VF" -c:v libx264 -preset slow -b:v ${VBR:-4600k} -pass 1 -passlogfile "$P" -an -f mp4 /dev/null
  ffmpeg -y -loglevel error -i "$1" -i "$2" -map 0:v -map 1:a -vf "$VF" -c:v libx264 -preset slow -b:v ${VBR:-4600k} -pass 2 -passlogfile "$P" -r "$FPS" \
    -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "$3"
  rm -f "$P"*
}
part() {   # $1 t0, $2 t1, $3 query, $4 name: picture for the span + the matching slice of the masters and of every stem
  render_range "$3" "$HERE/parts/$4_video.mp4"
  [ -s "$HERE/out/master.wav" ] || sound
  D=$(node -e "console.log(($2)-($1))")
  mkdir -p "$HERE/parts/$4_stems"
  for s in music ambience vocal sfx; do ffmpeg -y -loglevel error -ss "$1" -t "$D" -i "$HERE/stems/$s.wav" -c:a pcm_s24le "$HERE/parts/$4_stems/$s.wav"; done
  ffmpeg -y -loglevel error -ss "$1" -t "$D" -i "$HERE/out/master.wav" -c:a pcm_s24le "$HERE/parts/$4_stems/mix.wav"
  mux "$HERE/parts/$4_video.mp4" "$HERE/parts/$4_stems/mix.wav" "$HERE/parts/$4.mp4" && rm -f "$HERE/parts/$4_video.mp4"
  echo "part: $HERE/parts/$4.mp4"
}

case "$MODE" in
  scene) R=$(tl "const s=T.scenes.find(s=>s.id==='$ARG'); if(!s){console.error('no scene $ARG');process.exit(1)} console.log(s.t0+' '+s.t1)") || exit 1
         set -- $R; part "$1" "$2" "scene=$ARG" "scene_$ARG"; exit 0 ;;
  shot)  R=$(tl "const s=T.shots[$ARG-1]; if(!s){console.error('no shot $ARG');process.exit(1)} console.log(s.t0+' '+s.t1)") || exit 1
         set -- $R; N=$(printf %03d "$ARG"); part "$1" "$2" "shot=$ARG" "shot_$N"; exit 0 ;;
  perscene) for id in $(tl "console.log(T.scenes.map(s=>s.id).join(' '))"); do sh "$0" --scene "$id" --fps "$FPS" --workers "$WK"; done; exit 0 ;;
  pershot)  for n in $(tl "console.log(T.shots.map(s=>s.n).join(' '))"); do sh "$0" --shot "$n" --fps "$FPS" --workers "$WK"; done; exit 0 ;;
  picture) picture; exit 0 ;;
  sound) sound ;;
  master) ;;
  all) picture; sound ;;
esac

# masters: with the score, and without music (voice, ambience and sound effects only)
mux "$HERE/out/video.mp4" "$HERE/out/master.wav" "$HERE/$NAME.mp4"
mux "$HERE/out/video.mp4" "$HERE/out/master_nomusic.wav" "$HERE/${NAME}_no-music.mp4"
ffmpeg -y -loglevel error -ss 21.0 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
# checks: loudness, blank frames, reading time
for f in "$HERE/$NAME.mp4" "$HERE/${NAME}_no-music.mp4"; do
  echo "· $(basename "$f")"; ffmpeg -hide_banner -nostats -i "$f" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | head -2
done
ffmpeg -hide_banner -nostats -i "$HERE/$NAME.mp4" -vf "blackdetect=d=0.25:pix_th=0.06" -an -f null - 2>&1 | grep -c blackdetect | sed 's/^/· black stretches: /'
node "$LIB/core/render/readcheck.mjs" "$HERE" --q textcheck=1 > "$HERE/out/readcheck.txt" && echo "· readcheck ok" || { tail -12 "$HERE/out/readcheck.txt"; }
echo "done: $HERE/$NAME.mp4"
