"""v55 long: Harry's own voice. Cut ONE recorded take (every line, read from prompter/teleprompter.html) into one file per
line, ready for timings55.py. Fluffed a line? Say the whole line again: the LAST good reading of each line is kept.
The line list is read from ../script.md (vo55.lines()), so new keys (v6: O3b, N1 to N10) work with no change here.

  python3 split_take.py <take.wav|m4a|mp3|mov|mp4> [out folder] [--short] [--pickup]
      --short   the short's lines (../short-v2.md): B1 to B9, and B0, version B's opening, read last. B0 may be missing: then there is only a version A
      --pickup  a small file with only the lines he read again: those are replaced, every other line stays as it was
      -> <out>/lines/H1.wav, O1.wav ... N10.wav, L42.wav + <out>/lines.json   (default out: .recordings/v55-slip2/harry)
  then: V55_RUN=<run dir> python3 timings55.py <out>  ->  build55.py --picture (or --final)  ->  mix55.py --mux  (drop_in.py does all of it)

How: faster_whisper gives every spoken word a time; each script line is matched to the stretch of words that reads most
like it (the last match wins). Then the loudness decides the cut (tidy(), the v56 method, knowitball-explainer rule 19): 0.04 s before he
starts and 0.12 s after he stops, a pause over 0.45 s inside a line closed to 0.3 s, and if he started the line, stopped and read it again,
only the last full reading (whisper often hides a false start: it writes the words once and stretches their times over both tries)."""
import json, os, sys, difflib, re, subprocess
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + "/../../v32-raphinha-explainer/long")
import timings as T32
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
SR = T32.SR; PAD_IN, PAD_OUT = 0.08, 0.18

def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())
_U = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_T = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def say(n):
    """235000 -> two hundred and thirty five thousand (how the script writes numbers); whisper writes digits."""
    if n < 20: return _U[n]
    if n < 100: return _T[n // 10] + ("" if n % 10 == 0 else " " + _U[n % 10])
    if n < 1000: return _U[n // 100] + " hundred" + ("" if n % 100 == 0 else " and " + say(n % 100))
    return say(n // 1000) + " thousand" + ("" if n % 1000 == 0 else (" and " if n % 1000 < 100 else " ") + say(n % 1000))
def spoken_words(ws):
    """Whisper words with any number written in digits expanded to words, each word keeping the number's times."""
    out = []
    for w, a, b in ws:
        d = re.sub(r"[^0-9]", "", w)
        if d and re.fullmatch(r"[0-9,.]+[a-z]*", re.sub(r"[^0-9a-z,.]", "", w.lower())) and len(d) < 7:
            parts = say(int(d)).split(); n = len(parts)
            out += [(x, a + (b - a) * i / n, a + (b - a) * (i + 1) / n) for i, x in enumerate(parts)]
        else: out.append((w, a, b))
    return out

def level(x):
    """dB of every 10 ms."""
    h = int(0.01 * SR); return 20 * np.log10(np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-9)
PIECE = [None]                                       # a scratch file in the voice folder, deleted after each use
def heard(x, a, b):
    """The words whisper hears in one stretch of the take."""
    f = PIECE[0]; sf.write(f, x[int(a * SR):int(b * SR)], SR)
    w = [norm(t) for t, _, _ in spoken_words(T32.words_from_whisper(f))]; os.remove(f); return [t for t in w if t]
def tidy(x, lv, sil, sp, lo, hi, cw, pace, speech):
    """One line's cut, from the loudness. -> (start, end, [[from, to], ...] pieces to join, a note for the log)."""
    a0, b0, _ = sp; E = lambda t: lv[min(len(lv) - 1, max(0, int(t * 100)))]; a, b = a0, b0; note = ""
    while a > lo and a > a0 - 0.3 and E(a) > sil: a -= 0.01                 # he starts before whisper says so
    while a < b - 0.2 and E(a) <= sil and E(a + 0.02) <= sil: a += 0.01     # ... or whisper folded silence into the first word
    while b < hi and b < b0 + 0.3 and E(b) > sil: b += 0.01
    while b > a + 0.2 and E(b - 0.01) <= sil and E(b - 0.03) <= sil: b -= 0.01
    a, b = max(lo, a - 0.04), min(hi, b + 0.12)
    def pauses(a, b, least):
        out, i, e = [], int(a * 100) + 5, int(b * 100) - 5
        while i < e:
            if lv[i] <= sil:
                k = i
                while k < e and lv[k] <= sil + 3: k += 1
                if (k - i) / 100 >= least and k < e: out.append((i / 100, k / 100))
                i = k
            i += 1
        return out
    slow = speech(a, b) / max(1, len(cw)) > 1.25 * pace
    for p, q in reversed(pauses(a, b, 0.2 if slow else 0.45)):              # a false start: what comes after the pause is the whole line again, from its first words
        if b - q < 0.15 * len(cw): continue
        w = heard(x, max(a, q - 0.05), b)
        if difflib.SequenceMatcher(a=cw, b=w, autojunk=False).ratio() >= 0.85 and difflib.SequenceMatcher(a=" ".join(cw[:3]), b=" ".join(w[:3]), autojunk=False).ratio() >= 0.8:
            note = f"   [he started it at {a:.1f} s and read it again: only the last reading is used]"; a = max(a, q - 0.04); break
    pieces, cur = [], a
    for p, q in pauses(a, b, 0.45): pieces.append([cur, p + 0.15]); cur = q - 0.15      # 0.3 s of it stays
    pieces.append([cur, b]); r = speech(a, b) / max(1, len(cw)) / pace
    if r > 1.4 and len(cw) > 4: note += f"   CHECK BY EAR: {r:.1f} times his usual time for this many words"
    return a, b, pieces, note

def main():
    take = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else REC + "/harry"
    sys.path.insert(0, HERE); from vo55 import lines as script_lines
    lines = [list(x) for x in script_lines()]                  # [key, chapter, caption text], straight from ../script.md
    pick = "--pickup" in sys.argv; least = 0.75 if pick else 0.6
    if "--short" in sys.argv: sys.path.insert(0, HERE + "/../short"); import vo_short; lines = [list(x[:3]) for x in vo_short.lines() + [vo_short.hook_b()]]
    may = {"B0"}                                               # a line that may be missing, and that he may read anywhere in the take
    if not pick and os.path.isdir(out + "/lines"):             # a new full take never borrows a line from the one before: the old lines are put aside, not deleted
        n = 1
        while os.path.exists(f"{out}/lines-take{n}"): n += 1
        os.rename(out + "/lines", f"{out}/lines-take{n}")
    wav = out + ("/pickup.wav" if pick else "/take.wav"); os.makedirs(out + "/lines", exist_ok=True); PIECE[0] = out + "/piece.wav"
    # cleaned on the way in (knowitball-explainer rule 19): 75 Hz low cut, gentle de-noise, a 420 Hz dip, a soft compressor
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", take, "-vn", "-ac", "1", "-ar", str(SR), "-af",
                    "highpass=f=75,afftdn=nr=10:nf=-45,equalizer=f=420:t=q:w=1.2:g=-2.5,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2", wav], check=True)
    x, _ = sf.read(wav, dtype="float32"); spoken = spoken_words(T32.words_from_whisper(wav)); sw = [norm(w) for w, _, _ in spoken]
    print(f"{len(spoken)} words heard in {len(x) / SR:.0f} s")
    start = 0; span = {}
    for key, chapter, text in lines:
        cw = [norm(w) for w in text.split() if norm(w)]; n = len(cw); best = (0.0, None)
        free = pick or key in may
        for i in range(0 if free else start, len(sw) if free else min(len(sw), start + 4 * n + 60)):     # windows after the previous line (retakes sit close by)
            for m in (n - 2, n - 1, n, n + 1, n + 2):
                if m < 1 or i + m > len(sw): continue
                r = difflib.SequenceMatcher(a=cw, b=sw[i:i + m], autojunk=False).ratio()
                if r <= (0.75 if free else least): continue
                later = best[1] is not None and i >= best[1][0] + best[1][1]        # a separate, later reading (a retake)
                if r > best[0] or (later and r >= best[0] - 0.05): best = (r, (i, m))
        if best[1] is None: continue
        i, m = best[1]; span[key] = [max(0.0, spoken[i][1] - PAD_IN), spoken[i + m - 1][2] + PAD_OUT, best[0]]; start = start if key in may else i + m
    keys = [k for k, _, _ in lines]; words = {k: [norm(w) for w in t.split() if norm(w)] for k, _, t in lines}
    lv = level(x); inl = np.concatenate([lv[int(a * 100):int(b * 100)] for a, b, _ in span.values()] or [lv]); talk = float(np.median(inl)); sil = min(max(-50.0, float(np.percentile(lv, 5)) + 8), talk - 18)
    print(f"his voice {talk:.0f} dB, silence under {sil:.0f} dB")
    # a line whisper can't read (names: "Pulisic. Dzeko...") = the speech between its two found neighbours. Only if there IS speech there, enough for
    # that many words: a line he forgot leaves silence, and a silent line must stop the build, not go into the film (25 Dec test)
    def speech(a, b): return 0.01 * int((lv[int(a * 100):int(b * 100)] > sil).sum())
    for j, k in enumerate(keys):
        if pick or k in span or j == 0 or j == len(keys) - 1: continue
        a, b = span.get(keys[j - 1]), span.get(keys[j + 1])
        if a and b and b[0] - a[1] > 0.6 and speech(a[1] + 0.05, b[0] - 0.05) > 0.12 * len(words[k]): span[k] = [a[1] + 0.05, b[0] - 0.05, 0.0]; print(f"{k}  taken from the gap between {keys[j - 1]} and {keys[j + 1]}: CHECK BY EAR")
    # never let two lines share audio (v56 "weird audio echo"): cut each end at the next line's start
    found = sorted([k for k in keys if k in span], key=lambda k: span[k][0])
    for k1, k2 in zip(found, found[1:]):
        if span[k1][1] > span[k2][0] - 0.02: span[k1][1] = span[k2][0] - 0.02
    missing = [k for k in keys if k not in span and k not in may and not (pick and os.path.exists(f"{out}/lines/{k}.wav"))]
    for k in sorted(may - set(span)):
        if k in keys and not (pick and os.path.exists(f"{out}/lines/{k}.wav")): print(f"{k} is not in this take: no version B, version A goes on")
    if pick: print(f"pick-up: {len(span)} line(s) replaced ({', '.join(found) or 'none'}), {len(keys) - len(span) - len(missing)} kept from before")
    if pick and not span: raise SystemExit("no line of the script was found in this file")
    pace = float(np.median([speech(span[k][0], span[k][1]) / len(words[k]) for k in found])) if found else 0.3
    for j, key in enumerate(found):                                    # in the order he read them
        lo = span[found[j - 1]][1] if j else 0.0; hi = span[found[j + 1]][0] if j + 1 < len(found) else len(x) / SR
        a, b, pieces, note = tidy(x, lv, sil, span[key], lo, hi, words[key], pace, speech); span[key][:2] = [a, b]
        seg = []
        for p, q in pieces: c = x[int(p * SR): int(q * SR)].copy(); f = min(int(0.008 * SR), len(c) // 2); c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f); seg.append(c)
        seg = np.concatenate(seg); sf.write(f"{out}/lines/{key}.wav", seg, SR)
        print(f"{key:4s} {a:7.2f}-{b:7.2f}  {len(seg) / SR:5.2f} s  match {span[key][2]:.2f}  {' '.join(dict((k, t) for k, _, t in lines)[key].split()[:9])}{note}")
    json.dump(lines, open(out + "/lines.json", "w"), indent=1)
    if missing: raise SystemExit(f"not found in the take: {', '.join(missing)} (the rest is saved: he reads just those lines again, and you run the same command on that file with --pickup)")
    print("->", out)

if __name__ == "__main__": main()
