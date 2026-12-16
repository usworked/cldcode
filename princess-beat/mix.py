# Music (user's wav) + synthesized toy-like SFX on the picture's cut events -> out/mix.wav
import numpy as np, soundfile as sf, json, os
from scipy.signal import butter, sosfilt
HERE=os.path.dirname(os.path.abspath(__file__)); os.makedirs(HERE+'/out',exist_ok=True)
m,sr=sf.read(HERE+'/music.wav'); m=m.astype(np.float64)
N=len(m); fx=np.zeros((N,2)); rng=np.random.default_rng(3)
T=lambda d:np.arange(int(d*sr))/sr
def env(t,a,d): return np.minimum(t/a,1)*np.exp(-t/d)
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=sr,output='sos'),x)
def hp(x,f): return sosfilt(butter(2,f,'high',fs=sr,output='sos'),x)
def pop(): t=T(.12); f=900*np.exp(-t*25)+300; return np.sin(2*np.pi*np.cumsum(f)/sr)*env(t,.002,.03)
def boom(): t=T(1.2); f=40+120*np.exp(-t*12); s=np.tanh(1.8*np.sin(2*np.pi*np.cumsum(f)/sr))*np.exp(-t*2.5); n=hp(rng.standard_normal(len(t)),3000)*np.exp(-t*3)*.15; return s+n
def sparkle():
  t=T(.9); o=np.zeros(len(t))
  for i,f in enumerate([2093,2637,3136,4186,3520]):
    s=int(i*.06*sr); tt=t[:len(t)-s]; o[s:]+=np.sin(2*np.pi*f*tt)*np.exp(-tt*7)*.5
  return o
def clap(): t=T(.25); n=rng.standard_normal(len(t)); e=np.zeros(len(t))
def clap():
  t=T(.25); n=bp(rng.standard_normal(len(t)),900,2500); e=sum(np.exp(-np.maximum(t-d,0)*60)*(t>=d) for d in(0,.01,.022))+np.exp(-t*18)*.5
  return n*e*.6
def stomp(): t=T(.4); f=80*np.exp(-t*8)+45; return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-t*9)+bp(rng.standard_normal(len(t)),2000,6000)*np.exp(-t*30)*.4+np.sin(2*np.pi*1600*t)*np.exp(-t*5)*.15
def ding(): t=T(1.0); return (np.sin(2*np.pi*1568*t)+.5*np.sin(2*np.pi*3136*t)+.3*np.sin(2*np.pi*2350*t))*np.exp(-t*4)*.5
def shutter(): t=T(.3); n=hp(rng.standard_normal(len(t)),2500); return n*(np.exp(-t*80)+np.exp(-np.maximum(t-.09,0)*80)*(t>.09))*.6
def jingle():
  o=np.zeros(int(1.2*sr))
  for i,f in enumerate([523,659,784,1047]):
    t=T(.5); s=int(i*.11*sr); v=np.sign(np.sin(2*np.pi*f*t))*.3*np.exp(-t*6); o[s:s+len(v)]+=v[:len(o)-s]
  return bp(o,300,6000)
def chime(): t=T(2.5); return sum(np.sin(2*np.pi*f*t)*np.exp(-t*(1.5+i)) for i,f in enumerate([1047,1319,1568,2093]))*.3
def riser(d): t=T(d); n=rng.standard_normal(len(t)); n=bp(n,500,8000); f=200+1800*(t/d)**2; return (n*.3+np.sin(2*np.pi*np.cumsum(f)/sr)*.2)*(t/d)**2
G={'pop':.18,'boom':.55,'sparkle':.22,'clap':.35,'stomp':.4,'ding':.25,'shutter':.4,'jingle':.3,'chime':.35,'riser':.35}
ev=json.load(open(HERE+'/sfx_events.json'))
for i,e in enumerate(ev):
  k=e['k']; s=riser(e['d']) if k=='riser' else globals()[k]()
  a=int(e['t']*sr); s=s[:max(0,N-a)]; pan=((i*0.37)%1-.5)*.6
  fx[a:a+len(s),0]+=s*G[k]*(1-pan); fx[a:a+len(s),1]+=s*G[k]*(1+pan)
mix=m*0.85+fx
mix=np.tanh(mix*1.1)/1.1
sf.write(HERE+'/out/mix.wav',mix.astype(np.float32),sr)
print('peak',np.abs(mix).max())
