# Harry's approved voice (clone G, eleven_v4, RUL-KIB-023) with more emotion: he asked for it, 31 Dec 2026
import requests,os,base64,sys,json
def take(text,out,seed=21,st=.5,sim=.95):
    r=requests.post("https://api.elevenlabs.io/v1/text-to-speech/NCPfSStnNUHip7Uya6Vh/with-timestamps?output_format=mp3_44100_192",headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"]},json=dict(text=text,model_id="eleven_v4",voice_settings=dict(stability=st,similarity_boost=sim),seed=seed),timeout=110)
    if r.status_code!=200: print(r.status_code,r.text[:300]);return
    d=r.json();open(out,'wb').write(base64.b64decode(d['audio_base64']));json.dump(d['alignment'],open(out[:-4]+'.json','w'));print(out,d['alignment']['character_end_times_seconds'][-1])
if __name__=='__main__':
    os.makedirs('/tmp/vt',exist_ok=True)
    S="[curious, quick] When will Arsenal get relegated from the Premier League?\n[amused] Arteta's still telling them to trust the process.\n[gasps, shouting] Ohh! So close!\n[frustrated, shouting] No! That was IN!\n[shouting, ecstatic] Twenty-one oh seven! Arsenal are going DOWN!\n[laughing] Who's going down next?"
    from concurrent.futures import ThreadPoolExecutor as P
    with P(4) as p: list(p.map(lambda a:take(*a),[(S,'/tmp/vt/a.mp3',21,.5),(S,'/tmp/vt/b.mp3',22,.3),(S,'/tmp/vt/c.mp3',23,.0),("[flat, understated, quick] "+__import__('re').sub(r'\[.*?\] ','',S),'/tmp/vt/flat.mp3',21,.5)]))
