"""Guide voice for v50 (AI stand-in for Harry's own read). One ElevenLabs take with timings.
Out: .recordings/v50-dele/vo/vo.mp3 + align.json (chars + start/end times) + text.txt"""
import os, re, json, base64, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(HERE, '../../../../../.recordings/v50-dele/vo')); os.makedirs(R, exist_ok=True)
s = open(os.path.join(HERE, '../script.md')).read()
body = s[s.index('### 0:00'):s.index('## Comment cards')]
paras = []
for line in body.splitlines():
    if line.startswith('###') or not line.strip(): continue
    t = re.sub(r'\[[^\]]*\]', '', line); t = re.sub(r'\s+', ' ', t).strip()
    if t: paras.append(t)
text = '\n\n'.join(paras).replace('2016/17', 'twenty-sixteen seventeen').replace('Dembélé', 'Dembele').replace('Mbappé', 'Mbappe')
open(f'{R}/text.txt', 'w').write(text)
VOICE = '2mltbVQP21Fq8XgIfRQJ'  # Axell (the explainer voice) as a stand-in
req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps',
    data=json.dumps({'text': text, 'model_id': 'eleven_multilingual_v2',
                     'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.15, 'speed': 1.08}}).encode(),
    headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY'], 'Content-Type': 'application/json'})
r = json.load(urllib.request.urlopen(req, timeout=600))
open(f'{R}/vo.mp3', 'wb').write(base64.b64decode(r['audio_base64']))
a = r['alignment']; json.dump({'chars': a['characters'], 'start': a['character_start_times_seconds'], 'end': a['character_end_times_seconds']}, open(f'{R}/align.json', 'w'))
print(len(text), 'chars', round(a['character_end_times_seconds'][-1], 1), 's')
