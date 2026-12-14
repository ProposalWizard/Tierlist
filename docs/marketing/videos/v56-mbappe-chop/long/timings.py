"""v56 long: ONE timings table from the voice. Every scene, caption and the chapter bar are timed from it, so a new
voice (Harry's recording) re-times the whole video.

  python3 timings.py                      # the guide voice (.recordings/v56-mbappe-chop/vo, ElevenLabs alignment)
  python3 timings.py <folder>             # Harry's voice: <folder>/L01.wav ... L35.wav (wav/mp3/m4a), faster_whisper word times
-> .recordings/v56-mbappe-chop/timings.json + voice.wav (48 kHz mono)"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
SR = 48000
LEAD, GAP, GAP_CHAPTER, AFTER = 0.35, 0.34, 0.8, 1.6       # silence before the first line, between lines, at a chapter change, after the last
L = json.load(open(HERE + "/lines.json"))
# v3: extra silence before a line, for a picture beat with no voice (Harry v2 notes: the L04 rewind; the riser before the reveal)
PAUSE = {"L03": 0.5, "L04": 0.9, "L34": 0.9}

def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def trim(x, thr_db=-42):
    """Cut silence off both ends (10 ms loudness), keep 40 ms of room."""
    hop = int(0.01 * SR); n = len(x) // hop; e = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    on = np.nonzero(e > thr_db)[0]
    if not len(on): return x, 0.0
    a = max(0, on[0] * hop - int(0.04 * SR)); b = min(len(x), (on[-1] + 1) * hop + int(0.04 * SR)); return x[a:b], a / SR

def words_eleven(key, text, off):
    """Word times from ElevenLabs' character alignment; the caption words are the script's words (same count)."""
    d = json.load(open(f"{REC}/vo/{key}.json")); al = d["alignment"]; ch = al["characters"]; st = al["character_start_times_seconds"]; en = al["character_end_times_seconds"]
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

if __name__ == "__main__": main()
