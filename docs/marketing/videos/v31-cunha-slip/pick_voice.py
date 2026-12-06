"""Pick the cleaner of the two voice-E takes per line (closest transcript to the script), trim it, speed it up a touch,
and write vo/<id>.wav, vo/durs.json and words.json (word start times for the captions)."""
import json, os, re, subprocess, sys, difflib
import soundfile as sf
from faster_whisper import WhisperModel
WK = sys.argv[1]; TEMPO = float(sys.argv[2]) if len(sys.argv) > 2 else 1.08
lines = json.load(open(WK + "/vo_lines.json")); m = WhisperModel("small.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("é", "e"))
durs, words = {}, {}
for key, text in lines:
    best = None
    for take in (0, 1):
        f = f"{WK}/vo/{key}-{take}.wav"
        if not os.path.exists(f): continue
        tmp = f"{WK}/vo/{key}-{take}.fast.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-af",
                        f"silenceremove=start_periods=1:start_threshold=-58dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,atempo={TEMPO},apad=pad_dur=0.05",
                        "-ar", "44100", "-ac", "1", tmp], check=True)
        a, sr0 = sf.read(tmp, dtype="float32"); import numpy as np
        a16 = np.interp(np.arange(int(len(a) * 16000 / sr0)) * sr0 / 16000, np.arange(len(a)), a).astype(np.float32)
        segs, _ = m.transcribe(a16, word_timestamps=True, language="en")
        ws = [(w.word.strip(), round(w.start, 3)) for s in segs for w in s.words]
        score = difflib.SequenceMatcher(None, norm(text), norm(" ".join(w for w, _ in ws))).ratio()
        print(key, take, round(score, 3), " ".join(w for w, _ in ws), flush=True)
        if best is None or score > best[0]: best = (score, tmp, ws)
    x, sr = sf.read(best[1]); sf.write(f"{WK}/vo/{key}.wav", x, sr); durs[key] = round(len(x) / sr, 3)
    # caption words come from the SCRIPT (spelling right), timed by the transcript
    sw = text.replace("—", " ").split(); tw = best[2]
    times = [tw[min(len(tw) - 1, int(i * len(tw) / len(sw)))][1] for i in range(len(sw))] if len(tw) != len(sw) else [t for _, t in tw]
    words[key] = [[w.strip(",.?!"), t] for w, t in zip(sw, times)]
json.dump(durs, open(WK + "/vo/durs.json", "w")); json.dump(words, open(WK + "/words.json", "w"), indent=0)
print("total voice", round(sum(durs.values()), 2))
