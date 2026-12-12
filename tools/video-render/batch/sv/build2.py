import json,os,subprocess,numpy as np,wave
H=os.path.dirname(os.path.abspath(__file__));T=H+'/../../tally';D=json.load(open(H+'/data2.json'))
subprocess.run(['node','render2.mjs',H+'/data2.json',H+'/v2.mp4'],env=dict(os.environ,HTML='squad2.html'),cwd=T,check=True)
SR=44100;y=np.zeros(int(SR*(D['dur']+1)))
def add(t,s):
    i=int(t*SR);y[i:i+len(s)]+=s[:len(y)-i]
def tick(f,l=.05):
    n=int(SR*l);t=np.arange(n)/SR;return .4*np.sin(2*np.pi*f*t)*np.exp(-t*50)
# counting ticks (rising) while rows count, and a landing pop when each row finishes
for i,r in enumerate(D['rows']):
    tf=r['tf']
    for k in range(int(tf*8)):add(k/8,tick(500+i*40,.03)*.25)
    add(tf,tick(330,.18)*2.0)
n=int(SR*1.0);t=np.arange(n)/SR;add(11.0,.5*(np.sin(2*np.pi*523*t)+np.sin(2*np.pi*784*t))*np.exp(-t*4))
y=np.clip(y/np.abs(y).max()*.85,-1,1);w=wave.open(H+'/a2.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i',H+'/v2.mp4','-i',H+'/a2.wav','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',H+'/b-squad-mancity-chelsea.mp4'],check=True);print('ok')
