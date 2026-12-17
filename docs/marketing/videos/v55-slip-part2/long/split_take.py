"""v55 long: Harry's own voice. Cut ONE recorded take (all 47 lines, read from prompter/teleprompter.html) into one file per
line, ready for timings55.py. Fluffed a line? Say the whole line again: the LAST good reading of each line is kept.

  python3 split_take.py <take.wav|m4a|mp3|mov|mp4> [out folder]
      -> <out>/lines/H1.wav, L01.wav ... L42.wav, D1.wav ... + <out>/lines.json   (default out: .recordings/v55-slip2/harry)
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
    # cleaned on the way in (knowitball-explainer rule 19): 75 Hz low cut, gentle de-noise, a 420 Hz dip, a soft compressor
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", take, "-vn", "-ac", "1", "-ar", str(SR), "-af",
                    "highpass=f=75,afftdn=nr=10:nf=-45,equalizer=f=420:t=q:w=1.2:g=-2.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2", wav], check=True)
    x, _ = sf.read(wav, dtype="float32"); spoken = T32.words_from_whisper(wav); sw = [norm(w) for w, _, _ in spoken]
    print(f"{len(spoken)} words heard in {len(x) / SR:.0f} s")
    start = 0; span = {}
    for key, chapter, text in lines:
        cw = [norm(w) for w in text.split() if norm(w)]; n = len(cw); best = (0.0, None)
        for i in range(start, min(len(sw), start + 4 * n + 60)):     # windows after the previous line (retakes sit close by)
            for m in (n - 2, n - 1, n, n + 1, n + 2):
                if m < 1 or i + m > len(sw): continue
                r = difflib.SequenceMatcher(a=cw, b=sw[i:i + m], autojunk=False).ratio()
                if r <= 0.6: continue
                later = best[1] is not None and i >= best[1][0] + best[1][1]        # a separate, later reading (a retake)
                if r > best[0] or (later and r >= best[0] - 0.05): best = (r, (i, m))
        if best[1] is None: continue
        i, m = best[1]; span[key] = [max(0.0, spoken[i][1] - PAD_IN), spoken[i + m - 1][2] + PAD_OUT, best[0]]; start = i + m
    keys = [k for k, _, _ in lines]
    # a line whisper can't read (names: "Pulisic. Dzeko...") = the speech between its two found neighbours
    for j, k in enumerate(keys):
        if k in span or j == 0 or j == len(keys) - 1: continue
        a, b = span.get(keys[j - 1]), span.get(keys[j + 1])
        if a and b and b[0] - a[1] > 0.6: span[k] = [a[1] + 0.05, b[0] - 0.05, 0.0]; print(f"{k}  taken from the gap between {keys[j - 1]} and {keys[j + 1]}: CHECK BY EAR")
    # never let two lines share audio (v56 "weird audio echo"): cut each end at the next line's start
    found = [k for k in keys if k in span]
    for k1, k2 in zip(found, found[1:]):
        if span[k1][1] > span[k2][0] - 0.02: span[k1][1] = span[k2][0] - 0.02
    missing = [k for k in keys if k not in span]
    for key, chapter, text in lines:
        if key not in span: continue
        a, b, r = span[key]; seg = x[int(a * SR): int(b * SR)].copy(); f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        sf.write(f"{out}/lines/{key}.wav", seg, SR)
        print(f"{key}  {a:7.2f}-{b:7.2f}  match {r:.2f}  {text[:60]}")
    json.dump(lines, open(out + "/lines.json", "w"), indent=1)
    if missing: raise SystemExit(f"not found in the take: {', '.join(missing)} (re-record those lines as {out}/lines/<key>.wav)")
    print("->", out)

if __name__ == "__main__": main()
