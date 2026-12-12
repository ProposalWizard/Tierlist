"""thumbs_r3: thumbnail lab round R3 for "Alonso Just Exposed Maresca's Weak Spot" (Man City 3-3 Chelsea, 12 Dec 2026).

The argument: in all 3 Chelsea goals the scorer was the man City were not watching. So every option is a REAL broadcast
still (telestrate.py draws on it: the free man ringed red, the City men looking at the ball shaded yellow) + Maresca left,
Alonso right (cut-outs from thumbs/faces) + 2-3 huge words.

  python3 thumbs_r3.py            render every variant + a comparison sheet (full + 320 px)
  python3 thumbs_r3.py r3_01 ...  render some

Images go to .recordings/v54-live/thumbs-r2/ (never committed). Sources: v54-goal1 (Colwill 20'), v54-clip7 (Rogers 74'),
v54-clip8 (Palmer 78'). Coordinates are in each video's own pixels, read off the frame by eye.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import telestrate as T

REPO = T.REPO; REC = REPO + "/.recordings"
OUT = REC + "/v54-live/thumbs-r2"; FACES = REC + "/v54-live/thumbs/faces"; CACHE = OUT + "/_stills"
W, H = 1280, 720
FONT = REC + "/fonts/Poppins-ExtraBold.ttf"
RED, YEL, WHITE, DARK = (233, 40, 60), (255, 214, 60), (255, 255, 255), (12, 12, 18)
def font(px): return ImageFont.truetype(FONT, int(px))

# ---------- the stills (source px) ----------
STILLS = {
    "colwill": {"video": "v54-goal1/video.mp4", "t": 8.5, "focus": (768, 290),
                "blur": [], "note": "Colwill 20': the shooter free at the six-yard edge, 4 City men on the goal line",
                "spec": [{"zone": [[572, 258], [716, 252], [726, 352], [576, 356]], "color": "yellow"},
                         {"ring": [768, 313, 32], "color": "red"},
                         {"label": [772, 238], "text": "COLWILL", "color": "red", "size": 38}]},
    "palmer":  {"video": "v54-clip8/video.mp4", "t": 22.8, "focus": (560, 200),
                "blur": [[262, 262, 378, 292], [495, 8, 605, 62]], "note": "Palmer 78': three City shirts on the ball and the pile, Palmer (10) stands off it",
                "spec": [{"zone": [[40, 70], [470, 40], [500, 330], [70, 335]], "color": "yellow"},
                         {"ring": [548, 336, 46], "color": "red"},
                         {"label": [585, 118], "text": "PALMER", "color": "red", "size": 40}]},
    "rogers":  {"video": "v54-clip7/video.mp4", "t": 6.6, "focus": (345, 145),
                "blur": [], "note": "Rogers 74': the corner, a Chelsea man first to the near post (my reading at 360p)",
                "spec": [{"zone": [[272, 128], [330, 120], [365, 175], [280, 182]], "color": "yellow"},
                         {"ring": [347, 168, 14], "color": "red"},
                         {"label": [343, 124], "text": "ROGERS", "color": "red", "size": 30}]},
}

STILLS["colwill_nl"] = dict(STILLS["colwill"], spec=[o for o in STILLS["colwill"]["spec"] if "label" not in o],
                            note="Colwill still without the name tag (big words sit where the tag would be)")

def still(name):
    """Telestrated 1920x1080 still (cached) + its scale from source px."""
    s = STILLS[name]; os.makedirs(CACHE, exist_ok=True); raw = f"{CACHE}/{name}_raw.png"; out = f"{CACHE}/{name}.png"
    if not os.path.exists(raw):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["t"]), "-i", f"{REC}/{s['video']}", "-frames:v", "1", raw], check=True)
    src = Image.open(raw).convert("RGB")
    for b in s["blur"]:                                     # third-party watermark over the action: blur it out
        src.paste(src.crop(b).filter(ImageFilter.GaussianBlur(9)), b[:2])
    im = T.telestrate(src, s["spec"], credit=False); im.save(out)
    return im, 1920 / src.width

_st = {}
def crop(name, w, h, view, fx=0.5, fy=0.5):
    """Crop the still to w x h: `view` source px wide, the focus at (fx, fy) of the box."""
    if name not in _st: _st[name] = still(name)
    im, k = _st[name]; cw = view * k; ch = cw * h / w
    cw, ch = min(cw, 1920), min(ch, 1080)
    if cw * h / w > ch: cw = ch * w / h
    else: ch = cw * h / w
    X, Y = STILLS[name]["focus"][0] * k - fx * cw, STILLS[name]["focus"][1] * k - fy * ch
    X, Y = max(0, min(1920 - cw, X)), max(0, min(1080 - ch, Y))
    return im.crop((int(X), int(Y), int(X + cw), int(Y + ch))).resize((w, h), Image.LANCZOS)

# ---------- faces ----------
def face(fid, h):
    f = Image.open(f"{FACES}/{fid}.png").convert("RGBA"); k = h / f.height
    f = f.resize((int(f.width * k), h), Image.LANCZOS)
    px = max(4, h // 90); pad = px * 3
    L = Image.new("RGBA", (f.width + 2 * pad, f.height + pad), (0, 0, 0, 0))
    a = Image.new("L", L.size, 0); a.paste(f.getchannel("A"), (pad, pad))
    sh = Image.new("RGBA", L.size, (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(px * 3)).point(lambda v: int(v * 0.85)))
    ring = Image.new("RGBA", L.size, WHITE + (0,)); ring.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)))
    L.alpha_composite(sh); L.alpha_composite(ring); L.alpha_composite(f, (pad, pad)); return L

def put_faces(c, h, left="maresca_serious", right="alonso_smug", inset=0):
    if left:
        f = face(left, h); c.alpha_composite(f, (-inset - 10, H - f.height + 6))
    if right:
        f = face(right, h); c.alpha_composite(f, (W - f.width + inset + 10, H - f.height + 6))

# ---------- words ----------
def words(c, lines, cx, top, maxw, size, cols=None, anchor="m"):
    """Huge caps lines, white (or given colour) with a thick dark stroke; shrink to fit maxw. Returns the bottom y."""
    d = ImageDraw.Draw(c); y = top
    for i, ln in enumerate(lines):
        sz = size
        while sz > 30 and d.textlength(ln, font=font(sz)) > maxw: sz -= 4
        f = font(sz); col = (cols or [WHITE] * len(lines))[i]; st = max(6, sz // 11)
        x = cx if anchor == "m" else cx
        d.text((x, y), ln, font=f, fill=col, anchor="mt" if anchor == "m" else "lt", stroke_width=st, stroke_fill=DARK)
        y += int(sz * 0.98)
    return y

def credit(c):
    d = ImageDraw.Draw(c); f = font(15); t = T.CREDIT; w = d.textlength(t, font=f); x, y = 14, H - 30
    d.rounded_rectangle([x - 6, y - 4, x + w + 6, y + 20], radius=6, fill=(0, 0, 0, 175)); d.text((x, y), t, font=f, fill=(255, 255, 255, 235))

def shade(c, side, w0, a=150):
    """Dark gradient from one side (behind a face) so the face pops off the pitch."""
    g = Image.new("L", (W, 1), 0)
    for x in range(W):
        u = (w0 - x) / w0 if side == "l" else (x - (W - w0)) / w0
        g.putpixel((x, 0), int(a * max(0.0, min(1.0, u))))
    g = g.resize((W, H)); L = Image.new("RGBA", (W, H), DARK + (0,)); L.putalpha(g); c.alpha_composite(L)

def top_band(c, h, a=170):
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    for y in range(h): d.line([(0, y), (W, y)], fill=DARK + (int(a * (1 - y / h) ** 0.8),))
    c.alpha_composite(L)

# ---------- layouts ----------
def L_split(v):
    """Faces big at both sides, the still full bleed behind with the free man in the middle, words on top."""
    c = crop(v["still"], W, H, v.get("view", 420), v.get("fx", 0.5), v.get("fy", 0.62)).convert("RGBA")
    top_band(c, 300); shade(c, "l", 380); shade(c, "r", 380)
    put_faces(c, v.get("face_h", 560), inset=v.get("inset", 40))
    words(c, v["lines"], W / 2, 18, 860, v.get("size", 128), v.get("cols"))
    credit(c); return c

def L_hero(v):
    """The still is the picture; faces small in the bottom corners; words across the top."""
    c = crop(v["still"], W, H, v.get("view", 360), v.get("fx", 0.55), v.get("fy", 0.6)).convert("RGBA")
    top_band(c, 260)
    put_faces(c, v.get("face_h", 330), inset=0)
    words(c, v["lines"], W / 2, 14, 1180, v.get("size", 140), v.get("cols"))
    credit(c); return c

def L_words(v):
    """Words own the left half on dark; the still on the right; faces small, Maresca bottom-left, Alonso bottom-right."""
    c = Image.new("RGBA", (W, H), (16, 18, 24, 255))
    pic = crop(v["still"], 700, H, v.get("view", 260), 0.5, v.get("fy", 0.55)).convert("RGBA")
    m = Image.new("L", (700, H), 255); dm = ImageDraw.Draw(m)
    for x in range(90): dm.line([(x, 0), (x, H)], fill=int(255 * x / 90))
    c.paste(pic, (W - 700, 0), m)
    put_faces(c, v.get("face_h", 300), inset=0)
    words(c, v["lines"], 300, 40, 560, v.get("size", 150), v.get("cols"))
    credit(c); return c

def L_tri(v):
    """All three goals as three panels (the argument in one look), words below, faces at the bottom corners."""
    c = Image.new("RGBA", (W, H), (16, 18, 24, 255)); ph = v.get("panel_h", 420); pw = W // 3
    for i, n in enumerate(["colwill", "rogers", "palmer"]):
        view = {"colwill": 300, "rogers": 150, "palmer": 420}[n]
        p = crop(n, pw - 6, ph, view, 0.5, 0.55).convert("RGBA"); c.alpha_composite(p, (i * pw + 3, 0))
        d = ImageDraw.Draw(c); t = ["20'", "74'", "78'"][i]; f = font(34)
        d.rounded_rectangle([i * pw + 12, ph - 52, i * pw + 12 + d.textlength(t, font=f) + 20, ph - 10], radius=8, fill=DARK + (220,))
        d.text((i * pw + 22, ph - 50), t, font=f, fill=YEL)
    put_faces(c, v.get("face_h", 300), inset=10)
    words(c, v["lines"], W / 2, ph + 10, 640, v.get("size", 128), v.get("cols"))
    credit(c); return c

LAYOUTS = {"split": L_split, "hero": L_hero, "words": L_words, "tri": L_tri}

V = [   # R3: one still per idea; Palmer's own frame is a 360p close-up too soft to carry a thumbnail alone (seen), so he is a panel only
 {"id": "r3_01", "still": "colwill_nl", "layout": "split", "lines": ["NOBODY", "WATCHING"], "cols": [WHITE, YEL], "view": 470, "fx": 0.54, "fy": 0.56, "face_h": 500, "inset": 70,
  "tests": "Colwill free + NOBODY WATCHING, both faces big"},
 {"id": "r3_02", "still": "colwill_nl", "layout": "split", "lines": ["3 SHOTS.", "3 GOALS."], "cols": [WHITE, YEL], "view": 470, "fx": 0.54, "fy": 0.56, "face_h": 500, "inset": 70,
  "tests": "Same picture, the number line (number style best: research finding 6)"},
 {"id": "r3_03", "still": "colwill_nl", "layout": "split", "lines": ["WEAK", "SPOT"], "cols": [WHITE, RED], "view": 470, "fx": 0.54, "fy": 0.56, "face_h": 500, "inset": 70,
  "tests": "Same picture, WEAK SPOT (flaw words x2.64, research section 6)"},
 {"id": "r3_04", "still": "colwill", "layout": "hero", "lines": ["WEAK SPOT"], "cols": [YEL], "view": 400, "fx": 0.55, "fy": 0.72,
  "tests": "The still is the picture, faces small: WEAK SPOT"},
 {"id": "r3_05", "still": "colwill", "layout": "hero", "lines": ["3 SHOTS. 3 GOALS."], "cols": [WHITE], "view": 400, "fx": 0.55, "fy": 0.72,
  "tests": "The still is the picture, faces small: the number line"},
 {"id": "r3_06", "still": "colwill", "layout": "hero", "lines": ["NOBODY WATCHING"], "cols": [YEL], "view": 400, "fx": 0.55, "fy": 0.72,
  "tests": "The still is the picture, faces small: NOBODY WATCHING"},
 {"id": "r3_07", "still": "colwill", "layout": "words", "lines": ["3 SHOTS.", "3 GOALS.", "0 SAVES."], "cols": [WHITE, YEL, RED], "view": 240,
  "tests": "Words own half: the full stat line"},
 {"id": "r3_08", "still": "colwill", "layout": "words", "lines": ["NOBODY", "WATCHING"], "cols": [WHITE, YEL], "view": 240, "size": 140,
  "tests": "Words own half: NOBODY WATCHING"},
 {"id": "r3_09", "still": "tri", "layout": "tri", "lines": ["3 SHOTS. 3 GOALS."], "cols": [YEL],
  "tests": "All three free men side by side + the number line (the whole argument in one look)"},
 {"id": "r3_10", "still": "tri", "layout": "tri", "lines": ["NOBODY WATCHING"], "cols": [WHITE],
  "tests": "All three free men + NOBODY WATCHING"},
]

def sheet(ids):
    full = [Image.open(f"{OUT}/{i}.jpg") for i in ids]; n = len(full); cols = 2; rows = (n + 1) // 2
    S = Image.new("RGB", (cols * 660 + 20 + 2 * 340, rows * 380 + 20), (24, 24, 28)); d = ImageDraw.Draw(S); f = font(20)
    for k, im in enumerate(full):
        r, q = divmod(k, cols); x, y = 10 + q * 660, 10 + r * 380
        S.paste(im.resize((640, 360), Image.LANCZOS), (x, y)); d.text((x + 6, y + 4), ids[k], font=f, fill=YEL, stroke_width=3, stroke_fill=DARK)
        sm = im.resize((320, 180), Image.LANCZOS); S.paste(sm, (10 + cols * 660 + q * 340, y + 90))
    S.save(f"{OUT}/sheet_r3.jpg", quality=86); print(f"{OUT}/sheet_r3.jpg")

if __name__ == "__main__":
    want = sys.argv[1:]; os.makedirs(OUT + "/small", exist_ok=True); done = []
    for v in V:
        if want and v["id"] not in want: continue
        c = LAYOUTS[v["layout"]](v).convert("RGB"); c.save(f"{OUT}/{v['id']}.jpg", quality=92)
        c.resize((320, 180), Image.LANCZOS).save(f"{OUT}/small/{v['id']}_320.jpg", quality=90); done.append(v["id"]); print(v["id"], v["tests"])
    json.dump([{k: v[k] for k in ("id", "still", "layout", "lines", "tests")} for v in V], open(f"{OUT}/variants.json", "w"), indent=1)
    sheet([v["id"] for v in V if os.path.exists(f"{OUT}/{v['id']}.jpg")])
