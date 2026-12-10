# python3 music.py <out.mp3> <seconds>  -> a soft melancholic piano/pizzicato bed from the ElevenLabs music API
import json,os,sys,urllib.request
out,sec=sys.argv[1],float(sys.argv[2])
prompt=("Instrumental only, no vocals. Soft, slightly melancholic storybook underscore: gentle felt piano melody over light "
 "plucked pizzicato strings, warm and a little sad but curious, like a small-town fable. 92 BPM, D minor. Steady, even "
 "volume the whole way through, no build-ups, no drops, no gaps or silences, no big ending; calm background bed for a narrator.")
body=json.dumps({"prompt":prompt,"music_length_ms":int(sec*1000),"model_id":"music_v1"}).encode()
rq=urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",data=body,
  headers={"xi-api-key":os.environ["ELEVENLABS_API_KEY"],"Content-Type":"application/json"})
r=urllib.request.urlopen(rq,timeout=900)
open(out,"wb").write(r.read()); print("music ok",out)
