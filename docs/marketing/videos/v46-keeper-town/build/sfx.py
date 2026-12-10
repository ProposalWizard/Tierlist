# python3 sfx.py <outdir>: a few soft effects from the ElevenLabs sound-generation API
import json,os,sys,urllib.request
out=sys.argv[1]
FX={"thud":("A heavy stone glove catching a football: one deep, soft, muffled stone thud, short, no echo",1.0),
    "kick":("A single soft football kick, a leather ball struck by a boot, close, short",0.6),
    "hush":("A small town crowd outdoors goes quiet: murmuring that fades into a soft shhh hush and silence",2.5),
    "crowd":("Gentle outdoor town square ambience, distant murmuring crowd, light breeze, calm",6.0),
    "whoosh":("A soft quick whoosh of a big stone statue diving, low air movement",0.8)}
for k,(p,d) in FX.items():
    body=json.dumps({"text":p,"duration_seconds":d,"prompt_influence":0.5}).encode()
    rq=urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation",data=body,
      headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"],"Content-Type":"application/json"})
    open(f"{out}/{k}.mp3","wb").write(urllib.request.urlopen(rq,timeout=300).read()); print(k)
