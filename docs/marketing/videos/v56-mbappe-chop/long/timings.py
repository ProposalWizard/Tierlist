"""v56 long: ONE timings table from the voice. Every scene, caption and the chapter bar are timed from it, so a new
voice (Harry's recording) re-times the whole video.

  python3 timings.py                      # the guide voice (.recordings/v56-mbappe-chop/vo, ElevenLabs alignment)
  python3 timings.py <folder>             # Harry's voice: <folder>/L01.wav ... L35.wav (wav/mp3/m4a), faster_whisper word times
  python3 timings.py --harry              # v5: Harry's facecam recording, the takes in harry_takes.py (cut on silence,
                                          # long pauses closed, cleaned, room tone under the gaps, same loudness as v4's voice)
  python3 timings.py --clone              # v7: Harry's ElevenLabs voice clone (vo.py --clone) for every line, his REAL L38 facecam
                                          # line cut from v6's voice (lip sync); clone EQ/level matched to his v6 voice chain
-> .recordings/v56-mbappe-chop/timings.json + voice.wav (48 kHz mono); --clone writes to .recordings/v56-mbappe-chop/v7/ (V56_RUN)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
SR = 48000
LEAD, GAP, GAP_CHAPTER, AFTER = 0.3, 0.24, 0.55, 1.6       # silence before the first line, between lines, at a chapter change, after the last
L = json.load(open(HERE + "/lines.json"))
# v3: extra silence before a line, for a picture beat with no voice (Harry v2 notes: the L04 rewind; the riser before the reveal)
PAUSE = {"L03": 0.3, "L04": 0.6, "L34": 0.7}

def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def trim(x, thr_db=-42):
    """Cut silence off both ends (10 ms loudness), keep 40 ms of room."""
    hop = int(0.01 * SR); n = len(x) // hop; e = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    on = np.nonzero(e > thr_db)[0]
    if not len(on): return x, 0.0
    a = max(0, on[0] * hop - int(0.04 * SR)); b = min(len(x), (on[-1] + 1) * hop + int(0.04 * SR)); return x[a:b], a / SR

def words_eleven(key, text, off, vo="vo"):
    """Word times from ElevenLabs' character alignment; the caption words are the script's words (same count)."""
    d = json.load(open(f"{REC}/{vo}/{key}.json")); al = d["alignment"]; ch = al["characters"]; st = al["character_start_times_seconds"]; en = al["character_end_times_seconds"]
    spans, cur = [], None
    for c, a, b in zip(ch, st, en):
        if c.isspace():
            if cur: spans.append(cur); cur = None
        else: cur = [cur[0], b] if cur else [a, b]
    if cur: spans.append(cur)
    tw = text.split()
    if len(spans) != len(tw): print(f"!! {key}: {len(spans)} spoken words vs {len(tw)} script words", file=sys.stderr)
    spans = (spans + [spans[-1]] * len(tw))[: len(tw)]
    return [[w, max(0.0, a - off), max(0.0, b - off)] for w, (a, b) in zip(tw, spans)]

_WM = []
def words_whisper(path, text, off):
    """Harry's take: whisper word times, mapped onto the script words in order (no prompt: rule 8b.9)."""
    import difflib
    from faster_whisper import WhisperModel
    if not _WM: _WM.append(WhisperModel("small.en", device="cpu", compute_type="int8"))
    pcm = load(path)[:: SR // 16000] if SR % 16000 == 0 else load(path)
    segs, _ = _WM[0].transcribe(pcm, language="en", word_timestamps=True, condition_on_previous_text=False)
    heard = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
    norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
    tw = text.split(); sm = difflib.SequenceMatcher(None, [norm(w) for w in tw], [norm(h[0]) for h in heard])
    t = [None] * len(tw)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): t[a + k] = heard[b + k][1:]
    last = (0.0, 0.0); total = len(pcm) / 16000
    for i in range(len(t)):                                       # words whisper missed: spread between the neighbours
        if t[i] is None:
            nxt = next((x for x in t[i + 1:] if x), (total, total)); t[i] = (last[1], last[1] + max(0.08, (nxt[0] - last[1]) / 2))
        last = t[i]
    return [[w, max(0.0, a - off), max(0.0, b - off)] for w, (a, b) in zip(tw, t)]

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    out, voice, T = [], [np.zeros(int(LEAD * SR), np.float32)], LEAD
    for i, (key, chap, text) in enumerate(L):
        if src:
            p = next((f"{src}/{key}.{e}" for e in ("wav", "mp3", "m4a") if os.path.exists(f"{src}/{key}.{e}")), None)
            if not p: raise SystemExit(f"missing {key} in {src}")
        else: p = f"{REC}/vo/{key}.mp3"
        x, off = trim(load(p))
        ws = words_whisper(p, text, off) if src else words_eleven(key, text, off)
        if i and chap != L[i - 1][1]:                              # a longer breath at each chapter change
            voice.append(np.zeros(int((GAP_CHAPTER - GAP) * SR), np.float32)); T += GAP_CHAPTER - GAP
        if key in PAUSE: voice.append(np.zeros(int(PAUSE[key] * SR), np.float32)); T += PAUSE[key]
        if i == len(L) - 1:                                        # the last line gets room (§6)
            voice.append(np.zeros(int(0.2 * SR), np.float32)); T += 0.2
        dur = len(x) / SR
        out.append(dict(key=key, chapter=chap, text=text, start=round(T, 3), dur=round(dur, 3), words=[[w, round(a, 3), round(b, 3)] for w, a, b in ws]))
        voice += [x, np.zeros(int(GAP * SR), np.float32)]; T += dur + GAP
    voice.append(np.zeros(int(AFTER * SR), np.float32)); T += AFTER
    v = np.concatenate(voice); sf.write(REC + "/voice.wav", v, SR)
    json.dump(dict(lines=out, total=round(len(v) / SR, 3), source=src or "guide (ElevenLabs Axell)"), open(REC + "/timings.json", "w"), indent=1)
    print(f"{len(out)} lines, total {len(v) / SR:.1f} s -> {REC}/timings.json")

# ================================================================== v5: Harry's real voice from his facecam recording
HV = REC + "/harry"                         # raw48.wav (his sound), clean48.wav, words.json (whisper, whole recording)
V4_LUFS = -21.5                             # v4's guide voice.wav, measured (ebur128) before it was replaced
SIL_DB, MAXP, KEEPP = -50.0, 0.45, 0.3      # v6 (Harry: "remove pauses"): tighter      # silence under -50 dB (10 ms; breaths fall under it); a pause over 0.6 s inside a line -> 0.42 s
CLEAN = ("highpass=f=75,afftdn=nr=10:nf=-48:tn=1,equalizer=f=220:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.4:g=1.2,"
         "equalizer=f=420:t=q:w=1.0:g=-2.5,acompressor=threshold=-24dB:ratio=2.5:attack=12:release=220:makeup=2,"
         "agate=threshold=0.018:ratio=2.5:range=0.18:attack=2:release=70")   # v6: the expander cuts his room's tail between words (Harry: "weird audio echo"); 420 Hz dip = less box
ROOM = (287.2, 293.6)
END_SCREEN = 3.6                            # Harry's note: the YouTube end screen, up for 20 s after his last word
_K = ["konsa"]; ALIAS = {**{k: _K for k in ("concert", "konser", "konza", "conza", "konta", "const", "conces", "concer", "console")},
    "cavadio": ["gvardiol"], "gradio": ["gvardiol"], "vardio": ["gvardiol"], "josco": ["joko"], "joko": ["joko"], "esri": ["ezri"],
    "9th": ["ninth"], "19": ["nineteen"], "78th": ["seventyeighth"], "28": ["twentyeight"], "77": ["seventyseven"], "33": ["thirtythree"],
    "2025": ["twenty", "twentyfive"], "2016": ["twentysixteen"], "8th": ["eighth"], "halftime": ["halftime"], "half": ["half"], "time": ["time"],
    "gillian": ["kylian"], "called": ["curled"], "hattrick": ["hattrick"], "hat": ["hattrick"], "trick": [], "sidebyside": ["side", "by", "side"],
    "by": ["by"], "three": ["threeone"], "one": ["one"], "raya": ["raya"], "right": ["right"], "slashes": ["slices"], "breaking": ["braking"], "break": ["brake"],
    "say": ["stay"], "mbappes": ["mbappés"], "from": ["from"]}                       # his quietest stretch (between takes 13 and 13 again): room tone for the gaps

def harry():
    import difflib, harry_takes as HT
    if not os.path.exists(HV + "/clean48.wav"):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", HV + "/raw48.wav", "-af", CLEAN, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", HV + "/clean48.wav"], check=True)
    x, _ = sf.read(HV + "/clean48.wav", dtype="float32")
    hop = int(0.01 * SR); n = len(x) // hop; e = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    E = lambda t: e[min(n - 1, max(0, int(t * 100)))]
    allw = json.load(open(HV + "/words.json"))
    room = x[int(ROOM[0] * SR): int(ROOM[1] * SR)]
    def fill(dur):
        k = int(dur * SR); return np.resize(room, k).copy() if k > 0 else np.zeros(0, np.float32)
    out, voice, T, edl = [], [fill(LEAD)], LEAD, []
    prev_end_src = None
    for i, (key, chap, text) in enumerate(L):
        a, b = HT.TAKES[key]
        ws = [w for w in allw if a - 0.05 <= (w[1] + w[2]) / 2 <= b]
        nxt = [w for w in allw if w[1] > b - 0.3 and w not in ws]
        w0, w1 = ws[0][1], ws[-1][2]
        s0 = max(a, w0 - 0.4) if key not in ("L36",) else a      # (whisper lumped "And Mbappé" into one long word there)
        t = min(w0 + 0.05, b) if key not in ("L36",) else a + 0.05
        while t > s0 and E(t - 0.01) > SIL_DB: t -= 0.01
        s0 = max(a, t - 0.05)
        while s0 < w1 - 0.2 and E(s0) < SIL_DB and E(s0 + 0.05) < SIL_DB: s0 += 0.01   # v6: whisper stretches a first word over silence (L18 began with 0.9 s of nothing)
        s0 = max(a, s0 - 0.04)
        if prev_end_src is not None and abs(s0 - prev_end_src) < 2 and s0 < prev_end_src: s0 = prev_end_src   # v6: never replay the last line's tail (the echo at 4.6 s and 85 s)
        t = w1 - 0.05
        lim = min(b, nxt[0][1] + 0.05) if nxt else b
        while t < lim and E(t) > SIL_DB: t += 0.01
        s1 = min(b, t + 0.12)                                    # v6: 0.07 -> 0.12, the expander shortens tails
        if nxt and nxt[0][1] - w1 < 0.4:                              # the next word runs straight on: cut at the quietest point
            g0, g1 = int((w1 - 0.12) * 100), int(min(b, nxt[0][1] + 0.08) * 100); s1 = (g0 + int(np.argmin(e[g0:g1]))) / 100
        # pieces: close any pause over MAXP inside the line (not on a facecam line: his face would jump)
        pieces, cur = [], s0; q = int(s0 * 100)
        if key not in HT.FACE:
            j = q
            while j < int(s1 * 100):
                if e[j] < SIL_DB:
                    k = j
                    while k < int(s1 * 100) and e[k] < SIL_DB: k += 1
                    if (k - j) / 100 > MAXP and j > q + 5 and k < int(s1 * 100) - 5:
                        m = (k - j) / 100; cut_a = j / 100 + KEEPP / 2; cut_b = k / 100 - KEEPP / 2
                        pieces.append((cur, cut_a)); cur = cut_b
                    j = k
                else: j += 1
        pieces.append((cur, s1))
        # the gap before this line: his own pause if the take runs on, else GAP; plus a chapter breath and the picture beats
        if i:
            g = GAP
            if prev_end_src is not None and 0 < s0 - prev_end_src < 1.5: g = float(np.clip(s0 - prev_end_src, 0.16, 0.32))
            if chap != L[i - 1][1]: g = GAP_CHAPTER
            g += PAUSE.get(key, 0.0)
            if i == len(L) - 1: g += 0.15                         # the last line gets room (§6)
            voice.append(fill(g)); T += g
        prev_end_src = s1
        start = T; tl = []
        for pa, pb in pieces:
            seg = x[int(pa * SR): int(pb * SR)].copy(); f = int(0.008 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
            tl.append([round(pa, 3), round(pb, 3), round(T, 3)]); voice.append(seg); T += len(seg) / SR
        def m(ts):                                                 # source time -> seconds into this line
            for pa, pb, t0 in tl:
                if ts <= pb: return max(0.0, t0 + max(0.0, ts - pa) - start)
            return tl[-1][2] + (tl[-1][1] - tl[-1][0]) - start
        # caption words = the line's words (his wording, lines.json), times from whisper, matched in order
        norm = lambda z: re.sub(r"[^a-z0-9]", "", z.lower())
        ws2 = []
        for w in ws:                                               # whisper's digits and name spellings -> the script's tokens
            parts = ALIAS.get(norm(w[0]), [norm(w[0])])
            if not parts: continue
            d_ = (w[2] - w[1]) / len(parts)
            ws2 += [[p_, w[1] + d_ * j, w[1] + d_ * (j + 1)] for j, p_ in enumerate(parts)]
        ws = ws2
        tw = text.split(); hw = [w[0] for w in ws]; sm = difflib.SequenceMatcher(None, [norm(w) for w in tw], hw, autojunk=False)
        tt = [None] * len(tw)
        for p_, q_, n_ in sm.get_matching_blocks():
            for k in range(n_): tt[p_ + k] = (ws[q_ + k][1], ws[q_ + k][2])
        got = sum(v is not None for v in tt); last = (s0, s0)
        for k in range(len(tt)):
            if tt[k] is None:
                nx = next((v for v in tt[k + 1:] if v), (s1, s1)); tt[k] = (last[1], last[1] + max(0.08, (nx[0] - last[1]) / 2))
            last = tt[k]
        words = [[w, round(m(p), 3), round(m(q), 3)] for w, (p, q) in zip(tw, tt)]
        out.append(dict(key=key, chapter=chap, text=text, start=round(start, 3), dur=round(T - start, 3), words=words, src=tl, matched=f"{got}/{len(tw)}"))
        if got < len(tw) * 0.8: print(f"?  {key}: only {got}/{len(tw)} words matched to whisper", file=sys.stderr)
    voice.append(fill(END_SCREEN + 0.12)); T += END_SCREEN + 0.12
    v = np.concatenate(voice).astype(np.float32); sf.write(REC + "/voice_pre.wav", v, SR, subtype="FLOAT")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", REC + "/voice_pre.wav", "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    lu = float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1]); v = v * 10 ** ((V4_LUFS - lu) / 20)
    v = v / max(1.0, np.abs(v).max() / 0.97); sf.write(REC + "/voice.wav", v, SR); os.remove(REC + "/voice_pre.wav")
    json.dump(dict(lines=out, total=round(len(v) / SR, 3), source="Harry, mb-facecam (harry_takes.py)", face=HT.FACE), open(REC + "/timings.json", "w"), indent=1)
    print(f"{len(out)} lines, total {len(v) / SR:.1f} s, voice {lu:.1f} -> {V4_LUFS} LUFS -> {REC}/timings.json")

# ================================================================== v7: Harry's voice CLONE (ElevenLabs IVC, multilingual_v2)
RUN7 = REC + "/v7"
V6_TJ, V6_VOICE = REC + "/timings_v6.json", REC + "/voice.wav"     # v6 (his real voice): read only, never written here
def _lufs(v):
    p = RUN7 + "/_lufs.wav"; sf.write(p, v, SR, subtype="FLOAT")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(p); return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def _speech(v, rel=-30):
    hop = int(0.02 * SR); n = len(v) // hop; fr = v[: n * hop].reshape(n, hop); e = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    return fr[e > e.max() + rel].ravel()
def _ltas(x):
    from scipy.signal import welch
    f, p = welch(x, SR, nperseg=4096); return f, 10 * np.log10(p + 1e-14)
def eq_match(clone_sp, harry_sp):
    """A smooth EQ (1/3 octave, clipped to +-6 dB, 70 Hz-12 kHz) that gives the clone his v6 voice's long-term tone."""
    from scipy.signal import firwin2
    f, a = _ltas(clone_sp); _, b = _ltas(harry_sp); d = b - a
    cs = np.zeros_like(d)
    for i, fc in enumerate(f):
        m = (f >= fc / 2 ** (1 / 6)) & (f <= fc * 2 ** (1 / 6)) if fc > 0 else (f < 20); cs[i] = d[m].mean()
    band = (f >= 70) & (f <= 12000); ref = np.average(cs[band], weights=1 / np.maximum(f[band], 70))   # level-neutral (loudness is set after)
    g = np.clip(cs - ref, -6, 6); g[f < 70] = g[band][0]; g[f > 12000] = g[band][-1]
    taps = firwin2(2047, f / (SR / 2), 10 ** (g / 20)); return taps, f, g
def clone():
    from scipy.signal import fftconvolve
    os.makedirs(RUN7, exist_ok=True)
    tj6 = json.load(open(V6_TJ)); v6, _ = sf.read(V6_VOICE, dtype="float32"); l38 = [l for l in tj6["lines"] if l["key"] == "L38"][0]
    a38, b38 = int(l38["start"] * SR), int((l38["start"] + l38["dur"]) * SR)
    real38 = v6[a38:b38].copy(); tail = v6[b38: b38 + int((END_SCREEN + 0.12) * SR)].copy()        # his line + his own room after it
    room = tail[int(1.0 * SR):]                                                                     # his room tone (well after his last word)
    harry_sp = _speech(v6[: a38])                                                                   # his v6 voice, the lines before L38
    xs = {k: trim(load(f"{REC}/vo_clone/{k}.mp3"))  for k, _, _ in L if k != "L38"}
    taps, f, g = eq_match(_speech(np.concatenate([x for x, _ in xs.values()])), harry_sp)
    print("EQ to his v6 tone (dB):", " ".join(f"{int(fc)}Hz {g[np.argmin(abs(f - fc))]:+.1f}" for fc in (100, 200, 400, 800, 1600, 3200, 6400, 10000)))
    out, voice, T = [], [np.zeros(int(LEAD * SR), np.float32)], LEAD
    for i, (key, chap, text) in enumerate(L):
        if i:
            g_ = GAP_CHAPTER if chap != L[i - 1][1] else GAP
            g_ += PAUSE.get(key, 0.0) + (0.15 if i == len(L) - 1 else 0.0)                          # same beats as v6
            voice.append(np.zeros(int(g_ * SR), np.float32)); T += g_
        if key == "L38":
            x = real38; dt = T - l38["start"]
            out.append(dict(l38, start=round(T, 3), src=[[pa, pb, round(t0 + dt, 3)] for pa, pb, t0 in l38["src"]], voice="Harry (real, facecam)"))
        else:
            x, off = xs[key]; x = fftconvolve(x, taps)[1023: 1023 + len(x)].astype(np.float32)
            f_ = int(0.006 * SR); x[:f_] *= np.linspace(0, 1, f_); x[-f_:] *= np.linspace(1, 0, f_)
            ws = words_eleven(key, text, off, vo="vo_clone")
            out.append(dict(key=key, chapter=chap, text=text, start=round(T, 3), dur=round(len(x) / SR, 3), words=[[w, round(a, 3), round(b, 3)] for w, a, b in ws], voice="clone"))
        voice.append(x.astype(np.float32)); T += len(x) / SR
    voice.append(tail); T += len(tail) / SR
    # level: the clone lines to his v6 voice's loudness (the lines before L38); L38 and his room tail stay exactly as in v6
    v = np.concatenate(voice).astype(np.float32); s38 = int([l for l in out if l["key"] == "L38"][0]["start"] * SR)
    gc = 10 ** ((_lufs(v6[: a38]) - _lufs(v[: s38])) / 20); v[: s38] *= gc
    bed = np.resize(room, s38) * np.r_[np.ones(s38 - int(0.3 * SR)), np.linspace(1, 0, int(0.3 * SR))]   # his room tone under the clone,
    v[: s38] += bed.astype(np.float32)                                                                        # so the floor doesn't jump at L38
    v = v / max(1.0, np.abs(v).max() / 0.97); sf.write(RUN7 + "/voice.wav", v, SR)
    json.dump(dict(lines=out, total=round(len(v) / SR, 3), source="Harry's ElevenLabs clone (vo_clone) + his real L38", face=tj6.get("face")),
              open(RUN7 + "/timings.json", "w"), indent=1)
    print(f"{len(out)} lines, total {len(v) / SR:.1f} s (v6 {tj6['total']:.1f}), clone gain {20 * np.log10(gc):+.1f} dB, voice {_lufs(v):.1f} LUFS -> {RUN7}/timings.json")

if __name__ == "__main__":
    if "--clone" in sys.argv: clone()
    elif "--harry" in sys.argv: harry()
    else: main()
