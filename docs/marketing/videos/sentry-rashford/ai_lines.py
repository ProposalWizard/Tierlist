import json,os,requests,numpy as np,subprocess,base64
from concurrent.futures import ThreadPoolExecutor as TP
K={'xi-api-key':os.environ['ELEVENLABS_API_KEY']}
FAN=[("[calm, close, reassuring]","Marcus..."),("[calm, reassuring]","I know you're scared."),("[warm]","But I'm here."),("[warm, sincere]","And I trust you."),("[proud, serious]","We've unlocked your true potential."),("[curious, calm]","How do you feel?")]
RA=[("[uneasy, breathy]","Like..."),("[intense, quietly determined, building]","I can do more.")]
V={'F_george':('JBFqnCBsd6RMkjVDRZzb',FAN),'F_andy':('x8Zbp1rqd4UcTdV8cRII',FAN),'F_archer':('Fahco4VZzobUeiPqni1S',FAN),'R_chris':('2EVscXwJhGYuLiX1PgKA',RA),'R_adam':('9gKJk2fZsPLQCuOnaVLS',RA),'R_dylan':('FzKTGcquKYRq1LOokj1v',RA),'R_will':('bIHbv24MWmeRgasZH58o',RA)}
SR=48000
def f0(x):
    R=[]
    for s in range(0,len(x)-2400,960):
        y=x[s:s+2400];y=y-y.mean()
        if np.sqrt((y**2).mean())<.03: continue
        c=np.correlate(y,y,'full')[2399:];k=150+np.argmax(c[150:690])
        if c[k]/c[0]>.45: R.append(SR/k)
    return round(float(np.median(R))) if R else None
def go(k):
    v,L=V[k];txt='\n\n'.join(a+' '+b for a,b in L);r=requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{v}/with-timestamps?output_format=mp3_44100_192',headers=K,json=dict(text=txt,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.9),seed=7),timeout=80)
    if r.status_code!=200: return k,r.status_code,r.text[:150]
    d=r.json();open(k+'.mp3','wb').write(base64.b64decode(d['audio_base64']));a=d['alignment'];x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',k+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32);st,en=a['character_start_times_seconds'],a['character_end_times_seconds'];i=0;o=[]
    for q,(g,s) in enumerate(L):
        b=i+len(g)+1;e=b+len(s);nx=e+2+len(L[q+1][0])+1 if q+1<len(L) else None
        t0=max(0,st[b]-.06);t1=min(len(x)/SR,en[e-1]+.25 if nx is None else min(en[e-1]+.25,st[nx]-.02));y=x[int(t0*SR):int(t1*SR)].copy();w=np.nonzero(np.abs(y)>.02)[0];y=y[max(0,w[0]-480):w[-1]+2400] if len(w) else y;np.save(f'{k}_{q}.npy',y);o.append((s,round(len(y)/SR,2),f0(y)));i=e+2
    return k,o
if __name__=='__main__':
    with TP(3) as e:
        for r in e.map(go,V): print(*r)
