"""Music bed and sound effects from the ElevenLabs API. One instrumental track per chapter, plus the effects.
  python3 music.py music      (writes .recordings/v42/music/<chap>.mp3)
  python3 music.py sfx        (writes .recordings/v42/sfx/<name>.mp3)
Needs ELEVENLABS_API_KEY in the environment (never printed)."""
import json, os, sys, urllib.request, urllib.error, threading
OUT = '/home/user/Tierlist/.recordings/v42'
HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ['ELEVENLABS_API_KEY']
BASE = 'Instrumental only, no vocals. Emotional cinematic score, orchestra and piano, steady even volume all the way through, no sudden loud hits. '
MOOD = {
 'COLD': 'Tense mysterious opening: low string pulse, sparse piano notes, soft timpani, a question hanging. Minor key, 80 bpm.',
 'I': 'Sad and tender: soft solo piano over warm low strings, a poor family on a small island in 1985. Minor key, 70 bpm, gentle and melancholic.',
 'II': 'Hopeful and childlike: light piano with pizzicato strings and a soft celesta, a small boy playing football, warm major key, 92 bpm.',
 'III': 'Lonely and homesick: sparse solo piano with a cello line, a boy alone in a big city, minor key, 66 bpm, a quiet pulse of determination in the second half.',
 'IV': 'Rising ambition: strings and piano building into hopeful orchestral swells, then turning dark and grieving in the final third. 84 bpm.',
 'V': 'Dramatic and driving: low strings ostinato, brooding brass, a villain who keeps winning, then a triumphant lift near the end. 92 bpm.',
 'VI': 'Tender then heroic: emotional piano that grows into big cathartic strings, a long-awaited victory. 76 bpm.',
 'VII': 'Grief: slow restrained piano and muted strings, minor key, 60 bpm, very still, heartbroken but dignified.',
 'VIII': 'Warm and bittersweet: reflective piano and soft orchestra, nostalgic, a quiet swell toward the end, then a gentle unresolved last chord. 72 bpm.',
}
SFX = {
 'whoosh': ('a fast clean cinematic whoosh transition, airy, short', 0.8),
 'swish': ('a very short soft swish, quick air movement', 0.5),
 'impact': ('a deep cinematic impact hit with a short low boom tail', 1.2),
 'stamp': ('a rubber stamp slammed hard onto paper on a wooden desk, single thud', 0.6),
 'vhs': ('a VHS tape rewinding in an old video recorder, mechanical whirr and tape squeal', 1.6),
 'shatter': ('a large pane of glass shattering, bright crash and tinkling shards', 1.6),
 'net': ('a football hitting the back of the net, then a stadium crowd erupting', 2.0),
 'roar': ('a big football stadium crowd roaring and cheering', 2.5),
 'boom': ('a deep soft cinematic sub boom, dark and warm', 2.0),
 'flip': ('paper calendar pages flipping quickly', 0.8),
 'ding': ('a soft positive bell ding', 0.6),
 'beep': ('a fast heart monitor beeping, clean electronic beeps, fast rhythm', 2.0),
 'rip': ('a sheet of paper being torn in half', 0.8),
 'whistle': ('a referee whistle, one sharp long blast', 1.0),
 'boo': ('a football crowd booing loudly', 2.5),
 'shine': ('a magical sparkle shimmer, bright chime', 1.2),
 'crunch': ('a hard football tackle collision, thud and grunt-free body impact', 0.8),
}

SEM = threading.Semaphore(int(os.environ.get("CONC", "3")))
def post(url, body, out):
  with SEM:
    _post(url, body, out)
def _post(url, body, out):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    try:
        data = urllib.request.urlopen(req, timeout=900).read(); open(out, 'wb').write(data); print('wrote', out, len(data))
    except urllib.error.HTTPError as e:
        print('ERR', out, e.code, e.read()[:300])

def music():
    T = json.load(open(os.path.join(HERE, 'timeline.json')))
    starts = [('COLD', 0.0)] + [(e['chap'], e['t0']) for e in T['events'] if e['kind'] == 'chapter']
    th = []
    for k, (ch, t0) in enumerate(starts):
        t1 = starts[k + 1][1] if k + 1 < len(starts) else T['total'] + 1
        secs = min(290, t1 - t0 + 5)
        out = f'{OUT}/music/{ch}.mp3'
        if os.path.exists(out): continue
        body = {'prompt': BASE + MOOD[ch], 'music_length_ms': int(secs * 1000), 'model_id': 'music_v1', 'force_instrumental': True}
        th.append(threading.Thread(target=post, args=('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192', body, out)))
    for t in th: t.start()
    for t in th: t.join()

def sfx():
    th = []
    for name, (txt, d) in SFX.items():
        out = f'{OUT}/sfx/{name}.mp3'
        if os.path.exists(out): continue
        th.append(threading.Thread(target=post, args=('https://api.elevenlabs.io/v1/sound-generation', {'text': txt, 'duration_seconds': d, 'prompt_influence': 0.5}, out)))
    for t in th: t.start()
    for t in th: t.join()

if __name__ == '__main__':
    {'music': music, 'sfx': sfx}[sys.argv[1]]()
