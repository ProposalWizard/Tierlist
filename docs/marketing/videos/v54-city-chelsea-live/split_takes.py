"""Split Harry's one-take recording of the long script into the files build.py reads (12 Dec 2026).

  python3 split_takes.py <recording.mp4> [--plan]

The recording is one long take: he says "Take N" before each try and "BEST TAKE" after the one to keep.
1. Transcribe it (faster-whisper small.en, word times; the audio is decoded with ffmpeg to numpy).
2. Cut it into tries at each "take <number>" and keep the try just before each "best take" (both markers stripped).
3. Match each kept try to the script sections in guide_voice.LINES (by words in common) and write:
     .recordings/v54-live/<stem>.mp4   for the facecam sections (open, end, outro): picture + sound
     .recordings/v54-live/<stem>.wav   for the voice sections (vo_*)
   A section with no "best take" falls back to his LAST try that matches it, and is listed as such.
--plan prints the matching only. Everything written lands next to Harry's other files and wins over guide/.
"""
import difflib, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../..")
LIVE = os.environ.get("V54_LIVE", REPO + "/.recordings/v54-live")
sys.path.insert(0, HERE)
from guide_voice import LINES, FACECAM

def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())

def transcribe(src):
    cache = src + ".words.json"
    if os.path.exists(cache): return json.load(open(cache))
    from faster_whisper import WhisperModel
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-vn", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    mdl = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
    segs, _ = mdl.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, vad_filter=True, language="en",
                             initial_prompt="Take one. Maresca, Alonso, Palmer, Donnarumma, Colwill, Neto, Rogers, Haaland, Ndiaye, Doku, Martinez. Best take.")
    words = [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]
    json.dump(words, open(cache, "w")); return words

NUM = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen",
       "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty"}
def markers(words):
    """-> list of (kind, i0, i1): 'take' = "take <n>", 'best' = "best take"."""
    out = []; n = [norm(w[2]) for w in words]
    for i in range(len(n) - 1):
        if n[i] == "best" and n[i + 1] in ("take", "takes"): out.append(("best", i, i + 1))
        elif n[i] in ("take", "takes") and (n[i + 1].isdigit() or n[i + 1] in NUM) and not (i > 0 and n[i - 1] == "best"): out.append(("take", i, i + 1))
    return out

def tries(words):
    """Every try = the words between one marker and the next, with flags: best (followed by BEST TAKE)."""
    mk = markers(words); out = []; cuts = [(-1, -1, None)] + [(a, b, k) for k, a, b in mk] + [(len(words), len(words), None)]
    for (a0, b0, k0), (a1, b1, k1) in zip(cuts, cuts[1:]):
        seg = words[b0 + 1:a1]
        if len(seg) < 3: continue
        out.append(dict(words=seg, t0=seg[0][0], t1=seg[-1][1], best=(k1 == "best"), text=" ".join(w[2] for w in seg)))
    return out

def score(text, stem):
    a = [norm(x) for x in text.split() if norm(x)]; b = [norm(x) for x in " ".join(LINES[stem]).split() if norm(x)]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False); m = sum(x.size for x in sm.get_matching_blocks())
    return m / max(1, len(a)), m / max(1, len(b))   # how much of the try is this section, how much of the section the try covers

def assign(trs):
    for t in trs:
        sc = {s: score(t["text"], s) for s in LINES}
        t["stem"] = max(sc, key=lambda s: sc[s][0] + 0.5 * sc[s][1]); t["prec"], t["cover"] = sc[t["stem"]]
    plan, notes = {}, []
    for stem in LINES:
        mine = [t for t in trs if t["stem"] == stem and t["prec"] > 0.45]
        best = [t for t in mine if t["best"]]
        if best:   # one section may be recorded in parts: keep each part's best try, in script order
            plan[stem] = sorted(best, key=lambda t: script_pos(t, stem))
        elif mine:
            full = [t for t in mine if t["cover"] > 0.7] or mine
            plan[stem] = [full[-1]]; notes.append(f"{stem}: no BEST TAKE, used his last {'full ' if full[-1]['cover'] > 0.7 else ''}try ({full[-1]['t0']:.1f}-{full[-1]['t1']:.1f} s)")
        else: notes.append(f"{stem}: NOT RECORDED (guide voice stays)")
    return plan, notes

def script_pos(t, stem):
    b = [norm(x) for x in " ".join(LINES[stem]).split()]; a = [norm(x) for x in t["text"].split()][:4]
    for i in range(len(b)):
        if b[i:i + len(a)] == a: return i
    return difflib.SequenceMatcher(None, b, a).find_longest_match(0, len(b), 0, len(a)).a

# Frame.io 12 Dec ("cut all these types of pauses out", 5517): a silence inside a read longer than 0.5 s keeps only 0.3 s.
# Measured on the audio itself (whisper folds pauses into the word before), voice pieces only, never a face piece.
SILENCE = "silenceremove=stop_periods=-1:stop_duration=0.4:stop_threshold=-40dB:stop_silence=0.25"

def cut(src, stem, parts, video):
    """Join the kept tries of one section (0.25 s of air around each) into LIVE/<stem>.mp4|.wav."""
    tmp = []
    for j, t in enumerate(parts):
        a, b = max(0, t["t0"] - 0.25), t["t1"] + 0.35; o = f"{LIVE}/_part_{stem}_{j}.{'mp4' if video else 'wav'}"
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", t.get("src", src)]
        if video and t.get("dur_") and not t.get("face"): cmd += ["-t", f"{t['dur_']:.3f}"]   # keeps the face file in step with the trimmed voice
        trim = not video and not t.get("face") and not t.get("keep_pauses")
        cmd += (["-vf", "scale=1280:720,fps=30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]
                if video else ["-vn"] + (["-af", SILENCE] if trim else []) + ["-ac", "1", "-ar", "48000"])
        subprocess.run(cmd + [o], check=True); tmp.append(o)
        if not video: t["dur_"] = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", o], capture_output=True, text=True).stdout)
    out = f"{LIVE}/{stem}.{'mp4' if video else 'wav'}"
    if len(tmp) == 1: os.replace(tmp[0], out)
    else:
        lst = f"{LIVE}/_parts_{stem}.txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in tmp))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst] + (["-c", "copy"] if video else []) + [out], check=True)
        for p in tmp + [lst]: os.remove(p)
    return out

def main():
    src = sys.argv[1]; words = transcribe(src); trs = tries(words)
    print(f"{len(words)} words, {len(trs)} tries, {sum(t['best'] for t in trs)} marked BEST TAKE")
    plan, notes = assign(trs)
    for stem, parts in plan.items():
        for t in parts: print(f"{stem:9s} {t['t0']:7.1f}-{t['t1']:7.1f} {'BEST' if t['best'] else 'last'} prec {t['prec']:.2f} cover {t['cover']:.2f} | {t['text'][:110]}")
    for n in notes: print("NOTE", n)
    json.dump({s: [dict(t0=t["t0"], t1=t["t1"], best=t["best"], text=t["text"]) for t in p] for s, p in plan.items()},
              open(f"{LIVE}/takes_plan.json", "w"), indent=1)
    if "--plan" in sys.argv: return
    for stem, parts in plan.items(): print(cut(src, stem, parts, stem in FACECAM))

if __name__ == "__main__" and "--hand" not in sys.argv:
    main()

# ---------- hand plan (12 Dec 2026): Harry records sentence by sentence and talks between takes, so the automatic
# matching above is only a first guess. takes_hand.json lists, per file, the pieces to keep:
#   {"from": "<first words>", "to": "<last words>", "after": <seconds into the recording to start looking>}
# Each piece is found in the word times, cut with a little air, and the pieces are joined in order.
#   python3 split_takes.py <recording.mp4> --hand takes_hand.json
def find_pieces(words, p):
    """Like find_piece, but split at long pauses (unless the piece says "keep_pauses")."""
    one = find_piece(words, p)
    if p.get("keep_pauses"): return [one]
    i = next(k for k, w in enumerate(words) if abs((w[0] - 0.12) - (one["t0"] - 0.25)) < 0.2 or w[0] >= one["t0"] - 0.25 + 0.05)
    j = max(k for k, w in enumerate(words) if w[1] <= one["t1"] + 0.35 + 0.01)
    return _spans(words, i, j)

def find_piece(words, p):
    # tokens with their word index; "68 %" -> "68", empties dropped, "3 -2" -> "3", "2"
    tok = [(k, norm(x)) for k, w in enumerate(words) for x in w[2].split() if norm(x)]
    n = [t for _, t in tok]; fr = [norm(x) for x in p["from"].split() if norm(x)]; to = [norm(x) for x in p["to"].split() if norm(x)]
    try:
        i = next(i for i in range(len(tok)) if words[tok[i][0]][0] >= p.get("after", 0) - 0.3 and n[i:i + len(fr)] == fr)
        j = next(j for j in range(i + len(fr) - 1, len(tok)) if n[j - len(to) + 1:j + 1] == to)
    except StopIteration:
        raise SystemExit(f"not found: {p}")
    i, j = tok[i][0], tok[j][0]
    return _span(words, i, j)

PAUSE = 0.55   # a pause inside a take longer than this is cut down to ~0.3 s (Frame.io 12 Dec: "cut all these types of pauses out")
def _spans(words, i, j):
    """The words i..j as one or more spans, split wherever he pauses for longer than PAUSE."""
    out, k0 = [], i
    for k in range(i, j):
        if words[k + 1][0] - words[k][1] > PAUSE: out.append(_span(words, k0, k)); k0 = k + 1
    return out + [_span(words, k0, j)]

def _span(words, i, j):
    a = words[i][0] - 0.12; b = words[j][1] + 0.22
    if i > 0: a = max(a, (words[i - 1][1] + words[i][0]) / 2)
    if j + 1 < len(words): b = min(b, (words[j][1] + words[j + 1][0]) / 2)
    return dict(t0=a + 0.25, t1=b - 0.35, text=" ".join(w[2] for w in words[i:j + 1]), best=True)   # cut() adds 0.25 / 0.35 back

_AUD = {}
def quiet_split(src, t, gap=0.4, keep=0.08):   # Frame.io dadbffef (v6 170.7 s "cut"): 0.15 s each side still left a 0.6 s pause
    """Frame.io (v5: 108.7 s, 173 s, 278.5 s, "cut"): a to-camera piece is not silence-trimmed (its picture must stay in
    step), so his pauses stayed in. Split it wherever the sound is quiet for `gap` s or more, keeping `keep` s each side.
    Audio and picture are then cut at the same points. -> list of pieces (same shape as t)."""
    import numpy as np
    if src not in _AUD:
        _AUD[src] = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-vn", "-f", "f32le", "-ac", "1",
                                                 "-ar", "16000", "-"], capture_output=True).stdout, dtype=np.float32)
    A = _AUD[src]; a0, b0 = max(0, t["t0"] - 0.25), t["t1"] + 0.35; F = 320   # 20 ms frames
    x = A[int(a0 * 16000):int(b0 * 16000)]; n = len(x) // F
    if n < 10: return [t]
    db = 20 * np.log10(np.sqrt((x[:n * F].reshape(n, F) ** 2).mean(1)) + 1e-9)
    thr = max(-48.0, float(np.percentile(db, 90)) - 28); loud = db > thr
    G = int(round(gap / 0.02)); spans, start, k = [], None, 0
    q = np.concatenate([[True], ~loud, [True]]); runs = []   # quiet runs of G frames or more split the piece
    k = 0
    while k < len(q):
        if q[k]:
            e = k
            while e < len(q) and q[e]: e += 1
            runs.append((k - 1, e - 1)); k = e   # in frame units: quiet frames k-1 .. e-2
        else: k += 1
    cuts = [(a, b) for a, b in runs if b - a >= G or a < 0 or b >= n]
    for (_, b1), (a2, _) in zip(cuts, cuts[1:]): spans.append((max(0, b1), min(n, a2)))
    if len(spans) == 1 and spans[0][0] * 0.02 < gap and (n - spans[0][1]) * 0.02 < gap: return [t]
    out = []
    for k, e in spans:
        a = a0 + max(0, k * 0.02 - keep); b = a0 + min(n * 0.02, e * 0.02 + keep)
        if b - a < 0.2: continue
        out.append(dict(t, t0=a + 0.25, t1=b - 0.35, hide=b - a < 1.2))   # a bit under 1.2 s is heard, not shown (1.2 s rule)
    return out or [t]

def hand(src, plan_file):
    words = transcribe(src); plan = json.load(open(plan_file))
    for stem, pieces in plan.items():
        if stem.startswith("_"): continue
        if "--only" in sys.argv and stem not in sys.argv[sys.argv.index("--only") + 1].split(","): continue
        parts = []
        for p in pieces:   # a piece may come from another recording (re-records): "src" relative to the main one's folder
            ps = os.path.join(os.path.dirname(os.path.dirname(src)), p["src"]) if p.get("src") else src
            got = find_pieces(transcribe(ps) if ps != src else words, p)
            if p.get("pad_start"): got[0]["t0"] -= p["pad_start"]   # whisper put the first word late (v7: "You" was clipped)
            for t in got:
                t["src"] = ps; t["face_"] = bool(p.get("face")); parts.append(t)
        for t in parts: t["face"] = t.pop("face_", False)
        parts = [q for t in parts for q in (quiet_split(t["src"], t) if t["face"] and stem not in FACECAM else [t])]
        for t in parts: print(f"{stem:9s} {t['t0'] - 0.25:7.2f}-{t['t1'] + 0.35:7.2f} {'FACE' if t['face'] else '    '} | {t['text']}")
        if "--plan" in sys.argv: continue
        print(cut(src, stem, parts, stem in FACECAM))
        fj = f"{LIVE}/{stem}.face.json"
        if stem not in FACECAM and any(t["face"] for t in parts):
            # lines he said to camera (Frame.io 12 Dec: "whenever I said I'm gonna do it to camera it's usable"): the same cut as
            # video, plus where in the voice file his face should show
            print(cut(src, stem + "_v", parts, True)); rng, acc = [], 0.0
            for t in parts:
                d = t.get("dur_") or (t["t1"] + 0.35) - (t["t0"] - 0.25)
                if t["face"] and not t.get("hide"): rng.append([round(acc + 0.1, 2), round(acc + d - 0.1, 2)])
                acc += d
            json.dump(rng, open(fj, "w"))
        elif os.path.exists(fj): os.remove(fj)

if __name__ == "__main__" and "--hand" in sys.argv:
    hand(sys.argv[1], sys.argv[sys.argv.index("--hand") + 1])
