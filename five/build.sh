#!/bin/sh
# FIVE · one command, from nothing to the film:  sh build.sh
#   poses -> cue list -> score -> ambience + foley -> narration + mix + master -> picture -> five.mp4, poster.jpg,
#   every scene and shot clip (renders/), the four stems (stems/) and five.srt.
# Needs the Lemo-Opuscar library with its core and voice tiers (LIB, default /root/lemo-opuscar), Node 20+, ffmpeg.
# On a machine without a GPU, WebGL renders in software (LEMO_ANGLE=swiftshader): about 0.7 s a frame with 3 workers.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LIB LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
"$PY" "$HERE/tools/rig.py"                                         # the young man's poses -> src/art.json
[ -f "$HERE/audio/voice/L01a.wav" ] || { (cd "$LIB" && "$PY" core/tts/tts.py "$HERE/audio/lines.json" "$HERE/audio/voice") && (cd "$LIB" && "$PY" core/tts/asr_check.py "$HERE/audio/lines.json" "$HERE/audio/voice" --lang en); }
python3 "$HERE/render.py" --audio                                   # cue list, score, ambience + foley, narration, mix, master
python3 "$HERE/render.py" --all --cut                               # the picture, five.mp4, poster.jpg, scene and shot clips
echo "done: $HERE/five.mp4"
