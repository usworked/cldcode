import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf, scipy.signal as ss, json
x,sr=sf.read('music.wav'); x=x.mean(1)
hop=512; n=len(x)//hop
def band(lo,hi):
    b,a=ss.butter(4,[lo/(sr/2),hi/(sr/2)],'band') if lo>0 else ss.butter(4,hi/(sr/2))
    y=ss.filtfilt(b,a,x); e=np.sqrt(np.add.reduceat(y**2,np.arange(0,n*hop,hop))[:n]/hop); return e
low=band(0,150); full=band(20,16000); hi=band(3000,12000)
def onsets(e,k):
    d=np.maximum(0,np.diff(np.log(e+1e-6),prepend=0)); d=ss.medfilt(d,1)
    pk,_=ss.find_peaks(d,height=np.median(d)+k*d.std(),distance=int(0.09*sr/hop)); return pk
fr=hop/sr
ol=onsets(low,2.0); of=onsets(full,2.0); oh=onsets(hi,2.2)
# tempo via autocorr of onset env
d=np.maximum(0,np.diff(np.log(full+1e-6),prepend=0)); ac=np.correlate(d,d,'full')[len(d)-1:]
lags=np.arange(len(ac))*fr; m=(lags>0.3)&(lags<1.0); bp=lags[m][np.argmax(ac[m])]
# energy per second
sec=[float(20*np.log10(full[int(i/fr):int((i+1)/fr)].mean()+1e-9)) for i in range(int(len(x)/sr))]
secl=[float(20*np.log10(low[int(i/fr):int((i+1)/fr)].mean()+1e-9)) for i in range(int(len(x)/sr))]
out=dict(dur=len(x)/sr,beat=bp,bpm=60/bp,low=[round(i*fr,3) for i in ol],full=[round(i*fr,3) for i in of],hi=[round(i*fr,3) for i in oh],secdb=sec,seclow=secl,
 env=[round(float(v),4) for v in full[::4]], envlow=[round(float(v),4) for v in low[::4]], envfr=fr*4)
json.dump(out,open('analysis.json','w'))
print(out['bpm'],len(ol),len(of),len(oh))
for i,(a,b) in enumerate(zip(sec,secl)): print(i,round(a,1),round(b,1), sum(1 for t in out['low'] if i<=t<i+1), sum(1 for t in out['full'] if i<=t<i+1))
