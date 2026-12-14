"""Harry's ONE voice take (phone voice memo, mic or a video's sound) -> one clip per script line, so his voice replaces
the AI guide voice. If he read a line twice, the LAST good read wins.

  python3 split_take.py harry.m4a          -> .recordings/v56-mbappe-chop/take/L01.wav ... L35.wav
  python3 timings.py /home/user/Tierlist/.recordings/v56-mbappe-chop/take
  python3 build.py --picture && python3 mix.py --mux --name "v56 The Mbappe Chop long v2.mp4"
Never in git: everything lands in .recordings/v56-mbappe-chop/take."""
import json, os, re, sys, difflib, subprocess
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"; WORK = REC + "/take"; SR = 48000
def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())

def main():
    src = sys.argv[1]; os.makedirs(WORK, exist_ok=True)
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
    from faster_whisper import WhisperModel
    segs, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(x[::3], word_timestamps=True, language="en", condition_on_previous_text=False)
    ws = [[w.word.strip(), w.start, w.end] for s in segs for w in s.words]; toks = [norm(w[0]) for w in ws]; lo = 0; n_ok = 0
    L = json.load(open(HERE + "/lines.json"))
    for key, _, text in L:
        lt = [norm(w) for w in text.replace("-", " ").split() if norm(w)]; best = []
        for i in range(lo, max(lo + 1, len(toks) - len(lt) // 2)):
            r = difflib.SequenceMatcher(None, lt, toks[i:i + len(lt) + 2]).ratio()
            if r > 0.55: best.append((r, i))
        if not best: print(f"!! {key} not found: \"{text[:50]}\""); continue
        top = max(r for r, _ in best); i = max(i for r, i in best if r >= top - 0.05); j = min(len(ws) - 1, i + len(lt) - 1)
        s0, s1 = max(0, ws[i][1] - 0.12), ws[j][2] + 0.2
        sf.write(f"{WORK}/{key}.wav", x[int(s0 * SR): int(s1 * SR)], SR); n_ok += 1; lo = j + 1
        if top < 0.75: print(f"?  {key} matched only {top:.2f}: check it by ear")
    print(f"{n_ok}/{len(L)} lines cut -> {WORK} ; then: python3 timings.py {WORK}")

if __name__ == "__main__": main()
