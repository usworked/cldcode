# Subtitles: the narration lines with the same timing as the burned-in captions → subtitles_en.srt
import json, os, sys
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(P, 'out/timeline.json'))); D = json.load(open(os.path.join(P, 'audio/voice/dur.json')))
TX = {l['id']: l['text'] for l in json.load(open(os.path.join(P, 'audio/lines.json')))}
t0 = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0; t1 = float(sys.argv[2]) if len(sys.argv) > 2 else TL['DUR']
out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(P, 'subtitles_en.srt')
cues = []
for k, t in TL['LINES'].items():
    a, b = t, t + max(1.8, D[k] + .6)
    if b <= t0 or a >= t1: continue
    cues.append({'t0': max(a, t0) - t0, 't1': min(b, t1) - t0, 'text': TX[k].replace('...', '…')})
fmt = lambda s: f"{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}"
with open(out, 'w') as f:
    for i, c in enumerate(cues, 1): f.write(f"{i}\n{fmt(c['t0'])} --> {fmt(c['t1'])}\n{c['text']}\n\n")
print(out, len(cues), 'cues')
