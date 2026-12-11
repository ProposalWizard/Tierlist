import json,os,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../../tally';D=json.load(open(H+'/data.json'))
subprocess.run(['node','render2.mjs',H+'/data.json',H+'/v.mp4'],env=dict(os.environ,HTML='h2h.html'),cwd=T,check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)));rs=np.random.RandomState(4)
def add(t,s):
    i=int(t*SR)
    if i<0:return
    y[i:i+len(s)]+=s[:len(y)-i]
def whoosh(l=.5):
    n=int(SR*l);x=rs.randn(n);b=np.convolve(x,np.ones(30)/30,'same');return .35*b*np.hanning(n)**1.3
def tick(f,l=.12):
    n=int(SR*l);t=np.arange(n)/SR;return .5*np.sin(2*np.pi*f*t)*np.exp(-t*30)
add(.2,whoosh(.6))
for i,m in enumerate(D['matches']):
    t=(621+170*i-335)/235.0
    f={'B':620,'D':440,'A':330}[m['l']];add(t,tick(f)*(1.0))
    if i%6==0:add(t-.3,whoosh(.25)*.4)
E=D['endAt'];add(E,whoosh(.9)*1.2)
n=int(SR*2.5);t=np.arange(n)/SR;add(E+.2,.45*(np.sin(2*np.pi*523*t)+.8*np.sin(2*np.pi*659*t)+.7*np.sin(2*np.pi*784*t))*np.exp(-t*1.6))
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(H+'/a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/v.mp4','-i',H+'/a.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/b-h2h.mp4'],check=True);print('ok')
