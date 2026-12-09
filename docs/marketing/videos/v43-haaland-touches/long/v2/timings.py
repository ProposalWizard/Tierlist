"""The ONE timings table. Every scene, caption, facecam window and sound reads its times from here, so a new voice
re-times the whole video with one command.

  python3 timings.py                       # the AI guide voice in .recordings/v43/long/vo
  python3 timings.py <folder>              # (v2) any folder with L01.wav/.mp3/.m4a ... (Harry's lines, e.g. from split_take.py)
-> .recordings/v43/long/timings.json (+ voice.wav). Word times: ElevenLabs alignment when LNN.json is there, else faster_whisper.

Breaths (knowitball-explainer §6, kept for the AI voice): after every line TAIL, then STOPGAP after a sentence end or GAP after a
comma; inside an AI line, every sentence end gets at least STOPGAP of silence and every comma at least GAP. Harry's own lines keep
his own pauses (only the silence before and after each line is trimmed)."""
import json, os, re, subprocess, sys, difflib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lines as LN
REC = LN.REC; SR = 48000
TAIL, GAP, STOPGAP = 0.28, 0.16, 0.38
LEAD = 0.20                  # before the first word (frame 1 is already moving)
CHAPTER = 0.70               # extra breath at a chapter change (the chapter bar flips in here)
LAST_PRE, LAST_POST = 0.40, 0.40
END_SCREEN = 4.5

def load_audio(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()

def words_from_alignment(js):
    a = js["alignment"]; out = []; cur = ""; t0 = t1 = None
    for c, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if c.isspace():
            if cur: out.append([cur, t0, t1]); cur = ""
            continue
        if not cur: t0 = s
        cur += c; t1 = e
    if cur: out.append([cur, t0, t1])
    return out
_WH = None
def words_from_whisper(x):
    global _WH
    if _WH is None:
        from faster_whisper import WhisperModel
        _WH = WhisperModel("small.en", device="cpu", compute_type="int8")
    x16 = x[::3].astype(np.float32)                                   # 48k -> 16k, a float32 array (not a path)
    segs, _ = _WH.transcribe(x16, word_timestamps=True, language="en")
    return [[w.word.strip(), w.start, w.end] for s in segs for w in s.words]

def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())
def map_words(caption, spoken):
    """Each written word gets the time of the spoken word it matches; unmatched ones are spread between their neighbours."""
    cw = caption.split()
    if len(cw) == len(spoken): return [[c, s[1], s[2]] for c, s in zip(cw, spoken)]
    sm = difflib.SequenceMatcher(a=[norm(x) for x in cw], b=[norm(x[0]) for x in spoken], autojunk=False)
    t = [None] * len(cw); e = [None] * len(cw)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): t[a + k], e[a + k] = spoken[b + k][1], spoken[b + k][2]
    known = [i for i in range(len(cw)) if t[i] is not None]; end = spoken[-1][2] if spoken else 1.0
    for i in range(len(cw)):
        if t[i] is None:
            lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
            a0 = e[lo] if lo is not None else 0.0; b0 = t[hi] if hi is not None else end
            n_ = sum(1 for k in range(lo + 1 if lo is not None else 0, hi if hi is not None else len(cw))); j = i - (lo + 1 if lo is not None else 0)
            t[i] = a0 + (b0 - a0) * j / max(1, n_); e[i] = a0 + (b0 - a0) * (j + 1) / max(1, n_)
    return [[c, t[i], e[i]] for i, c in enumerate(cw)]

def trim(x, words, thr=0.012):
    """Cut the silence before the first and after the last word (keep 40 ms)."""
    a = max(0, int((words[0][1] - 0.04) * SR)) if words else 0
    b = min(len(x), int((words[-1][2] + 0.06) * SR)) if words else len(x)
    return x[a:b], [[w, s - a / SR, e - a / SR] for w, s, e in words]

def breathe(x, words):
    """AI voice only: every sentence end gets >= STOPGAP of silence, every comma >= GAP (silence inserted, never squeezed)."""
    out, shift, last = [], 0.0, 0; nw = []
    for i, (w, s, e) in enumerate(words):
        nw.append([w, s + shift, e + shift])
        if i + 1 < len(words):
            need = STOPGAP if w[-1] in ".?!" else GAP if w[-1] in ",:;" else 0
            gap = words[i + 1][1] - e
            if need > gap:
                cut = int((e + gap / 2) * SR); out.append(x[last:cut]); out.append(np.zeros(int((need - gap) * SR), np.float32)); last = cut; shift += need - gap
    out.append(x[last:]); return np.concatenate(out), nw

def build(folder):
    L = LN.load(); rows = []; T = LEAD; voice = []
    for n, r in enumerate(L):
        f = next((os.path.join(folder, r["key"] + ext) for ext in (".wav", ".mp3", ".m4a") if os.path.exists(os.path.join(folder, r["key"] + ext))), None)
        if f is None: raise SystemExit(f"no audio for {r['key']} in {folder}")
        x = load_audio(f); aj = os.path.splitext(f)[0] + ".json"; ai = os.path.exists(aj)
        spoken = words_from_alignment(json.load(open(aj))) if ai else words_from_whisper(x)
        x, spoken = trim(x, spoken)
        if ai: x, spoken = breathe(x, spoken)
        words = map_words(r["text"], spoken)
        if n:
            prev = rows[-1]; g = TAIL + (STOPGAP if prev["text"].rstrip()[-1] in ".?!" else GAP) + prev["hold"]
            if r["chapter"] != prev["chapter"] and not r["cam"] and not prev["cam"]: g += CHAPTER
            if n == len(L) - 1: g = max(g, TAIL + LAST_PRE)
            T += g
        dur = len(x) / SR
        rows.append(dict(key=r["key"], chapter=r["chapter"], cam=r["cam"], hold=r["hold"], text=r["text"], file=f, start=round(T, 3),
                         end=round(T + dur, 3), words=[[w, round(T + a, 3), round(T + b, 3)] for w, a, b in words]))
        voice.append((T, x)); T += dur
    voice_end = T; total = T + LAST_POST + END_SCREEN
    v = np.zeros(int(total * SR) + SR, np.float32)
    for t0, x in voice: i = int(t0 * SR); v[i:i + len(x)] += x
    import soundfile as sf
    sf.write(os.path.join(REC, "voice.wav"), v, SR)
    out = dict(folder=os.path.abspath(folder), voice_end=round(voice_end, 3), end_screen=round(voice_end + LAST_POST, 3), total=round(total, 3), lines=rows)
    json.dump(out, open(os.path.join(REC, "timings.json"), "w"), indent=1)
    nw = sum(len(r["words"]) for r in rows)
    print(f"{len(rows)} lines, {nw} words, voice ends {voice_end:.1f} s ({nw / voice_end:.2f} words/s), video {int(total // 60)}:{total % 60:04.1f}")
    return out

if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else REC + "/vo")
