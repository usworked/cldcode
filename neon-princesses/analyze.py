import numpy as np, soundfile as sf, json, sys
x,sr=sf.read(sys.argv[1]); x=x.mean(1) if x.ndim>1 else x
hop=512; n=2048
fr=np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*np.hanning(n)
S=np.abs(np.fft.rfft(fr,axis=1)); S=np.log1p(S*10)
flux=np.maximum(0,np.diff(S,axis=0)).sum(1); flux=np.r_[0,flux]
flux=(flux-flux.mean())/flux.std(); fps=sr/hop
rms=np.sqrt((fr**2).mean(1))
# tempo via autocorr
ac=np.correlate(flux,flux,'full')[len(flux)-1:]
lags=np.arange(len(ac)); bpms=60*fps/np.maximum(lags,1)
m=(bpms>70)&(bpms<180); L=lags[m][np.argmax(ac[m])]; bpm=60*fps/L
# phase
best=max(range(int(L)),key=lambda p: flux[p::int(L)].sum()) if False else None
per=60/bpm; ts=np.arange(len(flux))/fps
ph=np.linspace(0,per,64,endpoint=False)
sc=[np.interp(np.arange(p,ts[-1],per),ts,flux).sum() for p in ph]; p0=ph[int(np.argmax(sc))]
# energy per beat
beats=np.arange(p0,ts[-1],per)
en=[float(np.interp(b,ts,rms)) for b in beats]
low=S[:, :int(150/(sr/n))].sum(1); low=(low-low.mean())/low.std()
json.dump(dict(bpm=bpm,first=p0,dur=len(x)/sr,beats=beats.tolist(),energy=en),open('beats.json','w'))
print(bpm,p0,len(x)/sr)
for i in range(0,len(beats),4): print(round(beats[i],2),' '.join(f'{e:.3f}' for e in en[i:i+4]))
