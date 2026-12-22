import math,wave,array
r=44100
a=array.array('f',[0])*(28*r)
for bar,notes in enumerate([(50,57,64,66),(47,54,62,66),(43,50,59,62),(45,52,61,64),(50,57,62,69),(43,50,59,66),(50,57,64,66)]):
 for offset,k,level,l in [(0,0,.13,2.4),(.05,2,.09,.74),(.32,3,.065,.65),(.98,1,.055,.7),(1.5,2,.04,.8),(2,0,.07,1.6),(2.5,3,.05,.65),(3,2,.045,.65)]:
  freq=440*2**((notes[k]-69)/12)
  for i in range(int(l*r)):
   t=i/r; u=t*freq*math.tau
   a[round((bar*4+offset)*r)+i]+=level*(1-math.exp(-t*200))*math.exp(-6*t/l)*(math.sin(u)+.22*math.sin(2.003*u)+.08*math.sin(3*u))
with wave.open('public/pulse.wav','wb') as w:
 w.setparams((1,2,r,0,'NONE',''));w.writeframes(array.array('h',(int(x*30000) for x in a)).tobytes())
