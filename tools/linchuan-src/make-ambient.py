import numpy as np, wave, math
# Original eight-section instrumental loop, slow soft keys, warm sustained pads.
sr=32000; bpm=76; beat=60/bpm; beats=64; N=round(sr*beat*beats); rng=np.random.default_rng(5331)
track=np.zeros((N,2),dtype=np.float64)
def tone(midi,start,duration,amp,kind,pan):
 n=round(sr*duration);t=np.arange(n)/sr; f=440*2**((midi-69)/12)
 if kind=='pad':
  e=np.minimum(1,t/.75)*np.minimum(1,(duration-t)/1.0);v=(np.sin(2*np.pi*f*t)+.29*np.sin(2*np.pi*(f*1.003)*t+.4)+.14*np.sin(4*np.pi*f*t))*e*(.86+.14*np.sin(2*np.pi*.22*t))
 elif kind=='bass':
  e=np.minimum(1,t/.22)*np.minimum(1,(duration-t)/.55);v=(np.sin(2*np.pi*f*t)+.16*np.sin(4*np.pi*f*t))*e
 else:
  e=np.minimum(1,t/.014)*np.exp(-t/.57)*np.minimum(1,(duration-t)/.25);v=(np.sin(2*np.pi*f*t)+.24*np.sin(4*np.pi*f*t+.2)*np.exp(-t/.3)+.10*np.sin(2*np.pi*f*3.01*t)*np.exp(-t/.15))*e
 idx=(round(start*beat*sr)+np.arange(n))%N;L=np.sqrt((1-pan)/2);R=np.sqrt((1+pan)/2);track[idx,0]+=amp*v*L;track[idx,1]+=amp*v*R
chords=[(50,[57,61,64,66]),(47,[54,57,61,62]),(43,[55,59,62,66]),(45,[55,59,61,64]),(50,[57,61,64,69]),(42,[54,57,61,64]),(43,[55,59,62,69]),(45,[57,61,64,66])]
melody=[[(.0,69),(2.5,66),(5,64),(6.5,66)],[(1,62),(3,66),(5.5,69),(7,71)],[(.5,71),(2,69),(4.5,66),(6.5,62)],[(1,64),(3.5,61),(6,66)],[(.5,69),(2.0,73),(5.5,71),(7,69)],[(1,64),(3.5,66),(6,69)],[(.5,74),(2,71),(4.5,69),(7,66)],[(1,64),(3,66),(5.5,61),(7,64)]]
for k,(bass,notes) in enumerate(chords):
 st=k*8
 for i,m in enumerate(notes):tone(m,st-0.15,beat*8+.45,.022,'pad',[-.63,-.25,.27,.61][i])
 for d in [0,4]:tone(bass,st+d,beat*3.6,.075,'bass',0)
 for d,m in enumerate([notes[0],notes[2],notes[1],notes[3]]):tone(m,st+d*2+.75,1.7,.035,'key',(-1)**d*.35)
 for d,m in melody[k]:tone(m,st+d,2.6,.060,'key',.12)
# Circular short stereo delays avoid a hard audio seam on looping.
wet=track.copy()
for delay,gain in [(0.19,.20),(.37,.11),(.61,.07)]:
 q=round(delay*sr);wet[:,0]+=np.roll(track[:,1],q)*gain;wet[:,1]+=np.roll(track[:,0],q)*gain
wet=np.tanh(wet*2.8);wet*=.70/max(1e-6,np.max(np.abs(wet)))
with wave.open('ambient-original.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((wet*32767).astype('<i2').tobytes())
print('duration',len(wet)/sr,'peak',np.max(np.abs(wet)),'rms',np.sqrt(np.mean(wet**2)),'seam delta',np.max(np.abs(wet[0]-wet[-1])))
