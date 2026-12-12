"""Harry's raw facecam with retakes -> one clean read of the script (the LAST good take of every sentence).

  python3 cam_takes.py <raw.mp4> <out_clean.mp4> [words.json]

Transcribes the raw take (faster_whisper small.en, word times; or reads words.json), splits the script into sentences,
and walks them from the LAST sentence backwards: each sentence takes the latest window of the recording (before the
next sentence's take) that matches it well. Then it cuts those windows together (picture + sound) into out_clean.mp4,
which render_v4.py --cam reads like a single take. Prints every sentence it could not find."""
import sys, os, re, json, difflib, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import vo_v4

SYN = {'delhi': 'dele', 'alley': 'alli', 'ali': 'alli', 'crook': 'crooks', 'killian': 'kylian', 'ballet': 'dembele',
       'nineteen': '19', 'twentyone': '21', 'twenty': '20', 'thirteen': '13', 'fifteen': '15', 'twelve': '12', 'eighteen': '18',
       'seven': '7', 'eight': '8', 'six': '6', 'forty': '40', 'thirtyseven': '37', 'twentyeight': '28', 'three': '3', 'two': '2', 'one': '1',
       'ten': '10', 'twentyfive': '25', 'sixteen': '16', 'seventeen': '17', 'thirty': '30', 'forty': '40'}
def norm(w):
    w = re.sub(r"[^a-z0-9]", "", w.lower()); return SYN.get(w, w)
NUM = {'2016/17': 'twenty-sixteen seventeen'}

def words_of(raw, cache):
    if cache and os.path.exists(cache): return json.load(open(cache))
    import soundfile as sf
    from faster_whisper import WhisperModel
    wav = raw + '.16k.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-vn', '-ac', '1', '-ar', '16000', wav], check=True)
    a, _ = sf.read(wav, dtype='float32'); m = WhisperModel('small.en', device='cpu', compute_type='int8')
    segs, _ = m.transcribe(a, word_timestamps=True); ws = [(w.word, w.start, w.end) for s in segs for w in s.words]
    os.remove(wav)
    if cache: json.dump(ws, open(cache, 'w'))
    return ws

def collapse(t):
    """Script words -> the way whisper writes numbers: 'twenty sixteen seventeen' -> '201617' (it writes "2016-17"), 'thirty seven' -> '37'."""
    o = []; i = 0
    while i < len(t):
        if t[i:i + 3] == ['20', '16', '17']: o.append('201617'); i += 3; continue
        if t[i] in ('20', '30', '40', '50') and i + 1 < len(t) and t[i + 1] in list('123456789'): o.append(str(int(t[i]) + int(t[i + 1]))); i += 2; continue
        o.append(t[i]); i += 1
    return o

def sentences():
    out = []
    for p in vo_v4.paragraphs():
        for s in re.split(r'(?<=[.?!])\s+', p[2]):
            toks = collapse([norm(w) for w in s.replace('-', ' ').split() if norm(w)])
            if toks: out.append((s, toks))
    return out

def starts_next(B, i, nxt):
    """True when the raw words from i on are the next sentence starting (two words, so 'same amount' is not 'Same as him')."""
    if not nxt or i >= len(B) or B[i] != nxt[0]: return False
    return len(nxt) < 2 or (i + 1 < len(B) and B[i + 1] == nxt[1])

def pick(ws):
    B = [norm(w[0]) for w in ws]; S = sentences()
    for i in range(len(B) - 1):                       # whisper writes "2016-17" as '2016' + '-17'
        if B[i] == '2016' and B[i + 1] == '17': B[i], B[i + 1] = '201617', '~'; picks = [None] * len(S); prev_end = 0
    for k, (text, A) in enumerate(S):
        n = len(A); best = []
        lo, hi = (prev_end, min(len(B), prev_end + 80)) if (n <= 4 and k > 0) else ((0, min(len(B), 200)) if k == 0 else (0, len(B)))
        for i in range(lo, hi):
            if B[i] not in A[:4]: continue
            win = B[i:i + n + 6]
            sm = difflib.SequenceMatcher(None, A, win, autojunk=False); bl = [b for b in sm.get_matching_blocks() if b.size]
            hit = sum(b.size for b in bl) / n
            if hit >= (0.75 if n <= 5 else 0.45) and bl: best.append((hit, i, i + bl[-1].b + bl[-1].size - 1))
        if not best: print(f'!! not found (guide voice fills it): "{text[:70]}"'); continue
        top = max(h for h, _, _ in best); good = [b for b in best if b[0] >= top - 0.08]
        hit, i0, i1 = max(good, key=lambda b: b[1])          # the LAST good take
        STOP = {'best', 'take', 'okay', 'let', 'try', 'again', 'wait', 'no', 'now'}
        j = i1                                          # keep his own wording to the end of the phrase (paraphrased tails)
        while j + 1 < len(ws) and ws[j + 1][1] - ws[j][2] < 0.3 and ws[j + 1][2] - ws[i1][2] < 3.0 and B[j + 1] not in STOP and not starts_next(B, j + 1, S[k + 1][1] if k + 1 < len(S) else None): j += 1
        picks[k] = (ws[i0][1], ws[j][2], round(hit, 2), text, i0, j); prev_end = j + 1
    return picks

def guide_spans():
    """Each script sentence's time span in the guide voice (vo4/vo.mp3)."""
    D = os.path.abspath(os.path.join(HERE, '../../../../../.recordings/v50-dele/vo4')); al = json.load(open(f'{D}/align.json'))
    T = vo_v4.text(); out = []; pos = 0
    for text, _ in sentences():
        i = T.find(text, pos); j = i + len(text) - 1; pos = j
        out.append((al['start'][i], al['end'][j]))
    return f'{D}/vo.mp3', out

PRE, POST, FADE = 0.12, 0.20, 0.015
MAXP, KEEP = 0.4, 0.13
def bounds(ws, i0, j, prev_b):
    """Clip edges from the word times: ~0.12 s before the first word and ~0.20 s after the last, never into a neighbouring
    raw word (a retake or chatter), and never re-using words the previous clip already played."""
    a = ws[i0][1] - PRE
    if i0 > 0: a = max(a, min(ws[i0 - 1][2] + 0.02, ws[i0][1] - 0.04))
    b = ws[j][2] + POST
    if j + 1 < len(ws): b = min(b, max(ws[j + 1][1] - 0.03, ws[j][2] + 0.05))
    if a < prev_b:                                    # overlaps the clip before: start at the first word it has not played
        m = i0
        while m <= j and ws[m][1] < prev_b - 0.05: m += 1
        if m > j: return None
        a = max(prev_b, ws[m][1] - 0.04)
    return (max(0.0, a), b) if b - a >= 0.3 else None

def room_tone(raw, ws, out):
    """1.2 s of his room from the quietest long gap between words in the raw take."""
    g, t0 = max((ws[k + 1][1] - ws[k][2], ws[k][2]) for k in range(len(ws) - 1)); a = t0 + max(0.3, (g - 1.2) / 2)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', '1.2', '-i', raw, '-vn', '-ac', '1', '-ar', '48000',
                    '-af', 'afade=t=in:d=0.05,afade=t=out:st=1.15:d=0.05', out], check=True)

def cut(raw, picks, out, ws):
    """Each sentence -> its own small clip (Harry's take, or the guide voice on black when he did not record it and it has
    3+ words), then joined. One small ffmpeg at a time (memory). 15 ms fades at every cut (no clicks)."""
    gv, gs = guide_spans(); out = os.path.abspath(out); tmp = out + '.pieces'; os.makedirs(tmp, exist_ok=True); lst = []; nh = ng = 0; prev_b = -1
    for k, p in enumerate(picks):
        f = f'{tmp}/{k:03d}.mp4'
        if p:
            bb = bounds(ws, p[4], p[5], prev_b)
            if not bb: continue
            a, b = bb
            cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', raw, '-t', f'{b - a:.3f}', '-vf', 'fps=30,scale=1280:720,setsar=1',
                   '-af', f'aresample=48000,afade=t=in:d={FADE},afade=t=out:st={b - a - FADE:.3f}:d={FADE}', '-ac', '1']; nh += 1; prev_b = b
        else:
            if len(sentences()[k][1]) < 3 or sentences()[k][0] == 'Same as him.': continue   # he said it his own way
            a, b = gs[k][0] - 0.05, gs[k][1] + 0.25
            cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=black:s=1280x720:r=30:d={b - a:.3f}', '-ss', f'{max(0, a):.3f}', '-i', gv,
                   '-t', f'{b - a:.3f}', '-map', '0:v', '-map', '1:a', '-af', f'aresample=48000,afade=t=in:d={FADE},afade=t=out:st={b - a - FADE:.3f}:d={FADE}', '-ac', '1']; ng += 1
        subprocess.run(cmd + ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', f], check=True); lst.append(f)
    open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{f}'\n" for f in lst))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                    '-c:a', 'aac', '-b:a', '192k', '-r', '30', out], check=True)
    room_tone(raw, ws, out + '.roomtone.wav')
    import shutil; shutil.rmtree(tmp); print(f'{len(lst)} clips joined: {nh} Harry, {ng} guide voice')

# ================================================================== Harry's own take list (11 Dec 2026), no matcher, no guide voice
# "if I changed the script just use how I changed it... if I said best take use it". Word indices into the raw take's words
# (full_words.json); ('gap', s) = a line he never recorded: picture and music only, no voice.
TAKES = [
    (93, 111),                       # 0:49.74 Flick, turn, volley, top corner ... how good really was Dele Alli?
    (128, 151, 81.62),               # 1:21.6 For me ... anyone in world football today. (whisper puts "For" at 77.44; it is at 81.7)
    (152, 180),                      # 1:37.46 And I would go as far as to say ... in the Premier League ever.
    (215, 237),                      # 2:09.50 Today, Dele Alli's 2016-17 prime ... what happened next.
    ('gap', 2.8),                    # the Premier League post line: not recorded. 1.5 -> 2.8 (Harry v7: the PL post + music swell need room)
    (242, 261),                      # 2:25.56 Garth Crooks
    (315, 355, 182.85),              # 3:02.28 (starts after the stray "Again," at 182.35-182.6) He scored two headers ... won the Champions League twice running.
    (396, 414),                      # 3:29.34 But a few great goals ... So how good were his numbers really?
    ('gap', 3.5),                    # 2016/17, 37 games, 18 goals, 7 assists, midfielder: not recorded
    (423, 432),                      # 3:43.52 Young Player of the Year
    (433, 439),                      # 3:46.44 eight in six
    (440, 475),                      # 3:50.82 Before he turned 21 ... equals the same amount as Dele Alli.
    (603, 689),                      # 5:08.24 But the numbers miss the bit that people actually talk about ... with the ball.
    (774, 786),                      # 6:00.34 You just don't see young players play with that kind of freedom anymore.
    (831, 872),                      # 6:27.36 Opta ... called Kylian Mbappe.
    ('gap', 0.5),                    # v8 note: voice starts on the reveal. 3.0 -> 0.5. "Which brings us to the comparison": not recorded; the silhouette fills in to the real Bellingham
    (988, 1012),                     # 7:33.82 The comments under every Dele video like to compare them ... match up?
    (1015, 1035),                    # 7:45.14 Bellingham 19 in 28 / Dele 18 in 37
    (1036, 1058),                    # 7:55.58 scored more often ... top five football.
    (1059, 1071),                    # 8:05.76 So, saying Dele over Bellingham at that age, honestly, it's not a stretch.
    # ('gap', 7.0) the Everton -> Ballon d'Or montage: CUT (Harry, v7 Frame.io 2:27-2:34 "just cut this section")
    (1086, 1089),                    # 8:21.28 So, what went wrong?
    (1090, 1118),                    # 8:24.24 the four questions
    (1121, 1138),                    # 8:40.50 free agent
    (1190, 1224),                    # 9:06.00 the second "So, better than Bellingham at that age? Maybe. ..."
    (1241, 1258),                    # 9:21.52 the second subscribe take (new end line)
]

_AUD = {}
def gap_cut(raw, e0, s1, ta, tb):
    """Where speech really stops and starts again inside a pause (10 ms loudness frames). Breaths sit under the
    threshold, so they fall in the cut (Harry 11 Dec: "breathe in noise every other second", "volley cut off").
    Returns (keep-until, resume-from) or None when no clear silence is found."""
    import numpy as np
    if raw not in _AUD:
        pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', raw, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
        _AUD[raw] = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    x = _AUD[raw]; R = 160
    def rms(t0, t1):
        a, b = int(t0 * 16000) // R * R, int(t1 * 16000) // R * R
        seg = x[a:b]; n = len(seg) // R
        return np.sqrt((seg[:n * R].reshape(n, R) ** 2).mean(1)) if n else np.zeros(0)
    thr = 0.15 * np.percentile(rms(ta, tb), 90)
    w0, w1 = e0 - 0.25, s1 + 0.25; r = rms(w0, w1); v = r > thr
    if not v.any(): return None
    # speech end: last voiced frame of the first voiced block; speech start: first voiced frame of the last block
    i = int(np.argmax(v)); 
    while i + 1 < len(v) and (v[i + 1] or v[i + 2:i + 13].any() and i < (e0 - w0) * 100 + 5): i += 1
    k = len(v) - 1 - int(np.argmax(v[::-1]))
    while k - 1 > i and (v[k - 1] or v[max(i, k - 12):k - 1].any() and k > (s1 - w0) * 100 - 5): k -= 1
    end, start = w0 + (i + 1) * 0.01, w0 + k * 0.01
    if start - end < 0.3: return None
    return end + 0.10, start - 0.05

def tight(raw, a, b, pre=0.10, post=0.24):   # v8 0:30 'next' was clipped at 0.14
    """Move a take's edges to where his voice really starts and stops (10 ms loudness), keeping pre/post seconds."""
    import numpy as np
    gap_cut(raw, a, a + 0.5, a, b)                    # loads the sound into _AUD
    x = _AUD[raw]; R = 160
    seg = x[int(a * 16000) // R * R:int(b * 16000) // R * R]; n = len(seg) // R
    if n < 20: return a, b
    r = np.sqrt((seg[:n * R].reshape(n, R) ** 2).mean(1)); v = r > 0.15 * np.percentile(r, 90)
    if not v.any(): return a, b
    i = int(np.argmax(v)); k = n - 1 - int(np.argmax(v[::-1]))
    return max(a, a + i * 0.01 - pre), min(b, a + (k + 1) * 0.01 + post)

def cut_list(raw, ws, out, takes=TAKES):
    out = os.path.abspath(out); tmp = out + '.pieces'; os.makedirs(tmp, exist_ok=True); lst = []; log = []; prev_b = -1
    for k, tk in enumerate(takes):
        f = f'{tmp}/{k:03d}.mp4'
        if tk[0] == 'gap':
            d = tk[1]; log.append(('gap', d))
            cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=black:s=1280x720:r=30:d={d}', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=mono',
                   '-t', f'{d}', '-map', '0:v', '-map', '1:a']
        else:
            i0, j = tk[0], tk[1]; a, b = bounds(ws, i0, j, prev_b)
            if len(tk) > 2: a = tk[2]
            a, b = tight(raw, a, b)                     # Harry v7: "takes too long for the audio to come in" -> edges from the real sound
            prev_b = b; log.append((round(a, 2), round(b, 2), ' '.join(w[0].strip() for w in ws[i0:j + 1])))
            # Harry 11 Dec: "too long between talking" -> any pause over MAXP inside a take is cut down to ~2*KEEP
            segs = []; s0 = a
            for m in range(i0, j):
                if ws[m + 1][1] - ws[m][2] > MAXP and ws[m][2] > s0:
                    g = gap_cut(raw, ws[m][2], ws[m + 1][1], a, b)       # cut points from the real sound, not whisper's guess
                    if g: segs.append((s0, g[0])); s0 = g[1]
            segs.append((s0, b))
            parts = []
            for q, (sa, sb) in enumerate(segs):
                g = f'{tmp}/{k:03d}_{q:02d}.mp4'
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{sa:.3f}', '-i', raw, '-t', f'{sb - sa:.3f}', '-vf', 'fps=30,scale=1280:720,setsar=1',
                                '-af', f"aresample=48000,afade=t=in:d={FADE},afade=t=out:st={sb - sa - FADE:.3f}:d={FADE}", '-ac', '1',
                                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', g], check=True)
                parts.append(g)
            open(f'{tmp}/sub.txt', 'w').write(''.join(f"file '{g}'\n" for g in parts))
            cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/sub.txt']
        subprocess.run(cmd + ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', f], check=True); lst.append(f)
    # where each take starts in the joined track (the render keeps his face on ONE take: Harry v7 "shouldn't show the facecam cut")
    js, acc = [], 0.0
    for f in lst:
        js.append(round(acc, 3)); acc += float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
    json.dump(js, open(out + '.joins.json', 'w'))
    open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{f}'\n" for f in lst))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                    '-c:a', 'aac', '-b:a', '192k', '-r', '30', out], check=True)
    room_tone(raw, ws, out + '.roomtone.wav'); json.dump(log, open(out + '.takes.json', 'w'), indent=1)
    import shutil; shutil.rmtree(tmp); print(f'{len(lst)} pieces joined from the take list')

if __name__ == '__main__':
    if '--list' in sys.argv:                          # Harry's take list (the default since 11 Dec 2026)
        a = [x for x in sys.argv[1:] if x != '--list']; raw, out = a[0], a[1]; cache = a[2] if len(a) > 2 else raw + '.words.json'
        cut_list(raw, words_of(raw, cache), out); sys.exit()
    raw, out = sys.argv[1], sys.argv[2]; cache = sys.argv[3] if len(sys.argv) > 3 else raw + '.words.json'
    ws = words_of(raw, cache); picks = pick(ws)
    found = [p for p in picks if p]; print(f'{len(found)}/{len(picks)} sentences found')
    for p in picks:
        if p: print(f'  {p[0]:7.1f}-{p[1]:6.1f}  {p[2]:.2f}  {p[3][:70]}')
    json.dump(picks, open(out + '.takes.json', 'w'), indent=1)
    cut(raw, picks, out, ws)
