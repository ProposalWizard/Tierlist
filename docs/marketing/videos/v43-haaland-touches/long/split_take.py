"""Harry's ONE long take -> one clip per script line, so his voice replaces the AI guide voice.

  python3 split_take.py harry.mp4 [--audio mic.wav]
  python3 timings.py /home/user/Tierlist/.recordings/v43/long/take/vo
  python3 build.py --picture --cam harry.mp4 && python3 mix.py --mux

How: the take's sound -> faster_whisper word times -> each script line (lines.py, in order) is found by fuzzy matching.
If he read a line twice, the LAST good read wins (say it again, don't stop the camera). Each line is cut with a little
air either side into take/vo/Lnn.wav, and take/lines_src.json keeps where each line sits in the camera clip (so the CAM
lines show the right picture). Camera checks + the separate-mic sync are v31's facecam.prepare (not edited).
Never in git: everything lands in .recordings/v43/long/take."""
import json, os, sys, difflib, re, subprocess
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "../../v31-cunha-slip/long"))
import lines as LN
import facecam as V31                                            # v31: probe(), prepare() (read-only)

WORK = LN.REC + "/take"; SR = 44100
def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())

def whisper(wav):
    cache = WORK + "/words.json"
    if os.path.exists(cache): return json.load(open(cache))
    from faster_whisper import WhisperModel
    x, sr = sf.read(wav, dtype="float32")
    if sr != 16000: x = np.interp(np.arange(0, len(x), sr / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(x, word_timestamps=True, language="en")
    ws = [[w.word.strip(), w.start, w.end] for s in segs for w in s.words]; json.dump(ws, open(cache, "w")); return ws

def find(line_toks, toks, lo):
    """Best window for this line at or after token lo. Prefers the LAST read that scores within 0.05 of the best."""
    n = len(line_toks); best = []
    for i in range(lo, max(lo + 1, len(toks) - n // 2)):
        r = difflib.SequenceMatcher(None, line_toks, toks[i:i + n + 2]).ratio()
        if r > 0.55: best.append((r, i))
    if not best: return None
    top = max(r for r, _ in best); i = max(i for r, i in best if r >= top - 0.05)
    return i, top

def main():
    a = sys.argv[1:]; cam = a[0]; audio = a[a.index("--audio") + 1] if "--audio" in a else None
    os.makedirs(WORK + "/vo", exist_ok=True)
    P = V31.prepare(cam, audio, WORK); ws = whisper(P["voice"]); toks = [norm(w[0]) for w in ws]
    x, sr = sf.read(P["voice"], dtype="float32"); out = {}; lo = 0
    for r in LN.load():
        lt = [norm(w) for w in LN.spoken(r["text"]).split() if norm(w)]
        hit = find(lt, toks, lo)
        if hit is None: print(f"!! {r['key']} not found in the take: \"{r['text'][:50]}\""); continue
        i, score = hit; j = min(len(ws) - 1, i + len(lt) - 1)
        s0, s1 = max(0, ws[i][1] - 0.12), ws[j][2] + 0.20
        sf.write(f"{WORK}/vo/{r['key']}.wav", x[int(s0 * sr): int(s1 * sr)], sr)
        out[r["key"]] = dict(src_start=round(s0 + P["lag"], 3), src_end=round(s1 + P["lag"], 3), score=round(score, 2))
        if score < 0.75: print(f"?  {r['key']} matched only {score:.2f}: check it by ear")
        lo = j + 1
    json.dump(dict(cam=os.path.abspath(cam), lines=out), open(WORK + "/lines_src.json", "w"), indent=1)
    print(f"{len(out)}/{len(LN.load())} lines cut -> {WORK}/vo ; then: python3 timings.py {WORK}/vo")

if __name__ == "__main__": main()
