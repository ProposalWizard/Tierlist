import json,os,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../../tally';D=json.load(open(H+'/data.json'))
subprocess.run(['node','render2.mjs',H+'/data.json',H+'/v.mp4'],env=dict(os.environ,HTML='champs.html'),cwd=T,check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)));rs=np.random.RandomState(3)
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def grow(g):
    n=int(SR*g);u=np.arange(n)/n;x=rs.randn(n);b=np.convolve(x,np.ones(40)/40,'same');return .5*b*np.sin(np.pi*u)**1.4
def pop():
    n=int(SR*.18);t=np.arange(n)/SR;return .7*np.sin(2*np.pi*(90+300*np.exp(-t*30))*t)*np.exp(-t*22)+.25*np.sin(2*np.pi*1400*t)*np.exp(-t*60)
for i in range(len(D['rows'])):
    t0=D['t0']+i*D['per'];add(t0,grow(D['grow']));add(t0+D['grow']-.05,pop())
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(H+'/a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/v.mp4','-i',H+'/a.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/b-laliga.mp4'],check=True);print('ok')
