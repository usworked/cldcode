import json, numpy as np
a=json.load(open('out/analysis.json'))
on=np.array([o[0] for o in a['onsets']]); w=np.array([o[1] for o in a['onsets']])
best=None
for bpm in np.arange(118,127,0.005):
    p=60/bpm
    for ph in np.arange(0,p,0.005):
        r=(on-ph)/p; d=np.abs(r-np.round(r))*p
        s=(w*(d<0.03)).sum()
        if best is None or s>best[0]: best=(s,bpm,ph)
print(best)
s,bpm,ph=best;p=60/bpm
r=(on-ph)/p; d=(r-np.round(r))*p
print('frac on grid', np.mean(np.abs(d)<0.03), 'eighth', np.mean(np.abs(((on-ph)/(p/2))-np.round((on-ph)/(p/2)))*(p/2)<0.03))
for t in [11.64,23.66,64.81,72.82,76.57,92.45,116.07,143.61,155.4,167.21,173.12]:
    print(t, round((t-ph)/p,2), 'beat->bar', round((t-ph)/p/4,2))
