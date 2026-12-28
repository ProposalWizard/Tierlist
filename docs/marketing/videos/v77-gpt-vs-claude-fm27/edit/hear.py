"""v77: listening. Raw files -> the words with their times -> where he says each script line -> the LAST CLEAN take of it.

How a line is found: the script line is laid along everything he said, word by word, allowing a wrong or missing word here and there. A blank
in the script ("[AI] has a league table") may be any 1 to 8 words, and a list ("[ONE, TWO, THREE]") up to 45. A take is clean when the first and last words are there, almost every word
matches, and he did not stop and start again inside it. The last clean one wins; a later broken-off try never beats an earlier good one."""
import difflib, functools, json, os, re, subprocess, sys
import numpy as np
from look import MEDIA, REPO, VID
sys.path.insert(0, os.path.join(VID, "v55-slip-part2", "long"))
from split_take import norm, spoken_words          # our own number and spelling rules, already in use  # noqa: E402
SR = 16000
VOICE = "highpass=f=75,afftdn=nr=10:nf=-45,equalizer=f=420:t=q:w=1.2:g=-2.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2"   # split_take.py's voice clean-up


# ------------------------------------------------------------------ files
def cannot(path, err):
    """Why a raw file could not be read, in plain words."""
    if path.startswith("http") and re.search(r"40[0-9]|expired|denied", err, re.I): return "The links have run out (they last one hour). Make new ones, put them in links.txt, and run: python3 cut.py in links.txt. Nothing you typed is lost."
    return f"cannot read {os.path.basename(path.split('?')[0])}: {re.sub(r'https?://[^ ]+', 'the link', err.strip())[:200]}"
def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path], capture_output=True, text=True)
    if r.returncode: raise SystemExit(cannot(path, r.stderr))
    d = json.loads(r.stdout); v = next((s for s in d["streams"] if s["codec_type"] == "video"), {}); n, m = (v.get("avg_frame_rate") or "0/1").split("/")
    return dict(secs=round(float(d["format"].get("duration", 0)), 2), w=v.get("width"), h=v.get("height"), fps=round(int(n) / max(1, int(m)), 2), sound=any(s["codec_type"] == "audio" for s in d["streams"]))
def _cache(test, *p): f = os.path.join(MEDIA, "test" if test else "work", *p); os.makedirs(os.path.dirname(f), exist_ok=True); return f
def forget(fid, test):
    """This name now belongs to another file (sent again, or one more file came in before it): throw away what was heard and seen in the old one."""
    for p in (("sound", fid + ".ogg"), ("words", fid + ".json")):
        if os.path.exists(_cache(test, *p)): os.remove(_cache(test, *p))
    e = _cache(test, "words", "eyes.json")
    if os.path.exists(e): d = {k: v for k, v in json.load(open(e)).items() if k.split()[1] != fid}; json.dump(d, open(e, "w"))
def small_sound(f, test):
    """A small copy of the sound (about 2.4 MB for 10 minutes), so the big file is only read once."""
    out = _cache(test, "sound", f["id"] + ".ogg")
    if not os.path.exists(out):
        src = ["-i", f["path"], "-vn"] if probe(f["path"])["sound"] else ["-f", "lavfi", "-t", str(f["secs"]), "-i", "anullsrc=r=16000:cl=mono"]
        if src[0] != "-i": print(f"  NO SOUND in {f['id']}: nothing he says in it can be found")
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", *src, "-ac", "1", "-ar", "16000", "-c:a", "libopus", "-b:a", "32k", "-f", "ogg", out + ".part"], capture_output=True, text=True)
        if r.returncode: raise SystemExit(cannot(f["path"], r.stderr))
        os.replace(out + ".part", out)
    return out
@functools.lru_cache(6)
def _pcm(path): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
def pcm(f, test): return _pcm(small_sound(f, test))
@functools.lru_cache(40)
def _level(path): x = _pcm(path); h = SR // 100; return 20 * np.log10(np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-9).astype(np.float32)
def level(f, test):
    """How loud every 10 ms is, in dB."""
    return _level(small_sound(f, test))


# ------------------------------------------------------------------ words
_MODEL = {}
def words(f, test, model="base", force=False):
    """[[word, start, end], ...] for one file. Kept on disk, so each file is listened to once. Quiet stretches are skipped."""
    out = _cache(test, "words", f["id"] + ".json")
    if not os.path.exists(out) or force:
        from faster_whisper import WhisperModel
        if model not in _MODEL: _MODEL[model] = WhisperModel(model, device="cpu", compute_type="int8", cpu_threads=4)
        _save(out, _hear(model, pcm(f, test)))
    k = (out, os.path.getmtime(out))
    if k not in _UNGLUED: _UNGLUED[k] = unglue(names(json.load(open(out))), level(f, test))
    return _UNGLUED[k]
_UNGLUED = {}
def unglue(W, lv):
    """After a pause, the word finder often sticks the first word of a line onto the end of the line before ("...thirty more. I" [3 seconds] "play eight
    challenges"). There is no sound at that spot, so the word goes back to where the sound is: right in front of the next word."""
    out = [list(w) for w in W]
    for p, w, n in zip(out, out[1:], out[2:]):
        if w[1] - p[2] > .25 or n[1] - w[2] < .5 or w[0][-1:] in ".?!": continue
        here, there = lv[int((w[1] + .12) * 100):int(w[2] * 100)], lv[int(n[1] * 100):int(n[2] * 100) + 1]
        if len(here) >= 3 and len(there) and here.mean() < there.mean() - 12: d = min(.3, w[2] - w[1]); w[1], w[2] = round(n[1] - .02 - d, 2), round(n[1] - .02, 2)
    return out
def _save(out, W): open(out, "w").write("[\n" + ",\n".join(json.dumps(w, ensure_ascii=False) for w in W) + "\n]")
def _hear(model, x, t0=0.0):
    segs, _ = _MODEL[model].transcribe(x, word_timestamps=True, language="en", condition_on_previous_text=False, beam_size=1, vad_filter=True, vad_parameters=dict(min_silence_duration_ms=500, speech_pad_ms=250))
    return names([[w.word.strip(), round(w.start + t0, 2), round(w.end + t0, 2)] for s in segs for w in s.words if w.word.strip()])
def listen_again(f, a, b, test, model="base"):
    """Hear one stretch of a file on its own and put those words in place of the old ones. For a take where he stopped and started again:
    the word finder tends to swallow the second start."""
    from faster_whisper import WhisperModel
    if model not in _MODEL: _MODEL[model] = WhisperModel(model, device="cpu", compute_type="int8", cpu_threads=4)
    W = words(f, test); new = [w for w in _hear(model, pcm(f, test)[int(max(0, a) * SR):int(b * SR)], max(0, a))]; W = [w for w in W if w[2] <= a + .05 or w[1] >= b - .05] + new; W.sort(key=lambda w: w[1]); _save(_cache(test, "words", f["id"] + ".json"), W); return W
def inside(f, test, a, b):
    """The words heard between a and b of a file. The word finder often starts a first word in the silence before it: if the sound is inside, so is the word."""
    lv = level(f, test); m = lambda p, q: float(lv[int(p * 100):max(int(p * 100) + 1, int(q * 100))].mean())
    return [w for w in words(f, test) if (w[1] >= a - .12 and (w[1] + w[2]) / 2 <= b and w[1] < b - .04) or (w[1] < a - .12 and w[2] >= a + .06 and m(w[1], a - .04) < m(a, w[2]) - 6)]
_CLAUDE = {"cloud", "clouds", "claud", "claude", "claudes", "clawed", "clode", "klaud", "klaude", "clod"}
_GPT = {"gpt", "gbt", "gpts", "gbts", "gpd", "gpds", "gps", "gp", "jpt", "gtp", "gpc"}
_GAME_B = {"gambie", "gamby", "gambee", "gameb"}
def names(W):
    """The computer often writes 'cloud' and 'Chat GPT'. In this video those are the two names, so they are put right."""
    out = []; i = 0
    while i < len(W):
        w, a, b = W[i]; k = norm(w); tail = re.search(r"[.,?!:;]*$", w)[0]; own = "'s" if re.search(r"['’]s\W*$", w) or k in ("clouds", "claudes") else ""
        if k in _CLAUDE: w = "Claude" + own + tail
        elif k in ("chat", "chats") and i + 1 < len(W) and norm(W[i + 1][0]) in _GPT:
            n = W[i + 1]; own = "'s" if norm(n[0]).endswith("s") else ""; w, b = "ChatGPT" + own + re.search(r"[.,?!:;]*$", n[0])[0], n[2]; i += 1
        elif k.startswith("chatg") or k in ("chatbt", "chatgbt"): w = "ChatGPT" + ("'s" if k.endswith("s") else "") + tail
        elif k in ("codecs", "codex", "kodak", "codecks"): w = "Codex" + tail
        elif k in _GAME_B: out.append(["Game", a, round((a + b) / 2, 2)]); w, a = "B" + tail, round((a + b) / 2, 2)
        out.append([w, a, b]); i += 1
    return out


# ------------------------------------------------------------------ finding a line
WILD = {"*": 8, "**": 45}                                                        # a blank in the script, and how many words it may be
FLUFF = {"sorry", "again", "wait", "redo", "oops", "whoops", "fuck", "shit", "bollocks"}
def nearest(H, texts):
    """The script line these words come from, if they clearly come from one of them. Else nothing."""
    t = lambda s: " ".join(said([[w, 0, 0] for w in re.sub(r"\[[^\]]*\]", "", s).split()])[0]); x = t(" ".join(w[0] for w in H)); r = [(difflib.SequenceMatcher(None, x, t(s), autojunk=False).ratio(), s) for s in texts]; return max(r)[1] if r and max(r)[0] >= .6 else ""
def fixed(H, fix):
    """Words a person put right by hand: "fix": {"Floor": "Claude"} on a clip. The comma or full stop stays. An empty one leaves the word out."""
    M = {norm(k): v for k, v in (fix or {}).items()}; out = []
    for w in H:
        n = M.get(norm(w[0]))
        if n is None: out.append(w)
        elif n: out.append([n + (re.search(r"[.,?!:;]*$", w[0])[0] if n[-1] not in ".,?!:;" else ""), *w[1:]])
    return out
def spelled(H, text):
    """What he said, in the script's spelling and with its commas, wherever it is clearly the same word ("than" for "then", "everyday" for "every day").
    Anything he really said differently stays as he said it."""
    G = []
    for w in H:
        if re.match(r"[.-]\d", w[0]) and G and G[-1][0][-1:].isdigit(): G[-1] = [G[-1][0] + w[0], G[-1][1], *w[2:]]              # "5 .6" is one number, "1 -0" one score
        else: G.append(list(w))
    H = G
    if not text or not H: return H
    S = re.sub(r"\[[^\]]*\]", " \u25a1 ", text).split(); flat = lambda ws: "".join(said([[w, 0, 0] for w in ws])[0]); a, b = [flat([w[0]]) for w in H], [flat([w]) or w for w in S]; out = []
    for op, i0, i1, j0, j1 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        h, s = H[i0:i1], S[j0:j1]; x, y = "".join(a[i0:i1]), "".join(b[j0:j1])
        if op == "equal": out += [[w, *t[1:]] for w, t in zip(s, h)]
        elif op == "replace" and "\u25a1" not in s and not re.search(r"\d\.\d", " ".join(w[0] for w in h)) and (difflib.SequenceMatcher(None, x, y, autojunk=False).ratio() >= .65 or len(x) <= 3 and len(y) <= 3 and x[:1] == y[:1]):
            t0, t1 = h[0][1], h[-1][2]; n = sum(len(w) for w in s); k = 0
            for w in s: out.append([w, round(t0 + (t1 - t0) * k / n, 2), round(t0 + (t1 - t0) * (k + len(w)) / n, 2)]); k += len(w)
        else: out += h
    for p, n in zip(out, out[1:]):
        if n[0][:1].islower() and p[0][-1:] in ".?!": p[0] = p[0].rstrip(".?!")              # he carried on where the script has a full stop
    return out
def script_tokens(text):
    """The line as plain words; every [BLANK] becomes a * ."""
    out = []
    for part in re.split(r"(\[[^\]]*\])", text):
        if part.startswith("["): out.append("**" if "," in part else "*")
        else: out += [norm(w) for w, _, _ in spoken_words([[w, 0, 0] for w in re.sub(r"[-/]", " ", part).split()]) if norm(w)]
    return out
def said(W):
    """What he said as plain words, each pointing back to its word in W (numbers become several words)."""
    T, idx = [], []
    for i, w in enumerate(W):
        if re.fullmatch(r"\W*3\W*2\W*1\W*", w[0]): T += ["three", "two", "one"]; idx += [i] * 3; continue                      # the countdown, written as one number
        for x, _, _ in spoken_words([[w[0], 0, 0]]):
            for y in re.sub(r"[-/]", " ", x).split():
                if norm(y): T.append(norm(y)); idx.append(i)
    return T, idx
@functools.lru_cache(200000)
def _near(a, b):
    if a == b: return 0.0
    if len(a) > 3 and len(b) > 3 and (a[:2] == b[:2] or a[-2:] == b[-2:]) and difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() >= .74: return .3
    return 1.0
def find_line(line, T):
    """Every place in T that reads like the line -> [(first, last, score)], best score 1.0. One pass over the whole day's words."""
    n = len(T); L = script_tokens(line); solid = sum(x not in WILD for x in L)
    if not n or not solid: return []
    vocab, inv = np.unique(np.array(T), return_inverse=True); INS, DEL = .55, 1.0; J = np.arange(n + 1)
    D = np.zeros(n + 1); S = np.arange(n + 1)                          # cost of the line so far, ending before word j; and where that try started
    for x in L:
        if x in WILD:
            best = np.full(n + 1, 9e9); bs = S.copy()
            for k in range(1, min(WILD[x], n) + 1):
                c = np.full(n + 1, 9e9); c[k:] = D[:-k] + .02 * k; s = np.zeros(n + 1, int); s[k:] = S[:-k]; m = c < best; best[m] = c[m]; bs[m] = s[m]
            D, S = best, bs; continue
        sub = np.array([_near(x, v) for v in vocab])[inv]; diag = np.full(n + 1, 9e9); diag[1:] = D[:-1] + sub; up = D + DEL; take = diag <= up
        cur = np.where(take, diag, up); s = np.where(take, np.r_[0, S[:-1]], S); run = cur - INS * J; low = np.minimum.accumulate(run); at = np.maximum.accumulate(np.where(run <= low, J, 0)); D, S = low + INS * J, s[at]
    score = 1 - D / solid; out = []
    for j in np.argsort(-score):
        if score[j] < .55 or len(out) > 24: break
        a, b = int(S[j]), int(j) - 1
        if b >= a and all(b < p or a > q for p, q, _ in out): out.append((a, b, round(float(score[j]), 3)))
    return sorted(out)
def lay(line, T, a, b):
    """Which spoken word is which script word, for one take -> [(script word, first, last) or (script word, None, None)]."""
    L, X = script_tokens(line), T[a:b + 1]; n, m = len(L), len(X); D = np.full((n + 1, m + 1), 9e9); D[0, 0] = 0; B = {}
    for i in range(n + 1):
        for j in range(m + 1):
            if i and L[i - 1] in WILD:
                for k in range(1, min(WILD[L[i - 1]], j) + 1):
                    c = D[i - 1, j - k] + .02 * k
                    if c < D[i, j]: D[i, j] = c; B[i, j] = (i - 1, j - k)
                continue
            if i and j and (c := D[i - 1, j - 1] + _near(L[i - 1], X[j - 1])) < D[i, j]: D[i, j] = c; B[i, j] = (i - 1, j - 1)
            if i and (c := D[i - 1, j] + 1.0) < D[i, j]: D[i, j] = c; B[i, j] = (i - 1, j)
            if j and (c := D[i, j - 1] + .55) < D[i, j]: D[i, j] = c; B[i, j] = (i, j - 1)
    out = [None] * n; i, j = n, m
    while (i, j) in B:
        p, q = B[i, j]
        if p < i: out[p] = (L[p], a + q, a + j - 1) if q < j else (L[p], None, None)
        i, j = p, q
    return [o or (L[k], None, None) for k, o in enumerate(out)]
def takes(line, W, T=None, idx=None):
    """All takes of a line in time order: dict(a, b = first and last word in W, score, clean, why)."""
    if T is None: T, idx = said(W)
    L = script_tokens(line); out = []; solid = [x for x in L if x not in WILD]
    for a, b, sc in find_line(line, T):
        m = lay(line, T, a, b); hits = [k for k, (x, p, q) in enumerate(m) if p is not None and (x in WILD or _near(x, T[p]) < 1)]; why = []
        i, j = idx[a], idx[b]; head, tail = (hits[0], len(L) - 1 - hits[-1]) if hits else (9, 9); grown = 0
        more = WILD.get(L[-1], tail + 1 if tail else 0)                 # a last word it misheard, or a blank at the end: go on to the end of what he is saying
        while more > 0 and j + 1 < len(W) and W[j + 1][1] - W[j][2] < .4 and (W[j][0][-1:] not in ".?!" or not grown and tail): j += 1; more -= 1; grown += 1
        while head > 0 and i > 0 and W[i][1] - W[i - 1][2] < .3 and W[i - 1][0][-1:] not in ".?!": i -= 1; head -= 1
        if head > 1: why.append("start missing")
        if tail > 1 and not grown: why.append("end missing")
        body = T[a:b + 1]; extra = [w for w in body if w in FLUFF and w not in L]
        if extra: why.append(f"he says \"{extra[0]}\"")
        head = solid[:3]
        if len(solid) > 5 and L[0] not in WILD and sum(body[k:k + 3] == head for k in range(len(body) - 2)) > 1: why.append("he starts it twice")
        after = [w for w in T[b + 1:b + 4]]
        if any(w in ("sorry", "again", "wait", "redo") for w in after) and W[idx[min(b + 1, len(idx) - 1)]][1] - W[idx[b]][2] < 1.0: why.append(f"then he says \"{' '.join(after)}\"")
        if sc < .8: why.append(f"only {sc:.0%} of the words match")
        out.append(dict(a=i, b=j, score=sc, clean=not why, why="; ".join(why)))
    return out
def last_clean(ts):
    """The last clean take; if none is clean, the best one, marked for checking."""
    ok = [t for t in ts if t["clean"]]
    if ok: return ok[-1]
    good = [t for t in ts if t["score"] >= .6]; return max(good, key=lambda t: (t["score"], t["a"])) if good else None


# ------------------------------------------------------------------ cutting on the real loudness, not on the word times
def quiet_line(lv):
    """Under this many dB he is not talking. Between the room and his voice."""
    if not len(lv): return -50.0
    room, voice = np.percentile(lv, 10), np.percentile(lv, 92); return float(min(max(-52.0, room + 7), voice - 14))
def tidy(lv, a, b, lo, hi, quiet, longest=.45, keep=.28):
    """Tighten one stretch: from 0.05 s before he starts to 0.12 s after he stops, and every pause over `longest` closed to `keep`. -> [[from, to], ...]"""
    E = lambda t: lv[min(len(lv) - 1, max(0, int(t * 100)))]; a0, b0 = a, b
    while a > lo and a > a0 - .3 and E(a) > quiet: a -= .01
    while a < b - .2 and E(a) <= quiet and E(a + .02) <= quiet: a += .01
    while b < hi and b < b0 + .35 and E(b) > quiet: b += .01
    while b > a + .2 and E(b - .01) <= quiet and E(b - .03) <= quiet: b -= .01
    a, b = max(lo, a - .05), min(hi, b + .12); out, cur, i, e = [], a, int(a * 100) + 6, int(b * 100) - 6
    while i < e:
        if lv[i] <= quiet:
            k = i
            while k < e and lv[k] <= quiet + 2: k += 1
            if (k - i) / 100 > longest and k < e: out.append([round(cur, 2), round(i / 100 + keep / 2, 2)]); cur = k / 100 - keep / 2
            i = k
        i += 1
    out.append([round(cur, 2), round(b, 2)]); return [p for p in out if p[1] - p[0] > .08]
def phrases(W, gap=.7):
    """Groups of words with less than `gap` seconds between them -> [(first, last)] word numbers."""
    out = []
    for i, w in enumerate(W):
        if out and w[1] - W[out[-1][1]][2] < gap: out[-1] = (out[-1][0], i)
        else: out.append((i, i))
    return out


# ------------------------------------------------------------------ numbers he says out loud, to hold against results.json
_N = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}
_N.update({w: 10 * i for i, w in enumerate("_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()) if i > 1})
_ORD = {"first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5, "sixth": 6, "seventh": 7, "eighth": 8, "ninth": 9, "tenth": 10, "eleventh": 11, "twelfth": 12, "thirteenth": 13, "fourteenth": 14,
        "fifteenth": 15, "sixteenth": 16, "seventeenth": 17, "eighteenth": 18, "nineteenth": 19, "twentieth": 20, "bottom": 20, "top": 1}
def number(toks):
    """'seventy one' -> 71, 'sixteenth' -> 16, nothing -> None."""
    n = None
    for w in toks:
        m = re.fullmatch(r"(\d+)(st|nd|rd|th)?", w); v = int(m[1]) if m else _ORD.get(w, _N.get(w))
        if v is None: continue
        n = v if n is None else n + v if n % 10 == 0 and v < 10 and n >= 20 else n
    return n
