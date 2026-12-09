"""Lay the voice out in time and write timeline.json (every line and every word with its time).
The picture is timed ONLY from timeline.json, so a new voice just means re-running this, then build.py.

   python3 timing.py                      guide voice: one ElevenLabs file per line (.recordings/v42/voice/)
   python3 timing.py --harry harry.wav    Harry's recording: one file, any pace. faster_whisper finds each
                                          word; each script line starts at its first word. Pauses stay his own.
Also writes .recordings/v42/voice.wav (48 kHz mono), the voice track the mix uses."""
import json, os, re, sys, subprocess, numpy as np, difflib
HERE=os.path.dirname(os.path.abspath(__file__)); R='/home/user/Tierlist/.recordings/v42'
L=json.load(open(os.path.join(HERE,'lines.json')))
SR=48000
GAP=0.32          # air after every line (guide voice only)
CARD=1.9          # silent chapter card before each chapter
FACECAM=3.0       # silent slot for Harry's on-camera moment, after FACECAM lines
def load(p,sr=SR):
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout
    return np.frombuffer(b,np.float32).copy()
def words_from_alignment(al):
    ch,st,en=al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']
    out=[];cur='';s0=None;e0=None
    for c,s,e in zip(ch,st,en):
        if c.isspace():
            if cur: out.append([cur,s0,e0]); cur=''
            continue
        if not cur: s0=s
        cur+=c; e0=e
    if cur: out.append([cur,s0,e0])
    return out
tl={'lines':[],'events':[]}
if '--harry' not in sys.argv:
    t=0.6; chunks=[]
    for ln in L:
        if ln['i']>0 and ln['chap']!=L[ln['i']-1]['chap']:
            tl['events'].append({'kind':'chapter','chap':ln['chap'],'t0':t,'t1':t+CARD}); t+=CARD
        a=load(f"{R}/voice/l{ln['i']:03d}.mp3")
        # trim leading/trailing near-silence the TTS leaves
        al=json.load(open(f"{R}/voice/l{ln['i']:03d}.json")); ws=words_from_alignment(al)
        lead=max(0,ws[0][1]-0.05); a=a[int(lead*SR):]
        end=ws[-1][2]-lead+0.12; a=a[:int(end*SR)]
        chunks.append((t,a))
        words=[{'w':w,'t0':round(t+s-lead,3),'t1':round(t+e-lead,3)} for w,s,e in ws]
        tl['lines'].append({**ln,'start':round(t,3),'end':round(t+len(a)/SR,3),'words':words})
        t+=len(a)/SR+GAP+ln['pause']
        if 'FACECAM' in ln['tags']:
            tl['events'].append({'kind':'facecam','line':ln['i'],'t0':t,'t1':t+FACECAM}); t+=FACECAM
    total=t+2.5
    v=np.zeros(int(total*SR),np.float32)
    for t0,a in chunks: i=int(t0*SR); v[i:i+len(a)]+=a
else:
    # Harry's own recording: find each script word in what whisper heard
    from faster_whisper import WhisperModel
    path=sys.argv[sys.argv.index('--harry')+1]; v=load(path); total=len(v)/SR
    m=WhisperModel('small.en',device='cpu',compute_type='int8')
    segs,_=m.transcribe(load(path,16000),language='en',word_timestamps=True)
    heard=[(re.sub(r"[^a-z0-9]","",w.word.lower()),w.start,w.end) for s in segs for w in s.words]
    script=[(li,re.sub(r"[^a-z0-9]","",w.lower())) for li,ln in enumerate(L) for w in ln['text'].split()]
    sm=difflib.SequenceMatcher(None,[w for _,w in script],[h[0] for h in heard],autojunk=False)
    pos={}
    for a,b,n in sm.get_matching_blocks():
        for k in range(n): pos[a+k]=b+k
    k=0
    for li,ln in enumerate(L):
        idx=[j for j in range(len(script)) if script[j][0]==li]
        hit=[pos[j] for j in idx if j in pos]
        if not hit: raise SystemExit(f'line {li} not found in the recording: {ln["text"]}')
        words=[{'w':ln['text'].split()[n],'t0':heard[pos[j]][1],'t1':heard[pos[j]][2]} for n,j in enumerate(idx) if j in pos]
        tl['lines'].append({**ln,'start':heard[min(hit)][1],'end':heard[max(hit)][2],'words':words})
    # chapter cards and facecam slots sit in the gaps Harry leaves (the build holds the picture there)
    for ln in tl['lines']:
        if ln['i']>0 and ln['chap']!=L[ln['i']-1]['chap']:
            tl['events'].append({'kind':'chapter','chap':ln['chap'],'t0':max(0,ln['start']-CARD),'t1':ln['start']})
        if 'FACECAM' in ln['tags']:
            tl['events'].append({'kind':'facecam','line':ln['i'],'t0':ln['end']+0.2,'t1':ln['end']+0.2+FACECAM})
tl['total']=round(total,3)
import wave
with wave.open(f'{R}/voice.wav','wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes((np.clip(v,-1,1)*32767).astype(np.int16).tobytes())
json.dump(tl,open(os.path.join(HERE,'timeline.json'),'w'),indent=0,ensure_ascii=False)
m,s=divmod(total,60); print(f'runtime {int(m)}:{s:04.1f}  lines {len(tl["lines"])}  events {len(tl["events"])}')
for ch in sorted({l['chap'] for l in tl['lines']},key=lambda c:[l['chap'] for l in tl['lines']].index(c)):
    ls=[l for l in tl['lines'] if l['chap']==ch]; print(f"  {ch:5s} {ls[0]['start']:7.1f} - {ls[-1]['end']:7.1f}")
