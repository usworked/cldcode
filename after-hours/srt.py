"""Writes subtitles_en.srt from the cue timing the page burns in (window.CUES)."""
import json, os, subprocess
H = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(f'{H}/events.json')); dur = json.load(open(f'{H}/voice/dur.json'))
import re; TX = dict(re.findall(r"(L\d\d): '([^']*)'", open(f'{H}/timeline.js').read()))
L = [e for e in E['ev'] if e['type'] == 'line']
f = lambda t: f"{int(t // 3600):02}:{int(t % 3600 // 60):02}:{int(t % 60):02},{int(round(t % 1 * 1000)) % 1000:03}"
with open(f'{H}/subtitles_en.srt', 'w') as o:
    for k, e in enumerate(L, 1):
        tx = TX[e['id']]; t1 = e['t'] + max(1.8, dur[e['id']] + .6, len(tx) / 12 + 1)
        if k < len(L): t1 = min(t1, L[k]['t'] - .05)
        o.write(f"{k}\n{f(e['t'])} --> {f(t1)}\n{tx}\n\n")
print('wrote subtitles_en.srt')
