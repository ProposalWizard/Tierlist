import json,os,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../../tally';D=json.load(open(H+'/data2.json'))
subprocess.run(['node','render2.mjs',H+'/data2.json',H+'/v2.mp4'],env=dict(os.environ,HTML='squad2.html'),cwd=T,check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)))
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.05):
    n=int(SR*l);t=np.arange(n)/SR;return .4*np.sin(2*np.pi*f*t)*np.exp(-t*50)
# domino: each row builds with a rising whoosh, then clunks when the two bars connect; pitch climbs row by row
def env(n,dec):t=np.arange(n)/SR;return t,np.exp(-t*dec)
N=len(D['rows']);pent=[0,2,4,7,9]
for i,r in enumerate(D['rows']):
    k=N-1-i;st,tf=r['st'],r['tf'];n=int(SR*(tf-st));t=np.arange(n)/SR;x=t/(tf-st)
    f=260*(1.0+1.6*x**1.5)*(2**(k/24));ph=2*np.pi*np.cumsum(f)/SR
    w=(.5*np.sin(ph)+.25*np.sin(2*ph))*(x**.7)*np.minimum(1,(1-x)*8+.3)*.5;add(st,w)
    for q in range(int((tf-st)*14)):add(st+q/14,tick(700+k*35+q*18,.02)*.18)
    t1,e1=env(int(SR*.28),16);add(tf,.9*np.sin(2*np.pi*95*t1)*e1)
    t2,e2=env(int(SR*.05),90);add(tf,.5*np.random.RandomState(k).randn(len(t2))*e2*.5)
    note=523.25*2**((pent[k%5]+12*(k//5))/12)
    t3,e3=env(int(SR*.5),7);add(tf+.02,.35*(np.sin(2*np.pi*note*t3)+.4*np.sin(2*np.pi*2*note*t3))*e3)
n=int(SR*1.6);t=np.arange(n)/SR;ch=sum(np.sin(2*np.pi*f*t) for f in (523.25,659.25,783.99,1046.5));add(D['tot']+.05,.4*ch*np.exp(-t*3.2))
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(H+'/a2.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/v2.mp4','-i',H+'/a2.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/b-squad-mancity-chelsea.mp4'],check=True);print('ok')
