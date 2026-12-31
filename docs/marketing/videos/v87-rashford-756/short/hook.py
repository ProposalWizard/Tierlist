# the hook (Harry, 31 Dec 2026: "we need a better hook then the g nev thing, we need a crazy opinion"): a hot take in his approved voice (clone G, eleven_v4)
import os,requests,base64,json
R='/home/user/Tierlist/.recordings/rash/'
T="[loud, excited, fast] Hot take. Rashford is the best striker United have got, and they nearly let him go for twenty six million."
r=requests.post("https://api.elevenlabs.io/v1/text-to-speech/NCPfSStnNUHip7Uya6Vh/with-timestamps?output_format=mp3_44100_192",headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]},json=dict(text=T,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.95),seed=21),timeout=100);r.raise_for_status();d=r.json()
open(R+'hook.mp3','wb').write(base64.b64decode(d['audio_base64']));a=d['alignment'];st,en,ch=a['character_start_times_seconds'],a['character_end_times_seconds'],''.join(a['characters'])
W=[];i=ch.index(']')+1
for w in ch[i:].split():
    j=ch.index(w,i);W.append([st[j],en[j+len(w)-1],w]);i=j+len(w)
json.dump(W,open(R+'hook.json','w'));print(W[-1][1],[w[2] for w in W])
