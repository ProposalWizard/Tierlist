"""The only two sound effects v2 allows: real stadium crowd and applause, on the lines that name them.
  python3 sfx.py   (writes .recordings/v42/v2/sfx/{crowd,applause}.mp3; needs ELEVENLABS_API_KEY, never printed)"""
import json, os, urllib.request
OUT = '/home/user/Tierlist/.recordings/v42/v2/sfx'
KEY = os.environ['ELEVENLABS_API_KEY']
SFX = {
 'crowd': ('a huge football stadium crowd before kick-off, steady excited murmur and cheering, no music, no whistle', 8.0),
 'applause': ('a whole football stadium standing and applauding together, long steady applause, no music, no chanting', 10.0),
}
for name, (txt, d) in SFX.items():
    out = f'{OUT}/{name}.mp3'
    if os.path.exists(out): continue
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=json.dumps({'text': txt, 'duration_seconds': d, 'prompt_influence': 0.5}).encode(),
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    open(out, 'wb').write(urllib.request.urlopen(req, timeout=300).read()); print('wrote', out)
