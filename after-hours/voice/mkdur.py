import json,soundfile as sf,os
d={f[:-4]:round(sf.info(os.path.join('voice',f)).duration,3) for f in sorted(os.listdir('voice')) if f.endswith('.wav')}
json.dump(d,open('voice/dur.json','w'))
print(d)
