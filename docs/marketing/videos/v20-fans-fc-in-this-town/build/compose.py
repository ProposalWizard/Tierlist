# v20 compose: real clips + live page capture -> 1080x1920 frames; captions from overlay.html (ov/); end card; sound.
#   python3 compose.py frames [a b]  |  python3 compose.py audio
import sys, os, json, math, glob, subprocess
import numpy as np, soundfile as sf
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
W = os.path.dirname(os.path.abspath(__file__)); REPO = "/home/user/Tierlist"
FPS = 30; OW, OH = 1080, 1920
S = json.load(open(W + "/segs.json")); END = S["end"]; SEGS = S["segs"]
ease = lambda p: 0.5 - 0.5 * math.cos(math.pi * min(1, max(0, p)))
_c = {}
def img(p):
    if p not in _c:
        if len(_c) > 40: _c.clear()
        _c[p] = Image.open(p).convert("RGB")
    return _c[p]
def frames_of(d):
    k = "L:" + d
    if k not in _c: _c[k] = sorted(glob.glob(d + "/*.jpg"))
    return _c[k]
def src_frame(s, sec):
    fs = frames_of(s["dir"]); i = max(0, min(len(fs) - 1, int(round(sec * s.get("fps", 30)))))
    while i + 1 in s.get("bad", []): i -= 1  # skip the recording's glitch frames (file numbers)
    return img(fs[i])
def crop(im, c, b=None, pad=0):
    x0, y0, x1, y1 = b or (0, 0, im.width, im.height)
    cx, cy, w = c; h = w * (OH - pad) / OW
    cx = min(max(cx, x0 + w / 2), x1 - w / 2); cy = min(max(cy, y0 + h / 2), y1 - h / 2)
    pic = im.transform((OW, OH - pad), Image.EXTENT, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), Image.BICUBIC)
    if not pad: return pic
    out = Image.new("RGB", (OW, OH), (10, 22, 16)); out.paste(pic, (0, pad)); return out  # dark band on top so the goal sits clear of the top line
LOGO = Image.open(W + "/assets/fansfc.png").convert("RGBA")
def logo_frame(s, t):
    bg = img(s["bg"]); bg = crop(bg, [bg.width / 2, bg.height / 2, bg.width]).filter(ImageFilter.GaussianBlur(36))
    bg = ImageEnhance.Brightness(bg).enhance(0.42).convert("RGBA")
    dt = t - s["t0"]; p = min(1, dt / 0.22)
    k = (0.55 + 0.55 * p) if p < 1 else 1.1 - 0.1 * ease(min(1, (dt - 0.22) / 0.18))  # pop with overshoot
    k *= 1 + 0.03 * (t - s["t0"]) / (s["t1"] - s["t0"])
    sz = int(600 * k); L = LOGO.resize((sz, sz), Image.LANCZOS)
    m = Image.new("L", (sz, sz), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, sz - 1, sz - 1], int(sz * 0.2), fill=255)
    sh = Image.new("RGBA", (sz + 120, sz + 120), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([60, 80, sz + 60, sz + 80], int(sz * 0.2), fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(26)); cx, cy = 540, 640
    bg.alpha_composite(sh, (cx - sz // 2 - 60, cy - sz // 2 - 60)); bg.paste(L, (cx - sz // 2, cy - sz // 2), m)
    return bg.convert("RGB")
CX0, CW = 125, 830
def card_frame(s, im, r, t):
    CY0, CH = s.get("card", [250, 800])
    cx, cy, w = r; h = w * CH / CW
    cx = min(max(cx, w / 2), im.width - w / 2); cy = min(max(cy, h / 2), im.height - h / 2)
    bg = crop(im, [cx, cy, w * 1.3]).filter(ImageFilter.GaussianBlur(40)); bg = ImageEnhance.Brightness(bg).enhance(0.35).convert("RGBA")
    fg = im.transform((CW, CH), Image.EXTENT, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), Image.BICUBIC)
    sh = Image.new("RGBA", (OW, OH), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([CX0, CY0 + 24, CX0 + CW, CY0 + CH + 24], 44, fill=(0, 0, 0, 170))
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(28)))
    m = Image.new("L", (CW, CH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, CW - 1, CH - 1], 44, fill=255)
    bg.paste(fg, (CX0, CY0), m); ImageDraw.Draw(bg).rounded_rectangle([CX0, CY0, CX0 + CW, CY0 + CH], 44, outline=(255, 255, 255, 70), width=3)
    if "ring" in s and t >= s["ringAt"]:
        q = min(1, (t - s["ringAt"]) / 0.12); k = CW / w; x0, y0, x1, y1 = s["ring"]
        X0 = CX0 + (x0 - (cx - w / 2)) * k; Y0 = CY0 + (y0 - (cy - h / 2)) * k; X1 = CX0 + (x1 - (cx - w / 2)) * k; Y1 = CY0 + (y1 - (cy - h / 2)) * k
        g = (1.25 - 0.25 * q); mx, my = (X0 + X1) / 2, (Y0 + Y1) / 2; hw, hh = min((X1 - X0) / 2 * g + 10, CW / 2 - 6), (Y1 - Y0) / 2 * g + 8
        ImageDraw.Draw(bg).rounded_rectangle([mx - hw, my - hh, mx + hw, my + hh], int(hh * 0.6), outline=(255, 226, 0, int(255 * q)), width=8)
    return bg.convert("RGB")
def render(t):
    for s in SEGS:
        if s["t0"] <= t < s["t1"]: break
    else: return None
    p = ease((t - s["t0"]) / (s["t1"] - s["t0"]))
    c = [a + (b - a) * p for a, b in zip(s["crop0"], s.get("crop1", s["crop0"]))] if "crop0" in s else None
    if s["kind"] == "card":
        r = [a + (b - a) * p for a, b in zip(s["r0"], s["r1"])]
        im = img(s["src"]) if "src" in s else src_frame(s, s["s0"] + (t - s["t0"]) * s.get("rate", 1))
        out = card_frame(s, im, r, t)
    elif s["kind"] == "logo": out = logo_frame(s, t)
    elif s["kind"] == "still": out = crop(img(s["src"]), c)
    else: out = crop(src_frame(s, s["s0"] + (t - s["t0"]) * s.get("rate", 1)), c, s.get("bounds"), s.get("pad", 0))
    if s.get("dim"): out = ImageEnhance.Brightness(out).enhance(s["dim"])
    if t - s["t0"] < 2 / FPS and s["t0"] > 0:
        out = Image.blend(out, Image.new("RGB", out.size, (255, 255, 255)), 0.3 if t - s["t0"] < 1 / FPS else 0.12)
    return out
if sys.argv[1] == "frames":
    os.makedirs(W + "/frames", exist_ok=True); n = int(round(END * FPS))
    a = int(sys.argv[2]) if len(sys.argv) > 2 else 0; b = int(sys.argv[3]) if len(sys.argv) > 3 else n
    endc = Image.open(W + "/endcard.png").convert("RGB")
    for i in range(a, min(b, n)):
        t = i / FPS; out = render(t)
        if out is None: out = endc.copy()
        ov = f"{W}/ov/o{i:05d}.png"
        if os.path.exists(ov): out = out.convert("RGBA"); out.alpha_composite(Image.open(ov)); out = out.convert("RGB")
        out.save(f"{W}/frames/f{i:05d}.jpg", quality=93)
    print("frames", a, b)
if sys.argv[1] == "audio":
    SR = 48000; N = int((END + 0.05) * SR); out = np.zeros(N, np.float32)
    def load(p, ss=0, d=None):
        cmd = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(d)] if d else []) + ["-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
        return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).copy()
    def put(y, at, g=1.0):
        i = int(at * SR); y = y[:max(0, N - i)]; out[i:i + len(y)] += y * g
    def whoosh(at, g=0.16, d=0.26):
        n = int(d * SR); x = np.random.default_rng(int(at * 100)).standard_normal(n).astype(np.float32)
        x = np.convolve(x, np.ones(24) / 24, "same"); put((x * np.sin(np.linspace(0, np.pi, n)) ** 2).astype(np.float32), at - d * 0.6, g)
    def pop(at, g=0.35):
        m = int(0.18 * SR); tm = np.arange(m) / SR; y = np.sin(2 * np.pi * np.cumsum(500 * np.exp(-tm * 18) + 180) / SR) * np.exp(-tm * 22)
        put(y.astype(np.float32), at, g)
    for s in SEGS[1:]: whoosh(s["t0"])
    whoosh(S["endcardAt"]); pop(3.7); pop(S["endcardAt"] + 0.02, 0.3)
    put(load(REPO + "/public/sfx/match-crowd.mp3", 0, 5.2), 5.5, 0.10)  # quiet crowd under the match clips
    net = REPO + "/public/sfx/goal-net.mp3"
    if os.path.exists(net): put(load(net), 9.58, 0.35)
    # music bed: our own CC0 track (public/star/music/08-lobby.mp3), whole video, ducked under the voice
    mus = load(REPO + "/public/star/music/08-lobby.mp3", S["musicStart"], END + 1)[:N]
    env = np.ones(len(mus), np.float32); f = int(0.3 * SR); env[:f] = np.linspace(0.3, 1, f)
    vo = load(W + "/vo_out.wav"); e = np.convolve(np.abs(vo), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
    duck = np.ones(len(mus), np.float32); d = 1 - 0.55 * np.clip(e / 0.04, 0, 1); duck[:min(len(d), len(duck))] = d[:len(duck)]
    put(mus * env * duck, 0, 0.32)
    put(vo, 0, 1.0)
    fd = int(0.6 * SR); out[-fd:] *= np.linspace(1, 0, fd)
    sf.write(W + "/mix_raw.wav", np.stack([out, out], 1), SR, subtype="FLOAT")
    # gain + limiter (one-pass loudnorm landed at -15.3): final measured -14.2 LUFS, peak -1.6 dBFS
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", W + "/mix_raw.wav", "-af", "volume=6.8dB,alimiter=limit=0.82:attack=3:release=60:level=false", "-ar", "48000", W + "/mix.wav"], check=True)
    print("audio ok")
