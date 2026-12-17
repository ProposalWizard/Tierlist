"""v55 long: the ONE timings table (port of v32 timings.py). Every scene, caption and the music duck read their times
from here, so a new voice (Harry's take) re-times the whole video with one command.
  python3 timings55.py [voice folder]     -> .recordings/v55-slip2/timings.json + voice.wav
A voice folder holds lines.json ([key, chapter, caption text], ...) and one audio file per line (lines/L01.mp3|wav|m4a).
Word times: LNN.json (ElevenLabs alignment) if it is there, else faster_whisper. Gaps are set here, not by the files."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE + "/../../v32-raphinha-explainer/long")
import timings as T32                      # load_audio, words_from_alignment, words_from_whisper, map_words
import numpy as np, soundfile as sf
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
SR = T32.SR
LEAD = 0.35            # the 3D is already moving under the first word
GAP, GAP_Q, GAP_CHAPTER, GAP_LAST, TAIL = 0.36, 0.5, 1.45, 0.6, 6.0    # TAIL: the end-screen hold for YouTube's end cards
AFTER = {"C2": 0.4, "L28": 0.5, "L34": 0.8, "L35": 0.4,          # a picture beat after these lines (names, the slip, the post)
         # 17 Dec: reading time on the comment cards (the comments are the spine; they must be readable, not flashed)
         "P2": 0.5, "P3": 0.4, "P4": 0.6, "C1": 0.2, "C3": 0.9, "C4": 0.9, "C5": 0.6, "C6": 1.2, "C7": 1.2, "L08": 0.6, "E1": 0.4,
         "E2": 1.6, "X1": 0.6, "X2": 0.9, "X3": 1.4, "X4": 0.8, "L27": 0.6, "X5": 2.0, "X6": 1.4, "X7": 0.9, "J1": 2.2, "L30": 0.6, "Z1": 0.6}

def build(folder):
    lines = json.load(open(os.path.join(folder, "lines.json"))); rows = []; t = LEAD; voice = []
    for n, (key, chapter, text) in enumerate(lines):
        f = next((os.path.join(folder, d, key + e) for d in ("lines", "") for e in (".wav", ".mp3", ".m4a")
                  if os.path.exists(os.path.join(folder, d, key + e))), None)
        if f is None: raise SystemExit(f"no audio for {key} in {folder}")
        x = T32.load_audio(f); dur = len(x) / SR; aj = os.path.splitext(f)[0] + ".json"
        spoken = T32.words_from_alignment(json.load(open(aj))) if os.path.exists(aj) else T32.words_from_whisper(f)
        words = T32.map_words(text, spoken, dur)
        if n:
            prev = rows[-1]
            g = GAP_CHAPTER if chapter != prev["chapter"] else GAP_Q if prev["text"].rstrip().endswith("?") else GAP
            if n == len(lines) - 1: g = max(g, GAP_LAST)
            t += g + AFTER.get(prev["key"], 0.0)
        rows.append(dict(key=key, chapter=chapter, text=text, file=f, start=round(t, 3), dur=round(dur, 3),
                         words=[(w, round(a, 3), round(b, 3)) for w, a, b in words]))
        voice.append((t, x)); t += dur
    total = t + TAIL; v = np.zeros(int(total * SR) + SR, np.float32)
    for t0, x in voice: i = int(t0 * SR); v[i:i + len(x)] += x
    os.makedirs(REC, exist_ok=True); sf.write(REC + "/voice.wav", v, SR)
    out = dict(folder=os.path.abspath(folder), total=round(total, 3), tail=TAIL, lines=rows)
    json.dump(out, open(REC + "/timings.json", "w"), indent=1)
    print(f"{len(rows)} lines, voice {sum(r['dur'] for r in rows):.1f} s, video {total:.1f} s ({int(total // 60)}:{total % 60:04.1f})")

if __name__ == "__main__": build(sys.argv[1] if len(sys.argv) > 1 else REC + "/voice")
