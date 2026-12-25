"""v55 long: the ONE timings table (port of v32 timings.py). Every scene, caption and the music duck read their times
from here, so a new voice (Harry's take) re-times the whole video with one command.
  python3 timings55.py [voice folder]     -> .recordings/v55-slip2/timings.json + voice.wav
A voice folder holds lines.json ([key, chapter, caption text], ...) and one audio file per line (lines/L01.mp3|wav|m4a).
Word times: LNN.json (ElevenLabs alignment) if it is there, else faster_whisper. Gaps are set here, not by the files.
  python3 timings55.py --clone            -> v4 (18 Dec 2026): Harry's ElevenLabs voice clone (vo55.py --clone). Each line trimmed
                                             (0.04 s lead, 0.12 s tail so no word is clipped), EQ-matched to his REAL recorded voice
                                             (v56 v6, 1/3 octave, +-6 dB, the same match as v56 v7), lines evened (+-3 dB), voice set
                                             to -21.5 LUFS. Writes ONLY to .recordings/v55-slip2/v4/ (V55_RUN): v3.1's files are untouched.
  python3 timings55.py --v5               -> v5 (18 Dec 2026): the new opening, GUIDE voice for every line (Harry: "the voice sucks", so
                                             no clone; he records it himself). Voice folder .recordings/v55-slip2/vo_v5 (vo55.py <that folder>:
                                             v3.1's guide lines linked in, only new keys made). A 0.25 s beat after each name in O2 so every
                                             3D player beat is over 1.2 s. Writes ONLY to .recordings/v55-slip2/v5/.
  python3 timings55.py --v6               -> v6 (24 Dec 2026): the case re-script, guide voice, .recordings/v55-slip2/vo_v6 -> .recordings/v55-slip2/v6/.
  V55_RUN=<dir> python3 timings55.py <voice folder>   -> timings.json + voice.wav into <dir> (drop_in.py uses this: never REC itself)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + "/../../v32-raphinha-explainer/long")
import timings as T32                      # load_audio, words_from_alignment, words_from_whisper, map_words
import numpy as np, soundfile as sf
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
SR = T32.SR
LEAD = 0.35            # the 3D is already moving under the first word
GAP, GAP_Q, GAP_CHAPTER, GAP_LAST, TAIL = 0.36, 0.5, 1.45, 0.6, 6.0    # TAIL: the end-screen hold for YouTube's end cards
AFTER = {"H1": 0.15, "O1": 0.1, "C2": 0.4, "L28": 0.5, "L34": 0.8, "L35": 0.4,          # a picture beat after these lines (names, the slip, the post)
         # 17 Dec: reading time on the comment cards (the comments are the spine; they must be readable, not flashed)
         "P2": 0.5, "P3": 0.4, "P4": 0.6, "C1": 0.2, "C3": 0.9, "C4": 0.9, "C5": 0.6, "C6": 1.2, "C7": 1.2, "L08": 0.6, "E1": 0.4,
         "E2": 1.6, "X1": 0.6, "X2": 0.9, "X3": 1.4, "X4": 0.8, "L27": 0.6, "X5": 2.0, "X6": 1.4, "X7": 0.9, "J1": 2.2, "L30": 0.6, "Z1": 0.6}

def heard(f):
    """Word times by whisper, kept beside the recording (KEY.heard.json) so fit55.py's extra turns take seconds; a new recording is heard again."""
    c = os.path.splitext(f)[0] + ".heard.json"; st = os.stat(f); tag = [st.st_size, st.st_mtime]
    if os.path.exists(c):
        d = json.load(open(c))
        if d["file"] == tag: return [tuple(w) for w in d["words"]]
    w = [(a, float(b), float(e)) for a, b, e in T32.words_from_whisper(f)]; json.dump(dict(file=tag, words=w), open(c, "w")); return w

def hold(x, words, idx, extra):
    """A longer pause before word idx (or after the last word when idx is None): cut at the quietest 10 ms between the two words, so no word is
    clipped. -> (audio, words, how loud the cut point is against the line, dB: over -20 means he ran the two words together)."""
    h = int(0.01 * SR); lo, hi = (len(x) - 2 * h, len(x)) if idx is None else (int(max(0, words[idx - 1][2] - 0.10) * SR), int((words[idx][1] + 0.05) * SR))
    lo = min(lo, max(0, hi - 2 * h)); e = [float(np.sqrt(np.mean(x[i:i + h] ** 2)) + 1e-9) for i in range(lo, max(lo + 1, hi - h), h // 2)]; c = lo + int(np.argmin(e)) * (h // 2) + h // 2
    q = 20 * np.log10(min(e) / (np.sqrt(np.mean(x ** 2)) + 1e-9)); a, b = x[:c].copy(), x[c:].copy(); f = min(int(0.008 * SR), len(a), len(b))
    if f: a[-f:] *= np.linspace(1, 0, f); b[:f] *= np.linspace(0, 1, f)
    n = len(words) if idx is None else idx; return np.concatenate([a, np.zeros(int(extra * SR), np.float32), b]), words[:n] + [(w, s + extra, t + extra) for w, s, t in words[n:]], q

def build(folder, out_dir=REC, after=None, beats=None, keys=None):
    """beats: {line key: [[word index or None, seconds], ...]}: pauses made longer so that no shot is under 1.2 s (fit55.py works them out).
    keys: only these lines, in this order (the short's two versions share one voice folder)."""
    after = AFTER if after is None else after
    lines = json.load(open(os.path.join(folder, "lines.json"))); lines = lines if keys is None else [next(l for l in lines if l[0] == k) for k in keys]; rows = []; t = LEAD; voice = []
    for n, (key, chapter, text) in enumerate(lines):
        f = next((os.path.join(folder, d, key + e) for d in ("lines", "") for e in (".wav", ".mp3", ".m4a")
                  if os.path.exists(os.path.join(folder, d, key + e))), None)
        if f is None: raise SystemExit(f"no audio for {key} in {folder}")
        x = T32.load_audio(f); dur = len(x) / SR; aj = os.path.splitext(f)[0] + ".json"
        spoken = T32.words_from_alignment(json.load(open(aj))) if os.path.exists(aj) else heard(f)
        words = T32.map_words(text, spoken, dur)
        for idx, extra in sorted((beats or {}).get(key, []), key=lambda b: 1e9 if b[0] is None else b[0], reverse=True):
            x, words, q = hold(x, words, idx, extra); dur = len(x) / SR
            print(f"   {key}: +{extra:.2f} s before '{words[idx][0] if idx is not None else 'the end'}'" + ("  CHECK BY EAR: he runs these two words together" if q > -20 else ""))
        if n:
            prev = rows[-1]
            g = GAP_CHAPTER if chapter != prev["chapter"] else GAP_Q if prev["text"].rstrip().endswith("?") else GAP
            if n == len(lines) - 1: g = max(g, GAP_LAST)
            t += g + after.get(prev["key"], 0.0)
        rows.append(dict(key=key, chapter=chapter, text=text, file=f, start=round(t, 3), dur=round(dur, 3),
                         words=[(w, round(a, 3), round(b, 3)) for w, a, b in words]))
        voice.append((t, x)); t += dur
    total = t + TAIL; v = np.zeros(int(total * SR) + SR, np.float32)
    for t0, x in voice: i = int(t0 * SR); v[i:i + len(x)] += x
    os.makedirs(out_dir, exist_ok=True); sf.write(out_dir + "/voice.wav", v, SR)
    out = dict(folder=os.path.abspath(folder), total=round(total, 3), tail=TAIL, lines=rows)
    json.dump(out, open(out_dir + "/timings.json", "w"), indent=1)
    print(f"{len(rows)} lines, voice {sum(r['dur'] for r in rows):.1f} s, video {total:.1f} s ({int(total // 60)}:{total % 60:04.1f})")

# ================================================================== v4: Harry's voice CLONE
RUN4 = REC + "/v4"; VO_CLONE = REC + "/vo_clone"; CLONE_LUFS = -21.5
BEAT = {"C2": 0.25}     # silence added after each full stop inside the line: the clone reads the 8 names faster than the name cards (v3.1: ~0.85 s a name)
def _beats(y, al, extra):
    """Insert `extra` s of silence in the middle of each gap after a '.' inside the line; move the alignment with it."""
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    cuts = [(en[i] + st[j]) / 2 for i, c in enumerate(ch) if c == "." for j in [next((j for j in range(i + 1, len(ch)) if not ch[j].isspace()), None)] if j is not None]
    for t in sorted(cuts, reverse=True):
        n = int(t * SR); y = np.concatenate([y[:n], np.zeros(int(extra * SR), np.float32), y[n:]])
        al["character_start_times_seconds"] = st = [a + extra if a >= t else a for a in st]
        al["character_end_times_seconds"] = en = [b + extra if b > t else b for b in en]
    return y, al
HARRY = os.path.abspath(REC + "/../v56-mbappe-chop")        # his real recorded voice: v56 v6 (timings_v6.json + voice.wav), read only
def _lufs(x):
    import subprocess, tempfile
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, x, SR, subtype="FLOAT")
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f.name, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def _trim(x, thr=-42, lead=0.04, tail=0.12):
    hop = int(0.01 * SR); n = len(x) // hop; e = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9); on = np.where(e > thr)[0]
    a = max(0, on[0] * hop - int(lead * SR)); b = min(len(x), (on[-1] + 1) * hop + int(tail * SR)); y = x[a:b].copy()
    f = int(0.006 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return y, a / SR
def clone():
    import importlib.util                                    # eq_match / _speech: the v56 v7 clone-to-Harry match, reused (not copied);
    sp_ = importlib.util.spec_from_file_location("timings56", HERE + "/../../v56-mbappe-chop/long/timings.py")   # by path: "timings" is v32's
    T56 = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(T56)
    from scipy.signal import fftconvolve
    lines = json.load(open(VO_CLONE + "/lines.json")); os.makedirs(RUN4 + "/lines", exist_ok=True)
    xs = {k: _trim(T32.load_audio(f"{VO_CLONE}/lines/{k}.mp3")) for k, _, _ in lines}
    tj6 = json.load(open(HARRY + "/timings_v6.json")); v6, _ = sf.read(HARRY + "/voice.wav", dtype="float32")
    a38 = int([l for l in tj6["lines"] if l["key"] == "L38"][0]["start"] * SR)
    taps, f, g = T56.eq_match(T56._speech(np.concatenate([x for x, _ in xs.values()])), T56._speech(v6[:a38]))
    print("EQ to Harry's real voice (dB):", " ".join(f"{int(fc)}Hz {g[np.argmin(abs(f - fc))]:+.1f}" for fc in (100, 200, 400, 800, 1600, 3200, 6400, 10000)))
    ys = {}
    for k, (x, off) in xs.items():
        y = fftconvolve(x, taps)[1023: 1023 + len(x)].astype(np.float32); sp = T56._speech(y)
        ys[k] = (y, off, 20 * np.log10(np.sqrt(np.mean(sp ** 2)) + 1e-9))
    med = float(np.median([r for _, _, r in ys.values()]))
    for k, (y, off, r) in ys.items():
        y = y * 10 ** (float(np.clip(med - r, -3, 3)) / 20)                     # even the lines, gently
        d = json.load(open(f"{VO_CLONE}/lines/{k}.json")); al = d["alignment"]
        for key in ("character_start_times_seconds", "character_end_times_seconds"): al[key] = [max(0.0, t - off) for t in al[key]]
        if k in BEAT: y, d["alignment"] = _beats(y.astype(np.float32), al, BEAT[k])
        sf.write(f"{RUN4}/lines/{k}.wav", y, SR, subtype="FLOAT"); json.dump(d, open(f"{RUN4}/lines/{k}.json", "w"))
    json.dump(lines, open(RUN4 + "/lines.json", "w"), indent=0, ensure_ascii=False)
    build(RUN4, RUN4)
    v, _ = sf.read(RUN4 + "/voice.wav", dtype="float32"); gn = CLONE_LUFS - _lufs(v); v = v * 10 ** (gn / 20)
    v = v / max(1.0, np.abs(v).max() / 0.97); sf.write(RUN4 + "/voice.wav", v, SR)
    tj = json.load(open(RUN4 + "/timings.json")); tj["source"] = "Harry's ElevenLabs voice clone (vo55.py --clone), EQ-matched to his v56 v6 voice"
    json.dump(tj, open(RUN4 + "/timings.json", "w"), indent=1)
    print(f"voice {_lufs(v):.1f} LUFS (gain {gn:+.1f} dB), lines evened around {med:.1f} dB -> {RUN4}")

# ================================================================== v5: the new opening, guide voice
RUN5 = REC + "/v5"; VO5 = REC + "/vo_v5"
BEAT5 = {"O2": 0.25}    # Mbappé, Pulisic, Dzeko, Welbeck: one 3D beat each, every beat over 1.2 s
def v5(VO5=VO5, RUN5=RUN5, after=None, note="guide voice (vo55.py default, ElevenLabs Axell), v5 opening"):
    lines = json.load(open(VO5 + "/lines.json")); os.makedirs(RUN5 + "/lines", exist_ok=True)
    for k, _, _ in lines:
        src = os.path.realpath(f"{VO5}/lines/{k}.mp3"); js = os.path.realpath(f"{VO5}/lines/{k}.json")
        for e in (".wav", ".mp3", ".json"):
            if os.path.lexists(f"{RUN5}/lines/{k}{e}"): os.remove(f"{RUN5}/lines/{k}{e}")
        if k in BEAT5:
            d = json.load(open(js)); y, d["alignment"] = _beats(T32.load_audio(src).astype(np.float32), d["alignment"], BEAT5[k])
            sf.write(f"{RUN5}/lines/{k}.wav", y, SR, subtype="FLOAT"); json.dump(d, open(f"{RUN5}/lines/{k}.json", "w"))
        else: os.symlink(src, f"{RUN5}/lines/{k}.mp3"); os.symlink(js, f"{RUN5}/lines/{k}.json")
    json.dump(lines, open(RUN5 + "/lines.json", "w"), indent=0, ensure_ascii=False)
    build(RUN5, RUN5, after)
    tj = json.load(open(RUN5 + "/timings.json")); tj["source"] = note
    json.dump(tj, open(RUN5 + "/timings.json", "w"), indent=1)

# ================================================================== v6: the case (24 Dec 2026). Beats are for the picture, not for reading cards
AFTER6 = {"H1": 0.15, "O1": 0.1, "O3b": 0.15, "Q1": 0.25, "N2": 0.3, "N3": 0.5, "N4": 0.1, "L15": 0.3, "L24": 0.2, "L30": 0.3, "L34": 0.8, "N10": 1.6}
def v6(): v5(REC + "/vo_v6", REC + "/v6", AFTER6, "guide voice (vo55.py default, ElevenLabs Axell), v6 script")

if __name__ == "__main__":
    if "--clone" in sys.argv: clone()
    elif "--v5" in sys.argv: v5()
    elif "--v6" in sys.argv: v6()
    else:
        fo = sys.argv[1] if len(sys.argv) > 1 else REC + "/voice"
        is6 = any(k == "N10" for k, _, _ in json.load(open(fo + "/lines.json")))       # Harry's take of the v6 script: the v6 beats
        ft = os.environ.get("V55_RUN", REC) + "/fit.json"; ft = json.load(open(ft)) if os.path.exists(ft) else {}
        af = dict(AFTER6 if is6 else AFTER)
        for k, x in ft.get("after", {}).items(): af[k] = af.get(k, 0.0) + x
        build(fo, os.environ.get("V55_RUN", REC), af, ft.get("beats"))
