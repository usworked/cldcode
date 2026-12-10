#!/bin/sh
# Review loop for the finished film (TECHNIQUE.md §8): contact sheets every second, 0.2 s strips of the key actions,
# loudness, blank frames, and speech-to-text on the final mix.   sh tools/review.sh   → review/
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")/.." && pwd)
F="$HERE/the-river-at-his-door.mp4"
[ -s "$F" ] || { echo "build the film first (sh build.sh)"; exit 1; }
mkdir -p "$HERE/review"
# one frame per second, 6 × 4 per sheet
ffmpeg -v error -y -i "$F" -vf "fps=1,scale=480:-1,tile=6x4" "$HERE/review/contact_%02d.jpg"
# key actions at 0.2 s: the snooze, the mosque door, the phone dying, the door opening, the mat, the prayer, the rise, the title turning
for span in 6.4:7.6 17.6:18.4 73.4:74.2 96.9:98.4 100.9:103.0 109.4:111.4 111.0:116.0 134.4:137.6; do
  a=${span%:*}; b=${span#*:}
  ffmpeg -v error -y -ss "$a" -to "$b" -i "$F" -vf "fps=5,scale=480:-1,tile=6x2" -frames:v 1 "$HERE/review/strip_${a}.jpg"
done
for f in "$F" "$HERE/the-river-at-his-door_no-music.mp4"; do
  echo "· $(basename "$f")"; ffmpeg -hide_banner -nostats -i "$f" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" | head -3
done
ffmpeg -hide_banner -nostats -i "$F" -vf "blackdetect=d=0.2:pix_th=0.05" -an -f null - 2>&1 | grep blackdetect || echo "· no black stretches"
# speech-to-text on the final mix: every narration line should be heard back
ffmpeg -v error -y -i "$F" -vn -ac 1 -ar 16000 "$HERE/review/mix16k.wav"
"$LIB/.venv/bin/python" - "$HERE" <<'EOF'
import sys, json, re
from faster_whisper import WhisperModel
here = sys.argv[1]
lines = json.load(open(f'{here}/audio/lines.json'))
m = WhisperModel('base.en', device='cpu', compute_type='int8')
segs, _ = m.transcribe(f'{here}/review/mix16k.wav', language='en', vad_filter=True)
heard = ' '.join(s.text for s in segs)
norm = lambda s: re.sub(r'[^a-z0-9 ]', ' ', s.lower()).split()
said = [w for L in lines for w in norm(L.get('asr', L['text']))]
got = norm(heard)
hit = sum(1 for w in set(said) if w in set(got));
print(f'· narration words heard back in the final mix: {hit}/{len(set(said))} ({100 * hit / len(set(said)):.0f}%)')
open(f'{here}/review/heard.txt', 'w').write(heard)
EOF
echo "review: $HERE/review/"
