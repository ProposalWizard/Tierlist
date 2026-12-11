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
       'ten': '10', 'twentyfive': '25'}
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

def sentences():
    out = []
    for p in vo_v4.paragraphs():
        for s in re.split(r'(?<=[.?!])\s+', p[2]):
            toks = [norm(w) for w in s.replace('-', ' ').split() if norm(w)]
            if toks: out.append((s, toks))
    return out

def pick(ws):
    B = [norm(w[0]) for w in ws]; S = sentences(); picks = [None] * len(S); prev_end = 0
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
        while j + 1 < len(ws) and ws[j + 1][1] - ws[j][2] < 0.3 and ws[j + 1][2] - ws[i1][2] < 3.0 and B[j + 1] not in STOP and not (k + 1 < len(S) and B[j + 1] == S[k + 1][1][0]): j += 1
        picks[k] = (ws[i0][1], ws[j][2], round(hit, 2), text); prev_end = j + 1
    return picks

def guide_spans():
    """Each script sentence's time span in the guide voice (vo4/vo.mp3)."""
    D = os.path.abspath(os.path.join(HERE, '../../../../../.recordings/v50-dele/vo4')); al = json.load(open(f'{D}/align.json'))
    T = vo_v4.text(); out = []; pos = 0
    for text, _ in sentences():
        i = T.find(text, pos); j = i + len(text) - 1; pos = j
        out.append((al['start'][i], al['end'][j]))
    return f'{D}/vo.mp3', out

def cut(raw, picks, out):
    """Each sentence -> its own small clip (Harry's take, or the guide voice on black when he did not record it and it has
    5+ words; shorter missing lines are dropped), then joined. One small ffmpeg at a time (memory)."""
    prev_a = -1; gv, gs = guide_spans(); out = os.path.abspath(out); tmp = out + '.pieces'; os.makedirs(tmp, exist_ok=True); lst = []; nh = ng = 0; prev_b = -1
    for k, p in enumerate(picks):
        f = f'{tmp}/{k:03d}.mp4'
        if p:
            a, b = max(0.0, p[0] - 0.1), p[1] + 0.25
            if prev_a <= a < prev_b: a = prev_b                  # never repeat words already used
            if b - a < 0.3: continue
            cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', raw, '-t', f'{b - a:.3f}', '-vf', 'fps=30,scale=1280:720,setsar=1',
                   '-af', f'aresample=48000,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.05:.3f}:d=0.05', '-ac', '1']; nh += 1; prev_a, prev_b = a, b
        else:
            if len(sentences()[k][1]) < 3 or sentences()[k][0] == 'Same as him.': continue   # he said it his own way
            a, b = gs[k][0] - 0.05, gs[k][1] + 0.25
            cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=black:s=1280x720:r=30:d={b - a:.3f}', '-ss', f'{max(0, a):.3f}', '-i', gv,
                   '-t', f'{b - a:.3f}', '-map', '0:v', '-map', '1:a', '-af', f'aresample=48000,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.05:.3f}:d=0.05', '-ac', '1']; ng += 1
        subprocess.run(cmd + ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', f], check=True); lst.append(f)
    open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{f}'\n" for f in lst))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
                    '-c:a', 'aac', '-b:a', '192k', '-r', '30', out], check=True)
    import shutil; shutil.rmtree(tmp); print(f'{len(lst)} clips joined: {nh} Harry, {ng} guide voice')

if __name__ == '__main__':
    raw, out = sys.argv[1], sys.argv[2]; cache = sys.argv[3] if len(sys.argv) > 3 else raw + '.words.json'
    ws = words_of(raw, cache); picks = pick(ws)
    found = [p for p in picks if p]; print(f'{len(found)}/{len(picks)} sentences found')
    for p in picks:
        if p: print(f'  {p[0]:7.1f}-{p[1]:6.1f}  {p[2]:.2f}  {p[3][:70]}')
    json.dump(picks, open(out + '.takes.json', 'w'), indent=1)
    cut(raw, picks, out)
