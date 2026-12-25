"""v81: Harry's recording in, one file per line out, then the short is made again with his voice.

    python3 build/take.py s1 /path/to/his-recording.m4a --make
    python3 build/take.py all /path/to/one-recording-of-all-three.m4a --make

Any sound or video file. One file per short, or all three shorts in one file (then say all).
He can fluff a line and say it again: the last good read wins. A line it did not hear keeps the voice it had.
Without --make it only cuts, and prints what it heard, so it can be checked first.
--make stops before the render if any line would still be the guide voice. Get that one line from him (a file with only
that line is fine), run the same command on it, and the short is made. --anyway makes it with the guide voice in the gap.
Runs here, free: speech to text is faster-whisper small.en. His files land in .recordings/ and never go in git.
"""
import difflib, os, re, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice

SR = 48000
# the house clean-up for Harry's voice, the same as v55 split_take.py and v77 hear.py, so he sounds the same in every video
VOICE = "highpass=f=75,afftdn=nr=10:nf=-45,equalizer=f=420:t=q:w=1.2:g=-2.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2"


SAME = (("teammate", "team mate"), ("per cent", "percent"), ("center", "centre"), ("centimeter", "centimetre"), ("goal keeper", "goalkeeper"), ("centreback", "centre back"), ("1v1", "one on one"))


def words(t):
    """'34% to zero' -> thirty four percent to zero, so what he said and what is written can be compared"""
    o = []; t = t.lower().replace("%", " percent ").replace("-", " ")
    for a, b in SAME: t = t.replace(a, b)
    for w in t.split():
        w = re.sub(r"[^a-z0-9]", "", w)
        if w.isdigit(): o += voice.day_words(int(w)).replace("-", " ").split()
        elif w: o.append(w)
    return o


def line_up(clean, plain):
    """the clean-up filters hand the sound back a few hundredths of a second late: measure it and take it off"""
    n = min(len(plain), len(clean), 20 * SR); c = np.fft.irfft(np.fft.rfft(clean[:n], 2 * n) * np.conj(np.fft.rfft(plain[:n], 2 * n))); k = int(np.argmax(np.abs(c[:SR // 10])))
    return np.concatenate([clean[k:], np.zeros(k, np.float32)])


def hear(src):
    """-> the sound, and every word as (word, start, end, piece). A piece = what he says between two pauses. Each piece is
    listened to on its own, so a line he fluffs and says again is not melted into one."""
    from faster_whisper import WhisperModel
    from faster_whisper.vad import VadOptions, get_speech_timestamps
    raw = lambda sr, *af: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", *af, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
    x = raw(16000); P = [(p["start"] / 16000, p["end"] / 16000) for p in get_speech_timestamps(x, VadOptions(min_silence_duration_ms=400, speech_pad_ms=60))]
    print(f"listening to {len(x) / 16000:.0f} s of sound in {len(P)} pieces, this takes a few minutes", flush=True)
    W = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=2); T = []
    for n, (a, b) in enumerate(P):
        cut = np.concatenate([np.zeros(4800, np.float32), x[int(a * 16000):int(b * 16000)], np.zeros(8000, np.float32)])
        seg, _ = W.transcribe(cut, word_timestamps=True, language="en", condition_on_previous_text=False, initial_prompt="Khusanov, Man City, Igor Thiago, centre-back, Golden Boot.")
        for s in seg:
            for w in s.words:
                for k in words(w.word): T.append((k, a + max(0, w.start - .3), min(b, a + w.end - .3), n))
    return line_up(raw(SR, "-af", VOICE), raw(SR)), T, P


def edges(x, P):
    """the voice finder can start a piece late and miss a small first word ("A centre-back ..."), or stop before a soft last
    sound. Walk outwards from each end while there is still voice: at most .35 s, never into the next piece, and only sound
    that is loud enough to be voice, so a breath stays out."""
    k = SR // 100; n = len(x) // k; d = 20 * np.log10(np.sqrt(np.mean(x[:n * k].reshape(n, k) ** 2, 1)) + 1e-9); on = np.zeros(n, bool)
    for a, b in P: on[int(a * 100):int(b * 100) + 1] = True
    thr = max(np.median(d[~on]) + 8 if (~on).any() else -90, np.percentile(d[on], 90) - 26); O = []
    for j, (a, b) in enumerate(P):
        out = []
        for t, way, stop in ((a, -1, P[j - 1][1] if j else 0), (b, 1, P[j + 1][0] if j + 1 < len(P) else n / 100)):
            i = last = int(round(t * 100)); miss = 0
            for _ in range(35):
                i += way
                if not 0 <= i < n or (i / 100 - stop) * way >= 0 or miss > 8: break
                if d[i] > thr: last, miss = i, 0
                else: miss += 1
            out.append(last / 100 if last != int(round(t * 100)) else t)
        O.append(tuple(out))
    return O


def match(L, T):
    """the lines in order, each at the place that fits best; of two good reads the later one. -> [(first word, last word, how well)]
    A line ends at its own last heard word, however many words the listener made of it, so it never eats into the next one."""
    tk = [t[0] for t in T]; n = len(tk); R = []
    for l in L:
        m = len(l); r = {}
        for i in range(n):
            if tk[i] not in l: continue
            b = [x for x in difflib.SequenceMatcher(None, l, tk[i:i + m + 3], autojunk=False).get_matching_blocks() if x.size]
            if not b or b[0].b: continue                    # start on a word of the line
            for k in range(1, len(b) + 1):                  # and stop where stopping fits best
                e = b[k - 1].b + b[k - 1].size; q = 2 * sum(x.size for x in b[:k]) / (m + e)
                if q > .5 and q > r.get(i, (0,))[0]: r[i] = (q, i + e, b[0].a < 3 and b[k - 1].a + b[k - 1].size > m - 3)   # how well, where it ends, is it the whole line
        R.append(r)
    best = np.zeros(n + 1); back = []                       # best[i] = the best score with everything so far placed before word i
    for r in R:
        new, frm = best.copy(), [None] * (n + 1)            # None = this line is not in the recording
        for i, (q, e, _) in r.items():
            s = best[i] + q
            if s > new[e]: new[e] = s; frm[e] = i
        for e in range(1, n + 1):
            if new[e] <= new[e - 1] + 1e-9: new[e] = new[e - 1]; frm[e] = ("left", e - 1)   # two places just as good: the first
        back.append(frm); best = new
    out, e = [None] * len(L), n
    for k in range(len(L) - 1, -1, -1):
        f = back[k][e]
        while isinstance(f, tuple): e = f[1]; f = back[k][e]
        if f is None: continue
        out[k] = f; e = f
    nxt = n
    for k in range(len(L) - 1, -1, -1):                     # did he read it again soon after, before he went on? then he wants the later one
        if out[k] is None: continue
        c = [(e, q, i) for i, (q, e, whole) in R[k].items() if 0 <= i - R[k][out[k]][1] < 60 and e <= nxt and q >= .7 and whole]
        i = max((q, -i) for e, q, i in c if e >= max(c)[0] - 2)[1] * -1 if c else out[k]      # the last read, from its best first word
        out[k] = nxt = i
    return [None if i is None else (i, R[k][i][1] - 1, R[k][i][0]) for k, i in enumerate(out)]


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; which, src = a[0], a[1]; dst = a[2] if len(a) > 2 else f"{voice.REC}/harry"
    S = ["s1", "s2", "s3"] if which == "all" else [which]; rows = [(s, l["id"], l["say"].replace("|", " ").replace("{DAY}", voice.day_words(voice.day_of(s)))) for s in S for l in voice.LINES[s]]
    x, T, P = hear(src); P = edges(x, P); M = match([words(r[2]) for r in rows], T); got = 0
    for k, ((s, i, say), m) in enumerate(zip(rows, M)):
        if not m or m[2] < .55: print(f"  {s} {i}  NOT HEARD:  {say}"); continue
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
        # words next to the line, with no pause between: in the cut they stand in ( ), left out of it they stand in [ ]. Either way somebody has to listen
        said = lambda a, b, br: "" if a >= b else br[0] + " ".join(t[0] for t in T[a:b]) + br[1]; pre = said(f, p, "()" if t0 < T[p][1] - .06 else "[]"); post = said(q + 1, e + 1, "()" if t1 > T[q][2] + .06 else "[]")
        print(f"  {s} {i}  {t0:6.1f} to {t1:5.1f} s  {'ok   ' if r > .8 and not pre and not post else 'CHECK'} {r:.2f}  heard: " + " ".join(z for z in (pre, said(p, q + 1, ("", "")), post) if z))
    print(f"{got} of {len(rows)} lines are now his voice, in {dst}")
    if "--make" in sys.argv:
        gap = [f"{s} {i}: {say}" for s, i, say in rows if not voice.harry(s, i)]
        if gap and "--anyway" not in sys.argv: print("STOPPED, nothing rendered. Still the guide voice:\n   " + "\n   ".join(gap)); sys.exit(1)
        sys.stdout.flush()   # what it heard, before the long render
        for s in S: subprocess.run([sys.executable, os.path.dirname(os.path.abspath(__file__)) + "/make.py", s], check=True)


if __name__ == "__main__": main()
