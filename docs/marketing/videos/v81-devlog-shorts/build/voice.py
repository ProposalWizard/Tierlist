"""v81: one voice file per line.

    python3 build/voice.py s1        (or s2, s3, all)

Harry's own read always wins. The quick way in: take.py cuts one recording of his into the lines and makes the short.
By hand: drop his recording of a line here and run make.py again:
    .recordings/v81-devlog-shorts/harry/s1/L1.wav      (wav, m4a, mp3 or mp4; one file per line)
No file for a line = the guide voice reads it (Kokoro, offline and free, bm_george at 1.2). It is only a guide.
The cut is timed from the length of these files, so a slower read just makes the short a little longer.
"""
import datetime, hashlib, json, os, subprocess, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
REC = "/home/user/Tierlist/.recordings/v81-devlog-shorts"; KOK = "/home/user/Tierlist/.recordings/kokoro"
SR = 48000
CFG = json.load(open(f"{ROOT}/config.json", encoding="utf8")); LINES = json.load(open(f"{ROOT}/lines.json", encoding="utf8"))

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ("" if n % 10 == 0 else "-" + ONES[n % 10])


def day_words(n):
    """155 -> one fifty-five, 107 -> one oh seven, 200 -> two hundred, 64 -> sixty-four"""
    if n < 100: return two(n)
    h, r = divmod(n, 100)
    if h > 9: return str(n)
    return two(h) + " hundred" if r == 0 else two(h) + (" oh " if r < 10 else " ") + two(r)


def day_of(short):
    c = CFG["shorts"][short]
    if c.get("day"): return int(c["day"])
    return (datetime.date.fromisoformat(c["post"]) - datetime.date.fromisoformat(CFG["day1"])).days + 1


def trim(x, thr=0.006, pad=0.03):
    k = int(SR * 0.01); e = np.sqrt(np.convolve(x * x, np.ones(k) / k, "same")); i = np.where(e > thr)[0]
    if not len(i): return x
    p = int(pad * SR); return x[max(0, i[0] - p):i[-1] + p]


def level(x, target=-20.0):
    """same loudness for every line, whoever read it (speech parts only)"""
    k = int(SR * 0.05); e = np.sqrt(np.convolve(x * x, np.ones(k) / k, "same")); s = x[e > 0.02 * (np.abs(x).max() + 1e-9) * 5]
    r = np.sqrt(np.mean(s * s)) if len(s) else 1e-3
    return np.clip(x * (10 ** (target / 20) / (r + 1e-9)), -0.98, 0.98)


def harry(short, lid):
    for ext in ("wav", "m4a", "mp3", "mp4", "aac", "flac"):
        p = f"{REC}/harry/{short}/{lid}.{ext}"
        if os.path.exists(p): return p


_k = None
def kokoro(text):
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        _k = Kokoro(f"{KOK}/kokoro-v1.0.onnx", f"{KOK}/voices-v1.0.bin")
    v = CFG["voice"]; x, sr = _k.create(text, voice=v["name"], speed=v["speed"], lang=v["lang"])
    import cv2
    return cv2.resize(x.astype(np.float32)[None], (int(len(x) * SR / sr), 1), interpolation=cv2.INTER_CUBIC)[0]


def make(short):
    out = f"{REC}/voice/{short}"; os.makedirs(out, exist_ok=True); d = day_of(short); rows = []
    for l in LINES[short]:
        say = l["say"].replace("{DAY}", day_words(d)); text = l.get("guide", l["say"]).replace("|", " ").replace("{DAY}", day_words(d))
        w = f"{out}/{l['id']}.wav"; own = harry(short, l["id"])
        key = f"harry {os.path.getmtime(own)}" if own else "guide " + hashlib.md5((text + json.dumps(CFG["voice"])).encode()).hexdigest()
        kf = w + ".key"
        if not (os.path.exists(w) and os.path.exists(kf) and open(kf).read() == key):
            if own:
                raw = subprocess.run(["ffmpeg", "-v", "error", "-i", own, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
                x = np.frombuffer(raw, np.float32).copy()
            else: x = kokoro(text)
            sf.write(w, level(trim(x)), SR); open(kf, "w").write(key)
        rows.append({"id": l["id"], "say": say, "cap": l["cap"].replace("{D}", str(d)), "wav": w, "sec": round(sf.info(w).duration, 3), "voice": "Harry" if own else "guide"})
    json.dump({"short": short, "day": d, "lines": rows}, open(f"{out}/lines.json", "w"), indent=1)
    return rows


if __name__ == "__main__":
    for s in (["s1", "s2", "s3"] if (sys.argv[1:] or ["all"])[0] == "all" else sys.argv[1:]):
        r = make(s); print(s, "day", day_of(s), f"{sum(x['sec'] for x in r) + CFG['voice']['gap'] * len(r):.1f}s of voice")
        for x in r: print("  ", x["id"], f"{x['sec']:.2f}s", x["voice"], "|", x["say"])
