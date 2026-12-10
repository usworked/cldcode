#!/bin/sh
# Rebuild "A River at the Door" from source: voice -> check -> subtitles -> score + mix -> picture -> master.
# Needs the Lemo-Opuscar library (core tools, .venv) and ffmpeg 7+. Fonts are in fonts/.
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
# software WebGL on machines without a usable GPU (comment out on a Mac or a GPU box)
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}

cd "$LIB"
"$PY" core/audio/sampler.py --need frame_drum world_perc claps gran_cassa           # sample libraries before the long render
"$PY" core/tts/tts.py "$HERE/voice/lines.json" "$HERE/voice"                         # narration (Kokoro, offline)
"$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en         # every line transcribes back
node "$HERE/tools/dump_timeline.mjs"                                                 # timeline -> out/timeline.json
node core/render/events.mjs "$HERE"                                                  # sound events -> events.json
node core/render/readcheck.mjs "$HERE" --step 0.1                                    # on-screen text stays long enough to read
"$PY" "$HERE/tools/subs.py"                                                          # subtitle cues
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
"$PY" "$HERE/mix.py"                                                                 # score, foley, ambience, voice -> out/mix.wav + stems/*.flac
sh "$HERE/tools/render_segments.sh" 1 2 3 4 5 6 7                                    # picture -> out/video.mp4
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/a-river-at-the-door.mp4" 24 0   # no grain: keeps the knife edges
sh "$HERE/tools/multitrack.sh"                                                      # the film with Mix, Music, Ambience, Voice, SFX as separate tracks
ffmpeg -y -loglevel error -ss 156.5 -i "$HERE/a-river-at-the-door.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/a-river-at-the-door.mp4"
# one shot or one scene at a time: sh tools/render_shot.sh list | <shot> | <scene> | shots | scenes [--cut] [--stems]
