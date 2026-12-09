# v45: captions, the HAALAND v ASTEROIDS score bug, the YouTube card and the Discord end card over the Blender frames.
# Frames are STREAMED into ffmpeg (no composed frames on disk; disk is tight). Built from v22's compose.py.
#   python3 compose.py main <frames_dir>        -> .recordings/v45/<NAME>.mp4 + contact sheet + cover
#   COVER_T=<s> python3 compose.py cover main <frames_dir>   (cover only)
import sys, os, json, subprocess, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); A = D + "/assets/"
ROOT = os.path.abspath(D + "/../../../../..")
WORKROOT = ROOT + "/.recordings/v45"
OUTDIR = os.path.abspath(D + "/..")
NAME = "004 - Could Prime Haaland Stop the Asteroid - Short - v1 - 9x16"
W, H, FPS = 1080, 1920, 30
YEL = (255, 226, 0); WHITE = (255, 255, 255); OUTL = (24, 18, 10); SKY = (108, 171, 221)
FCAP = ImageFont.truetype(A + "LuckiestGuy.ttf", 64)
FBUG = ImageFont.truetype(A + "LuckiestGuy.ttf", 34)
FBIG = ImageFont.truetype(A + "Anton.ttf", 120)
FMID = ImageFont.truetype(A + "Anton.ttf", 64)
FSM = ImageFont.truetype(A + "LuckiestGuy.ttf", 46)

def load(cut):
    return json.load(open(f"{OUTDIR}/vo/timing.json")), json.load(open(f"{WORKROOT}/{cut}_meta.json"))

def tl_by(tl, i): return next(l for l in tl if l["id"] == i)

def chunks(tl):
    """Caption chunks: up to 3 words / 17 letters, broken at commas and full stops (v22)."""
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

def draw_caption(d, ch, T, y=1300):
    words = [clean(w["w"]) for w in ch["words"]]
    sp = d.textlength(" ", font=FCAP); widths = [d.textlength(w, font=FCAP) for w in words]
    tot = sum(widths) + sp * (len(words) - 1); x = 502 - tot / 2
    for w, wd, src in zip(words, widths, ch["words"]):
        on = src["s"] - 0.03 <= T < src["e"] + 0.05
        outlined(d, (x, y), w, FCAP, WHITE if on else YEL, 5); x += wd + sp

def draw_bug(d, n):
    txt = f"HAALAND {n} – 0 ASTEROIDS"; cell = f"TOUCHES {n}"
    x, y = 70, 300
    tw = d.textlength(txt, font=FBUG); cw = d.textlength(cell, font=FBUG) + 30
    d.rounded_rectangle([x, y, x + tw + 44 + cw, y + 54], radius=8, fill=(22, 24, 34, 235))
    d.rectangle([x + 8, y + 10, x + 14, y + 44], fill=SKY)
    d.text((x + 26, y + 9), txt, font=FBUG, fill=WHITE)
    cx = x + tw + 40
    d.rectangle([cx, y + 12, cx + 3, y + 42], fill=(120, 120, 130))
    d.text((cx + 16, y + 9), cell, font=FBUG, fill=YEL)
    return x + tw + 44 + cw

def frame_src(fdir, f):
    g = f
    while g > 0 and not os.path.exists(f"{fdir}/f{g:05d}.jpg"): g -= 1
    return f"{fdir}/f{g:05d}.jpg"

CTX = {}
def comp3d(f):
    tl, meta, caps, fdir = CTX["a"]
    T = f / FPS
    im = Image.open(frame_src(fdir, f)).convert("RGB").resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    d = ImageDraw.Draw(im, "RGBA")
    n = sum(1 for h in meta["hits"] if T >= h + 0.03)
    draw_bug(d, n)
    for ch in caps:
        if ch["s"] <= T < ch["e"]:
            draw_caption(ImageDraw.Draw(im), ch, T); break
    return im.tobytes()

def yt_card(bg):
    """FULL STORY · THE HAALAND PARADOX · ON OUR YOUTUBE"""
    im = bg.filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.35))
    d = ImageDraw.Draw(im, "RGBA")
    def ctext(y, s, f, col):
        tw = d.textlength(s, font=f); d.text((502 - tw / 2, y), s, font=f, fill=col, stroke_width=3, stroke_fill=OUTL)
    ctext(470, "FULL STORY", FSM, YEL)
    d.rounded_rectangle([74, 560, 930, 1090], radius=30, fill=(14, 14, 20, 240))
    ctext(640, "THE HAALAND", FBIG, WHITE)
    ctext(830, "PARADOX", FBIG, SKY)
    tag = "ON OUR YOUTUBE"; tw = d.textlength(tag, font=FSM)
    d.rounded_rectangle([502 - tw / 2 - 26, 1050, 502 + tw / 2 + 26, 1120], radius=14, fill=(218, 20, 30, 255))
    d.text((502 - tw / 2, 1060), tag, font=FSM, fill=WHITE)
    return im

def cover(cut, fdir):
    T = float(os.environ.get("COVER_T", "0"))
    tl, meta = load(cut)
    if not T: T = meta["hits"][0] + 0.07
    im = Image.open(frame_src(fdir, int(round(T * FPS)))).convert("RGB").resize((W, H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    d = ImageDraw.Draw(im, "RGBA")
    F1 = ImageFont.truetype(A + "Anton.ttf", 112); F2 = ImageFont.truetype(A + "Anton.ttf", 150)
    rows = [("COULD", F1, WHITE), ("PRIME HAALAND", F2, YEL), ("STOP THE", F1, WHITE), ("ASTEROID?", F2, YEL)]
    y = 330
    for s, f, col in rows:
        tw = d.textlength(s, font=f)
        while tw > 860: f = ImageFont.truetype(A + "Anton.ttf", f.size - 6); tw = d.textlength(s, font=f)
        d.text((502 - tw / 2, y), s, font=f, fill=col, stroke_width=9, stroke_fill=OUTL)
        y += f.size + 18
    im.save(f"{WORKROOT}/cover.jpg", quality=92)
    print("cover", T, "->", f"{WORKROOT}/cover.jpg")

def main(cut, fdir):
    tl, meta = load(cut)
    caps = chunks(tl)
    CTX["a"] = (tl, meta, caps, fdir)
    n0 = meta["nframes"]
    t_end0 = tl_by(tl, "follow")["s"] - 0.15
    t_total = tl_by(tl, "follow")["e"] + 1.1
    n1 = int(round(t_total * FPS))
    mp4 = f"{WORKROOT}/{NAME}.mp4"
    pr = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{OUTDIR}/vo/vo.mp3", "-af", "highpass=f=70,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                         "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(pr[pr.rindex("{"):pr.rindex("}") + 1])
    # v22's chain: one gain to -16 LUFS, a gentle -1.5 dBTP limiter (no pumping), Shorts/TikTok lift quiet uploads.
    LN = f"highpass=f=70,volume={-16.0 - float(m['input_i']):.2f}dB,alimiter=limit=0.84:attack=5:release=100:level=false"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", f"{OUTDIR}/vo/vo.mp3", "-filter_complex", f"[1:a]{LN},apad[a]", "-map", "0:v", "-map", "[a]",
                           "-c:v", "libx264", "-crf", "24", "-preset", "medium", "-maxrate", "2200k", "-bufsize", "4400k", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    last = None
    with Pool(int(os.environ.get("PROCS", "3"))) as p:
        for i, b in enumerate(p.imap(comp3d, range(n0), chunksize=8)):
            ff.stdin.write(b)
            if i == n0 - 1: last = b
    bg = Image.frombytes("RGB", (W, H), last)
    # strip the bug + caption off the background of the card: use the raw last 3D frame instead
    bg = Image.open(frame_src(fdir, n0 - 1)).convert("RGB").resize((W, H), Image.LANCZOS)
    card = yt_card(bg); ec = Image.open(A + "endcard.png").convert("RGB").resize((W, H))
    caps2 = [c for c in caps if c["s"] >= n0 / FPS - 0.3 and c["s"] < t_end0]
    for f in range(n0, n1):
        T = f / FPS
        if T < t_end0:
            im = card.copy(); d = ImageDraw.Draw(im)
            for ch in caps2:
                if ch["s"] <= T < ch["e"]: draw_caption(d, ch, T)
        else: im = ec
        ff.stdin.write(im.tobytes())
    ff.stdin.close(); ff.wait()
    # contact sheet (every 1 s)
    sh = f"{WORKROOT}/sheet"; os.makedirs(sh, exist_ok=True)
    for x in glob.glob(sh + "/*.jpg"): os.remove(x)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=1,scale=216:384", f"{sh}/s%03d.jpg"], check=True)
    fs = sorted(glob.glob(sh + "/*.jpg")); cols = 10; rows = (len(fs) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 216, rows * 404), (12, 12, 12)); dd = ImageDraw.Draw(cs)
    for i, fp in enumerate(fs):
        x, y = (i % cols) * 216, (i // cols) * 404
        cs.paste(Image.open(fp), (x, y + 20)); dd.text((x + 4, y + 2), f"{i // 60}:{i % 60:02d}", fill=(255, 220, 0))
    cs.save(f"{WORKROOT}/contact-sheet.jpg", quality=85)
    for x in glob.glob(sh + "/*.jpg"): os.remove(x)
    print("FINAL", mp4, round(n1 / FPS, 2), "s")

if __name__ == "__main__":
    if sys.argv[1] == "cover": cover(sys.argv[2], sys.argv[3])
    else: main(sys.argv[1], sys.argv[2])
