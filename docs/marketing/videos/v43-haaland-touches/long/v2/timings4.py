"""v4: timings3.py with tight gaps (Harry, 9 Dec: "consistently spaces between when i'm talking and i'm not sure there needs to be").
Between lines: LINE_GAP s (+ a short HOLD on the 3 visual beats), filled with the real audio just before his next word when it
holds no speech (his breath), else room tone. Inside a line: his own pauses, any longer than IN_CAP cut down from the middle.
Same takes as v3 (edl_v3.json). Nothing is sped up. -> .recordings/v43/long/v4/{voice.wav, timings.json}

  python3 timings4.py            # build voice.wav (cleaned) + timings.json, same shape as v2's timings.json
Each clip edge snaps to the quietest 10 ms near it. Clips that sit next to each other in the take keep the real
audio between them (his own pause and breath), capped at MAXGAP. Joins from different takes get a breath of JOIN s.
Nothing is sped up. Word times: faster-whisper on the finished voice, then each line's written words are matched to it."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from timings import map_words, LEAD, LAST_POST, END_SCREEN, CHAPTER     # v2's matcher + constants (read-only)

REC = "/home/user/Tierlist/.recordings/v43/long/v4"; SR = 48000
EDL = json.load(open(os.path.join(HERE, "edl_v4.json")))
HOLD = {"L09": 0.2, "L19": 0.8, "L30": 0.2}   # v4: only the 3 visual beats (lockbox, 3-2-1, unlock); Harry: no dead gaps
LINE_GAP, IN_CAP, JOIN_IN = 0.16, 0.30, 0.20
MAXGAP, JOIN, SENT = 0.85, 0.42, 0.18
CLEAN = "highpass=f=70,afftdn=nr=10:nf=-50:tn=1,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,equalizer=f=3500:t=q:w=1.5:g=1.5"

def load_src():
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", EDL["source"], "-vn", "-ac", "1", "-ar", str(SR), "-af", CLEAN, "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()

def env_db(x):
    hop = SR // 100; n = len(x) // hop; f = x[:n * hop].reshape(n, hop); return 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-9)

def edge(e, t, thr, side):
    """side "in": the last real pause (>= 250 ms) before t (max 0.6 s back) -> 40 ms before the speech starts.
    side "out": the first quiet run (>= 120 ms) after t (max 1.0 s on) -> 70 ms after the speech stops.
    v4 fix (Harry, Frame 0:32.4 "voice cut's here"): if no quiet run is found, take the quietest frame in the window, never t itself."""
    i = int(round(t * 100)); q = e < thr
    if side == "in":
        for j in range(i + 5, i - 61, -1):                                # a real pause (>= 0.25 s), not the gap between two words
            if j - 25 >= 0 and q[j - 25:j].all(): return max(0, j - 4) / 100
        a = max(0, i - 60); return (a + int(np.argmin(e[a:i + 6]))) / 100
    for j in range(i - 5, i + 101):
        if j + 12 < len(q) and q[j:j + 12].all(): return (j + 7) / 100
    return (i + int(np.argmin(e[i:i + 100]))) / 100

def check_edges(e, pieces, thr):
    """Every cut: is the audio quiet right at it? (a word cut mid-syllable shows as loud energy at the edge)"""
    bad = []
    for i, a, b in pieces:
        ein = e[int(a * 100):int(a * 100) + 3].max(); eout = e[max(0, int(b * 100) - 3):int(b * 100) + 1].max()
        if ein > thr + 3: bad.append((EDL["lines"][i]["key"], "in", a, round(float(ein), 1)))
        if eout > thr + 3: bad.append((EDL["lines"][i]["key"], "out", b, round(float(eout), 1)))
    return bad

def main():
    global room
    os.makedirs(REC, exist_ok=True); x = load_src(); e = env_db(x)
    q = np.where((e > np.percentile(e, 10)) & (e < np.percentile(e, 30)))[0]   # his room: quiet frames, but never digital silence
    tone = np.concatenate([x[i * SR // 100:(i + 1) * SR // 100] for i in q[:400]])
    def room(k): return np.resize(tone, k).astype(np.float32)
    thr = -48.0                                                         # below his speech (-20..-35 dB), at breath level
    # 1. snap every edge, merge source-adjacent clips into spans
    pieces = []                                       # (line index, src_in, src_out)
    for i, r in enumerate(EDL["lines"]):
        for c in r["clips"]:
            a, b = c[0], c[1]; exact = len(c) > 2 and c[2] == "exact"
            pieces.append([i, a if exact else edge(e, a, thr, "in"), edge(e, b, thr, "out")])
    for p, n_ in zip(pieces, pieces[1:]):                                # two clips that touch in the take: one clean cut between them
        if n_[1] < p[2] + 0.02 and n_[1] > p[1]:
            lo, hi = int((min(n_[1], p[2]) - 0.1) * 100), int((max(n_[1], p[2]) + 0.1) * 100); cut = (lo + int(np.argmin(e[lo:hi]))) / 100
            p[2] = n_[1] = cut
    # v4: no dead air inside a take either (L15 had 1.3 s of silence after "goals"): keep 0.10 s before his first sound
    # and 0.16 s after his last (>-42 dB), cut at the quietest 10 ms there
    for p in pieces:
        ex = any(len(c) > 2 for c in EDL["lines"][p[0]]["clips"])
        seg = e[int(p[1] * 100):int(p[2] * 100)]; on = np.where(seg > -42)[0]
        if not len(on) or ex: continue
        a0, b0 = p[1] + on[0] / 100, p[1] + (on[-1] + 1) / 100
        if a0 - p[1] > 0.10: p[1] = round(a0 - 0.10, 2)
        if p[2] - b0 > 0.16: p[2] = round(b0 + 0.16, 2)
    bad = check_edges(e, pieces, thr); print("cuts on loud audio:", bad or "none")
    # 2. lay them out. Every piece is placed with a 24 ms crossfade into its neighbours (Harry: "really work on the voice cuts"),
    #    each take is levelled toward his median speech level (max 4 dB), and a continuous room-tone bed runs under the lot.
    rows = [dict(key=r["key"], chapter=r["chapter"], cam=bool(r.get("cam")), fx=r.get("fx"), hold=HOLD.get(r["key"], 0.0),
                 text=r["text"], clips=[]) for r in EDL["lines"]]
    def speech_db(a0, a1):
        ee = e[int(a0 * 100):int(a1 * 100)]; ee = ee[ee > -40]
        return float(np.percentile(ee, 70)) if len(ee) > 5 else None
    lv = [speech_db(a, b) for _, a, b in pieces]; med = float(np.median([l for l in lv if l is not None]))
    gains = [1.0 if l is None else 10 ** (float(np.clip((med - l) * 0.7, -4, 4)) / 20) for l in lv]
    XF = 0.012; place = []                                    # (timeline start, kind, payload, gain)
    T, prev = LEAD, None
    def quiet(a0, a1): return a1 > a0 and e[max(0, int(a0 * 100)):int(a1 * 100) + 1].max() < -38
    for n, (i, a, b) in enumerate(pieces):
        if prev is not None:
            pi, pa, pb, pg = prev; real = a - pb; same_src = 0 <= real <= 2.5
            if i == pi and same_src:                                            # his own pause inside a line
                if real <= IN_CAP: place.append((T, "src", (pb, a), pg)); gap = real
                else:
                    place.append((T, "src", (pb, pb + 0.15), pg)); place.append((T + 0.15, "src", (a - (IN_CAP - 0.15), a), pg)); gap = IN_CAP
            else:
                gap = (JOIN_IN if i == pi else LINE_GAP) + (rows[pi]["hold"] if i != pi else 0)
                if same_src and real < gap: gap = real
                pre = min(gap, 0.3); place.append((T, "room", gap, 1.0))
                if quiet(a - pre, a): place.append((T + gap - pre, "src", (a - pre, a), gains[n]))   # keep his breath right before the word
            T += gap
        rows[i]["clips"].append(dict(src_in=round(a, 3), src_out=round(b, 3), at=round(T, 3)))
        place.append((T, "src", (a, b), gains[n])); T += b - a; prev = (i, a, b, gains[n])
    voice_end = T
    total = voice_end + LAST_POST + 8.0                                         # v4: a 14 s YouTube end screen (L34 + 8 s)
    v = (room(int((total + 1) * SR)) * 0.5).astype(np.float32)                 # the room-tone bed: never dead silence
    F = int(2 * XF * SR); up = np.linspace(0, 1, F, dtype=np.float32)
    for t0, kind, pay, g in place:
        if kind == "src": a, b = pay; seg = x[int((a - XF) * SR):int((b + XF) * SR)] * g
        else: seg = room(int((pay + 2 * XF) * SR)) * 0.5                     # + the bed = his room level
        seg = seg.astype(np.float32).copy(); seg[:F] *= up; seg[-F:] *= up[::-1]
        s0 = int((t0 - XF) * SR); v[s0:s0 + len(seg)] += seg[:max(0, len(v) - s0)]
    JOINS = [(round(t0, 3), kind) for t0, kind, _, _ in place]
    json.dump(JOINS, open(REC + "/joins.json", "w"))
    sf.write(REC + "/voice.wav", v, SR, subtype="PCM_16")
    # 3. word times from the finished voice
    from faster_whisper import WhisperModel
    m = WhisperModel("small.en", device="cpu", compute_type="int8"); x16 = v[::3]
    segs, _ = m.transcribe(x16, word_timestamps=True, language="en", condition_on_previous_text=False)
    W_ = [[w.word.strip(), w.start, w.end] for s in segs for w in s.words]
    for r in rows:
        r["start"] = r["clips"][0]["at"]; c = r["clips"][-1]; r["end"] = round(c["at"] + c["src_out"] - c["src_in"], 3)
        sp = [w for w in W_ if r["start"] - 0.15 <= (w[1] + w[2]) / 2 <= r["end"] + 0.1]
        r["words"] = [[w, round(max(r["start"], a), 3), round(min(r["end"], b), 3)] for w, a, b in map_words(r["text"], sp or [["", r["start"], r["end"]]])]
        r["heard"] = " ".join(w[0] for w in sp)
    js = dict(folder=REC, voice_end=round(voice_end, 3), end_screen=round(voice_end + LAST_POST, 3), total=round(total, 3), lines=rows)
    json.dump(js, open(REC + "/timings.json", "w"), indent=1)
    nw = sum(len(r["words"]) for r in rows)
    print(f"{len(rows)} lines, {nw} words, voice ends {voice_end:.1f} s, video {int(total // 60)}:{total % 60:04.1f}; "
          f"cam {sum(r['end'] - r['start'] for r in rows if r['cam']):.1f} s")
    for r in rows: print(r["key"], r["start"], r["end"], "CAM" if r["cam"] else "", "|", r["heard"])

if __name__ == "__main__": main()
