"""v32 long: the ONE timings table. Every scene, caption and sound reads its times from here, so a new voice re-times the
whole picture with one command.

  python3 timings.py <voice folder>            # -> .recordings/v32long/timings.json + voice.wav

A voice folder holds lines.json ([key, chapter, caption text], ...) and one audio file per line (L01.mp3 or L01.wav ...).
Word times come from LNN.json (ElevenLabs character alignment) when it is there; otherwise faster_whisper finds them
(Harry's own recording: one file per line, same keys). Gaps between lines are set by the rules below, not by the files."""
import json, os, re, subprocess, sys, difflib
import numpy as np

REC = "/home/user/Tierlist/.recordings/v32long"
TAGV = "" if os.environ.get("V32L", "A") == "A" else "-" + os.environ["V32L"]   # version B: timings-B.json + voice-B.wav
SR = 48000
LEAD = 0.25                 # silence before the first word (the first frame is already moving)
GAP = 0.38                  # a breath between two lines
GAP_Q = 0.46                # after a question
GAP_CHAPTER = 1.25          # a chapter change: the chapter card lands in here
GAP_COUNT = 1.55            # before "Number two" / "Number one": the countdown card slams in first
TITLE_AFTER = "L05"         # the title card plays after the cold open ...
TITLE_LEN = 3.2             # ... for this long
GAP_LAST = 0.62             # room before the last line
TAIL = 1.5                  # held after the last line (the loop back to frame 0)
AFTER = {"L08": 1.0, "L13": 0.5, "L24": 1.2, "L31": 0.9}   # a picture beat after these lines (knee-walk metres, the 34, the 5th reveal, 196 v 188)

def load_audio(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()

def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())

def words_from_alignment(js):
    """Word start/end times from ElevenLabs character alignment (the spoken text, which may spell names differently)."""
    a = js["alignment"]; ch = a["characters"]; st = a["character_start_times_seconds"]; en = a["character_end_times_seconds"]
    out = []; cur = ""; t0 = None; t1 = None
    for c, s, e in zip(ch, st, en):
        if c.isspace():
            if cur: out.append((cur, t0, t1)); cur = ""
            continue
        if not cur: t0 = s
        cur += c; t1 = e
    if cur: out.append((cur, t0, t1))
    return out

_WH = None
def words_from_whisper(path):
    global _WH
    if _WH is None:
        from faster_whisper import WhisperModel
        _WH = WhisperModel("small.en", device="cpu", compute_type="int8")
    # decode with ffmpeg first: this faster_whisper + av pair fails on a file path (av.open metadata_errors, 17 Dec 2026)
    import subprocess as _sp, numpy as _np
    aud = _np.frombuffer(_sp.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, _np.float32)
    segs, _ = _WH.transcribe(aud, word_timestamps=True, language="en", condition_on_previous_text=False)   # no prompt (explainer rule 9)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]

def map_words(caption, spoken, dur):
    """Each caption word gets a start time: matched to the spoken words in order; unmatched ones are spread between."""
    cw = caption.split(); sw = [w for w, _, _ in spoken]
    if len(cw) == len(sw): return [(c, s[1], s[2]) for c, s in zip(cw, spoken)]
    sm = difflib.SequenceMatcher(a=[norm(x) for x in cw], b=[norm(x) for x in sw], autojunk=False)
    t = [None] * len(cw); e = [None] * len(cw)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): t[a + k] = spoken[b + k][1]; e[a + k] = spoken[b + k][2]
    known = [i for i in range(len(cw)) if t[i] is not None]
    for i in range(len(cw)):
        if t[i] is None:
            lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
            a0 = e[lo] if lo is not None else 0.0; b0 = t[hi] if hi is not None else dur
            t[i] = a0 + (b0 - a0) * 0.1; e[i] = b0
    return [(c, t[i], e[i]) for i, c in enumerate(cw)]

def build(folder):
    lines = json.load(open(os.path.join(folder, "lines.json")))
    rows = []; T = LEAD; voice = []
    for n, (key, chapter, text) in enumerate(lines):
        f = next((os.path.join(folder, "lines", key + ext) for ext in (".wav", ".mp3", ".m4a") if os.path.exists(os.path.join(folder, "lines", key + ext))), None) \
            or next((os.path.join(folder, key + ext) for ext in (".wav", ".mp3", ".m4a") if os.path.exists(os.path.join(folder, key + ext))), None)
        if f is None: raise SystemExit(f"no audio for {key} in {folder}")
        x = load_audio(f); dur = len(x) / SR
        aj = os.path.splitext(f)[0] + ".json"
        spoken = words_from_alignment(json.load(open(aj))) if os.path.exists(aj) else words_from_whisper(f)
        words = map_words(text, spoken, dur)
        if n:
            prev = rows[-1]
            if chapter != prev["chapter"]:
                g = GAP_COUNT if text.lower().startswith("number") else GAP_CHAPTER
            elif prev["text"].rstrip().endswith("?"): g = GAP_Q
            else: g = GAP
            if n == len(lines) - 1: g = max(g, GAP_LAST)
            if prev["key"] == TITLE_AFTER: g += TITLE_LEN
            g += AFTER.get(prev["key"], 0.0)
            T += g
        rows.append(dict(key=key, chapter=chapter, text=text, file=f, start=round(T, 3), dur=round(dur, 3),
                         words=[(w, round(a, 3), round(b, 3)) for w, a, b in words]))
        voice.append((T, x)); T += dur
    total = T + TAIL
    v = np.zeros(int(total * SR) + SR, np.float32)
    for t0, x in voice: i = int(t0 * SR); v[i:i + len(x)] += x
    import soundfile as sf
    sf.write(os.path.join(REC, f"voice{TAGV}.wav"), v, SR)
    title = next(r for r in rows if r["key"] == TITLE_AFTER)
    out = dict(folder=os.path.abspath(folder), total=round(total, 3), title_at=round(title["start"] + title["dur"] + 0.15, 3),
               title_len=TITLE_LEN, lines=rows)
    json.dump(out, open(os.path.join(REC, f"timings{TAGV}.json"), "w"), indent=1)
    print(f"{len(rows)} lines, voice {sum(r['dur'] for r in rows):.1f} s, video {total:.1f} s ({int(total // 60)}:{total % 60:04.1f})")
    return out

if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else REC + "/take3")
