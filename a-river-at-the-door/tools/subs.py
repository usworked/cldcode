"""Subtitle cues, the same timing rules as the page: from each line's start, at least max(1.8 s, line + 0.6 s), never into the next line."""
import json, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(HERE, 'out', 'timeline.json')))
lines = {l['id']: l for l in json.load(open(os.path.join(HERE, 'voice', 'lines.json')))}
dur = json.load(open(os.path.join(HERE, 'voice', 'dur.json')))
L = TL['LINES']; cues = []
for i, (lid, t0) in enumerate(L):
    nxt = L[i + 1][1] if i + 1 < len(L) else TL['DUR']
    cues.append({'t0': t0, 't1': round(min(nxt - .05, t0 + max(1.8, dur[lid] + .6)), 3), 'text': lines[lid].get('sub') or lines[lid]['text']})
json.dump(cues, open(os.path.join(HERE, 'out', 'cues.json'), 'w'), indent=1)
bad = [c for i, c in enumerate(cues) if c['t1'] - c['t0'] < max(1.8, dur[L[i][0]] + .6) - 1e-6]
print(len(cues), 'cues;', 'all hold long enough' if not bad else f'too short: {bad}')
