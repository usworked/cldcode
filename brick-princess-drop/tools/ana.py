import numpy as np, soundfile as sf, scipy.signal as ss, sys, json
x,sr=sf.read(sys.argv[1]); x=x.mean(1)
hop=480; n=len(x)//hop
def env(sig):
    e=np.sqrt(np.add.reduceat(sig**2,np.arange(0,n*hop,hop))[:n]/hop); return e
b,a=ss.butter(4,150/(sr/2)); low=env(ss.filtfilt(b,a,x))
b,a=ss.butter(4,2000/(sr/2),'high'); hi=env(ss.filtfilt(b,a,x))
full=env(x)
# onset strength
def onset(e):
    d=np.diff(np.log(e+1e-6),prepend=0); d[d<0]=0; return d
of=onset(full)+onset(low)
# per-second energy
for s in range(0,50):
    seg=slice(s*100,(s+1)*100)
    print(s, f"full {20*np.log10(full[seg].mean()+1e-9):6.1f} low {20*np.log10(low[seg].mean()+1e-9):6.1f} hi {20*np.log10(hi[seg].mean()+1e-9):6.1f}")
# tempo
ac=np.correlate(of-of.mean(),of-of.mean(),'full')[len(of)-1:]
lags=np.arange(len(ac)); bpm=6000/lags[1:]; m=(bpm>70)&(bpm<180)
L=lags[1:][m][np.argmax(ac[1:][m])]; print("bpm",6000/L)
pk,_=ss.find_peaks(of,height=np.percentile(of,97),distance=12)
lpk,_=ss.find_peaks(onset(low),height=np.percentile(onset(low),97),distance=15)
json.dump({"onsets":[round(p/100,3) for p in pk],"bass":[round(p/100,3) for p in lpk],"rms":[round(float(v),4) for v in full[::4]],"low":[round(float(v),4) for v in low[::4]]},open("ana.json","w"))
print("onsets",len(pk),[round(p/100,2) for p in pk][:80]); print("bass",[round(p/100,2) for p in lpk])
