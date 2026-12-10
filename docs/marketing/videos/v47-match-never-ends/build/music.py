# Music bed via ElevenLabs music API -> music.mp3
import json, os, urllib.request
W = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
prompt = ("Soft, hopeful solo piano, instrumental only, no vocals, no drums. Gentle, wistful and tender, "
          "slow steady tempo around 72 bpm, simple repeating arpeggio with a warm melody on top. "
          "Steady even volume throughout, no silences, no gaps, no sudden drops or builds, continuous from start to end. "
          "Only in the last 10 seconds a gentle warm swell with fuller chords, then a soft resolving final chord.")
body = json.dumps({"prompt": prompt, "music_length_ms": 76000, "model_id": "music_v1"}).encode()
req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", data=body,
    headers={"xi-api-key": os.environ['ELEVENLABS_API_KEY'], "Content-Type": "application/json"})
open(W + 'music.mp3', 'wb').write(urllib.request.urlopen(req, timeout=600).read())
print('ok')
