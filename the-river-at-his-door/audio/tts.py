"""Narration for The River at His Door: Kokoro (offline), one blended deep male voice.
   $LIB/.venv/bin/python audio/tts.py      → audio/voice/<id>.wav (24 kHz) + audio/voice/dur.json
The voice is a blend of Kokoro style vectors: am_onyx (depth) with am_michael and am_fenrir (clarity)."""
import os, sys, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(LIB, 'core', 'tts'))
from kokoro_onnx import Kokoro
k = Kokoro(os.path.join(LIB, 'core/tts/kokoro-v1.0.onnx'), os.path.join(LIB, 'core/tts/voices-v1.0.bin'))
BLEND = [('am_onyx', 0.65), ('am_michael', 0.20), ('am_fenrir', 0.15)]
style = sum(w * k.get_voice_style(n) for n, w in BLEND).astype(np.float32)
lines = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
only = set(sys.argv[1:])
out = os.path.join(HERE, 'voice'); os.makedirs(out, exist_ok=True)
dp = os.path.join(out, 'dur.json'); dur = json.load(open(dp)) if os.path.exists(dp) else {}
for L in lines:
    if only and L['id'] not in only: continue
    a, sr = k.create(L['text'], voice=style, speed=L.get('speed', 0.82), lang='en-us')
    a = np.asarray(a, np.float32)
    # trim to the voiced part (−48 dB), keep 40 ms before and 120 ms after
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); thr = env.max() * 10 ** (-48 / 20)
    idx = np.where(env > thr)[0]; a0 = max(0, idx[0] - int(.04 * sr)); a1 = min(len(a), idx[-1] + int(.12 * sr))
    a = a[a0:a1]
    fade = int(0.01 * sr); a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
    sf.write(os.path.join(out, L['id'] + '.wav'), a, sr, subtype='PCM_24')
    dur[L['id']] = round(len(a) / sr, 3); print(L['id'], dur[L['id']], L['text'])
json.dump(dur, open(dp, 'w'), indent=1)
