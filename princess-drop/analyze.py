import numpy as np, soundfile as sf, json
x,sr=sf.read('music.wav'); x=x.mean(1)
hop=512; n=len(x)//hop
fr=np.lib.stride_tricks.sliding_window_view(x,2048)[::hop]
S=np.abs(np.fft.rfft(fr*np.hanning(2048),axis=1)); f=np.fft.rfftfreq(2048,1/sr)
bass=S[:,f<150].sum(1); full=S.sum(1); hi=S[:,f>3000].sum(1)
t=np.arange(len(S))*hop/sr
flux=np.maximum(0,np.diff(np.log1p(S),axis=0)).sum(1); flux=np.r_[0,flux]
# tempo by autocorrelation of flux
fl=flux-flux.mean(); ac=np.correlate(fl,fl,'full')[len(fl)-1:]
lags=np.arange(len(ac))*hop/sr; m=(lags>0.3)&(lags<1.0)
per=lags[m][np.argmax(ac[m])]; print('bpm',60/per)
def sm(v,k=43): return np.convolve(v,np.ones(k)/k,'same')
B=sm(bass);F=sm(full)
for s in range(0,50):
  i=(t>=s)&(t<s+1); print(s, round(float(B[i].mean()),1), round(float(F[i].mean()),1), round(float(sm(hi)[i].mean()),1))
# onsets
thr=np.percentile(flux,90); on=[float(t[i]) for i in range(1,len(flux)-1) if flux[i]>thr and flux[i]>=flux[i-1] and flux[i]>=flux[i+1]]
bon=np.r_[0,np.maximum(0,np.diff(np.log1p(bass)))]; bth=np.percentile(bon,95)
bo=[float(t[i]) for i in range(1,len(bon)-1) if bon[i]>bth and bon[i]>=bon[i-1] and bon[i]>=bon[i+1]]
json.dump({'per':float(per),'on':on,'bass_on':bo,'env':[float(v) for v in F[::4]],'benv':[float(v) for v in B[::4]],'envdt':hop*4/sr},open('analysis.json','w'))
print(len(on),len(bo)); print([round(v,2) for v in bo])
