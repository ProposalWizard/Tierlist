import json,os,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../../tally';D=json.load(open(H+'/data.json'))
r=subprocess.run(['node','-e',"""
const {chromium}=require('/opt/node-tools/node_modules/playwright');
"""],capture_output=True)
subprocess.run(['node','render2.mjs',H+'/data.json',H+'/v.mp4'],env=dict(os.environ,HTML='eg.html'),cwd=T,check=True)
dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',H+'/v.mp4']).decode())
SR=44100;y=np.zeros(int(SR*(dur+1)));rs=np.random.RandomState(8)
def add(t,s):
    i=int(t*SR)
    if 0<=i<len(y):y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.05):
    n=int(SR*l);t=np.arange(n)/SR;return .3*np.sin(2*np.pi*f*t)*np.exp(-t*60)
def whoosh(l=.5):
    n=int(SR*l);x=rs.randn(n);b=np.convolve(x,np.ones(30)/30,'same');return .4*b*np.hanning(n)**1.3
V,X0,CUT,PITCH=309,955,650,14
cum=0
for p in D['periods']:
    cols=max(-(-d//7) for d in p['d']);L=max(640,cols*PITCH+260)
    t0=(X0+cum+50-CUT)/V;add(max(0,t0-.4),whoosh(.5)*.7)
    for j in range(5):
        n=-(-p['d'][j]//7)
        for k in range(0,n,max(1,n//18)):add(t0+k*PITCH/V,tick(700+j*90+ (k%5)*40))
    cum+=L
tend=(X0+cum-L+50+max(-(-d//7) for d in D['periods'][-1]['d'])*PITCH-CUT)/V+.3
for k,f in enumerate([523,659,784]):add(tend+1.0+k*.35,.5*np.sin(2*np.pi*f*np.arange(int(SR*1.2))/SR)*np.exp(-np.arange(int(SR*1.2))/SR*2.5))
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(H+'/a.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/v.mp4','-i',H+'/a.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/b-everygoal.mp4'],check=True);print('ok',dur)
