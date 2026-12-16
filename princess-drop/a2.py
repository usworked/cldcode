import numpy as np, soundfile as sf
x,sr=sf.read('music.wav'); x=x.mean(1)
from scipy.signal import butter,sosfilt
lo=np.abs(sosfilt(butter(4,120,'lp',fs=sr,output='sos'),x))
w=int(sr*0.01); e=lo[:len(lo)//w*w].reshape(-1,w).mean(1)
for a,b in [(11,13),(27,28.2),(34.8,36.8),(42.8,44)]:
  i0,i1=int(a*100),int(b*100); print(a,b,' '.join(f"{(i)/100:.2f}:{e[i]*1000:.0f}" for i in range(i0,i1,5)))
