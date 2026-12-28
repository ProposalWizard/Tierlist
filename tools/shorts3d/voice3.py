"""voice3.py episodes/<x>.json : the newer, more dramatic read (eleven_v3), said in parts, every word checked by a transcript, joined with our own gaps.
In the json: "voice", "read": [["l1", "what he is asked to say, [tags] allowed", gap in seconds after it], ...]; "lines" stays the plain words (captions). Several lines in one part: "l2+l3"."""
import json,os,sys,base64,urllib.request,subprocess,re,hashlib,numpy as np
from concurrent.futures import ThreadPoolExecutor as TP
W=os.environ.get('SHORTS3D',os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../.recordings/shorts3d'));E=json.load(open(sys.argv[1]));V=E['voice'];O=W+'/'+E['code'];P=O+'/parts';os.makedirs(P,exist_ok=True);K=os.environ['ELEVENLABS_API_KEY'];SR=44100;L=dict(E['lines']);RED=set(sys.argv[2:])
S=dict(stability=.5,similarity_boost=.85,style=.35,use_speaker_boost=True);N={'10':'ten'};nz=lambda w:N.get(re.sub(r"[^a-z0-9']",'',w.lower()),re.sub(r"[^a-z0-9']",'',w.lower()))
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).copy()
def one(k):
    ids,say,gap=E['read'][k];want=[w for i in ids.split('+') for w in L[i].split()];h=hashlib.md5(json.dumps([V,S,say]).encode()).hexdigest()[:8];f=f'{P}/{k}_{h}'
    if os.path.exists(f+'.json') and str(k) not in RED: return k,json.load(open(f+'.json')),f
    best=None
    for n in range(5):
        b=json.dumps(dict(text=say,model_id='eleven_v3',voice_settings=S,seed=100+n+(50 if str(k) in RED else 0))).encode();open(f+'.mp3','wb').write(urllib.request.urlopen(urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}?output_format=mp3_44100_192',data=b,headers={'xi-api-key':K,'Content-Type':'application/json'}),timeout=90).read())
        r=json.loads(subprocess.run(['curl','-s','-m','40','https://api.elevenlabs.io/v1/speech-to-text','-H','xi-api-key: '+K,'-F','model_id=scribe_v1','-F','language_code=en','-F',f'file=@{f}.mp3'],capture_output=True,text=True).stdout);g=[w for w in r['words'] if w['type']=='word']
        if [nz(w['text']) for w in g]==[nz(w) for w in want]: break
        print(k,'take',n,'said:',' '.join(w['text'] for w in g),flush=True)
    else: raise SystemExit(f'part {k}: no clean take')
    J=[dict(w=a,s=x['start'],e=x['end']) for a,x in zip(want,g)];json.dump(J,open(f+'.json','w'));return k,J,f
with TP(2) as ex: R=list(ex.map(one,range(len(E['read']))))
A=[];t=0.;out={}
for k,J,f in R:
    ids,say,gap=E['read'][k];y=pcm(f+'.mp3');e=np.abs(y);on=np.where(np.convolve(e,np.ones(441)/441,'same')>.012)[0];a=max(0,on[0]-int(.02*SR));b=min(len(y),on[-1]+int(.06*SR));y=y[a:b];y*=.09/np.sqrt((y[np.abs(y)>.01]**2).mean());m=int(.008*SR);y[:m]*=np.linspace(0,1,m);y[-m*3:]*=np.linspace(1,0,m*3);c=0
    for i in ids.split('+'): n=len(L[i].split());w=[dict(w=q['w'],s=max(0,round(t+q['s']-a/SR,3)),e=round(t+q['e']-a/SR,3)) for q in J[c:c+n]];c+=n;out[i]=dict(id=i,text=L[i],s=w[0]['s'],e=w[-1]['e'],words=w)
    A+=[y,np.zeros(int(gap*SR),np.float32)];t+=len(y)/SR+int(gap*SR)/SR
z=np.concatenate(A);subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','192k',O+'/vo.mp3'],input=np.clip(z,-1,1).tobytes());json.dump(dict(key='v3',lines=[out[i] for i,_ in E['lines']],dur=t),open(O+'/words.json','w'),indent=0)
for l in out.values(): print(f"{l['s']:6.2f} {l['e']:6.2f}  {l['text']}")
print('length',round(t,2))
