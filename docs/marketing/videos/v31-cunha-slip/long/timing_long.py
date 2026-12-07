"""Timing for the long Cunha video: Harry's recording drives every scene.

  script (youtube-long.md, section 4)  ->  units (sentences, short ones merged)  ->  paragraphs
  his audio -> faster_whisper word times -> each unit found by fuzzy matching (first words anchor, whole unit scored)
  retakes: the LAST good take of a unit is kept, the fluffed ones are cut out (an edit list, EDL)
  no recording yet: a made-up transcript at 2.6 words a second goes through the SAME matching code.

Result (Timeline): the EDL (source seconds kept), and per paragraph its start/end in the OUTPUT and every caption word's
start in the output. Nothing here draws anything."""
import json, os, re, unicodedata
from difflib import SequenceMatcher

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT_MD = os.path.join(HERE, "..", "youtube-long.md")
PACE = 2.6          # words a second (Harry's own guess) for the estimate
PARA_GAP = 0.45     # breath between paragraphs in the estimate
MAX_PAUSE = 0.9     # any silence longer than this inside the kept audio is trimmed to this
PAD_IN, PAD_OUT = 0.10, 0.16
TK_GAP, TK_KEEP, TK_IN, TK_OUT = 0.32, 0.14, 0.08, 0.12   # v2 take list: pauses over 0.32 s -> 0.28 s; ~0.1 s of air at take edges

# ------------------------------------------------------------------ the script
def load_paragraphs(path=SCRIPT_MD):
    """The recording sheet (section 4): one paragraph per blank-line block. [CAM] marks a line said to camera."""
    txt = open(path, encoding="utf-8").read()
    a = txt.index("## 4."); b = txt.index("\n---", a)
    body = txt[a:b].split("\n", 1)[1]
    paras = []
    for blk in re.split(r"\n\s*\n", body):
        s = " ".join(blk.split())
        if not s or s.startswith("Read at your normal pace"): continue
        cam = s.startswith("[CAM]")
        paras.append(dict(text=s.replace("[CAM]", "").strip(), cam=cam))
    return paras

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def _int_words(n):
    if n < 20: return [ONES[n]]
    if n < 100: return [TENS[n // 10]] + ([ONES[n % 10]] if n % 10 else [])
    if n < 1000: return [ONES[n // 100], "hundred"] + (_int_words(n % 100) if n % 100 else [])
    if 1900 < n < 2100: return _int_words(n // 100) + (_int_words(n % 100) if n % 100 else ["hundred"])   # years
    return _int_words(n // 1000) + ["thousand"] + (_int_words(n % 1000) if n % 1000 else [])
def norm_tokens(word):
    """One written word -> the tokens it is spoken as (lower case, no accents or punctuation, numbers as words)."""
    w = unicodedata.normalize("NFKD", word).encode("ascii", "ignore").decode().lower()
    w = w.replace("%", " percent ").replace("-", " ").replace("–", " ").replace("/", " ")
    out = []
    for p in w.split():
        m = re.fullmatch(r"[^\w.]*(\d*)\.?(\d*)[^\w]*", p)
        if m and (m.group(1) or m.group(2)) and re.fullmatch(r"[^\w.]*\d*\.?\d*[^\w]*", p):
            a, b = m.group(1), m.group(2)
            if a: out += _int_words(int(a)) if len(a) < 5 else list(a)
            if b: out += ["point"] + [ONES[int(c)] for c in b]
            continue
        p = re.sub(r"[^a-z0-9]", "", p.replace("'", ""))
        if p: out.append(p)
    return out

def split_units(text, min_tokens=5):
    """Sentences, with short ones joined to the next ("Hit it. Fall over." is one unit)."""
    sents = [s for s in re.split(r"(?<=[.?!…])\s+", text) if s.strip()]
    units, cur = [], []
    for s in sents:
        cur.append(s)
        if sum(len(norm_tokens(w)) for w in " ".join(cur).split()) >= min_tokens: units.append(" ".join(cur)); cur = []
    if cur:
        if units: units[-1] += " " + " ".join(cur)
        else: units.append(" ".join(cur))
    return units

class Script:
    def __init__(s, paras):
        s.paras = paras; s.units = []          # unit: dict(para, words=[display words], toks=[tokens], tok_word=[display index])
        for pi, p in enumerate(paras):
            p["words"] = p["text"].split(); wi = 0; p["units"] = []
            for u in split_units(p["text"]):
                ws = u.split(); toks, tw = [], []
                for j, w in enumerate(ws):
                    for t in norm_tokens(w): toks.append(t); tw.append(wi + j)
                p["units"].append(len(s.units)); s.units.append(dict(para=pi, words=ws, w0=wi, toks=toks, tok_word=tw)); wi += len(ws)

# ------------------------------------------------------------------ transcripts
def transcribe(audio, cache, model="small.en"):
    """faster_whisper word times, cached as [[word, start, end], ...]."""
    if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(audio): return json.load(open(cache))
    from faster_whisper import WhisperModel
    m = WhisperModel(model, device="cpu", compute_type="int8")
    import subprocess, soundfile as sf                   # decode ourselves (this machine's PyAV is newer than faster_whisper expects)
    tmp = cache + ".16k.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", audio, "-ac", "1", "-ar", "16000", tmp], check=True)
    pcm, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    segs, _ = m.transcribe(pcm, language="en", word_timestamps=True, vad_filter=False, condition_on_previous_text=False,
                           initial_prompt="Matheus Cunha, Mbappé, Wolves, Foden, Gabriel, Raya, xG, Knowitball.")
    words = [[w.word.strip(), float(w.start), float(w.end)] for sg in segs for w in sg.words]
    json.dump(words, open(cache, "w")); return words

def estimate_transcript(script, pace=PACE, gap=PARA_GAP):
    """A made-up recording: every script word read once. `pace` is the OVERALL rate, breaths included
    (Harry's guess: 2.6 words a second), so the voice lasts words / pace seconds. Long words take a little longer."""
    allw = [w for p in script.paras for w in p["words"]]
    pauses = gap * len(script.paras) + sum(0.18 if w[-1] in ".?!…" else 0.08 if w[-1] in ",:;" else 0 for w in allw)
    wt = [0.55 + 0.45 * min(2.0, len(w) / 5.0) for w in allw]; k = (len(allw) / pace - pauses) / sum(wt)
    out, t, i = [], 0.4, 0
    for p in script.paras:
        for w in p["words"]:
            d = wt[i] * k; i += 1; out.append([w, t, t + d * 0.86]); t += d
            if w[-1] in ".?!…": t += 0.18
            elif w[-1] in ",:;": t += 0.08
        t += gap
    return out

def tokens_of(words):
    """Transcript words -> tokens with times (a word spoken as several tokens shares its time)."""
    out = []
    for w, a, b in words:
        ts = norm_tokens(w)
        for i, t in enumerate(ts): out.append((t, a + (b - a) * i / len(ts), a + (b - a) * (i + 1) / len(ts)))
    return out

# ------------------------------------------------------------------ matching
def _take(P, T, s):
    """Score the unit P (tokens) read from transcript index s. Returns (coverage, pairs [(p_idx, t_idx)])."""
    n = len(P); win = [t[0] for t in T[s:s + int(n * 1.6) + 6]]
    sm = SequenceMatcher(None, P, win, autojunk=False); pairs = []
    for a, b, k in sm.get_matching_blocks():
        for j in range(k): pairs.append((a + j, s + b + j))
    if not pairs: return 0.0, []
    off = sorted(t - p for p, t in pairs); med = off[len(off) // 2]          # drop stray single-word matches far off the line
    pairs = [(p, t) for p, t in pairs if abs((t - p) - med) <= 4 + 0.35 * n]
    return len(pairs) / n, pairs
def _good(P, T, s):
    n = len(P); K = min(4, n)
    if T[s][0] not in P[:2]: return None                                     # a take starts on one of its first two words
    head = SequenceMatcher(None, P[:K], [t[0] for t in T[s:s + K + 2]], autojunk=False)
    if sum(k for _, _, k in head.get_matching_blocks()) < max(1, K * 0.5): return None
    cov, pairs = _take(P, T, s)
    if cov < (0.5 if n <= 3 else 0.55) or not any(p >= n - 3 for p, _ in pairs): return None
    return cov, pairs
def _starts(P, T, c, lim):
    """Good starts, one per reading: a later start only counts as a new take once the earlier reading has got past
    the unit's second word before it (so "so | which" one token apart is one reading, not a retake)."""
    out = []
    for s in range(c, min(len(T), c + lim)):
        g = _good(P, T, s)
        if not g: continue
        if out and not any(p >= 2 and t < s for p, t in out[-1][1][1]): continue
        out.append((s, g))
    return out

def align(script, words, search=500):
    """For every unit: the last good take before the next unit's first good take. Returns per unit (t_first, t_last, pairs) or None."""
    T = tokens_of(words); res = [None] * len(script.units); c = 0
    for ui, u in enumerate(script.units):
        P = u["toks"]
        if not P: continue
        cands = _starts(P, T, c, search)
        if not cands: print(f"!! not found in the recording: unit {ui}: {' '.join(u['words'])[:70]}"); continue
        nxt = None
        for uj in range(ui + 1, min(len(script.units), ui + 4)):           # the next unit that can be found
            nc = _starts(script.units[uj]["toks"], T, cands[0][0] + 1, search)
            if nc: nxt = nc[0][0]; break
        ok = [cd for cd in cands if nxt is None or cd[0] < nxt] or cands[:1]
        s, (cov, pairs) = ok[-1]                                              # the LAST good take
        if len(ok) > 1: print(f"   retake: unit {ui} read {len(ok)} times, kept the last ({' '.join(u['words'])[:40]}...)")
        res[ui] = dict(pairs=pairs, i0=min(t for _, t in pairs), i1=max(t for _, t in pairs), cov=cov)
        c = res[ui]["i1"] + 1
    return T, res

# ------------------------------------------------------------------ the edit and the output times
class Timeline:
    """paras[i] = dict(start, end, words=[output start of every display word], found) in OUTPUT seconds; edl = [(src0, src1)]."""
    def __init__(s, script, words, total_src=None, tail=2.5):
        T, res = align(script, words); s.script = script
        segs = []                                                             # kept source ranges, one per found unit
        for ui, r in enumerate(res):
            if r: segs.append([T[r["i0"]][1] - PAD_IN, T[r["i1"]][2] + PAD_OUT, ui])
        # join neighbours when nothing was thrown away between them (keep the natural breath, trimmed to MAX_PAUSE)
        edl = []
        for a, b, ui in segs:
            a = max(a, edl[-1][1] if edl else 0.0)
            if edl:
                prev_ui = edl[-1][2]; dropped = res[prev_ui]["i1"] + 1 < res[ui]["i0"] and any(
                    T[i][1] < a for i in range(res[prev_ui]["i1"] + 1, res[ui]["i0"]))
                gap = a - edl[-1][1]
                if not dropped and gap <= MAX_PAUSE: edl[-1][1] = b; edl[-1][2] = ui; continue
                if not dropped: edl[-1][1] += min(gap, MAX_PAUSE) - 0.0; a = max(a, edl[-1][1])   # long silence: keep MAX_PAUSE of it
            edl.append([a, b, ui])
        if edl: edl[0][0] = max(0.0, edl[0][0] - 0.3)
        s.edl = [(a, b) for a, b, _ in edl]
        acc, s._map = 0.0, []
        for a, b in s.edl: s._map.append((a, b, acc)); acc += b - a
        s.voice_end = acc; s.total = acc + tail
        # per paragraph
        s.paras = []
        for pi, p in enumerate(script.paras):
            n = len(p["words"]); wt = [None] * n
            for ui in p["units"]:
                r = res[ui]
                if not r: continue
                u = script.units[ui]
                for pidx, ti in r["pairs"]: wi = u["tok_word"][pidx]; t = s.out(T[ti][1]); wt[wi] = t if wt[wi] is None else min(wt[wi], t)
            known = [i for i in range(n) if wt[i] is not None]
            if not known: s.paras.append(dict(found=False, words=[0.0] * n)); continue
            for i in range(n):                                                # fill unmatched words between their neighbours
                if wt[i] is None:
                    lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
                    if lo is not None and hi is not None: wt[i] = wt[lo] + (wt[hi] - wt[lo]) * (i - lo) / (hi - lo)
                    elif lo is not None: wt[i] = wt[lo] + (i - lo) / PACE
                    else: wt[i] = wt[hi] - (hi - i) / PACE
            for i in range(1, n): wt[i] = max(wt[i], wt[i - 1])
            last_tok = max(T[res[ui]["i1"]][2] for ui in p["units"] if res[ui])
            s.paras.append(dict(found=True, start=wt[0], end=s.out(last_tok), words=wt))
        for i, p in enumerate(s.paras):                                       # a skipped paragraph: zero length, its scene is not shown
            if not p["found"]:
                prev = next((q["end"] for q in reversed(s.paras[:i]) if q.get("found")), 0.0)
                p.update(start=prev, end=prev, words=[prev] * len(script.paras[i]["words"]))
                print(f"!! paragraph {i} not in the recording, its scene is skipped: {script.paras[i]['text'][:60]}")
    def out(s, t):
        """Source seconds -> output seconds (a time inside a cut lands on the cut)."""
        for a, b, o in s._map:
            if t < a: return o
            if t <= b: return o + t - a
        return s.voice_end
    def src(s, t):
        """Output seconds -> source seconds (for pulling the camera frame / audio)."""
        for a, b, o in s._map:
            if t <= o + (b - a): return a + max(0.0, t - o)
        a, b, o = s._map[-1]; return b + (t - o - (b - a))

def selftest():
    """Retakes, a dropped word, extra words, a skipped paragraph, number formats: checks the matcher on a fake recording."""
    sc = Script(load_paragraphs()); w = estimate_transcript(sc)
    # 1) a fluffed first go at paragraph 5, then the full line again
    p5 = [x for x in w if True]; i5 = sum(len(p["words"]) for p in sc.paras[:5])
    fl = [[x[0], x[1], x[2]] for x in w[i5:i5 + 6]]
    shift = fl[-1][2] - fl[0][1] + 0.8
    w2 = w[:i5] + fl + [["sorry", fl[-1][2] + 0.2, fl[-1][2] + 0.5]] + [[a, b + shift, c + shift] for a, b, c in w[i5:]]
    # 2) numbers spoken as digits, an extra "um", one word missing
    w2 = [["15" if a == "fifteen" else a, b, c] for a, b, c in w2]
    k = next(i for i, x in enumerate(w2) if x[0] == "Honestly?"); w2.insert(k, ["um,", w2[k][1] - 0.3, w2[k][1] - 0.1])
    k = next(i for i, x in enumerate(w2) if x[0] == "Phil"); del w2[k]
    # 3) paragraph 25 ("So is this just a Cunha thing?") skipped
    i25 = next(i for i in range(len(w2)) if w2[i][0] == "So" and w2[i + 1][0] == "is" and w2[i + 2][0] == "this"); del w2[i25:i25 + len(sc.paras[25]["words"])]
    tl = Timeline(sc, w2); te = Timeline(sc, w)
    print("estimate total", round(te.total, 1), "s; edited fake recording total", round(tl.total, 1), "s; EDL pieces", len(tl.edl))
    assert len(tl.edl) >= 2, "the fluff was not cut"
    assert abs(tl.paras[5]["end"] - tl.paras[5]["start"] - (te.paras[5]["end"] - te.paras[5]["start"])) < 0.3, "paragraph 5 kept the fluffed take"
    assert not tl.paras[25]["found"] and tl.paras[26]["found"], "skipped paragraph handling"
    print("paragraph 25 found:", tl.paras[25]["found"], "| paragraph 32 starts", round(tl.paras[32]["start"], 2))
    print("selftest OK")

if __name__ == "__main__":
    selftest()

# ------------------------------------------------------------------ a hand-picked take list (the lead picks the takes)
FIX = {"kunio": "Cunha", "kuna": "Cunha", "kunio's": "Cunha's", "kuna's": "Cunha's", "mateusz": "Matheus", "mbappe": "Mbappé",
       "breaking": "braking", "break": "brake", "xg": "xG"}
def fix_words(ws):
    """Whisper's spellings -> the names and words he meant (captions show what he SAID, spelled right)."""
    out = []
    for k, (w, s, e) in enumerate(ws):
        core = w.strip(); m = re.match(r"^(.*?)([.,?!:;]*)$", core); body, tail = m.group(1), m.group(2)
        low = body.lower()
        if low in FIX: body = FIX[low]
        if low == "and" and k + 1 < len(ws) and ws[k + 1][0].strip().lower().startswith("jan"): body = "in"
        w = body + tail
        if out and (w.startswith("-") or w.startswith("%") or (w.startswith(".") and len(w) > 1 and w[1].isdigit())):
            out[-1][0] += w; out[-1][2] = e; continue
        out.append([w, s, e])
    return out

class TakesTimeline(Timeline):
    """Same shape as Timeline, but the EDL is the lead's take list (in play order, any source order); the paragraphs come
    from matching the script against the kept words, and each paragraph's caption words are the words he actually said."""
    def __init__(s, script, raw_words, ranges, tail=2.5):
        s.script = script; edl = []
        for a, b in ranges:
            ws = [w for w in raw_words if w[1] >= a - 0.02 and w[2] <= b + 0.05]
            seg = [ws[0][1] - TK_IN, None]; prev = ws[0]
            for w in ws[1:]:
                if w[1] - prev[2] > TK_GAP:                                      # a pause inside a take: keep 2 x TK_KEEP of it
                    seg[1] = prev[2] + TK_KEEP; edl.append(tuple(seg)); seg = [w[1] - TK_KEEP, None]
                prev = w
            seg[1] = ws[-1][2] + TK_OUT; edl.append(tuple(seg))
        s.edl = edl; acc, s._map = 0.0, []
        for a, b in edl: s._map.append((a, b, acc)); acc += b - a
        s.voice_end = acc; s.total = acc + tail
        kept = []                                                                # every kept word, in output seconds
        for a, b, o in s._map:
            kept += [[w[0], o + w[1] - a, o + w[2] - a] for w in raw_words if w[1] >= a and w[2] <= b + 0.01]
        kept = fix_words(kept); s.words = kept
        T, res = align(script, kept)
        starts = []
        for pi, p in enumerate(script.paras):
            rs = [res[ui] for ui in p["units"] if res[ui]]
            starts.append(min(T[r["i0"]][1] for r in rs) if rs else None)
        s.paras = [dict(found=False, start=0, end=0, words=[], text=[]) for _ in script.paras]
        found = [i for i, t in enumerate(starts) if t is not None]
        for k, i in enumerate(found):                                            # a paragraph owns every word up to the next one
            lo = starts[i] if k else -1.0; hi = starts[found[k + 1]] if k + 1 < len(found) else 1e9
            mine = [w for w in kept if lo - 1e-3 <= w[1] < hi - 1e-3]
            if not mine: continue
            txt = [w[0] for w in mine]; txt[0] = txt[0][:1].upper() + txt[0][1:]
            s.paras[i] = dict(found=True, start=mine[0][1], end=mine[-1][2], words=[w[1] for w in mine], text=txt)
        for i, p in enumerate(s.paras):
            if not p["found"]:
                prev = next((q["end"] for q in reversed(s.paras[:i]) if q["found"]), 0.0)
                p.update(start=prev, end=prev); print(f"!! paragraph {i} not in the takes: {script.paras[i]['text'][:60]}")
    def out(s, t):
        raise NotImplementedError("source -> output is not one-to-one with a take list")
