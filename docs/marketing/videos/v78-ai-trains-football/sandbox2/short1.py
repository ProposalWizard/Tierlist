"""Short 1, 9:16, cut to a voice: python3 short1.py voice.mp3 out_dir     then  node render.mjs out_dir --scale=1.5  and  python3 short1.py voice.mp3 out_dir --sound
Any reading of the same script drops in: the words are found in the recording and every cut follows its line. The words on screen come from SCRIPT, never from the recording."""
import difflib, json, os, re, subprocess, sys, numpy as np
from pathlib import Path
V, OUT = sys.argv[1:3]; H = Path(__file__).resolve().parent; OUT = Path(OUT)
SCRIPT = ["ChatGPT and Claude each built me a footballer, and neither of them knows what football is.", "This is game one. That's a whole minute, and nobody's touched the ball.", "Then the orange one finds it, walks off with it, and puts it in his own goal.",
          "So I made them go again. And again.", "By game 109, ChatGPT's scoring in the right end.", "By game 20,000 they're robbing the ball off each other.", "So I put them in a match that actually counts."]
TAIL = 1.7


def words():
    """[(line, word, from, to)]"""
    c = OUT / 'words.json'; key = [V, os.path.getmtime(V), SCRIPT]
    if c.exists() and json.load(open(c))[0] == key: return json.load(open(c))[1:]
    from faster_whisper import WhisperModel
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', V, '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); m = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=1)
    got = [(re.sub(r'\W', '', w.word.lower()).replace('chat', 'chatgpt') if w.word.lower().strip().startswith('chat') else re.sub(r'\W', '', w.word.lower()), w.start, w.end) for s in m.transcribe(a, word_timestamps=True, language='en')[0] for w in s.words]
    W = [(i, w) for i, l in enumerate(SCRIPT) for w in l.split()]; n = [re.sub(r'\W', '', w.lower()).replace('chatgpts', 'chatgpt') for _, w in W]; t = [None] * len(W)
    for b in difflib.SequenceMatcher(None, n, [g[0] for g in got], False).get_matching_blocks():
        for k in range(b.size): t[b.a + k] = got[b.b + k][1:]
    for k in range(len(t)):                                 # a word it did not catch sits between its neighbours
        if t[k] is None: p = t[k - 1][1] if k else 0.; q = next((x[0] for x in t[k + 1:] if x), p + .3); g = next((j for j in range(k, len(t)) if t[j]), k + 1) - k; t[k] = (p, p + max(.08, (q - p) / g))
    miss = sum(x is None for x in t); r = [[i, w, round(a, 2), round(b, 2)] for (i, w), (a, b) in zip(W, t)]; json.dump([key, *r], open(c, 'w')); return r


OUT.mkdir(parents=True, exist_ok=True); W = words(); at = lambda line, word: next(w for w in W if w[0] == line and w[1].lower().startswith(word)); start = [max(0, next(w for w in W if w[0] == i)[2] - .12) if i else 0. for i in range(len(SCRIPT))]; end = W[-1][3] + TAIL
if '--sound' in sys.argv:
    subprocess.run([sys.executable, str(H / 'mix.py'), str(OUT), '--no-voice'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(OUT / 'final-no-commentator.mp4'), '-i', V, '-filter_complex', '[1:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit[v][k];[0:a]volume=-8dB[g];[g][k]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=250[d];[d][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.84[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(OUT / 'short1.mp4')], check=True); sys.exit()
from film import Film
R = '/home/user/Tierlist/.recordings/v78-ai-trains-football/real2'; f = Film(R + '/claude', R + '/chatgpt', R + '/meet.json', OUT, size=(720, 1280)); f.room = 1; import pickle
CH = []; cur = []                                           # three or four words at a time
for w in W:
    if cur and (w[0] != cur[0][0] or len(' '.join(x[1] for x in cur)) + len(w[1]) > 17 or cur[-1][1][-1] in '.,'): CH.append(cur); cur = []
    cur.append(w)
CH.append(cur)


def shot(t0, t1, tag, film, a, z, o, label, **q):
    """film frames a..z between t0 and t1 of the voice"""
    q.setdefault('speed', 1); g = f.add(tag, film, a, z, t1 - t0, [], dict(cam='v') | o, **q); g['hud']['short'] = dict(label=label, caps=[dict(a=round(c[0][2] - .05 - t0, 2), b=round((CH[i + 1][0][2] - .05 if i + 1 < len(CH) else c[-1][3] + .1) - t0, 2), w=[[x[1], round(x[2] - t0, 2)] for x in c]) for i, c in enumerate(CH) if c[0][2] - .05 < t1 and (CH[i + 1][0][2] - .05 if i + 1 < len(CH) else c[-1][3]) > t0]); return g


m0, _ = f.find('1v1_g0', 'nobody', lambda e, q: e[1] >= 59 and np.abs(q['frames'][:480, [0, 2]]).max() < 10)
c1, c2 = at(0, 'each')[2] - .05, next(w for w in W if w[1] == 'neither')[2] - .3    # him, then him, then both of them and the ball
def front(film, k, t):                                      # the side his face is on
    a = np.degrees(np.arctan2(*film['frames'][int(t), [4 + 2 * k, 5 + 2 * k]])); return round(float(a) + 180, 1)
for (x, y, v) in [(0, c1, dict(az=front(m0, 1, 15) + 25, el=10, k=[1])), (c1, c2, dict(az=front(m0, 0, 30 * (c1 + c2) / 2) + 25, el=10, k=[0])), (c2, start[1], dict(az=20, el=34, k=[0, 1], drop=.22, min=34))]:
    g = shot(x, y, '1v1_g0', m0, 30 * x, 30 * y, dict(v=v), 'GAME 1'); g['hud']['short']['caps'] = [dict(a=0, b=99, w=[[w, 9e9] for w in "They don't know what football is.".split()])]
shot(start[1], start[2], '1v1_g0', m0, 200, 1790, dict(v=dict(az=90, el=44, k=[], wide=1, min=30, drop=.2)), 'GAME 1', speed=round(1590 / 30 / (start[2] - start[1]), 3), ff=1)['hud']['short']['clock'] = 1
m, e = f.find('1v1_g0', 'keeps it', lambda e, q: 195 < e[2] < 1200); p = e[5]['p']; c = at(2, 'finds')[3]; cut = at(2, 'walks')[2] - .05
assert p == 0; shot(start[2], cut, '1v1_g0', m, e[2] - (c - start[2]) * 30, e[2] + 60, dict(v=dict(az=20, el=16, k=[0], ball=1)), 'GAME 1')
m, e = f.find('1v1_g0', 'own goal'); assert e[5]['by'] == 0; g = at(2, 'goal')[2] + .1; shot(cut, start[3], '1v1_g0', m, e[2] - (g - cut) * 30, e[2] + 1, dict(v=dict(az=52, el=17, k=[0], ball=1)), 'GAME 1', goal=e[2], who=1, own=True, drop=[0])
q = f.jump('1v1_g0', '1v1_g50', start[4] - start[3], via=['1v1_g25'] if '1v1_g25' in f.D else []); T0 = f.seg.pop(); shot_ = T0; T0['o'] = dict(cam='v', v=dict(az=90, el=44, k=[], wide=1, min=30, drop=.2)); t0, t1 = start[3], start[4]
T0['hud']['short'] = dict(label='GAME', count=1, caps=[dict(a=round(c[0][2] - .05 - t0, 2), b=round(CH[i + 1][0][2] - .05 - t0, 2), w=[[x[1], round(x[2] - t0, 2)] for x in c]) for i, c in enumerate(CH[:-1]) if t0 - .2 < c[0][2] < t1]); f.seg.append(T0)
m, e = f.find('1v1_g50', 'goal', lambda e, q: e[5]['since'] > 8 and e[5]['stole'] > 20); assert e[5]['team'] == 1; g = at(4, 'right')[2]; shot(start[4], start[5], '1v1_g50', m, e[2] - (g - start[4]) * 30, e[2] + 1, dict(v=dict(az=48, el=17, k=[1], ball=1)), 'GAME 109', goal=e[2], who=1, own=False, drop=[0])
best = None                                                 # a clean robbery at the last save point: he has it, the other takes it and keeps it
for sw, i, q in f.look('1v1_final', 32)[1]:
    o = q['frames'][:, 8 + 3]
    for t in range(60, len(o) - 60):
        if o[t] >= 0 and o[t - 1] != o[t]:
            b = [x for x in o[t - 45:t - 1] if x >= 0]
            if len(b) > 25 and all(x == 1 - o[t] for x in b) and (o[t:t + 40] == o[t]).mean() > .7 and np.abs(q['frames'][t - 50:t + 45, 8]).max() < 10.5:
                s_ = float(np.hypot(*(q['frames'][t + 40, 8:10] - q['frames'][t, 8:10]))); best = max(best or (0,), (s_, t, i, sw), key=lambda x: x[0]); 
_, t, i, sw = best; q = next(q for a, b, q in f.look('1v1_final', 32)[1] if (a, b) == (sw, i)); r = at(5, 'robbing')[2] + .15; shot(start[5], start[6], '1v1_final', q, t - (r - start[5]) * 30, t + 80, dict(v=dict(az=10, el=17, k=[0, 1], ball=1)), 'GAME 20,000')
M = pickle.load(open(R + '/matches/1v1.film', 'rb'))[0]; b = min(start[6] + 1.1, end - 2)
shot(start[6], b, '1v1_final', M, 0, 60, dict(v=dict(az=6, el=17, k=[0, 1])), '', banner='THIS ONE COUNTS', speed=1e-4); g = shot(b, end, '1v1_final', M, 0, min(95, int((end - b) * 30)), dict(v=dict(az=6, el=17, k=[0, 1], ball=1)), 'FOR A POINT'); g['hud']['short']['caps'] += [dict(a=round(W[-1][3] + .15 - b, 2), b=99, w=[['Full', 0], ['video', 0], ['on', 0], ['the', 0], ['channel', 0]])]
f.music = [['02-working-it-out', 0, round(end, 2), .22]]; f.write(); print('cuts at', [round(x, 2) for x in start], 'end', round(end, 2))
