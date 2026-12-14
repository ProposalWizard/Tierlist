"""v2 guide voice (ElevenLabs, Axell, same voice as v1). One mp3 + alignment JSON per line in .recordings/v42/v2/voice/.
   python3 voice.py            make any missing lines
   python3 voice.py 12 40      remake those line numbers"""
import json, os, sys, base64, urllib.request, urllib.error, concurrent.futures as cf, time
HERE=os.path.dirname(os.path.abspath(__file__))
OUT='/home/user/Tierlist/.recordings/v42/v2/voice'; os.makedirs(OUT,exist_ok=True)
VOICE='2mltbVQP21Fq8XgIfRQJ'
L=json.load(open(os.path.join(HERE,'lines.json')))
def tts(i):
    ln=L[i]; mp=f'{OUT}/l{i:03d}.mp3'
    body={"text":ln['text'],"model_id":"eleven_multilingual_v2",
          "voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.15,"use_speaker_boost":True,"speed":0.9},
          "previous_text":L[i-1]['text'] if i>0 else "", "next_text":L[i+1]['text'] if i+1<len(L) else ""}
    req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(),headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"],"Content-Type":"application/json"})
    for a in range(4):
        try: r=json.loads(urllib.request.urlopen(req,timeout=180).read()); break
        except urllib.error.HTTPError as e:
            msg=e.read()[:300]; print(i,'HTTP',e.code,msg); time.sleep(5*(a+1))
        except Exception as e: print(i,'err',e); time.sleep(5)
    else: return i,False
    open(mp,'wb').write(base64.b64decode(r['audio_base64']))
    json.dump(r['alignment'],open(f'{OUT}/l{i:03d}.json','w'))
    return i,True
want=[int(a) for a in sys.argv[1:]] or [i for i in range(len(L)) if not os.path.exists(f'{OUT}/l{i:03d}.json')]
with cf.ThreadPoolExecutor(4) as ex:
    for i,ok in ex.map(tts,want): print(i,'ok' if ok else 'FAILED',flush=True)
