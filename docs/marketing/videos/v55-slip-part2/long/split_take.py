"""v55 long: Harry's own voice. Cut ONE recorded take (all 42 lines, read from prompter/teleprompter.html) into one file per
line, ready for timings55.py. Fluffed a line? Say the whole line again: the LAST good reading of each line is kept.

  python3 split_take.py <take.wav|m4a|mp3|mov|mp4> [out folder]
      -> <out>/lines/L01.wav ... L42.wav + <out>/lines.json   (default out: .recordings/v55-slip2/harry)
  then: python3 timings55.py <out>  ->  python3 build55.py --picture  ->  python3 mix55.py --mux

How: faster_whisper gives every spoken word a time; each script line is matched to the stretch of words that reads most
like it (the last match wins); a little air is left either side of the words."""
import json, os, sys, difflib, re, subprocess
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + "/../../v32-raphinha-explainer/long")
import timings as T32
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
SR = T32.SR; PAD_IN, PAD_OUT = 0.08, 0.18

def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())

def main():
    take = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else REC + "/harry"
    lines = json.load(open(REC + "/voice/lines.json"))           # [key, chapter, caption text] from vo55.py
    wav = out + "/take.wav"; os.makedirs(out + "/lines", exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", take, "-vn", "-ac", "1", "-ar", str(SR), wav], check=True)
    x, _ = sf.read(wav, dtype="float32"); spoken = T32.words_from_whisper(wav); sw = [norm(w) for w, _, _ in spoken]
    print(f"{len(spoken)} words heard in {len(x) / SR:.0f} s")
    start = 0; missing = []
    for key, chapter, text in lines:
        cw = [norm(w) for w in text.split() if norm(w)]; n = len(cw); best = (0.0, None)
        for i in range(start, min(len(sw), start + 4 * n + 60)):     # windows after the previous line (retakes sit close by)
            for m in (n - 2, n - 1, n, n + 1, n + 2):
                if m < 1 or i + m > len(sw): continue
                r = difflib.SequenceMatcher(a=cw, b=sw[i:i + m], autojunk=False).ratio()
                if r <= 0.6: continue
                later = best[1] is not None and i >= best[1][0] + best[1][1]        # a separate, later reading (a retake)
                if r > best[0] or (later and r >= best[0] - 0.05): best = (r, (i, m))
        if best[1] is None: missing.append(key); continue
        i, m = best[1]; a = max(0.0, spoken[i][1] - PAD_IN); b = spoken[i + m - 1][2] + PAD_OUT
        seg = x[int(a * SR): int(b * SR)].copy(); f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        sf.write(f"{out}/lines/{key}.wav", seg, SR); start = i + m
        print(f"{key}  {a:7.2f}-{b:7.2f}  match {best[0]:.2f}  {text[:60]}")
    json.dump(lines, open(out + "/lines.json", "w"), indent=1)
    if missing: raise SystemExit(f"not found in the take: {', '.join(missing)} (re-record those lines as {out}/lines/<key>.wav)")
    print("->", out)

if __name__ == "__main__": main()
