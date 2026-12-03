# v19 compose: real game footage + stills -> 1080x1920 frames, CS-1 overlay (overlay.html), end card, sound.
#   python3 compose.py plan     -> plan.json          then: node overlay.cjs . 0 N
#   python3 compose.py frames [a b]
#   python3 compose.py audio
import sys, os, json, math, glob, subprocess
import numpy as np, soundfile as sf
from PIL import Image, ImageFilter, ImageOps, ImageEnhance
W = os.path.dirname(os.path.abspath(__file__)); REPO = "/home/user/Tierlist"
SC = os.path.dirname(W); FILM = SC + "/film"
FPS = 30; OW, OH = 1080, 1920
MODE = sys.argv[1]
segs = json.load(open(W + "/segs.json"))
END = segs["end"]; SEGS = segs["segs"]
ease = lambda p: 0.5 - 0.5 * math.cos(math.pi * min(1, max(0, p)))
_cache = {}
def img(p):
    if p not in _cache:
        if len(_cache) > 60: _cache.clear()
        _cache[p] = Image.open(p).convert("RGB")
    return _cache[p]
def frames_of(d):
    k = "L:" + d
    if k not in _cache: _cache[k] = sorted(glob.glob(d + "/*.jpg"))
    return _cache[k]
def src_frame(s, sec):
    fs = frames_of(s["dir"]); fps = s.get("fps", 30)
    f = sec * fps; i = int(math.floor(f)); a = f - i
    i = max(0, min(len(fs) - 1, i)); j = min(len(fs) - 1, i + 1)
    A = img(fs[i])
    if a < 0.15 or j == i: return A
    if a > 0.85: return img(fs[j])
    return Image.blend(A, img(fs[j]), a)
def crop_at(s, p):
    c0 = s.get("crop0"); c1 = s.get("crop1", c0)
    if "keys" in s:  # [[p, cx, cy, w], ...]
        ks = s["keys"]
        for (p0, *a), (p1, *b) in zip(ks, ks[1:]):
            if p <= p1:
                q = ease((p - p0) / max(1e-6, p1 - p0)); return [a[k] + (b[k] - a[k]) * q for k in range(3)]
        return ks[-1][1:]
    if c0 is None: return None
    q = ease(p) if s.get("ease", True) else p
    return [c0[k] + (c1[k] - c0[k]) * q for k in range(3)]
GH = 1590; GY = 330
BAND = None
def band():
    global BAND
    if BAND is None:
        g = np.zeros((OH, OW, 3), np.uint8); top = np.array([11, 16, 32]); bot = np.array([16, 34, 24])
        for y in range(GY + 4): g[y] = (top + (bot - top) * (y / (GY + 4))).astype(np.uint8)
        BAND = Image.fromarray(g)
    return BAND
def game_crop(im, c):
    cx, cy, w = c; h = w * GH / OW
    cy = max(cy, 950 + h / 2); cy = min(cy, im.height - h / 2); cx = min(max(cx, 40 + w / 2), 1130 - w / 2)
    pic = im.transform((OW, GH), Image.EXTENT, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), Image.BICUBIC)
    out = band().copy(); out.paste(pic, (0, GY)); return out
def frame_crop(im, c):
    if c is None:  # cover-fit
        r = max(OW / im.width, OH / im.height); w, h = OW / r, OH / r
        c = [im.width / 2, im.height / 2, w]
    cx, cy, w = c; h = w * OH / OW
    cx = min(max(cx, w / 2), im.width - w / 2) if w <= im.width else im.width / 2
    cy = min(max(cy, h / 2), im.height - h / 2) if h <= im.height else im.height / 2
    return im.transform((OW, OH), Image.EXTENT, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), Image.BICUBIC)
def card(im, p, s):
    bg = frame_crop(im, None).filter(ImageFilter.GaussianBlur(40)); bg = ImageEnhance.Brightness(bg).enhance(0.55)
    H = s.get("cardH", 1240); z = 1 + 0.05 * p
    w = int(im.width * H / im.height * z); h = int(H * z)
    fg = im.resize((w, h), Image.LANCZOS)
    m = Image.new("L", (w, h), 0); from PIL import ImageDraw; ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], 42, fill=255)
    bg.paste(fg, ((OW - w) // 2, s.get("cardY", 330) + (int(H) - h) // 2), m)
    return bg
def render(t):
    for s in SEGS:
        if s["t0"] <= t < s["t1"]: break
    else: return None
    p = (t - s["t0"]) / (s["t1"] - s["t0"])
    if s["kind"] == "still":
        im = img(s["src"])
        out = card(im, p, s) if s.get("card") else frame_crop(im, crop_at(s, p) or [im.width / 2, im.height / 2, im.width / (1 + 0.06 * p)])
    else:
        # source time: piecewise rate map [[out_dt, src_sec], ...] or linear
        if "tmap" in s:
            dt = t - s["t0"]; tm = s["tmap"]; sec = tm[-1][1]
            for (a0, b0), (a1, b1) in zip(tm, tm[1:]):
                if dt <= a1: sec = b0 + (b1 - b0) * (dt - a0) / max(1e-6, a1 - a0); break
        else: sec = s["s0"] + (t - s["t0"]) * s.get("rate", 1)
        out = (game_crop if s.get("game") else frame_crop)(src_frame(s, sec), crop_at(s, p))
    if s.get("bw"): out = ImageOps.grayscale(out).convert("RGB"); out = ImageEnhance.Contrast(out).enhance(1.15)
    if s.get("dim"): out = ImageEnhance.Brightness(out.filter(ImageFilter.GaussianBlur(s.get("blur", 0)))).enhance(s["dim"])
    for ft in s.get("flash", []):
        if 0 <= t - ft < 2 / FPS: out = Image.blend(out, Image.new("RGB", out.size, (255, 255, 255)), 0.55)
    if t - s["t0"] < 2 / FPS and s.get("cutflash", True) and s["t0"] > 0:
        out = Image.blend(out, Image.new("RGB", out.size, (255, 255, 255)), 0.35 if t - s["t0"] < 1 / FPS else 0.15)
    return out
if MODE == "frames":
    os.makedirs(W + "/frames", exist_ok=True)
    n = int(round(END * FPS)); a = int(sys.argv[2]) if len(sys.argv) > 2 else 0; b = int(sys.argv[3]) if len(sys.argv) > 3 else n
    endc = Image.open(W + "/endcard.png").convert("RGB")
    for i in range(a, min(b, n)):
        t = i / FPS
        out = render(t)
        if out is None: out = endc.copy()
        ov = f"{W}/ov/o{i:05d}.png"
        if os.environ.get("OV") and os.path.exists(ov): out = out.convert("RGBA"); out.alpha_composite(Image.open(ov)); out = out.convert("RGB")
        out.save(f"{W}/frames/f{i:05d}.jpg", quality=92)
    print("frames", a, b)
if MODE == "audio":
    SR = 48000; N = int((END + 0.2) * SR); out = np.zeros(N, np.float32)
    def load(p, ss=0, d=None):
        cmd = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(d)] if d else []) + ["-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
        return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).copy()
    def put(y, at, g=1.0):
        i = int(at * SR)
        if i >= N: return
        y = y[:max(0, N - i)]; out[i:i + len(y)] += y * g
    SFX = REPO + "/public/sfx/"
    def whoosh(at, g=0.25, d=0.28):
        n = int(d * SR); rng = np.random.default_rng(int(at * 100)); x = rng.standard_normal(n).astype(np.float32)
        x = np.convolve(x, np.ones(24) / 24, "same"); env = np.sin(np.linspace(0, np.pi, n)) ** 2; put((x * env).astype(np.float32), at - d * 0.6, g)
    def hit(at, g=0.5):
        m = int(0.45 * SR); tm = np.arange(m) / SR; y = np.sin(2 * np.pi * np.cumsum(110 * np.exp(-tm * 7) + 45) / SR) * np.exp(-tm * 6)
        put(np.tanh(y * 2).astype(np.float32), at, g)
    for s in SEGS:
        if s["t0"] > 0 and s.get("whoosh", True): whoosh(s["t0"])
        for a in s.get("audio", []):  # {"src","ss","d","at","g"}
            y = load(a["src"], a.get("ss", 0), a.get("d"))
            if a.get("fade"): f = int(0.15 * SR); y[-f:] *= np.linspace(1, 0, f); y[:f // 3] *= np.linspace(0, 1, f // 3)
            put(y, a["at"], a.get("g", 1))
    for h in segs.get("hits", []): hit(h, 0.45)
    for e in segs.get("sfx", []): put(load(SFX + e[0]), e[1], e[2])
    # a quiet crowd bed under the whole game part
    bed = load(SFX + "match-crowd.mp3"); L = int(segs["bedEnd"] * SR); bed = np.tile(bed, L // len(bed) + 2)[:L]
    env = np.ones(L, np.float32); f = int(0.8 * SR); env[:f] = np.linspace(0, 1, f); env[-f:] = np.linspace(1, 0, f); put(bed * env, 0, 0.18)
    # duck everything under the voice
    vo = load(W + "/vo_out.wav")
    e = np.convolve(np.abs(vo), np.ones(int(0.12 * SR)) / int(0.12 * SR), "same"); duck = 1 - 0.45 * np.clip(e / 0.05, 0, 1)
    out[:len(duck)] *= duck[:N]
    put(vo, 0, 1.0)
    fd = int(0.5 * SR); out[-fd:] *= np.linspace(1, 0, fd)
    sf.write(W + "/mix_raw.wav", np.stack([out, out], 1), SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", W + "/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", W + "/mix.wav"], check=True)
    print("audio ok")
