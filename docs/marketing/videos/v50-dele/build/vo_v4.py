"""v50 Dele v4: the script, split into paragraphs (with their [picture] notes and [CAM] marks), and the guide voice.
  python3 vo_v4.py          -> .recordings/v50-dele/vo4/{vo.mp3, align.json, text.txt}  (ElevenLabs Axell, a stand-in)
  import vo_v4; vo_v4.paragraphs() -> [(chapter, note, spoken_text, is_cam)]"""
import os, re, json, base64, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(HERE, '../../../../../.recordings/v50-dele/vo4'))
SAY = [('2016/17', 'twenty-sixteen seventeen'), ('Dembélé', 'Dembele'), ('Mbappé', 'Mbappe'), ("d'Or", "dor")]
def spoken(s):
    for a, b in SAY: s = s.replace(a, b)
    return s
def paragraphs():
    s = open(os.path.join(HERE, '../script-v4.md')).read()
    body = s[s.index('## Recording sheet') + 18:s.index('## Facts flagged')]
    out, ch, note = [], 0, ''
    for line in body.splitlines():
        line = line.strip()
        if line.startswith('### '): ch = int(line[4]); continue
        if not line or line.startswith('#'): continue
        m = re.match(r'^\[([^\]]*)\]\s*(.*)$', line)
        if m: note, txt = m.group(1), m.group(2)
        else: txt = line
        out.append((ch, note, spoken(txt.strip()), note.startswith('CAM')))
        if not m: pass
    return out
def text(): return '\n\n'.join(p[2] for p in paragraphs())
if __name__ == '__main__':
    os.makedirs(R, exist_ok=True); t = text(); open(f'{R}/text.txt', 'w').write(t)
    req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/2mltbVQP21Fq8XgIfRQJ/with-timestamps',
        data=json.dumps({'text': t, 'model_id': 'eleven_multilingual_v2',
                         'voice_settings': {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.15, 'speed': 1.1}}).encode(),
        headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY'], 'Content-Type': 'application/json'})
    r = json.load(urllib.request.urlopen(req, timeout=900))
    open(f'{R}/vo.mp3', 'wb').write(base64.b64decode(r['audio_base64']))
    a = r['alignment']; json.dump({'chars': a['characters'], 'start': a['character_start_times_seconds'], 'end': a['character_end_times_seconds']}, open(f'{R}/align.json', 'w'))
    print(len(t), 'chars', round(a['character_end_times_seconds'][-1], 1), 's')
