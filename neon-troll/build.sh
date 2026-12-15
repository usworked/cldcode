#!/bin/sh
# One command: poses -> events -> picture -> score/foley/voice stems -> master.
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
cd "$LIB"
"$LIB/.venv/bin/python" "$HERE/tools/poses.py" "$HERE/poses.json"
"$LIB/.venv/bin/python" core/tts/tts.py "$HERE/lines.json" "$HERE/voice"
"$LIB/.venv/bin/python" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voice" --lang en
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 30 --workers 5 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"                       # out/stems/{music,ambiance,vocal,sfx}.wav + out/mix.wav
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/cues.json" "$HERE/glass-remembers.srt"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/glass-remembers.mp4" 30 2
