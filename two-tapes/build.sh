#!/bin/sh
# Rebuild "Two Tapes" from source: sh build.sh   (LIB = the Lemo-Opuscar library; setup.sh prints it)
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
[ "$(uname)" = Linux ] && export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}   # no GPU in the cloud container: software WebGL
PY=$LIB/.venv/bin/python
cd "$LIB"
$PY core/tts/tts.py "$HERE/lines.json" "$HERE/voices"                  # 1. voices (Kokoro: af_sarah = PA, am_adam = operator)
$PY core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices"            # 2. speech check + word timings (captions)
node core/render/events.mjs "$HERE"                                    # 3. page timeline → events.json
$PY "$HERE/mix.py"                                                     # 4. hum, foley, PA, voices, tear, silences → out/mix.wav
$PY core/tts/asr_check.py "$HERE/lines.json" "$HERE/voices_fx"         # 5. speech check of the processed voices
node core/render/video.mjs "$HERE" --fps 30 --workers 3 --out "$HERE/out/video.mp4"   # 6. picture (2184 frames)
$PY "$HERE/master.py" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/two-tapes.mp4" 30   # 7. master −14 LUFS (works with ffmpeg 6; core mux.sh needs 7+)
python3 -c "import json;E=json.load(open('$HERE/events.json'));json.dump([{'t0':e['t'],'t1':e['t1'],'text':e['text']} for e in E['ev'] if e['type']=='cap'],open('$HERE/out/cues.json','w'))"
$PY core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"   # 8. captions are burned in: the .srt is named so players don't show them twice
node core/render/still.mjs "$HERE" 59.0 --q nosub=1 --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_59.0.jpg" "$HERE/poster.jpg"                     # 9. poster
