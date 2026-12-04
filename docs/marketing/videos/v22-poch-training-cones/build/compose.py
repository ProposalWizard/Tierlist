# Captions, score bug, FT banner, tonight's score card and the Discord end card, over the Blender frames.
#   python3 compose.py part1 <cut> <frames_dir>      -> WORK/<cut>/part1.mp4 (the 3D part, captions burned in)
#   python3 compose.py final <cut> "<score>"         -> ../<cut>/knowitball-troll3d-<cut>.mp4 (+ cover, contact sheet)
# Score is Newcastle first, e.g. "2–0".
import sys, os, json, math, subprocess, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); A = D + "/assets/"
ROOT = os.path.abspath(D + "/../../../../../..")
WORKROOT = ROOT + "/.recordings/troll3d"
W, H, FPS = 1080, 1920, 30
YEL = (255, 226, 0); WHITE = (255, 255, 255); OUTL = (24, 18, 10)
FCAP = ImageFont.truetype(A + "LuckiestGuy.ttf", 64)
FBUG = ImageFont.truetype(A + "LuckiestGuy.ttf", 34)
FBIG = ImageFont.truetype(A + "Anton.ttf", 120)
FMID = ImageFont.truetype(A + "Anton.ttf", 64)
FSM = ImageFont.truetype(A + "LuckiestGuy.ttf", 46)

def load(cut):
    tl = json.load(open(f"{D}/../{cut}/vo/timing.json"))
    meta = json.load(open(f"{WORKROOT}/{cut}_meta.json"))
    return tl, meta

def chunks(tl):
    """Caption chunks: up to 3 words / 20 letters, broken at commas and full stops. Each word keeps its time."""
    out = []
    for line in tl:
        cur = []
        for w in line["words"]:
            cur.append(w)
            txt = " ".join(x["w"] for x in cur)
            if len(cur) >= 3 or len(txt) >= 17 or w["w"][-1] in ",.?":
                out.append(cur); cur = []
        if cur: out.append(cur)
    res = []
    for i, c in enumerate(out):
        s = c[0]["s"] - 0.05
        e = out[i + 1][0]["s"] - 0.05 if i + 1 < len(out) else c[-1]["e"] + 0.4
        res.append(dict(s=s, e=e, words=c))
    return res

def clean(w): return w.upper().strip(",.?")

def outlined(d, xy, text, font, fill, stroke=5):
    d.text(xy, text, font=font, fill=fill, stroke_width=stroke, stroke_fill=OUTL)

def draw_caption(d, ch, T):
    words = [clean(w["w"]) for w in ch["words"]]
    sp = d.textlength(" ", font=FCAP)
    widths = [d.textlength(w, font=FCAP) for w in words]
    tot = sum(widths) + sp * (len(words) - 1)
    x = 502 - tot / 2; y = 1300
    for w, wd, src in zip(words, widths, ch["words"]):
        on = src["s"] - 0.03 <= T < src["e"] + 0.05
        outlined(d, (x, y), w, FCAP, WHITE if on else YEL, 5)
        x += wd + sp

def draw_bug(d, txt, clock=None):
    x, y = 70, 300
    tw = d.textlength(txt, font=FBUG)
    cw = d.textlength(clock, font=FBUG) + 30 if clock else 0
    d.rounded_rectangle([x, y, x + tw + 44 + cw, y + 54], radius=8, fill=(22, 24, 34, 235))
    d.rectangle([x + 8, y + 10, x + 14, y + 44], fill=(218, 20, 30))
    d.text((x + 26, y + 9), txt, font=FBUG, fill=WHITE)
    if clock:
        cx = x + tw + 40
        d.rectangle([cx, y + 12, cx + 3, y + 42], fill=(120, 120, 130))
        d.text((cx + 16, y + 9), clock, font=FBUG, fill=WHITE)

def bug_state(T, tl, meta, cut):
    S = {s["id"]: s for s in meta["shots"]}
    gf = (meta.get("goal_frame") or int(tl_by(tl, "score")["s"] * FPS)) / FPS
    if cut == "win": score = "1 – 0" if T >= tl_by(tl, "score")["s"] + 1.5 else "0 – 0"
    elif cut == "draw": score = "0 – 0"
    else: score = "0 – 1" if T >= gf + 0.1 else "0 – 0"
    txt = f"MAN UTD {score} NOBODY"
    clock = None
    if S["tenmin"]["s"] <= T < S["nobody"]["s"]:
        u = (T - S["tenmin"]["s"]) / (S["nobody"]["s"] - S["tenmin"]["s"]); sec = int(12 + u * (557 - 12))
        clock = f"{sec // 60:02d}:{sec % 60:02d}"
    elif S["playout"]["s"] <= T < S["deeper"]["s"]:
        u = (T - S["playout"]["s"]) / (S["deeper"]["s"] - S["playout"]["s"]); clock = f"{int(61 + u * 6)}'"
    elif S["deeper"]["s"] <= T < S["defeat"]["s"]: clock = "68'"
    elif T >= S["defeat"]["s"]:
        u = min(1, (T - S["defeat"]["s"]) / 2.2); sec = int(67 * 60 + 29 + u * (90 * 60 - 67 * 60 - 29))
        clock = "FT" if u >= 1 else f"{sec // 60:02d}:{sec % 60:02d}"
    return txt, clock

def tl_by(tl, i): return next(l for l in tl if l["id"] == i)

def ft_banner(img, cut, k):
    """MAN UTD 0–1 NOBODY · FT, dropped in over the walk-off."""
    d = ImageDraw.Draw(img, "RGBA")
    hs, as_ = {"loss": ("0", "1"), "draw": ("0", "0"), "win": ("1", "0")}[cut]
    y0 = 600 - int((1 - k) * 40); a = int(235 * k)
    d.rounded_rectangle([80, y0, 924, y0 + 395], radius=26, fill=(16, 16, 22, a))
    if k < 0.5: return
    def row(y, name, sc, col):
        d.text((130, y), name, font=FBIG, fill=WHITE)
        tw = d.textlength(sc, font=FBIG); d.text((870 - tw, y), sc, font=FBIG, fill=col)
    row(y0 + 10, "MAN UTD", hs, WHITE)
    row(y0 + 150, "NOBODY", as_, (255, 140, 20) if as_ != "0" else WHITE)
    tag = "FULL TIME"; tw = d.textlength(tag, font=FSM)
    d.rounded_rectangle([502 - tw / 2 - 26, y0 + 300, 502 + tw / 2 + 26, y0 + 370], radius=14, fill=(218, 20, 30, 255))
    d.text((502 - tw / 2, y0 + 310), tag, font=FSM, fill=WHITE)

CTX = {}
def comp_frame(f):
    tl, meta, caps, cut, fdir, odir = CTX["a"]
    T = f / FPS
    src = f"{fdir}/f{f:05d}.jpg"
    g = f
    while not os.path.exists(src) and g > 0:
        g -= 1; src = f"{fdir}/f{g:05d}.jpg"
    im = Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    d = ImageDraw.Draw(im, "RGBA")
    txt, clock = bug_state(T, tl, meta, cut); draw_bug(d, txt, clock)
    S = {s["id"]: s for s in meta["shots"]}
    ft0 = S["defeat"]["s"] + 0.9
    if T >= ft0: ft_banner(im, cut, min(1, (T - ft0) / 0.25))
    for ch in caps:
        if ch["s"] <= T < ch["e"]:
            if T < ft0: draw_caption(ImageDraw.Draw(im), ch, T)
            break
    im.save(f"{odir}/c{f:05d}.jpg", quality=92)

def part1(cut, fdir):
    tl, meta = load(cut)
    caps = chunks(tl)
    odir = f"{WORKROOT}/{cut}_comp"; os.makedirs(odir, exist_ok=True)
    CTX["a"] = (tl, meta, caps, cut, fdir, odir)
    with Pool(int(os.environ.get("PROCS", "3"))) as p: p.map(comp_frame, range(meta["nframes"]), chunksize=20)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "30", "-i", f"{odir}/c%05d.jpg",
                    "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", f"{WORKROOT}/{cut}_part1.mp4"], check=True)
    Image.open(f"{odir}/c{meta['nframes'] - 1:05d}.jpg").save(f"{WORKROOT}/{cut}_last.jpg")
    print("part1 ok", meta["nframes"], "frames")

def score_card(cut, score, bg):
    im = bg.filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.35))
    d = ImageDraw.Draw(im, "RGBA")
    def ctext(y, s, f, col):
        tw = d.textlength(s, font=f); d.text((502 - tw / 2, y), s, font=f, fill=col, stroke_width=3, stroke_fill=OUTL)
    ctext(470, "MEANWHILE, TONIGHT", FSM, YEL)
    d.rounded_rectangle([74, 560, 930, 1090], radius=30, fill=(14, 14, 20, 240))
    hs, as_ = [x.strip() for x in score.replace("-", "–").split("–")]
    def row(y, name, sc, col):
        d.text((124, y), name, font=FMID, fill=WHITE)
        tw = d.textlength(sc, font=FBIG); d.text((880 - tw, y - 30), sc, font=FBIG, fill=col)
    row(640, "NEWCASTLE", hs, WHITE)
    row(860, "MAN UNITED", as_, WHITE)
    d.line([124, 820, 880, 820], fill=(70, 70, 80), width=3)
    tag = "FULL TIME"; tw = d.textlength(tag, font=FSM)
    d.rounded_rectangle([502 - tw / 2 - 26, 1050, 502 + tw / 2 + 26, 1120], radius=14, fill=(218, 20, 30, 255))
    d.text((502 - tw / 2, 1060), tag, font=FSM, fill=WHITE)
    return im

def final(cut, score):
    tl, meta = load(cut)
    out = f"{D}/../{cut}"; os.makedirs(out, exist_ok=True)
    wk = f"{WORKROOT}/{cut}_final"; os.makedirs(wk, exist_ok=True)
    for f in glob.glob(wk + "/*.jpg"): os.remove(f)
    t3 = meta["nframes"] / FPS
    t_end0 = tl_by(tl, "follow")["s"] - 0.15
    t_total = tl_by(tl, "follow")["e"] + 1.3
    bg = Image.open(f"{WORKROOT}/{cut}_last.jpg")
    sc = score_card(cut, score, bg); ec = Image.open(A + "endcard.png").convert("RGB").resize((W, H))
    caps = [c for c in chunks(tl) if c["s"] >= t3 - 0.3 and c["s"] < t_end0]
    n0 = meta["nframes"]; n1 = int(round(t_total * FPS))
    for f in range(n0, n1):
        T = f / FPS
        if T < t_end0:
            im = sc.copy(); d = ImageDraw.Draw(im)
            for ch in caps:
                if ch["s"] <= T < ch["e"]:
                    words = [clean(w["w"]) for w in ch["words"]]
                    # caption sits under the card
                    sp = d.textlength(" ", font=FCAP); ws = [d.textlength(w, font=FCAP) for w in words]
                    x = 502 - (sum(ws) + sp * (len(ws) - 1)) / 2
                    for w, wd, src in zip(words, ws, ch["words"]):
                        on = src["s"] - 0.03 <= T < src["e"] + 0.05
                        outlined(d, (x, 1300), w, FCAP, WHITE if on else YEL, 5); x += wd + sp
        else:
            im = ec
        im.save(f"{wk}/e{f - n0:05d}.jpg", quality=92)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "30", "-i", f"{wk}/e%05d.jpg",
                    "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", f"{wk}/part2.mp4"], check=True)
    open(f"{wk}/list.txt", "w").write(f"file '{WORKROOT}/{cut}_part1.mp4'\nfile '{wk}/part2.mp4'\n")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{wk}/list.txt", "-c", "copy", f"{wk}/pic.mp4"], check=True)
    mp4 = f"{out}/knowitball-troll3d-{cut}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{wk}/pic.mp4", "-i", f"{D}/../{cut}/vo/vo.mp3",
                    "-filter_complex", "[1:a]highpass=f=70,loudnorm=I=-14:TP=-1.5:LRA=7,apad[a]", "-map", "0:v", "-map", "[a]",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", mp4], check=True)
    # cover + contact sheet (every 1 s)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "1.0", "-i", mp4, "-frames:v", "1", f"{out}/cover.jpg"], check=True)
    sh = f"{wk}/sheet"; os.makedirs(sh, exist_ok=True)
    for f in glob.glob(sh + "/*.jpg"): os.remove(f)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=1,scale=216:384", f"{sh}/s%03d.jpg"], check=True)
    fs = sorted(glob.glob(sh + "/*.jpg")); cols = 10; rows = (len(fs) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 216, rows * 404), (12, 12, 12)); dd = ImageDraw.Draw(cs)
    for i, fp in enumerate(fs):
        x, y = (i % cols) * 216, (i // cols) * 404
        cs.paste(Image.open(fp), (x, y + 20)); dd.text((x + 4, y + 2), f"{i // 60}:{i % 60:02d}", fill=(255, 220, 0))
    cs.save(f"{out}/contact-sheet.jpg", quality=85)
    print("FINAL", mp4, "Newcastle", score, "Man United")

if __name__ == "__main__":
    if sys.argv[1] == "part1": part1(sys.argv[2], sys.argv[3])
    else: final(sys.argv[2], sys.argv[3])
