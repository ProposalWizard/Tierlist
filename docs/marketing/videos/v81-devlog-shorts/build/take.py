"""v81: Harry's recording in, one file per line out, then the short is made again with his voice.

    python3 build/take.py s1 /path/to/his-recording.m4a --make
    python3 build/take.py all /path/to/one-recording-of-all-three.m4a --make

Any sound or video file. One file per short, or all three shorts in one file (then say all).
He can fluff a line and say it again: the last good read wins. Lines he did not read stay on the guide voice.
Without --make it only cuts, and prints what it heard, so it can be checked first.
Runs here, free: speech to text is faster-whisper small.en. His files land in .recordings/ and never go in git.
"""
import difflib, os, re, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice

SR = 48000


def words(t):
    """'34% to zero' -> thirty four percent to zero, so what he said and what is written can be compared"""
    o = []
    for w in t.lower().replace("%", " percent ").replace("-", " ").split():
        w = re.sub(r"[^a-z0-9]", "", w)
        if w.isdigit(): o += voice.day_words(int(w)).replace("-", " ").split()
        elif w: o.append(w)
    return o


def hear(src):
    from faster_whisper import WhisperModel
    raw = lambda sr: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
    seg, _ = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2).transcribe(raw(16000), word_timestamps=True, language="en", condition_on_previous_text=False, initial_prompt="Khusanov, Man City, Igor Thiago, centre-back, Golden Boot.")
    T = []
    for s in seg:
        for w in s.words:
            for k in words(w.word): T.append((k, w.start, w.end))
    return raw(SR), T


def match(L, T):
    """the lines in order, each at the place that fits best; of two good reads the later one. -> [(first word, last word, how well)]"""
    tk = [t[0] for t in T]; n = len(tk); R = []
    for l in L:
        m = len(l); r = np.full(n, -1.0)
        for i in range(n):
            q = difflib.SequenceMatcher(None, l, tk[i:i + m], autojunk=False).ratio()
            if q > .5: r[i] = q
        R.append(r)
    best = np.zeros(n + 1); back = []                       # best[i] = the best score with everything so far placed before word i
    for l, r in zip(L, R):
        new, frm = best.copy(), [None] * (n + 1)            # None = this line is not in the recording
        for i in range(n):
            if r[i] < 0: continue
            e = min(n, i + len(l)); s = best[i] + r[i] + 2e-4 * i
            if s > new[e]: new[e] = s; frm[e] = i
        for e in range(1, n + 1):
            if new[e] < new[e - 1]: new[e] = new[e - 1]; frm[e] = ("left", e - 1)
        back.append(frm); best = new
    out, e = [None] * len(L), n
    for k in range(len(L) - 1, -1, -1):
        f = back[k][e]
        while isinstance(f, tuple): e = f[1]; f = back[k][e]
        if f is None: continue
        j = min(n, f + len(L[k])); b = [x for x in difflib.SequenceMatcher(None, L[k], tk[f:j], autojunk=False).get_matching_blocks() if x.size]
        out[k] = (f + b[0].b, f + b[-1].b + b[-1].size - 1, float(R[k][f])); e = f
    return out


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; which, src = a[0], a[1]; dst = a[2] if len(a) > 2 else f"{voice.REC}/harry"
    S = ["s1", "s2", "s3"] if which == "all" else [which]; rows = [(s, l["id"], l["say"].replace("|", " ").replace("{DAY}", voice.day_words(voice.day_of(s)))) for s in S for l in voice.LINES[s]]
    x, T = hear(src); M = match([words(r[2]) for r in rows], T); got = 0
    for (s, i, say), m in zip(rows, M):
        if not m or m[2] < .55: print(f"  {s} {i}  NOT HEARD, the guide voice stays:  {say}"); continue
        p, q, r = m; t0 = max(T[p][1] - .15, T[p - 1][2] if p else 0); t1 = min(T[q][2] + .25, T[q + 1][1] if q + 1 < len(T) else 1e9)
        os.makedirs(f"{dst}/{s}", exist_ok=True); sf.write(f"{dst}/{s}/{i}.wav", x[int(t0 * SR):int(t1 * SR)], SR); got += 1
        print(f"  {s} {i}  {t0:6.1f} to {t1:5.1f} s  {'ok   ' if r > .8 else 'CHECK'} {r:.2f}  heard: {' '.join(t[0] for t in T[p:q + 1])}")
    print(f"{got} of {len(rows)} lines are now his voice, in {dst}")
    if "--make" in sys.argv:
        for s in S: subprocess.run([sys.executable, os.path.dirname(os.path.abspath(__file__)) + "/make.py", s], check=True)


if __name__ == "__main__": main()
