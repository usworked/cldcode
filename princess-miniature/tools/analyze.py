import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, find_peaks
x, sr = sf.read(sys.argv[1]); x = x.mean(1)
hop = 480  # 10ms
def env(sig):
    n = len(sig)//hop
    return np.sqrt((sig[:n*hop].reshape(n,hop)**2).mean(1)+1e-12)
def band(lo,hi):
    if lo is None: sos=butter(4,hi,'low',fs=sr,output='sos')
    elif hi is None: sos=butter(4,lo,'high',fs=sr,output='sos')
    else: sos=butter(4,[lo,hi],'band',fs=sr,output='sos')
    return env(sosfilt(sos,x))
full=env(x); low=band(None,120); mid=band(200,3000); high=band(5000,None)
db=lambda e:20*np.log10(e)
def flux(e):
    d=np.diff(np.log(e+1e-6),prepend=np.log(e[0]+1e-6)); return np.maximum(d,0)
fl = flux(full); fb = flux(low); fh=flux(high)
onset = fl+fb*1.2+fh*0.6
# smooth
k=np.hanning(5);k/=k.sum(); onset=np.convolve(onset,k,'same')
# tempo via autocorrelation 60-180bpm
o=onset-onset.mean(); ac=np.correlate(o,o,'full')[len(o)-1:]
lags=np.arange(len(ac)); bpms=6000/np.maximum(lags,1)
m=(bpms>70)&(bpms<180); best=lags[m][np.argmax(ac[m])]; bpm=6000/best
# beat phase
period=6000/bpm
phs=np.linspace(0,period,200,endpoint=False)
scores=[onset[np.clip((np.arange(p,len(onset),period)).astype(int),0,len(onset)-1)].sum() for p in phs]
ph=phs[int(np.argmax(scores))]
peaks,_=find_peaks(onset,height=np.percentile(onset,92),distance=8)
# section energy per second
sec=[float(db(full[i*100:(i+1)*100].mean())) for i in range(len(full)//100)]
secl=[float(db(low[i*100:(i+1)*100].mean())) for i in range(len(low)//100)]
out=dict(dur=len(x)/sr,bpm=float(bpm),phase=float(ph/100),
  onsets=[[round(p/100,2),round(float(onset[p]),3)] for p in peaks],
  rms_db=sec,low_db=secl)
json.dump(out,open(sys.argv[2],'w'))
print('bpm',bpm,'phase',ph/100,'onsets',len(peaks))
for i in range(0,len(sec)): print(i, round(sec[i],1), round(secl[i],1), '#'*int(max(0,sec[i]+40)))
