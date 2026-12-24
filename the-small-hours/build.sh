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
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/the-small-hours.mp4" 24 2     # 5. grain, sound
node core/render/still.mjs "$HERE" 157.0 --out "$HERE/out" --prefix poster_ && cp "$HERE/out/poster_157.0.jpg" "$HERE/poster.jpg"      # 6. poster
