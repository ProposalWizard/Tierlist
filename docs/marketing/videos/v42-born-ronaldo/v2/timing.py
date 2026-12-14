"""Lay the v2 voice out in time and write timeline.json (every line and word with its time) + .recordings/v42/v2/voice.wav.
The picture is timed ONLY from timeline.json, so a new voice = re-run this, then shots.py, build.py, mix.py.

   python3 timing.py                     guide voice (ElevenLabs, one file per line in .recordings/v42/v2/voice/)
   python3 timing.py --harry harry.wav   Harry's recording (one file, any pace). faster_whisper finds every line;
                                         each line becomes one chunk of his audio, laid out exactly like the guide.
                                         A TO CAMERA line he did not say in that file keeps the guide voice
                                         (his camera clip replaces that slot in the edit).
Layout: 1.0 s silent chapter card before each chapter, GAP air after a line, a line's written pause (the two 1 s holds)."""
import json, os, re, sys, subprocess, difflib, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); R = '/home/user/Tierlist/.recordings/v42/v2'
L = json.load(open(os.path.join(HERE, 'lines.json')))
SR = 48000
GAP = 0.24     # air after every line
CARD = 1.0     # plain chapter card, silent
LEAD = 0.25    # silence before the first word


def load(p, sr=SR):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True).stdout
    return np.frombuffer(b, np.float32).copy()


def words_from_alignment(al):
    ch, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    out = []; cur = ''; s0 = e0 = None
    for c, s, e in zip(ch, st, en):
        if c.isspace():
            if cur: out.append([cur, s0, e0]); cur = ''
            continue
        if not cur: s0 = s
        cur += c; e0 = e
    if cur: out.append([cur, s0, e0])
    return out


def guide_chunk(i):
    a = load(f'{R}/voice/l{i:03d}.mp3')
    ws = words_from_alignment(json.load(open(f'{R}/voice/l{i:03d}.json')))
    lead = max(0, ws[0][1] - 0.05); a = a[int(lead * SR):]
    a = a[:int((ws[-1][2] - lead + 0.12) * SR)]
    return a, [[w, s - lead, e - lead] for w, s, e in ws], 'guide'


chunks = {}
if '--harry' in sys.argv:
    from faster_whisper import WhisperModel
    path = sys.argv[sys.argv.index('--harry') + 1]; rec = load(path)
    m = WhisperModel('small.en', device='cpu', compute_type='int8')
    segs, _ = m.transcribe(load(path, 16000), language='en', word_timestamps=True)
    heard = [(re.sub(r"[^a-z0-9]", "", w.word.lower()), w.start, w.end) for s in segs for w in s.words]
    script = [(li, n, re.sub(r"[^a-z0-9]", "", w.lower())) for li, ln in enumerate(L) for n, w in enumerate(ln['text'].split())]
    sm = difflib.SequenceMatcher(None, [w for *_, w in script], [h[0] for h in heard], autojunk=False)
    pos = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): pos[a + k] = b + k
    found = {}
    for li, ln in enumerate(L):
        idx = [j for j in range(len(script)) if script[j][0] == li]
        hit = [j for j in idx if j in pos]
        if len(hit) >= max(1, len(idx) // 2): found[li] = hit
    for li, ln in enumerate(L):
        if li not in found:
            if ln['cam']: chunks[li] = guide_chunk(li); print(f'line {li} (to camera) not in the recording: guide voice kept'); continue
            raise SystemExit(f'line {li} not found in the recording: {ln["text"]}')
        hit = found[li]; t0 = heard[pos[hit[0]]][1] - 0.05; t1 = heard[pos[hit[-1]]][2] + 0.12
        a = rec[int(t0 * SR):int(t1 * SR)]
        ws = [[ln['text'].split()[script[j][1]], heard[pos[j]][1] - t0, heard[pos[j]][2] - t0] for j in hit]
        chunks[li] = (a, ws, 'harry')
else:
    for ln in L: chunks[ln['i']] = guide_chunk(ln['i'])

tl = {'lines': [], 'events': []}
t = LEAD; parts = []
for ln in L:
    i = ln['i']
    if i > 0 and ln['chap'] != L[i - 1]['chap']:
        tl['events'].append({'kind': 'chapter', 'chap': ln['chap'], 't0': round(t, 3), 't1': round(t + CARD, 3)}); t += CARD
    a, ws, src = chunks[i]
    parts.append((t, a))
    words = [{'w': w, 't0': round(t + s, 3), 't1': round(t + e, 3)} for w, s, e in ws]
    tl['lines'].append({**ln, 'start': round(t, 3), 'end': round(t + len(a) / SR, 3), 'words': words, 'src': src})
    if ln['cam']: tl['events'].append({'kind': 'facecam', 'line': i, 't0': round(t, 3), 't1': round(t + len(a) / SR, 3)})
    t += len(a) / SR + GAP + ln['pause']
total = t + 1.6
v = np.zeros(int(total * SR), np.float32)
for t0, a in parts: k = int(t0 * SR); v[k:k + len(a)] += a
tl['total'] = round(total, 3)
with wave.open(f'{R}/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(v, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump(tl, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=0, ensure_ascii=False)
m_, s_ = divmod(total, 60); print(f'runtime {int(m_)}:{s_:04.1f}  lines {len(tl["lines"])}  events {len(tl["events"])}')
for ln in tl['lines']:
    if ln['i'] == 0 or ln['chap'] != L[ln['i'] - 1]['chap']: print(f"  {ln['chap']:5s} starts {int(ln['start']//60)}:{ln['start']%60:04.1f}  (script {ln['t0']//60}:{ln['t0']%60:02d})")
