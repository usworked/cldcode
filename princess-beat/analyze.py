import numpy as np, soundfile as sf, json
x,sr=sf.read('music.wav'); x=x.mean(1)
hop=512; n=2048
fr=np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*np.hanning(n)
S=np.abs(np.fft.rfft(fr)); f=np.fft.rfftfreq(n,1/sr)
flux=np.maximum(np.diff(np.log1p(S*10),axis=0),0).sum(1); flux=np.r_[0,flux]
bass=S[:,f<150].sum(1); rms=np.sqrt((fr**2).mean(1))
t=np.arange(len(flux))*hop/sr
# onsets: peak pick
fl=(flux-np.convolve(flux,np.ones(20)/20,'same'))
th=np.percentile(fl,85); on=[]
for i in range(2,len(fl)-2):
  if fl[i]>th and fl[i]==fl[i-3:i+4].max():
    if not on or t[i]-on[-1]>0.09: on.append(round(t[i],3))
# tempo via autocorr
ac=np.correlate(fl-fl.mean(),fl-fl.mean(),'full')[len(fl)-1:]
lags=np.arange(len(ac))*hop/sr; m=(lags>0.3)&(lags<1.0)
per=lags[m][ac[m].argmax()]
# energy per 0.5s
sec=[(round(a,1),round(float(rms[(t>=a)&(t<a+.5)].mean()),3),round(float(bass[(t>=a)&(t<a+.5)].mean()),1)) for a in np.arange(0,49,0.5)]
json.dump({'onsets':on,'period':float(per),'bpm':60/per,'bass':[float(b) for b in bass[::4]],'rms':[float(r) for r in rms[::4]],'dt':hop*4/sr},open('analysis.json','w'))
print('bpm',60/per,'n onsets',len(on))
for s in sec: print(s)
