"""Writes subtitles_en.srt from the same cue timing the page burns in."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__))
src = open(f'{H}/timeline.js').read(); dur = json.load(open(f'{H}/voice/dur.json'))
shots, acc = {}, 0.
for sid, d in re.findall(r"\['(S\d+\w?)', '\w+', ([\d.]+)\]", src): shots[sid] = acc; acc += float(d)
text = dict(re.findall(r"(L\d\d): '([^']*)'", src))
lines = re.findall(r"\['(L\d\d)', '(S\d+\w?)', ([\d.]+)\]", src)
f = lambda t: f"{int(t // 3600):02}:{int(t % 3600 // 60):02}:{int(t % 60):02},{int(round(t % 1 * 1000)) % 1000:03}"
with open(f'{H}/subtitles_en.srt', 'w') as o:
    for k, (lid, sid, off) in enumerate(lines, 1):
        t0 = shots[sid] + float(off); tx = text[lid]; t1 = t0 + max(1.8, dur[lid] + .6, len(tx.replace(' ', '')) / 15 + 1.2)
        o.write(f"{k}\n{f(t0)} --> {f(t1)}\n{tx}\n\n")
print('wrote subtitles_en.srt')
