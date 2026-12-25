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
    """-> the sound, and every word as (word, start, end, piece). A piece = what he says between two pauses. Each piece is
    listened to on its own, so a line he fluffs and says again is not melted into one."""
    from faster_whisper import WhisperModel
    from faster_whisper.vad import VadOptions, get_speech_timestamps
    raw = lambda sr: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
    x = raw(16000); P = [(p["start"] / 16000, p["end"] / 16000) for p in get_speech_timestamps(x, VadOptions(min_silence_duration_ms=400, speech_pad_ms=60))]
    W = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2); T = []
    for n, (a, b) in enumerate(P):
        cut = np.concatenate([np.zeros(4800, np.float32), x[int(a * 16000):int(b * 16000)], np.zeros(8000, np.float32)])
        seg, _ = W.transcribe(cut, word_timestamps=True, language="en", condition_on_previous_text=False, initial_prompt="Khusanov, Man City, Igor Thiago, centre-back, Golden Boot.")
        for s in seg:
            for w in s.words:
                for k in words(w.word): T.append((k, a + max(0, w.start - .3), min(b, a + w.end - .3), n))
    return raw(SR), T, P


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
    x, T, P = hear(src); M = match([words(r[2]) for r in rows], T); got = 0
    for k, ((s, i, say), m) in enumerate(zip(rows, M)):
        if not m or m[2] < .55: print(f"  {s} {i}  NOT HEARD, the guide voice stays:  {say}"); continue
        p, q, r = m; before = max([n[1] for n in M[:k] if n] or [-1]); after = min([n[0] for n in M[k + 1:] if n] or [len(T)])
        # up to two words at the edge of a piece that were heard wrong still belong to the line: cut at the pause, not in the word
        f = p
        while f - 1 > before and T[f - 1][3] == T[p][3]: f -= 1
        e = q
        while e + 1 < after and T[e + 1][3] == T[q][3]: e += 1
        t0 = P[T[p][3]][0] - .08 if p - f <= 2 and (f == 0 or T[f - 1][3] != T[p][3]) else T[p][1] - .05
        t1 = P[T[q][3]][1] + .12 if e - q <= 2 and (e + 1 == len(T) or T[e + 1][3] != T[q][3]) else T[q][2] + .05
        t0 = max(0, t0)
        os.makedirs(f"{dst}/{s}", exist_ok=True); sf.write(f"{dst}/{s}/{i}.wav", x[int(t0 * SR):int(t1 * SR)], SR); got += 1
        print(f"  {s} {i}  {t0:6.1f} to {t1:5.1f} s  {'ok   ' if r > .8 else 'CHECK'} {r:.2f}  heard: {' '.join(t[0] for t in T[p:q + 1])}")
    print(f"{got} of {len(rows)} lines are now his voice, in {dst}")
    if "--make" in sys.argv:
        for s in S: subprocess.run([sys.executable, os.path.dirname(os.path.abspath(__file__)) + "/make.py", s], check=True)


if __name__ == "__main__": main()
