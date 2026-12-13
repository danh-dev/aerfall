import numpy as np,wave,glob
for f in sorted(glob.glob('work/sound/*.wav')):
 with wave.open(f) as w:
  if w.getnchannels()!=2: continue
  a=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768.
  v=(np.mean(a[:len(a)//441*441].reshape(-1,882)**2,1))**.5
  print(f[11:],round(a.max(),2),'onset',np.argmax(v>.15*np.max(v)),'peak',np.argmax(v),'10ms')
  print(''.join(' .:~=^+*#@'[int(min(9, (x/v.max())**.55*9.5))] for x in v[:300].reshape(-1,2).max(1)))
