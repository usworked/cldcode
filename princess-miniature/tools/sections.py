import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
x, sr = sf.read(sys.argv[1]); x=x.mean(1); hop=480
sos=butter(4,120,'low',fs=sr,output='sos'); l=sosfilt(sos,x)
n=len(l)//hop; e=20*np.log10(np.sqrt((l[:n*hop].reshape(n,hop)**2).mean(1))+1e-9)
k=np.ones(15)/15; es=np.convolve(e,k,'same')
on = es>-26
ch=np.flatnonzero(np.diff(on.astype(int)))
for c in ch: print(('UP  ' if on[c+1] else 'DOWN'), round(c/100,2))
a=json.load(open('out/analysis.json')); bpm=a['bpm']; ph=a['phase']
print('beat', 60/bpm, 'phase', ph)
