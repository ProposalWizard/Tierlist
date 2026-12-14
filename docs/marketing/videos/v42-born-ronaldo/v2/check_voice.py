"""Check every guide-voice line with faster_whisper (numpy float32 input). Prints lines whose words differ."""
import json, os, re, subprocess, numpy as np, difflib, sys
from faster_whisper import WhisperModel
HERE=os.path.dirname(os.path.abspath(__file__)); V='/home/user/Tierlist/.recordings/v42/v2/voice'
L=json.load(open(os.path.join(HERE,'lines.json')))
m=WhisperModel(sys.argv[1] if len(sys.argv)>1 else 'small.en',device='cpu',compute_type='int8')
def load(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    return np.frombuffer(b,np.float32).copy()
O=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen']
T=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
def w(n):
    if n<20: return O[n]
    if n<100: return T[n//10]+('' if n%10==0 else ' '+O[n%10])
    if n<1000: return O[n//100]+' hundred'+('' if n%100==0 else ' '+w(n%100))
    if n<1000000: return w(n//1000)+' thousand'+('' if n%1000==0 else ' '+w(n%1000))
    return w(n//1000000)+' million'+('' if n%1000000==0 else ' '+w(n%1000000))
def num2words(f,to=None):
    if to=='year': return w(f//100)+' '+(w(f%100) if f%100>=10 else ('hundred' if f%100==0 else 'oh '+O[f%100])) if not 2000<=f<2010 else 'two thousand'+('' if f==2000 else ' '+O[f-2000])
    if isinstance(f,float): a,b=str(f).split('.'); return w(int(a))+' point '+' '.join(O[int(c)] for c in b)
    return w(f)
def nw(m):
    t=m.group(0).replace(',','')
    if t.startswith('£'): return nw2(t[1:])+' pounds'
    return nw2(t)
def nw2(t):
    suf=''
    for k,v in (('th',''),('st',''),('nd',''),('rd',''),('m',' million')):
        if t.endswith(k) and t[:-len(k)].replace('.','').isdigit(): t,suf=t[:-len(k)],v; break
    try:
        f=float(t)
        if 1900<f<2100 and '.' not in t: return num2words(int(f),to='year')+suf
        return num2words(f if '.' in t else int(f))+suf
    except: return t
import unicodedata
def norm(t):
    t=unicodedata.normalize('NFKD',t.replace('£','')).encode('ascii','ignore').decode().lower()
    t=re.sub(r"\d+(?:[,.]\d+)*(?:th|st|nd|rd|m)?",nw,t).replace('a hundred','one hundred').replace(' pounds','').replace('nil','zero')
    t=t.replace('-',' ').replace(' and ',' ').replace('aged','age')
    return [w for w in re.sub(r"[^a-z' ]"," ",t).split() if w!='and']
bad=[]
for ln in L:
    segs,_=m.transcribe(load(f"{V}/l{ln['i']:03d}.mp3"),language='en',beam_size=1)
    heard=' '.join(s.text for s in segs)
    a,b=norm(ln['text']),norm(heard)
    r=difflib.SequenceMatcher(None,a,b).ratio()
    if r<0.93: bad.append(ln['i']); print(f"{ln['i']:3d} {r:.2f}\n   SCRIPT: {ln['text']}\n   HEARD:  {heard.strip()}",flush=True)
print('checked',len(L),'flagged',bad)
