# voice (Harry's own ElevenLabs clone) and sound for one filter video, then the finished file. python3 filter_sound.py f01 ...
import sys,os,json,subprocess,wave,requests,numpy as np
from scipy.signal import butter,sosfilt
import filter as F
W=F.WK;SR=48000;V="ISo8kyWKQQ06muEuLa7A";os.makedirs(W+'lines',exist_ok=True);D=os.path.dirname(os.path.abspath(__file__));KEY={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]}
# clone G on eleven_v4 (RUL-KIB-023). Calm lines keep his approved flat read; the misses and the end are acted (Harry, 31 Dec 2026: "need more meotion too")
VG="NCPfSStnNUHip7Uya6Vh"
TAG={'intro':['[casual, curious, low voice, quick]'],'mid':['[dry, amused, low voice, quick]','[deadpan, low voice, quick]'],'near':['[gasps] [shouting]','[shouting, furious]','[groans loudly] [shouting]','[screams in disbelief]'],'end':['[screaming, ecstatic]'],'down':['[shouting, stunned]'],'close':['[laughing, out of breath]','[chuckles]']}
def dec(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
def read(J):
    """the whole script in one go, the way he would play it, then cut into its lines: {line: (sound, what a listener hears)}"""
    import hashlib,base64
    V_=[(s,k) for t,s,k in J['voice']];near=[v for v in V_ if v[1]=='near'];O=[V_[0],(J['mid'][0],'mid')]+near[:1]+[(J['mid'][1],'mid')]+near[1:]+[v for v in V_ if v[1] in('end','close')];n=dict.fromkeys(TAG,0);T=[];txt=''
    for s,k in O:
        k2='down' if k=='end' and J['group']=='relegated' else k;g=TAG[k2][(J['no']+n[k2])%len(TAG[k2])];n[k2]+=1;i=len(txt);txt+=g+' '+s+'\n';T.append((i,i+len(g)+1,len(txt)-1,s,k))
    f=W+'lines/g_'+hashlib.md5(txt.encode()).hexdigest()[:14]
    if not os.path.exists(f+'.mp3'):
        r=requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{VG}/with-timestamps?output_format=mp3_44100_192",headers=KEY,json=dict(text=txt,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.95),seed=21),timeout=110);r.raise_for_status();d=r.json();open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump(d['alignment'],open(f+'.json','w'))
        open(f+'.txt','w').write(requests.post('https://api.elevenlabs.io/v1/speech-to-text',headers=KEY,data={'model_id':'scribe_v1','language_code':'en'},files={'file':open(f+'.mp3','rb')},timeout=90).json().get('text') or '')
    al=json.load(open(f+'.json'));full=''.join(al['characters']);assert len(full)==len(txt),(len(full),len(txt));x=dec(f+'.mp3');out={};st,en=al['character_start_times_seconds'],al['character_end_times_seconds']
    for q,(i,b,e,s,k) in enumerate(T):
        t0=st[b]-.06 if k in('intro','mid') else (en[T[q-1][2]-1]+.05 if q else 0);t1=(en[e-1]+st[T[q+1][0]])/2+.12 if q+1<len(T) else en[-1]+.3;t1=min(t1,en[e-1]+.35)
        y=x[max(0,int(t0*SR)):int(t1*SR)].copy();on=np.nonzero(np.abs(y)>.012)[0];y=y[max(0,on[0]-500):on[-1]+2400];y[:200]*=np.linspace(0,1,200);y[-1600:]*=np.linspace(1,0,1600);lv={'near':.17,'end':.18,'close':.13}.get(k,.12);out[s]=y*(lv/np.sqrt((y**2).mean()+1e-9))
    return out,open(f+'.txt').read()
ex=lambda x,k:np.exp(-x*k);tt=lambda d:np.arange(int(d*SR))/SR;rg=np.random.default_rng(3)
def ring(a):      # a gold bar on wood: a knock and a short metal ring
    x=tt(.42);return (np.sin(2*np.pi*rg.uniform(150,190)*x)*ex(x,42)*.9+.35*rg.normal(0,1,len(x))*ex(x,170)+.20*np.sin(2*np.pi*2410*x)*ex(x,16)+.12*np.sin(2*np.pi*3870*x)*ex(x,22)+.06*np.sin(2*np.pi*6120*x)*ex(x,30))*a
def tick(p): x=tt(.05);return np.sin(2*np.pi*1000*2**(p/12)*x)*ex(x,95)*.16
def pop(): x=tt(.5);b=sosfilt(butter(2,[500,7000],btype='band',fs=SR,output='sos'),rg.normal(0,1,len(x)));return b*ex(x,16)*.9+np.sin(2*np.pi*np.cumsum(90+260*ex(x,40))/SR)*ex(x,13)*1.1
def slide(): x=tt(.5);return sosfilt(butter(2,[700,3800],btype='band',fs=SR,output='sos'),rg.normal(0,1,len(x)))*np.minimum(1,x/.05)*ex(x,5)*.35
def go(k):
    J=json.load(open(D+f'/jobs/{k}.json'));j=F.Job(J);N=int(j.total*SR);A=np.zeros(N+SR);B=np.zeros(N+SR);put=lambda o,x,t,g=1.:o.__setitem__(slice(max(0,int(t*SR)),max(0,int(t*SR))+len(x[:len(o)-max(0,int(t*SR))])),o[max(0,int(t*SR)):max(0,int(t*SR))+len(x)]+x[:len(o)-max(0,int(t*SR))]*g)
    # the lines: near misses and the end sit on their moments, the jokes go in the biggest gaps left
    L=[];RD,hd=read(J);heard=[hd]
    for t,s,kd in J['voice']:
        x=RD[s]
        if t is None: t=L[-1][1]+.35
        L.append([t,t+len(x)/SR,x,s])
    for a,b in zip(L,L[1:]):      # a near-miss line that would run into the next one is cut
        if a[1]>b[0]-.05: a[2]=None
    L=[l for l in L if l[2] is not None]
    for s in J['mid']:
        x=RD[s];d=len(x)/SR;L.sort(key=lambda l:l[0]);G=[(b[0]-a[1],a[1]) for a,b in zip(L,L[1:]) if b[0]<=j.VE+.5];g,t0=max(G)
        if g>=d+.5: t=t0+(g-d)*.42;L.append([t,t+d,x,s])
    tot=max(j.total,max(l[1] for l in L)+.35)
    if tot>j.total: N=int(tot*SR);A=np.zeros(N+SR);B=np.zeros(N+SR)
    for t,e,x,s in L: put(A,x,t)
    last=-9
    for e in j.run['ev']:
        v=j.real(e[0])
        if e[0]<j.end and v-last>.045: put(B,ring(min(1,e[1]/900)*.5+.06),v,.42);last=v
    yl=None
    for q in range(int(j.VE*60)):
        y=j.year(j.sim(q/60))
        if y!=yl and j.sim(q/60)>.75: put(B,tick(min(24,(y-2027)/6)),q/60,.55)
        yl=y
    put(B,slide(),j.VE-.18,.8);put(B,pop(),j.VE,.75)
    env=np.convolve(np.abs(A)[::48],np.ones(60)/60,'same');B*=1-.45*np.clip(np.interp(np.arange(len(B)),np.arange(len(env))*48,env)*9,0,1);o=(A+B)[:N];o=np.tanh(o*1.25);o[-6000:]*=np.linspace(1,0,6000);p=W+k+'.wav'
    with wave.open(p,'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((o.clip(-.98,.98)*32700).astype(np.int16).tobytes())
    os.makedirs(W+'filter',exist_ok=True);out=f"{W}filter/{J['no']:02d} {J['key']}.mp4";subprocess.run(['ffmpeg','-y','-v','error','-i',W+k+'_silent.mp4','-i',p,*(['-vf',f'tpad=stop_mode=clone:stop_duration={tot-j.total:.3f}','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p'] if tot>j.total else ['-c:v','copy']),'-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],check=True)
    print(k,J['key'],round(j.total,1),'s | ',' | '.join(f"{t:.1f}-{e:.1f} {s}" for t,e,x,s in sorted(L,key=lambda l:l[0])),flush=True)
    for h in heard: print('     ',h)
if __name__=='__main__':
    for k in sys.argv[1:]: go(k)
