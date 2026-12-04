# v22: captions, the CONES v MAN UTD score bug, the "tomorrow" card and the Discord end card, over the Blender frames.
#   python3 compose.py part1 main <frames_dir>   -> .recordings/v22/main_part1.mp4 (the 3D part, captions burned in)
#   python3 compose.py final main                -> ../knowitball-v22-poch-training-cones.mp4 (+ cover.jpg, contact-sheet.jpg)
import sys, os, json, math, subprocess, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); A = D + "/assets/"
ROOT = os.path.abspath(D + "/../../../../..")
WORKROOT = ROOT + "/.recordings/v22"
OUTDIR = os.path.abspath(D + "/..")
NAME = "knowitball-v22-poch-training-cones"
W, H, FPS = 1080, 1920, 30
YEL = (255, 226, 0); WHITE = (255, 255, 255); OUTL = (24, 18, 10)
FCAP = ImageFont.truetype(A + "LuckiestGuy.ttf", 64)
FBUG = ImageFont.truetype(A + "LuckiestGuy.ttf", 34)
FBIG = ImageFont.truetype(A + "Anton.ttf", 120)
FMID = ImageFont.truetype(A + "Anton.ttf", 64)
FSM = ImageFont.truetype(A + "LuckiestGuy.ttf", 46)

def load(cut):
    tl = json.load(open(f"{OUTDIR}/vo/timing.json"))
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
    gf = (meta.get("goal_frame") or int(tl_by(tl, "score")["s"] * FPS)) / FPS
    score = "1 – 0" if T >= gf + 0.05 else "0 – 0"
    sec = 600 + int(T * 7)                       # training clock, 10:00 and running
    return f"CONES {score} MAN UTD", f"{sec // 60:02d}:{sec % 60:02d}"

def tl_by(tl, i): return next(l for l in tl if l["id"] == i)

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
    for ch in caps:
        if ch["s"] <= T < ch["e"]:
            draw_caption(ImageDraw.Draw(im), ch, T)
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
    """TOMORROW · MAN UNITED v COVENTRY · SAT 3 PM"""
    im = bg.filter(ImageFilter.GaussianBlur(18)).point(lambda v: int(v * 0.35))
    d = ImageDraw.Draw(im, "RGBA")
    def ctext(y, s, f, col):
        tw = d.textlength(s, font=f); d.text((502 - tw / 2, y), s, font=f, fill=col, stroke_width=3, stroke_fill=OUTL)
    ctext(470, "TOMORROW", FSM, YEL)
    d.rounded_rectangle([74, 560, 930, 1090], radius=30, fill=(14, 14, 20, 240))
    ctext(625, "MAN UNITED", FBIG, WHITE)
    ctext(790, "v", FMID, (170, 170, 180))
    ctext(880, "COVENTRY", FBIG, WHITE)
    tag = "SAT 3 PM"; tw = d.textlength(tag, font=FSM)
    d.rounded_rectangle([502 - tw / 2 - 26, 1050, 502 + tw / 2 + 26, 1120], radius=14, fill=(218, 20, 30, 255))
    d.text((502 - tw / 2, 1060), tag, font=FSM, fill=WHITE)
    return im

def final(cut, score=None):
    tl, meta = load(cut)
    out = OUTDIR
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
    mp4 = f"{out}/{NAME}.mp4"
    # two-pass loudness: measure the voice, then normalise to -14 LUFS in one linear gain
    pr = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{OUTDIR}/vo/vo.mp3", "-af", "highpass=f=70,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                         "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(pr[pr.rindex("{"):pr.rindex("}") + 1])
    # one gain to -16 LUFS, then a peak limiter at -1.5 dBTP that only touches the odd peak.
    # (Was +5 dB to -14 LUFS with a 60 ms limiter: it cut >1 dB on half the speech and pumped -
    #  Harry, 4 Dec 2026: "this voice is cutting in and out". Shorts/TikTok raise quiet uploads anyway.)
    LN = f"highpass=f=70,volume={-16.0 - float(m['input_i']):.2f}dB,alimiter=limit=0.84:attack=5:release=100:level=false"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{wk}/pic.mp4", "-i", f"{OUTDIR}/vo/vo.mp3",
                    "-filter_complex", f"[1:a]{LN},apad[a]", "-map", "0:v", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "24", "-preset", "medium", "-maxrate", "2200k", "-bufsize", "4400k", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", mp4], check=True)
    # cover + contact sheet (every 1 s)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", os.environ.get("COVER_T", "1.0"), "-i", mp4, "-frames:v", "1", f"{out}/cover.jpg"], check=True)
    sh = f"{wk}/sheet"; os.makedirs(sh, exist_ok=True)
    for f in glob.glob(sh + "/*.jpg"): os.remove(f)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=1,scale=216:384", f"{sh}/s%03d.jpg"], check=True)
    fs = sorted(glob.glob(sh + "/*.jpg")); cols = 10; rows = (len(fs) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 216, rows * 404), (12, 12, 12)); dd = ImageDraw.Draw(cs)
    for i, fp in enumerate(fs):
        x, y = (i % cols) * 216, (i // cols) * 404
        cs.paste(Image.open(fp), (x, y + 20)); dd.text((x + 4, y + 2), f"{i // 60}:{i % 60:02d}", fill=(255, 220, 0))
    cs.save(f"{out}/contact-sheet.jpg", quality=85)
    print("FINAL", mp4, round(n1 / FPS, 2), "s")

if __name__ == "__main__":
    if sys.argv[1] == "part1": part1(sys.argv[2], sys.argv[3])
    else: final(sys.argv[2])
