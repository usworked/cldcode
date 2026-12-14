#!/bin/sh
# EIGHT TARGETS — rebuild the whole film: sh build.sh
set -e
LIB=/root/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
sh "$HERE/tools/fonts.sh"
cd "$LIB"
PY="$LIB/.venv/bin/python"
"$PY" core/audio/sampler.py --need "$HERE/music/score.py"
# voices: Microsoft edge-tts (online); in a proxied sandbox set CA_BUNDLE to its certificate bundle
"$PY" "$HERE/tools/tts_run.py" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/voices"
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices" || echo "(check the DIFF lines: Urdu lines and 'hundo' are expected to differ)"
"$PY" "$HERE/music/score.py"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/mix.py"
node "$HERE/tools/cues.mjs" > "$HERE/out/cues.json" && "$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/eight-targets.mp4" 24 2
node core/render/still.mjs "$HERE" 380 --q nosubs=1 --prefix poster_ --out "$HERE/out/still" && cp "$HERE/out/still/poster_380.jpg" "$HERE/poster.jpg"
