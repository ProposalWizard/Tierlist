# voice.py episodes/<x>.json : one take from ElevenLabs with word times -> .recordings/shorts3d/<code>/vo.mp3 + words.json. Skips if the words did not change.
import json,os,sys,base64,urllib.request,hashlib
W=os.environ.get('SHORTS3D',os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../.recordings/shorts3d'))
E=json.load(open(sys.argv[1]));V=E.get('voice','cjVigY5qzO86Huf0OWal');S={**dict(stability=.42,similarity_boost=.8,style=.3,use_speaker_boost=True,speed=1.0),**E.get('settings',{})};o=W+'/'+E['code'];os.makedirs(o,exist_ok=True)
L=E['lines'];T=' '.join(t for _,t in L);k=hashlib.md5(json.dumps([V,S,T]).encode()).hexdigest()
if os.path.exists(o+'/words.json') and json.load(open(o+'/words.json')).get('key')==k: print('same words, kept');sys.exit()
b=json.dumps(dict(text=T,model_id='eleven_multilingual_v2',voice_settings=S)).encode()
r=json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192',data=b,headers={'xi-api-key':os.environ['ELEVENLABS_API_KEY'],'Content-Type':'application/json'}),timeout=120))
open(o+'/vo.mp3','wb').write(base64.b64decode(r['audio_base64']));a=r['alignment'];c,st,en=a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds'];R=[];p=0
for i,t in L:
    w=[];q=None
    for j in range(p,p+len(t)):
        if c[j]==' ':
            if q: w.append(q);q=None
        else:
            q=q or dict(w='',s=st[j]);q['w']+=c[j];q['e']=en[j]
    if q: w.append(q)
    R.append(dict(id=i,text=t,s=w[0]['s'],e=w[-1]['e'],words=w));p+=len(t)+1
json.dump(dict(key=k,lines=R,dur=R[-1]['e'],chars=len(T)),open(o+'/words.json','w'),indent=0)
for x in R: print(f"{x['s']:6.2f} {x['e']:6.2f}  {x['text']}")
n=len(T.split());print(n,'words',round(R[-1]['e'],1),'s',round(n/R[-1]['e']*60),'wpm',len(T),'characters')
