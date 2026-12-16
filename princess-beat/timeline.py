# Builds timeline.js (cuts + pulses) and events.json (sfx) from the music analysis.
import json, random
a=json.load(open('analysis.json')); on=a['onsets']
kicks=[2.219,3.157,3.371,3.669,3.925,6.101,7.808,8.064]
import numpy as np
b=np.array(a['bass']); dt=a['dt']; d=np.r_[0,np.diff(b)]; K=[]
for i in range(2,len(d)-2):
  if d[i]>40 and d[i]==d[i-2:i+3].max() and (not K or i*dt-K[-1]>0.2): K.append(round(i*dt,3))
DUR=49.2
SEC=[('intro',0,3.0),('tease',3.0,4.2),('build',4.2,11.98),('drop',11.98,27.6),('break',27.6,35.55),('drop2',35.55,43.4),('outro',43.4,DUR)]
def sec(t):
  for n,s,e in SEC:
    if s<=t<e: return n
  return 'outro'
# pulses: onsets thinned to >=0.22s, plus kicks
P=sorted(set([o for o in on]+K)); pulses=[]
for p in P:
  if not pulses or p-pulses[-1]>=0.11: pulses.append(p)
# cuts
cuts=[0.0]
def addc(t):
  if t-cuts[-1]>=0.12 and t<DUR-0.1: cuts.append(round(t,3))
for p in sorted(set(pulses+K)):
  s=sec(p)
  if s=='intro' and p-cuts[-1]>=0.36: addc(p)
  elif s=='tease': addc(p)
  elif s=='build':
    gap=0.36 if p<8 else (0.2 if p<10.5 else 0.1)
    if p-cuts[-1]>=gap: addc(p)
  elif s in('drop','drop2'):
    if p-cuts[-1]>=(0.24 if (s=='drop' and 19.8<p<23.9) else 0.11): addc(p)
  elif s=='break' and p-cuts[-1]>=0.6: addc(p)
  elif s=='outro' and p<45.2 and p-cuts[-1]>=0.48: addc(p)
for t in (11.98,27.6,35.55,43.4,45.3): 
  cuts=[c for c in cuts if abs(c-t)>0.15]; cuts.append(t)
cuts=sorted(c for c in cuts if not any(0<c-d<0.75 for d in (11.98,35.55)))
R=random.Random(7)
HUES=['#FF5FA2','#FFC93C','#3CC8FF','#7CE05A','#FF7A3C','#A66CFF','#FF4D6D','#22D3B6']
TYPES={'intro':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','solo','face','crown','texture','glitter','curtain','hem','pearls','mirror'],
 'tease':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','burst','face','slipper','judge','strobe','heel','tiara'],
 'build':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','ribbon','tiara','hem','heel','fan','petals','mirror','glitter','curtain','pearls','jump','count','strobe','lipstick','wide','face','crown','hands','slipper','gem','spin','texture','eye'],
 'drop':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','ribbon','tiara','hem','heel','fan','petals','mirror','glitter','curtain','pearls','jump','count','strobe','lipstick','wide','kaleido','face','crown','slipper','hands','spin','eye','gem','judge','split','texture','lips','wide','kaleido'],
 'break':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','solo','spin','wide','face','petals','ribbon','glitter','mirror','fan','curtain'],
 'drop2':['spotlight','chandelier','mask','clock','mirrorball','rose','feet','confetti','ribbon','tiara','hem','heel','fan','petals','mirror','glitter','curtain','pearls','jump','count','strobe','lipstick','kaleido','wide','face','crown','slipper','spin','eye','gem','judge','split','lips','hands'],
 'outro':['wide','photo']}
shots=[];prev=None;ph=-1
for i,c in enumerate(cuts):
  s=sec(c+0.01)
  if c==11.98: ty='dropwide'
  elif c==35.55: ty='dropwide'
  elif c==27.6: ty='card'
  elif c==0.0: ty='solo'
  elif c==43.4: ty='photo'
  elif c==45.3: ty='end'
  else:
    ty=R.choice(TYPES[s])
    while ty==prev: ty=R.choice(TYPES[s])
  h=R.randrange(len(HUES))
  while h==ph: h=R.randrange(len(HUES))
  shots.append({'t':c,'type':ty,'seed':R.randrange(1000000),'hue':h,'sec':s}); prev=ty; ph=h
# sfx events: cut pops, drop booms, sparkle on crown/gem, clap on hands, stomp on slipper, shout-free
ev=[]
for sh in shots:
  t=sh['t']; ty=sh['type']
  if ty=='dropwide': ev.append({'t':t,'k':'boom'})
  elif ty in('crown','gem','tiara','pearls','glitter','chandelier','mirrorball'): ev.append({'t':t,'k':'sparkle'})
  elif ty=='hands': ev.append({'t':t,'k':'clap'})
  elif ty in('slipper','heel'): ev.append({'t':t,'k':'stomp'})
  elif ty=='judge': ev.append({'t':t,'k':'ding'})
  elif ty=='photo': ev.append({'t':t,'k':'shutter'})
  elif ty=='card': ev.append({'t':t,'k':'jingle'})
  elif ty=='end': ev.append({'t':t,'k':'chime'})
  else: ev.append({'t':t,'k':'pop'})
ev.append({'t':11.98-1.6,'k':'riser','d':1.6}); ev.append({'t':35.55-1.2,'k':'riser','d':1.2})
open('timeline.js','w').write('window.TL='+json.dumps({'dur':DUR,'shots':shots,'pulses':pulses,'kicks':K,'sec':SEC})+';')
json.dump(ev,open('sfx_events.json','w'))
print(len(shots),'shots')
from collections import Counter; print(Counter(s['sec'] for s in shots))
