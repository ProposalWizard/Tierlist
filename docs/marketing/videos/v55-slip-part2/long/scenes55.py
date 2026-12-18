"""v55 long: every scene. A scene is fn(u, c): u = seconds since the scene started, c.w("word") = when that word is said
(seconds since the scene started), c.D = the scene's length. Scenes start on a line (build_list), so a new voice re-times
them all. Facts on screen come only from ../script.md. Look: v32's Tifo print kit (kit32.py), our 3D men (ILLUSTRATION).
No sound cues are made here: the only sounds in this video are the voice and one music bed (Harry's hard rule)."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = HERE + "/../../v32-raphinha-explainer/long"
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import kit32 as KT
from kit32 import *
import men3d as M
from men3d import draw_men7, striker, ball_at, keeper_at, run_pose, mix7, skeleton7, TC, KITS
from fig3d_snap import ease
from core_long import cam16, scene3d
import poses55 as P

REPO = KT.REPO
B = None
def bind(b):
    global B; B = b
_FAST = []
def fast(T): return any(a <= T <= b for a, b in _FAST)

class Ctx:
    def __init__(s, sc, T, end): s.sc = sc; s.T = T; s.t0 = sc["start"]; s.D = end - sc["start"]; s.key = sc["key"]
    def w(s, word, nth=0, key=None, end=False): return B.wt(key or s.key, word, nth, end) - s.t0
    def ls(s, key=None): return B.S(key or s.key) - s.t0
    def le(s, key=None): return B.E(key or s.key) - s.t0

# ================================================================== kits (plain mannequin heads: never a real face)
def _plain(k): k = dict(k); k.pop("look", None); return k
KIT = {
    "cunha": _plain(KITS["cunha"]),
    "bell": dict(shirt=(244, 244, 246), shorts=(26, 36, 86), socks=(244, 244, 246), skin=(132, 92, 66), hair=(26, 20, 16), boots=(240, 240, 240)),
    "bellrm": dict(shirt=(244, 244, 246), shorts=(244, 244, 246), socks=(244, 244, 246), skin=(132, 92, 66), hair=(26, 20, 16), boots=(30, 30, 34)),
    "terry": dict(shirt=(18, 64, 160), shorts=(18, 64, 160), socks=(244, 244, 246), skin=(226, 186, 156), hair=(70, 50, 30), boots=(20, 20, 20)),
    "drib": dict(shirt=(240, 160, 40), shorts=(20, 22, 28), socks=(240, 160, 40), skin=(170, 120, 90), hair=(30, 22, 16), boots=(250, 250, 250)),
    "grey": dict(shirt=(150, 158, 170), shorts=(110, 118, 130), socks=(150, 158, 170), skin=(170, 176, 186), hair=(110, 118, 130), boots=(90, 96, 106)),
    "keeper": _plain(KITS["keeper"]), "opp": dict(shirt=(40, 90, 200), shorts=(250, 250, 250), socks=(40, 90, 200), skin=(214, 172, 140), hair=(80, 56, 30), boots=(20, 20, 20)),
    # v5 opening (18 Dec 2026). Kits: nation_kits_2026-10.json (France, USA, Bosnia home); Welbeck: Brighton blue (stripes not drawn).
    # Skin: Mbappe measured (v56 build.py SKIN); Pulisic, Dzeko, Welbeck: no photo on disk, our reading.
    "mbfra": dict(shirt=(23, 54, 127), shorts=(250, 250, 250), socks=(220, 30, 40), skin=(158, 106, 78), hair=(24, 18, 14), boots=(236, 186, 60)),
    "pulusa": dict(shirt=(246, 246, 248), shorts=(33, 45, 69), socks=(246, 246, 248), skin=(222, 180, 150), hair=(70, 50, 30), boots=(30, 30, 34)),
    "dzbih": dict(shirt=(0, 25, 112), shorts=(0, 25, 112), socks=(0, 25, 112), skin=(214, 172, 140), hair=(60, 44, 30), boots=(240, 240, 240)),
    "welbha": dict(shirt=(0, 87, 184), shorts=(250, 250, 250), socks=(0, 87, 184), skin=(120, 82, 58), hair=(20, 16, 12), boots=(240, 240, 240)),
}
M.SHIRT_TXT.update({"mbfra": ((255, 255, 255), "10"), "pulusa": ((33, 45, 69), "10"), "dzbih": ((212, 167, 44), "11"), "bellrm": ((196, 160, 60), "5"), "cunha": ((255, 255, 255), "10"), "bell": ((26, 36, 86), "10"), "terry": ((255, 255, 255), "26"), "drib": ((20, 22, 28), "7")})

# ================================================================== shared pieces
def comp(im, L, x, y):
    x, y = int(x), int(y); cx0, cy0 = max(0, -x), max(0, -y)
    if cx0 >= L.width or cy0 >= L.height or x >= im.width or y >= im.height: return
    im.alpha_composite(L.crop((cx0, cy0, L.width, L.height)) if cx0 or cy0 else L, (x + cx0, y + cy0))
def ground(u=0.0, seed=0):
    return zoom(KT.tifo_ground(), 1.04 + 0.015 * math.sin(u * 0.3 + seed), 960 + 30 * math.sin(u * 0.2 + seed), 540)
def illus16(im): illus(im, y=150)
def srcline(im, t):
    d = ImageDraw.Draw(im); f = PX(20); tw = d.textlength(t, font=f); x = SAFE[2] - tw; y = 852
    d.text((x, y), t, font=f, fill=(236, 238, 242), stroke_width=3, stroke_fill=DARK); reg("fx:source", (x, y, x + tw, y + 28))
def ink():
    return KT.NAVY if KT.is_light(KT.chap_col()) else KT.CREAM

# ---- real cut-outs (press / Wikimedia photos, in .recordings only, greyscale print look, never altered)
CUTS = {"bell": (REPO + "/.recordings/statics/photos/cut_bellingham.png", "Press photo"),
        "cunha": (REPO + "/.recordings/v31/photos/cut_cunha_strike.png", "Photo: Wikimedia Commons"),
        "cunha_floor": (REPO + "/.recordings/v31/photos/cut_cunha_floor.png", "Press photo")}
_C = {}
def rcut(name, h):
    key = (name, int(h))
    if key not in _C:
        L = Image.open(CUTS[name][0]).convert("RGBA")
        if max(L.size) > 2000: L.thumbnail((2000, 2000), Image.LANCZOS)
        L = clean(trim(L)); L = sized(L, int(h)); L = KT.mono_cut(L)
        a = np.array(L.getchannel("A")).astype(np.float32); n = int(L.height * 0.16); a[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.4
        L.putalpha(Image.fromarray(a.astype(np.uint8))); _C[key] = pad(L, 12)
    return _C[key]
def put_cut(im, name, h, cx, top, u=0.0, k=1.0):
    """A real cut-out that slides up into place (k 0..1) and floats a little; flat Tifo shadow; credit bottom right."""
    if k <= 0: return
    C = rcut(name, h); bob = 6 * math.sin(6.283 * u / 2.7 + len(name))
    x = cx - C.width / 2; y = top + (1 - eout(k)) * 140 + bob
    KT.flat_shadow(im, C, x, y); comp(im, C if k >= 1 else fade(C, min(1, k * 2)), x, y)
    reg("head:" + name, (x + C.width * 0.25, y + 10, x + C.width * 0.75, y + C.height * 0.28))
    d = ImageDraw.Draw(im); f = PX(19); t = CUTS[name][1]; tw = d.textlength(t, font=f)
    d.text((SAFE[2] - tw, 1040 - 26), t, font=f, fill=(226, 230, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (SAFE[2] - tw, 1014, SAFE[2], 1040))

# ---- a comment card (from part 1's comments: the words only, no username, no avatar photo)
def wrap(t, f, w):
    m = ImageDraw.Draw(Image.new("L", (1, 1))); out, ln = [], ""
    for wd in t.split():
        tr = (ln + " " + wd).strip()
        if m.textlength(tr, font=f) <= w: ln = tr
        else: out.append(ln); ln = wd
    out.append(ln); return out
_CC = {}
def comment_card(text, likes=None, who="A VIEWER, IN THE COMMENTS", w=1100, size=44, reply_to=None):
    key = (text, likes, who, w, size, reply_to)
    if key in _CC: return _CC[key]
    f = PB(size); fs = PX(24); lines = wrap(text, f, w - 140); lh = int(size * 1.32)
    top = 96 + (70 if reply_to else 0); hh = top + lh * len(lines) + (90 if likes is not None else 40)
    L = Image.new("RGBA", (w + 16, hh + 16), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([16, 16, w + 15, hh + 15], fill=(14, 17, 22)); d.rectangle([0, 0, w - 1, hh - 1], fill=KT.CREAM)
    d.rectangle([0, 0, 18, hh - 1], fill=GREEN)
    d.ellipse([52, 26, 104, 78], fill=(150, 158, 170)); d.ellipse([68, 34, 88, 54], fill=(230, 232, 236)); d.chord([58, 52, 98, 92], 180, 360, fill=(230, 232, 236))
    d.text((126, 36), who, font=fs, fill=(90, 96, 108))
    if reply_to:
        d.rectangle([52, 96, w - 40, 150], fill=(226, 220, 204)); d.text((70, 106), "REPLYING TO: " + reply_to, font=PX(22), fill=(90, 96, 108))
    for i, ln in enumerate(lines): d.text((52, top + i * lh), ln, font=f, fill=INK)
    if likes is not None:
        y = top + lh * len(lines) + 24; x = 52
        d.polygon([(x, y + 34), (x, y + 14), (x + 10, y + 14), (x + 22, y - 2), (x + 28, y), (x + 24, y + 12), (x + 40, y + 12), (x + 40, y + 34)], fill=(60, 66, 78))
        d.text((x + 56, y), f"{likes} LIKES", font=PX(26), fill=(60, 66, 78))
    _CC[key] = L; return L
def drop_card(im, L, u, cx, cy, name):
    if u <= 0: return
    k = eout(min(1, u / 0.28)); y = cy + (1 - k) * 60
    comp(im, L if k >= 1 else fade(L, min(1, u / 0.12)), cx - L.width / 2, y - L.height / 2)
    reg("label:card:" + name, (cx - L.width / 2, y - L.height / 2, cx + L.width / 2, y + L.height / 2))

# ---- 17 Dec: the comments are the spine. Cards keep every word, spelling and emoji exactly; no username, no avatar photo.
from comments55 import C as CM, VIEWER, YT_COUNT, VIEWS, SUBS
EMOJI_TTF = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
def _is_emo(ch): o = ord(ch); return 0x1F300 <= o <= 0x1FAFF or 0x2600 <= o <= 0x27BF
_EG = {}
def _emo(ch, size):
    k = (ch, size)
    if k not in _EG:
        G = Image.new("RGBA", (160, 160), (0, 0, 0, 0)); ImageDraw.Draw(G).text((10, 10), ch, font=ImageFont.truetype(EMOJI_TTF, 109), embedded_color=True)
        G = G.crop(G.getbbox() or (0, 0, 1, 1)); s = int(size * 1.0); _EG[k] = G.resize((max(1, int(s * G.width / G.height)), s), Image.LANCZOS)
    return _EG[k]
def _tokens(word):
    """A word split into runs: ("t", text) | ("e", emoji) | ("m", hidden @name)."""
    if word == "@@": return [("m", "")]
    out, cur = [], ""
    for ch in word.replace("\ufe0f", ""):
        if _is_emo(ch):
            if cur: out.append(("t", cur)); cur = ""
            out.append(("e", ch))
        else: cur += ch
    if cur: out.append(("t", cur))
    return out
def _wlen(d, word, f):
    return sum(d.textlength(v, font=f) if k == "t" else f.size * 1.08 if k == "e" else f.size * 3.4 for k, v in _tokens(word))
def _draw_words(L, d, x, y, words, f, fill):
    sp = d.textlength(" ", font=f)
    for wd in words:
        for k, v in _tokens(wd):
            if k == "t": d.text((x, y), v, font=f, fill=fill); x += d.textlength(v, font=f)
            elif k == "e": g = _emo(v, int(f.size * 0.98)); L.alpha_composite(g, (int(x + 2), int(y + f.size * 0.2))); x += f.size * 1.08
            else: d.rounded_rectangle([x, y + f.size * 0.25, x + f.size * 3.2, y + f.size * 1.15], 8, fill=(176, 182, 194)); x += f.size * 3.4
        x += sp
def _wrap_rich(text, f, w):
    m = ImageDraw.Draw(Image.new("L", (1, 1))); out = []
    for para in text.split("\n"):
        if not para.strip(): out.append(None); continue
        ln = []
        for wd in para.split():
            if ln and sum(_wlen(m, x, f) for x in ln + [wd]) + m.textlength(" ", font=f) * len(ln) > w: out.append(ln); ln = []
            ln.append(wd)
        out.append(ln)
    while out and out[-1] is None: out.pop()
    return out
_CC2 = {}
def ccard(cid, w=1100, size=40, glow=False, who=None):
    """A comment from part 1 as a Tifo card: cream, green edge, grey blank avatar, the words exactly, likes if any."""
    key = (cid, w, size, glow, who)
    if key in _CC2: return _CC2[key]
    cm = CM[cid]; f = PB(size); lh = int(size * 1.3); lines = _wrap_rich(cm["text"], f, w - 84)
    hd = int(size * 1.15) + 26; body = sum(lh if l is not None else lh // 3 for l in lines)
    foot = int(size * 0.9) + 24 if cm["likes"] else 20; hh = hd + body + foot
    L = Image.new("RGBA", (w + 14, hh + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([14, 14, w + 13, hh + 13], fill=(14, 17, 22))
    d.rectangle([0, 0, w - 1, hh - 1], fill=(255, 236, 160) if glow else KT.CREAM, outline=(255, 190, 30) if glow else None, width=6 if glow else 0)
    d.rectangle([0, 0, 14, hh - 1], fill=(255, 190, 30) if cm["ours"] else GREEN)
    r = int(size * 0.52); cy = 14 + r
    d.ellipse([40, cy - r, 40 + 2 * r, cy + r], fill=(26, 30, 40) if cm["ours"] else (150, 158, 170))
    if not cm["ours"]: d.ellipse([40 + r * 0.6, cy - r * 0.7, 40 + r * 1.4, cy + r * 0.1], fill=(230, 232, 236)); d.chord([40 + r * 0.3, cy, 40 + r * 1.7, cy + r * 1.6], 180, 360, fill=(230, 232, 236))
    else: d.text((40 + r - d.textlength("K", font=PX(int(r * 1.2))) / 2, cy - r * 0.78), "K", font=PX(int(r * 1.2)), fill=GREEN)
    t = who or ("US, IN THE REPLIES" if cm["ours"] else "A REPLY" if cm["reply"] else "A VIEWER, IN THE COMMENTS")
    d.text((40 + 2 * r + 18, cy - int(size * 0.36)), t, font=PX(int(size * 0.62)), fill=(90, 96, 108))
    y = hd
    for ln in lines:
        if ln is None: y += lh // 3; continue
        _draw_words(L, d, 40, y, ln, f, INK); y += lh
    if cm["likes"]:
        s = size / 44; x = 40; y = hh - foot + 6
        d.polygon([(x, y + 34 * s), (x, y + 14 * s), (x + 10 * s, y + 14 * s), (x + 22 * s, y - 2 * s), (x + 28 * s, y), (x + 24 * s, y + 12 * s), (x + 40 * s, y + 12 * s), (x + 40 * s, y + 34 * s)], fill=(60, 66, 78))
        d.text((x + 56 * s, y - 2 * s), f"{cm['likes']} LIKE{'S' if cm['likes'] != 1 else ''}", font=PX(int(size * 0.62)), fill=(200, 40, 50) if glow else (60, 66, 78))
    _CC2[key] = L; return L
def put_ccard(im, L, u, x, y, name, rot=0.0):
    """Drop a card in with its top-left at (x, y): a short rise + fade, then still. Registered for the overlap check."""
    if u <= 0: return
    k = eout(min(1, u / 0.28)); y2 = y + (1 - k) * 50
    Lr = L.rotate(rot, expand=True, resample=Image.BICUBIC) if rot else L
    comp(im, Lr if k >= 1 else fade(Lr, min(1, u / 0.12)), x, y2); reg("label:card:" + name, (x, y2, x + Lr.width, y2 + Lr.height))
def grid(im, u, cids, box, cols, size, t_in, gap=22, glow=(), colmap=None):
    """Masonry: each card into the shortest column; card i drops at t_in[i]. Returns {cid: (x, y, w, h)}."""
    x0, y0, x1, y1 = box; cw = (x1 - x0 - gap * (cols - 1)) / cols; hs = [y0] * cols; pos = {}
    for i, cid in enumerate(cids):
        L = ccard(cid, int(cw) - 14, size, glow=cid in glow); j = colmap[i] if colmap else hs.index(min(hs)); x = x0 + j * (cw + gap); y = hs[j]
        pos[cid] = (x, y, L.width, L.height); hs[j] += L.height + gap
        put_ccard(im, L, u - t_in[i], x, y, cid)
    return pos
def feed(im, u, D, cids, box, size, w=None, t0=0.3, hold=0.9, indent=70, glow=()):
    """The comment section, scrolling up: cards stacked (replies indented), clipped to box with soft edges, never under the bar.
    It holds, then scrolls so the last card is fully in view by D - hold. Returns the scroll speed (px/s) for the check."""
    x0, y0, x1, y1 = box; bw = x1 - x0; w = w or bw; ys, Ls, y = [], [], 0
    for cid in cids:
        ind = indent if CM[cid]["reply"] else 0; L = ccard(cid, w - ind - 14, size, glow=cid in glow); Ls.append((L, ind)); ys.append(y); y += L.height + 22
    tot = y - 22; span = max(0, tot - (y1 - y0)); dur = max(0.5, D - t0 - hold - 0.4); k = sstep(t0 + 0.4, t0 + 0.4 + dur, u) if span else 0
    off = span * k; lay = Image.new("RGBA", (bw + 20, y1 - y0), (0, 0, 0, 0))
    for (L, ind), yy in zip(Ls, ys):
        top = yy - off
        if top > y1 - y0 or top + L.height < 0: continue
        uu = u - t0 - 0.1 * ys.index(yy) if not span else u - t0
        if uu <= 0: continue
        a = min(1, uu / 0.2); comp(lay, L if a >= 1 else fade(L, a), ind, top)
        vis = (x0 + ind, y0 + max(0, top), x0 + ind + L.width, y0 + min(y1 - y0, top + L.height)); reg("label:card:" + CM_name(L), vis)
    m = Image.new("L", lay.size, 255); dm = ImageDraw.Draw(m); fe = 40
    for i in range(fe):
        a = int(255 * i / fe)
        if span: dm.line([(0, i), (lay.width, i)], fill=a); dm.line([(0, y1 - y0 - 1 - i), (lay.width, y1 - y0 - 1 - i)], fill=a)
    al = np.array(lay.getchannel("A")).astype(np.float32) * np.array(m).astype(np.float32) / 255; lay.putalpha(Image.fromarray(al.astype(np.uint8)))
    comp(im, lay, x0, y0); return span / dur if span else 0.0
def CM_name(L): return "f%d" % (id(L) % 100000)
_WALL = {}
def wall_layer(cols=4, size=24, gap=16, width=1760):
    """Every shown comment (57) as small cards in columns: the "we read all of them" picture."""
    k = (cols, size, gap, width)
    if k in _WALL: return _WALL[k]
    cw = (width - gap * (cols - 1)) // cols; hs = [0] * cols; items = []
    for i, cid in enumerate(VIEWER):
        L = ccard(cid, cw - 14, size); j = hs.index(min(hs)); items.append((L, j * (cw + gap), hs[j])); hs[j] += L.height + gap
    Wl = Image.new("RGBA", (width + 14, max(hs) + 14), (0, 0, 0, 0))
    for L, x, y in items: Wl.alpha_composite(L, (int(x), int(y)))
    _WALL[k] = Wl; return Wl

def kicker(im, t, u, x=SAFE[0], y=176, col=None):
    """The chapter's small black label top-left (under the bar)."""
    if u <= 0: return
    L = KT.block(t, PX(30), (14, 17, 22), WHITE, edge=col or (255, 190, 30), padx=18, pady=8); comp(im, L, x, y); reg("label:kicker", (x, y, x + L.width, y + L.height))

# ---- 3D helpers
def mini(J, kit, h, cam_eye, look, name="m"):
    """Render one man to a transparent layer h px tall (for cards and rows)."""
    from fig3d_snap import Cam
    cam = Cam(cam_eye, look, fov=40, W=700, H=700, cy=350); L = Image.new("RGBA", (700, 700), (0, 0, 0, 0))
    draw_men7(L, cam, [(J, kit, name)], text=False, boxes=False)
    a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; L = Image.fromarray(a); bb = L.getbbox()
    L = L.crop(bb); return L.resize((max(1, int(h * L.width / L.height)), int(h)), Image.LANCZOS)
def feet_zone(d, cam, J, col):
    pts = [cam.p([J[k][0], 0.01, J[k][2]])[:2] for k in ("ankL", "toeL", "toeR", "ankR")]
    cx = sum(p[0] for p in pts) / 4; cy = sum(p[1] for p in pts) / 4
    pts = sorted(pts, key=lambda p: math.atan2(p[1] - cy, p[0] - cx))
    pts = [(cx + (p[0] - cx) * 1.35, cy + (p[1] - cy) * 1.35 + 0) for p in pts]
    d.polygon(pts, fill=col + (120,), outline=col + (255,)); return pts
def com_dot(d, cam, J, off=(0, 0), col=RED, r=20):
    p = J["pelvis"] + np.array([off[0], 0.05, off[1]]); a = cam.p(p)[:2]; g = cam.p([p[0], 0.01, p[2]])[:2]
    dotted(d, a, g, col=WHITE, w=5, dash=12, gap=8)
    d.ellipse([g[0] - 9, g[1] - 5, g[0] + 9, g[1] + 5], fill=WHITE)
    d.ellipse([a[0] - r - 5, a[1] - r - 5, a[0] + r + 5, a[1] + r + 5], fill=DARK); d.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=col)
    return a, g
def front_cam(x, z, d=5.2, h=1.3, foc=1500, cy=600):
    return cam16([x, h, z + d], [x, 0.85, z], foc=foc, cy=cy)

# ================================================================== CHAPTER: THE SLIP
def cunha_shot(at, x0=-22.0, z0=-6.0, tgt=(0.3, 0.55, 3.1)):
    J = striker("cunha", at, x0, z0); b = ball_at("cunha", at, x0, z0, tgt, 2.2)
    tr = [ball_at("cunha", at - i * 0.03, x0, z0, tgt, 2.2) for i in range(14, -1, -1)] if at > TC else None
    K = keeper_at(at, tgt[2], TC + 0.32); return J, K, b, tr
def bell_lunge(u, t_down=1.5):
    """Bellingham (Real Madrid white) stretches for a ball and ends on the grass: stand, lunge, down."""
    k = sstep(0.0, t_down * 0.6, u); k2 = sstep(t_down * 0.6, t_down, u)
    p = mix7(P.STAND, P.LUNGE, k) if k2 <= 0 else mix7(P.LUNGE, P.LUNGE_FLAT, k2)
    J = skeleton7(p, (-12, 0), yaw=0); b = np.array([-12 + 0.6 + 1.6 * sstep(0, t_down * 0.6, u) + 0.4 * min(0.5, max(0, u - t_down * 0.6)), 0.11, 0.0])
    return J, b
def s_hook(u, c):
    """H1 (0:00): 3D Bellingham lunges for the ball and ends on the floor; SHOT · PASS · TACKLE stamp on."""
    J, b = bell_lunge(u); k = sstep(0, c.D, u)
    cam = cam16([-11.0 + 0.3 * k, 1.05, 5.4 - 1.0 * k], [-11.0, 0.55, 0], foc=1400 + 150 * k, cy=640)
    im = scene3d(cam, [(J, KIT["bellrm"], "bellrm")], [(b, None)])
    if u > 0.3: label(im, "JUDE BELLINGHAM", 420, 250, size=44, bg=(14, 17, 22), fg=WHITE, name="name")
    if u > c.w("floor") - 0.05: stamp(im, "ALWAYS ON THE FLOOR", u - c.w("floor") + 0.05, 1380, 250, size=56, bg=RED, name="floor")
    for i, wd in enumerate(("shot", "pass", "tackle")):
        tw = c.w(wd) - 0.05
        if u >= tw: stamp(im, wd.upper(), u - tw, 1180 + i * 260, 370, size=46, bg=(GREEN, YEL, KT.CREAM)[i], fg=INK, name="h" + wd)
    illus16(im); return im
# ---- 17 Dec (Harry: "show when you say smth like against alaves he got a yello for diving"): the real moment, a press still
STILLS = {"fall": (REPO + "/.recordings/v55-slip2/alaves/29acba10-eb76-11f1-8090-899b04cabb99.jpg", "Photo: via BBC Sport, 28 Nov 2026"),
          "sit": (REPO + "/.recordings/v55-slip2/alaves/341d4dc0-eb76-11f1-8090-899b04cabb99.jpg", "Photo: via BBC Sport, 28 Nov 2026")}
_ST = {}
def real_still(name, u, D, z=(1.02, 1.12), focus=(0.5, 0.5)):
    """A real match still, full frame, slow push (stills only, credited, kept in .recordings: knowitball-explainer section 8)."""
    if name not in _ST: _ST[name] = Image.open(STILLS[name][0]).convert("RGB").resize((W, H), Image.LANCZOS)
    k = sstep(0, max(1.0, D), u); im = zoom(_ST[name].copy(), z[0] + (z[1] - z[0]) * k, W * focus[0], H * focus[1]).convert("RGBA")
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for y in range(0, 260): d.line([(0, y), (W, y)], fill=(8, 10, 14, int(150 * (1 - y / 260))))
    for y in range(700, H): d.line([(0, y), (W, y)], fill=(8, 10, 14, int(170 * (y - 700) / (H - 700))))
    im.alpha_composite(sh); d = ImageDraw.Draw(im); f = PX(20); t = STILLS[name][1]; tw = d.textlength(t, font=f)
    d.text((SAFE[2] - tw, 852), t, font=f, fill=(236, 238, 242), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (SAFE[2] - tw, 852, SAFE[2], 880))
    return im
def s_alaves(u, c):
    """H2: the real moment (press still): Bellingham going down v Alaves; the call as the referee gave it (BBC Sport)."""
    im = real_still("fall", u, c.D, z=(1.02, 1.14), focus=(0.42, 0.55)); kicker(im, "REAL MADRID 1-2 ALAVÉS · 28 NOV 2026", u)
    tw = c.w("sent") - 0.1
    if u > tw: stamp(im, "SECOND YELLOW: DIVING", u - tw, 1440, 300, size=60, bg=RED, rot=-3, name="red")
    if u > tw + 0.3: label(im, "88'", 1440, 400, size=44, bg=(14, 17, 22), fg=WHITE, name="min")
    return im
def s_notdive(u, c):
    """H3: the real still of him sat on the grass (full body); DIVING? crossed out on "isn't"."""
    im = real_still("sit", u, c.D, z=(1.06, 1.0), focus=(0.7, 0.5))
    tifo(im, "DIVING?", 400, 460, size=104, bg=WHITE, edge=RED, s=pop(u - 0.05), name="dv")
    if u > c.w("most") - 0.1: label(im, "MOST OF THE TIME", 400, 310, size=40, bg=(14, 17, 22), fg=WHITE, name="most")
    ti = c.w("isn") - 0.05
    if u > ti: cross(ImageDraw.Draw(im), 400, 460, 130, RED, min(1, (u - ti) / 0.25))
    if u > c.w("all") - 0.1: stamp(im, "NOT A DIVE", u - c.w("all") + 0.1, 400, 660, size=56, bg=GREEN, name="nd")
    return im

# ---- 17 Dec: part 2 of a video that blew up, said and shown by 0:15
THUMB = REPO + "/.recordings/v55-slip2/part1/thumb.jpg"       # our own part-1 thumbnail (i.ytimg.com maxresdefault)
_TH = {}
def part1_card(w=860):
    """Part 1 as YouTube shows it: our real thumbnail, its real title, the channel, a 3:40 length tag."""
    if w in _TH: return _TH[w]
    T = Image.open(THUMB).convert("RGBA"); h = int(w * 9 / 16); T = T.resize((w, h), Image.LANCZOS)
    L = Image.new("RGBA", (w + 16, h + 170), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([16, 16, w + 15, h + 169], fill=(14, 17, 22)); d.rectangle([0, 0, w - 1, h + 153], fill=(250, 250, 250))
    L.alpha_composite(T, (0, 0)); d.rounded_rectangle([w - 104, h - 50, w - 12, h - 12], 6, fill=(14, 17, 22)); d.text((w - 94, h - 50), "3:40", font=PX(26), fill=WHITE)
    for i, ln in enumerate(("Why Does Cunha Fall When He Shoots?", "(It's On Purpose)")): d.text((24, h + 18 + i * 44), ln, font=PB(int(36 * min(1, w / 860))), fill=INK)
    d.text((24, h + 108), "KNOWITBALL", font=PX(24), fill=(96, 100, 110)); _TH[w] = L; return L
def s_part1(u, c):
    """P1-P2: part 1's real thumbnail; THIS IS PART 2; its views roll up next to our subscriber count (YouTube, 17 Dec)."""
    im = ground(u, 22); L = part1_card(860); k = sstep(0, 0.3, u)
    put_ccard(im, L, u, 110, 205, "thumb"); reg("label:card:thumb", (110, 205, 110 + L.width, 205 + L.height))
    if u > 0.25: label(im, "PART 1", 200, 250, size=34, bg=RED, fg=WHITE, name="p1")
    t2 = c.w("two") - 0.05
    if u > t2: stamp(im, "THIS IS PART 2", u - t2, 1430, 270, size=66, bg=YEL, fg=INK, name="p2")
    tv = c.w("views", key="P2") - 0.5
    if u > tv:
        k = eout(min(1, (u - tv) / 1.2)); n = int(round(VIEWS * k)); panel(im, (1050, 370, 1810, 610))
        big_text(im, f"{n:,}", 1430, 470, 150, fg=YEL, name="views")
        label(im, "VIEWS ON PART 1 · 17 DEC", 1430, 585, size=36, bg=GREEN, fg=WHITE, name="vl")
    ts = c.w("subscribers", key="P2") - 0.15
    if u > ts: label(im, f"OUR CHANNEL: {SUBS:,} SUBSCRIBERS", 1430, 675, size=34, bg=(14, 17, 22), fg=WHITE, name="subs")
    te = c.le("P2") - 0.2
    if u > te: stamp(im, f"{VIEWS / SUBS:.0f}x OUR SUBSCRIBERS", u - te, 1430, 770, size=46, bg=RED, name="x49")
    srcline(im, "Source: YouTube, 17 Dec 2026"); return im
def wall_bg(im, k, dim=90):
    """The wall of every comment, clipped to the picture area (never under the bar), scrolled to k (0..1)."""
    Wl = wall_layer(); vh = 880 - 140; off = (Wl.height - vh) * k
    lay = Wl.crop((0, int(off), Wl.width, int(off) + vh)); m = Image.new("L", lay.size, 255); dm = ImageDraw.Draw(m)
    for i in range(50): dm.line([(0, i), (lay.width, i)], fill=int(255 * i / 50)); dm.line([(0, vh - 1 - i), (lay.width, vh - 1 - i)], fill=int(255 * i / 50))
    a = np.array(lay.getchannel("A")).astype(np.float32) * np.array(m) / 255; lay.putalpha(Image.fromarray(a.astype(np.uint8)))
    comp(im, lay, 80, 140); im.alpha_composite(Image.new("RGBA", (W, H), (8, 10, 14, dim)))
def s_wall(u, c):
    """P3-P4: 64 COMMENTS, then every one of the 57 we show scrolls past, fast: the volume is the point."""
    im = ground(u, 23); wall_bg(im, sstep(0.2, c.D - 0.2, u))
    t64 = c.w("sixty") - 0.1
    if u > t64:
        panel(im, (560, 330, 1360, 610)); big_text(im, f"{min(YT_COUNT, int(YT_COUNT * eout(min(1, (u - t64) / 0.7))))}", W / 2, 440, 170, fg=YEL, name="n64")
        label(im, "COMMENTS ON PART 1", W / 2, 560, size=40, bg=(14, 17, 22), fg=WHITE, name="cop")
    te = c.w("every") - 0.1
    if u > te: stamp(im, "WE READ EVERY ONE", u - te, W / 2, 700, size=54, bg=GREEN, name="read")
    tb = c.w("built", key="P4") - 0.1
    if u > tb: stamp(im, "THIS VIDEO IS BUILT FROM THEM", u - tb, W / 2, 800, size=48, bg=YEL, fg=INK, name="built")
    return im


# ================================================================== v5 OPENING (18 Dec 2026)
# Harry on v4: "the first 30 seconds of the video sucks"; then "back that up with showing the other players in 3d doing the same and
# then asking a general open question". 3D at frame 0: Bellingham down three times (shot, pass, tackle) under the title question,
# then Cunha + the four players the comments named, one 3D beat each with a name tag, then the hook, then part 2's proof in one beat.
def head_tag(im, cam, J, t, bg=YEL, fg=INK, sub=None, lift=0.0, kit=None):
    """A Pro Clubs name chip over the man's head (follows him), never off screen, never on his head (sits above the drawn head box)."""
    top = max(J.values(), key=lambda v: v[1])                      # the highest point of him (head, or a raised arm/leg)
    h = cam.p(np.array([J["head"][0], max(J["head"][1], top[1]) + 0.55 + lift, J["head"][2]]))
    if h[2] < 0.3: return
    d = ImageDraw.Draw(im); f = PX(32); w = d.textlength(t, font=f) + 40
    x = min(max(h[0], SAFE[0] + w / 2), SAFE[2] - w / 2); y = h[1] - 56
    hb = M.BOX.get("head:" + kit) if kit else None
    if hb: y = min(y, hb[1] - 64)
    if hb and y < 250 + (40 if sub else 0):                         # no room above him: the chip goes beside his head instead
        y = max(250 + (40 if sub else 0), hb[1]); x = hb[0] - 16 - w / 2      # to his LEFT (the floor tally sits top right)
        if x - w / 2 < SAFE[0]: x = hb[2] + 16 + w / 2
    y = max(250, min(y, 760))
    d.rectangle([x - w / 2 + 6, y + 6, x + w / 2 + 6, y + 56], fill=(14, 17, 22)); d.rectangle([x - w / 2, y, x + w / 2, y + 50], fill=bg)
    d.text((x - w / 2 + 20, y + 6), t, font=f, fill=fg); reg("label:tag:" + t, (x - w / 2, y, x + w / 2, y + 56))
    if sub:
        fs = PX(22); ws = d.textlength(sub, font=fs) + 24
        d.rectangle([x - ws / 2, y - 34, x + ws / 2, y - 2], fill=(14, 17, 22)); d.text((x - ws / 2 + 12, y - 32), sub, font=fs, fill=WHITE)
        reg("label:tagsub:" + t, (x - ws / 2, y - 34, x + ws / 2, y - 2))
def title_q(im, u):
    """The title question, on screen from frame 0 (two Tifo blocks, top left)."""
    tifo(im, "WHY IS BELLINGHAM", 440, 222, size=50, name="tq1", s=1.0)
    tifo(im, "ALWAYS ON THE FLOOR?", 486, 300, size=50, bg=YEL, edge=RED, name="tq2", s=1.0)
def floor_tally(im, n, u_n):
    """ON THE FLOOR: n, top right; the number pops when he lands."""
    panel(im, (1500, 200, 1810, 420)); label(im, "ON THE FLOOR", 1655, 250, size=30, bg=RED, fg=WHITE, name="ft")
    big_text(im, str(n), 1655, 345, 110 * (1.0 + 0.25 * max(0, 1 - u_n / 0.2)) if u_n > 0 else 110, fg=YEL, name="ftn")
def _land(J): return J["pelvis"][1] < 0.45                       # pelvis this low = he is on the grass
def bell_shot(u):
    """Beat 1: Bellingham shoots on the run (part 1's shot) and goes down; keeper, ball in the net."""
    at = TC - 0.75 + u; J, K, b, tr = cunha_shot(at); return J, K, b, tr, at
def s_open_shot(u, c):
    J, K, b, tr, at = bell_shot(u); p = J["pelvis"]
    cam = cam16([p[0] - 2.2, 1.2, p[2] + 4.4], [p[0] + 1.4, 0.7, p[2] + 0.4], foc=1300, cy=680)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["bellrm"], "bellrm")], [(b, tr)])
    title_q(im, u); head_tag(im, cam, J, "JUDE BELLINGHAM", bg=WHITE, kit="bellrm")
    if at > TC - 0.05: stamp(im, "SHOT", at - TC + 0.05, 1130, 250, size=54, bg=GREEN, fg=INK, name="o_shot")
    tl = TC + 0.55 - (TC - 0.75)
    if u > tl: floor_tally(im, 1, u - tl)
    illus16(im); return im
def tackle_at(t):
    """Beat 3: runs in, slides in on his back hip, leading leg along the grass, knocks the ball away, ends flat."""
    v = 7.0
    if t < 0.45: x = -14 + v * t; p = run_pose(t, 1.6)
    elif t < 0.8: k = ease((t - 0.45) / 0.35); x = -14 + v * 0.45 + v * (t - 0.45) * (1 - 0.35 * k); p = mix7(run_pose(0.45, 1.6), P.SLIDE, k)
    else:
        s_ = min(1.0, (t - 0.8) / 0.6); x = -14 + v * 0.45 + v * 0.35 * 0.82 + 2.2 * (1 - (1 - s_) ** 2); p = mix7(P.SLIDE, P.SLIDE_END, ease(max(0, (t - 1.2) / 0.5)))
    J = skeleton7(p, (x, 0.0), yaw=0)
    bx0 = -14 + v * 0.45 + v * 0.35 * 0.82 + 1.0
    b = np.array([bx0 + (0 if t < 0.95 else 6.0 * (t - 0.95)), 0.11, 0 if t < 0.95 else -3.0 * (t - 0.95)])
    return J, b
def s_open_pass(u, c):
    J, b = bell_lunge(u + 0.25, t_down=1.3); p = J["pelvis"]
    cam = cam16([p[0] + 4.6, 1.1, p[2] + 4.2], [p[0] + 0.2, 0.55, p[2]], foc=1300, cy=620)
    im = scene3d(cam, [(J, KIT["bellrm"], "bellrm")], [(b, None)])
    title_q(im, u); head_tag(im, cam, J, "JUDE BELLINGHAM", bg=WHITE, kit="bellrm")
    stamp(im, "PASS", u - 0.35, 1130, 250, size=54, bg=YEL, fg=INK, name="o_pass")
    floor_tally(im, 1 if u < 1.1 else 2, u - 1.1 if u >= 1.1 else 9)
    illus16(im); return im
def s_open_tackle(u, c):
    J, b = tackle_at(u + 0.15); p = J["pelvis"]; px = min(p[0], -6.9)        # the camera tracks him from the far side, then settles
    cam = cam16([px - 0.4, 1.1, -6.4], [px + 0.4, 0.45, 0.0], foc=1300, cy=760)
    im = scene3d(cam, [(J, KIT["bellrm"], "bellrm")], [(b, None)])
    title_q(im, u); head_tag(im, cam, J, "JUDE BELLINGHAM", bg=WHITE, kit="bellrm")
    stamp(im, "TACKLE", u - 0.55, 1130, 250, size=54, bg=KT.CREAM, fg=INK, name="o_tackle")
    floor_tally(im, 2 if u < 1.0 else 3, u - 1.0 if u >= 1.0 else 9)
    illus16(im); return im
def named(im, u, who, cam, J, sub, kit=None):
    head_tag(im, cam, J, who, bg=YEL, sub=sub, kit=kit)
    kicker(im, "PART 1" if sub == "PART 1" else "YOU NAMED HIM, IN THE COMMENTS", u, col=RED if sub == "PART 1" else GREEN)
    illus16(im)
def s_o_cunha(u, c):
    at = TC - 0.55 + min(u, 1.4) * 0.85 + max(0, u - 1.4) * 0.3; J, K, b, tr = cunha_shot(at); p = J["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p[0] + 3.2 - 0.6 * k, 1.1, p[2] + 5.0 - 0.6 * k], [p[0] - 0.3, 0.4, p[2] - 0.2], foc=1300 + 150 * k, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["cunha"], "cunha")], [(b, tr)])
    named(im, u, "MATHEUS CUNHA", cam, J, "PART 1", kit="cunha"); return im
def s_o_mbappe(u, c):
    at = TC - 0.25 + u * 0.95; J, K, b, tr = cunha_shot(at, x0=-21.0, z0=4.0, tgt=(0.3, 0.6, -2.8)); p = J["pelvis"]   # strikes on "Kylian", down by "Mbappé"
    cam = cam16([p[0] - 4.4, 1.5, p[2] - 3.0], [p[0] + 2.0, 0.6, p[2] - 0.2], foc=1250, cy=600)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["mbfra"], "mbfra")], [(b, tr)])
    named(im, u, "KYLIAN MBAPPÉ", cam, J, "13 LIKES", kit="mbfra"); return im
def s_o_pulisic(u, c):
    t = 1.78 + u * 0.9; J, b = drib_at(t, t_cut=1.6, slip=True); p = J["pelvis"]          # already in the cut on "Christian", skidding down by "Pulisic"
    cam = cam16([CONE[0] + 5.5, 1.6, CONE[1] - 3.2], [CONE[0] + 0.4, 0.5, CONE[1] + 0.8], foc=1200, cy=580)
    im = scene3d(cam, [(J, KIT["pulusa"], "pulusa")], [(b, None)])
    named(im, u, "CHRISTIAN PULISIC", cam, J, "25 LIKES", kit="pulusa"); return im
def s_o_dzeko(u, c):
    t = 0.3 + u * 0.95; J = oh_at(t); b, tr = oh_ball(t); K = keeper_at(TC - 0.5 if t < 0.8 else TC + (t - 0.8), -1.2, TC + 0.05)
    cam = cam16([-5.2, 1.3, 4.0], [-8.6, 1.0, -0.6], foc=1150, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["dzbih"], "dzbih")], [(b, tr)])
    named(im, u, "EDIN DZEKO", cam, J, "23 LIKES", kit="dzbih"); return im
def welbeck_at(t):
    """A stretch to poke it in from close: lunge, flat on his front, the ball rolls over the line."""
    k = sstep(0.0, 0.55, t); k2 = sstep(0.55, 1.0, t)
    p = mix7(run_pose(0.2, 1.6), P.LUNGE, k) if k2 <= 0 else mix7(P.LUNGE, P.LUNGE_FLAT, k2)
    J = skeleton7(p, (-3.6 + 0.9 * sstep(0, 0.6, t), 0.6), yaw=0)
    b = np.array([-2.2 + 2.9 * sstep(0.45, 1.2, t), 0.11, 0.6 - 0.2 * sstep(0.45, 1.2, t)]); return J, b
def s_o_welbeck(u, c):
    J, b = welbeck_at(0.3 + u * 0.95); K = keeper_at(TC - 0.5, 10.0, 99)     # the keeper beaten, on the far post
    cam = cam16([-6.2, 1.0, 3.6], [-1.8, 0.6, 0.2], foc=1250, cy=600)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["welbha"], "welbha")], [(b, None)])
    named(im, u, "DANNY WELBECK", cam, J, "2 LIKES", kit="welbha"); return im
def s_o_alaves(u, c):
    """O3: the real moment (press still), Real Madrid 1-2 Alaves, 28 Nov 2026; the call as the referee gave it (BBC Sport)."""
    im = real_still("fall", u, c.D, z=(1.02, 1.14), focus=(0.42, 0.55)); kicker(im, "REAL MADRID 1-2 ALAVÉS · 28 NOV 2026", u)
    tw = c.w("sent") - 0.1
    if u > tw: stamp(im, "SECOND YELLOW: DIVING", u - tw, 1440, 300, size=60, bg=RED, rot=-3, name="red")
    if u > tw + 0.3: label(im, "88'", 1440, 400, size=44, bg=(14, 17, 22), fg=WHITE, name="min")
    return im
FLOOR6 = [("JUDE BELLINGHAM", "bellrm"), ("MATHEUS CUNHA", "cunha"), ("KYLIAN MBAPPÉ", "mbfra"), ("CHRISTIAN PULISIC", "pulusa"), ("EDIN DZEKO", "dzbih"), ("DANNY WELBECK", "welbha")]
def floor6(i):
    """The six men as they ended up, each lying where his beat left him (poses from the beats), side by side."""
    x = -16.0 + 2.3 * i
    if i == 0: J, _ = bell_lunge(3.0, t_down=1.3); r = J["pelvis"]
    elif i in (1, 2): J = striker("cunha", TC + 1.5, 0, 0); r = J["pelvis"]
    elif i == 3: J, _ = drib_at(3.0, t_cut=1.6, slip=True); r = J["pelvis"]
    elif i == 4: J = oh_at(2.0); r = J["pelvis"]
    else: J, _ = welbeck_at(2.0); r = J["pelvis"]
    return {k: v - np.array([r[0] - x, 0, r[2] - (0.4 if i % 2 else -0.4)]) for k, v in J.items()}
def s_hookq(u, c):
    """Q1: the hook. All six on the grass in a row; CHEATING? or WHY HE'S ONE OF THE BEST?; your call in the comments."""
    k = sstep(0, c.D, u); men = [(floor6(i), KIT[kit], kit) for i, (_, kit) in enumerate(FLOOR6)]
    cam = cam16([-10.0, 3.6 - 0.4 * k, 11.8 - 1.0 * k], [-10.0, 0.1, 0.0], foc=1300 + 100 * k, cy=640)
    im = scene3d(cam, men)
    for i, (nm, _) in enumerate(FLOOR6):
        J = men[i][0]; h = cam.p(J["pelvis"] + np.array([0, 0.9, 0])); d = ImageDraw.Draw(im); f = PX(28); t = nm.split()[-1]; w = d.textlength(t, font=f) + 28
        y = h[1] - 70 + (0 if i % 2 == 0 else -56); d.rectangle([h[0] - w / 2 + 5, y + 5, h[0] + w / 2 + 5, y + 47], fill=(14, 17, 22))
        d.rectangle([h[0] - w / 2, y, h[0] + w / 2, y + 42], fill=WHITE if i == 0 else YEL); d.text((h[0] - w / 2 + 14, y + 4), t, font=f, fill=INK)
        reg("label:tag6:" + t, (h[0] - w / 2, y, h[0] + w / 2, y + 47))
    tc = c.w("cheating") - 0.1; tr = c.w("reason") - 0.1
    if u > tc: tifo(im, "CHEATING?", 470, 250, size=76, bg=WHITE, edge=RED, s=pop(u - tc), name="hq1")
    if u > tr: tifo(im, "OR WHY HE'S ONE OF THE BEST?", 1260, 250, size=60, bg=YEL, edge=GREEN, s=pop(u - tr), name="hq2")
    tw = c.w("best") - 0.1                                           # on "best": up for 1.7 s+, never a flash
    if u > tw: stamp(im, "YOUR CALL: COMMENTS", u - tw, W / 2, 820, size=44, bg=RED, name="hq3")
    illus16(im); return im
def s_proof(u, c):
    """PR: part 2's proof in ONE beat: part 1's thumbnail, its views, our subscribers, 64 comments read, every card behind."""
    im = ground(u, 22); wall_bg(im, 0.05 + 0.5 * sstep(0, c.D, u), dim=150)
    L = part1_card(780); put_ccard(im, L, u, 110, 215 + 30 * (1 - eout(min(1, u / 0.5))), "thumb")
    reg("label:card:thumb", (110, 215, 110 + L.width, 215 + L.height))
    for i, cid in enumerate(("onlyone", "pulisic", "top")):         # three real comments land on the thumbnail, one by one
        tl = c.w("read") - 0.1 + 0.35 * i if i else c.w("views") - 0.2
        if u > tl:
            Cc = ccard(cid, 540, 22); put_ccard(im, Cc, u - tl, 170 + 80 * i, 450 + 112 * i, "pc" + cid, rot=(-3, 2, -1)[i])
    if u > 0.2: label(im, "PART 1", 190, 258, size=34, bg=RED, fg=WHITE, name="p1")
    t2 = c.w("two") - 0.05
    if u > t2: stamp(im, "THIS IS PART 2", u - t2, 1400, 250, size=64, bg=YEL, fg=INK, name="p2")
    tv = c.w("thirty") - 0.6
    if u > tv:
        k = eout(min(1, (u - tv) / 1.0)); n = int(round(VIEWS * k)); panel(im, (1000, 330, 1800, 560))
        big_text(im, f"{n:,}", 1400, 425, 140, fg=YEL, name="views"); label(im, "VIEWS ON PART 1 · 17 DEC", 1400, 530, size=32, bg=GREEN, fg=WHITE, name="vl")
    ts = c.w("views") + 0.05
    if u > ts: label(im, f"OUR CHANNEL: {SUBS:,} SUBSCRIBERS", 1400, 615, size=32, bg=(14, 17, 22), fg=WHITE, name="subs")
    t64 = c.w("sixty") - 0.1
    if u > t64:
        panel(im, (1000, 670, 1800, 850)); big_text(im, f"{min(YT_COUNT, int(YT_COUNT * eout(min(1, (u - t64) / 0.5))))} COMMENTS", 1400, 730, 80, fg=YEL, name="n64")
        stamp(im, "WE READ EVERY ONE", u - t64 - 0.3, 1400, 810, size=40, bg=GREEN, name="read")
    im = zoom(im.convert("RGB"), 1.0 + 0.07 * sstep(0, c.D, u), W * 0.55, H * 0.5).convert("RGBA")   # a slow push-in over the beat
    srcline(im, "Source: YouTube, 17 Dec 2026"); return im

# ---- YOUR COMMENTS (chapter 2)
NAMES2 = [("pulisic", "PULISIC", "pulisic"), ("dzeko", "DZEKO", "dzeko"), ("mbappe", "MBAPPÉ", "mbapp"), ("henry", "HENRY", "henry"),
          ("nuno", "NUNO GOMES", "nuno"), ("mane", "MANÉ", "man"), ("mount", "MOUNT", "mount"), ("hojlund", "HØJLUND", "hø")]
def s_names2(u, c):
    """C1-C2: one comment per name, word for word; each name stamps onto its own card as it is said."""
    im = ground(u, 24); kicker(im, "PLAYERS YOU NAMED", u)
    t_in = [0.15 + 0.16 * i for i in range(8)]
    order = ["pulisic", "dzeko", "mbappe", "henry", "nuno", "hojlund", "mount", "mane"]; cm = [0, 1, 2, 3, 0, 1, 2, 3]
    t_in = [t_in[[n[0] for n in NAMES2].index(k)] for k in order]
    pos = grid(im, u, order, (110, 262, 1810, 880), 4, 30, t_in, colmap=cm)
    for i, (cid, nm, w_) in enumerate(NAMES2):
        tw = c.w(w_, key="C2") - 0.05
        if u >= tw:
            x, y, w, h = pos[cid]; stamp(im, nm, u - tw, x + w - 120, y + 6, size=34, bg=YEL, fg=INK, rot=-4, name="nm" + cid)
    if u > 0.2: label(im, "10 PLAYERS NAMED", 1175, 850, size=32, bg=RED, fg=WHITE, name="cnt")
    return im
def s_welbeck(u, c):
    """C3: the Welbeck joke, big (theirs, not ours)."""
    im = ground(u, 25); kicker(im, "AND ONE MORE", u)
    L = ccard("welbeck", 1300, 50); put_ccard(im, L, u - 0.05, W / 2 - L.width / 2, 300, "wel")
    tw = c.w("welbeck") - 0.1
    if u > tw: stamp(im, "DANNY WELBECK", u - tw, 1400, 250, size=54, bg=YEL, fg=INK, rot=-3, name="wb")
    if u > c.w("never") - 0.1: stamp(im, "10 PLAYERS NAMED", u - c.w("never") + 0.1, 620, 760, size=50, bg=RED, name="ten")
    return im
def s_bell_comment2(u, c):
    """C4: the Bellingham comment, whole, word for word, over our 3D Bellingham (full body, Real Madrid white) going to ground."""
    tb = c.w("bellingham") - 0.1; J, b = bell_lunge(max(0.0, u - tb) * 0.9, t_down=1.6)
    cam = cam16([-13.4, 1.15, 5.8], [-14.3, 0.62, 0], foc=1150, cy=600)
    im = scene3d(cam, [(J, KIT["bellrm"], "bellrm")], [(b, None)]); kicker(im, "THE ONE THAT STOPPED US", u)
    L = ccard("bellingham", 1020, 36); put_ccard(im, L, u - 0.05, 110, 236, "bell")
    for i, wd in enumerate(("shot", "pass", "tackle")):
        tw = c.w(wd) - 0.05
        if u >= tw: stamp(im, wd.upper(), u - tw, 1300 + i * 210, 250, size=44, bg=(GREEN, YEL, KT.CREAM)[i], fg=INK, name="t" + wd)
    if u > c.w("floor") - 0.05: stamp(im, "ALWAYS ON THE FLOOR", u - c.w("floor") + 0.05, 1560, 830, size=46, bg=RED, name="fl")
    d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; d.text((SAFE[2] - d.textlength(t, font=f), 360), t, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im
def s_reply(u, c):
    """C5: our own reply under it, as it is on YouTube; THIS IS IT."""
    im = ground(u, 3); kicker(im, "WHAT WE SAID BACK", u)
    L = ccard("bellingham", 1300, 30); comp(im, L, 110, 236); reg("label:card:b2", (110, 236, 110 + L.width, 236 + L.height))
    R = ccard("us_followup", 1230, 44); put_ccard(im, R, u - 0.2, 180, 236 + L.height + 24, "ours")
    tt = c.w("this") - 0.1
    if u > tt: stamp(im, "THIS IS IT", u - tt, 1640, 300, size=70, bg=YEL, fg=INK, rot=-4, name="tii")
    return im
NOTICED = ["onlyone", "finally", "onlyone2", "feltonly", "ohhedoes"]
def s_noticed(u, c):
    im = ground(u, 4); kicker(im, "YOU'D SPOTTED IT TOO", u)
    tt = c.w("thirty") - 0.1
    grid(im, u, NOTICED, (110, 236, 1810, 880), 3, 38, [0.1 + 0.2 * i for i in range(5)], glow=("onlyone",) if u > tt else ())
    if u > tt: stamp(im, "32 LIKES", u - tt, 1640, 196, size=46, bg=RED, name="l32")
    return im
def s_metoo(u, c):
    im = ground(u, 5); kicker(im, "YOU SHOOT LIKE THIS TOO", u)
    grid(im, u, ["slip1v1", "alwaysfall", "usedto"], (110, 300, 1810, 880), 3, 42, [0.1, 0.35, 0.6])
    tt = c.w("yourselves") - 0.15
    if u > tt: stamp(im, "3 OF YOU", u - tt, W / 2, 780, size=60, bg=GREEN, name="m3")
    return im

def s_question(u, c):
    """L05: the title question over a man frozen mid-tip (front-on 3D)."""
    k = sstep(0, 1.6, u); J = skeleton7(mix7(P.TIP, P.TIP_FALL, 0.55 * k), (-12, 0), yaw=90)
    cam = front_cam(-12, 0, d=5.4 - 0.5 * k, foc=1500, cy=640); im = scene3d(cam, [(J, KIT["drib"], "drib")])
    d = ImageDraw.Draw(im, "RGBA"); com_dot(d, cam, J, (0, 0))
    if u > c.w("just") - 0.1: tifo(im, "JUST SHOOTING?", 470, 250, size=60, name="q1", s=pop(u - c.w("just") + 0.1))
    if u > c.w("or") - 0.1: tifo(im, "OR PART OF BEING GOOD?", 1420, 250, size=56, bg=YEL, edge=RED, name="q2", s=pop(u - c.w("or") + 0.1))
    illus16(im); return im

# ================================================================== CHAPTER: THE RULE
def counter(im, cx, cy, v, label_, col, big=200):
    big_text(im, v, cx, cy, big, fg=col, name="cnt" + label_); tifo(im, label_, cx, cy + big * 0.85, size=36, bg=(14, 17, 22), fg=WHITE, edge=col, name="cl" + label_)
def s_numbers(u, c):
    im = ground(u, 3); kicker(im, "WOLVES · PREMIER LEAGUE 2024/25", u)
    ta, tb = c.w("fifteen") - 0.1, c.w("eight") - 0.1
    if u > ta: counter(im, 1320, 470, str(int(round(15 * eout((u - ta) / 0.8)))), "GOALS SCORED", GREEN)
    if u > tb:
        k = eout((u - tb) / 0.8); counter(im, 600, 470, f"{8.6 * k:.1f}", "EXPECTED (xG)", (200, 206, 220))
    tc = c.le() - 0.6
    if u > tc: stamp(im, "+6.4", u - tc, W / 2, 470, size=80, bg=YEL, fg=INK, name="plus")
    srcline(im, "Source: Opta Analyst, 28 May 2025"); return im

def s_recap3d(u, c):
    """L07: side-on slow motion of the part 1 shot; FULL SPEED · WIDE PLANT · LEAN; then he goes down."""
    te = c.w("down"); at = TC - 0.55 + (TC + 0.7 - (TC - 0.55)) * sstep(0, te + 0.2, u)
    J, K, b, tr = cunha_shot(at); p = J["pelvis"]
    cam = cam16([p[0] + 0.4, 1.15, p[2] + 6.4], [p[0] + 0.4, 0.8, p[2]], foc=1350, cy=600)
    im = scene3d(cam, [(J, KIT["cunha"], "cunha")], [(b, tr)])
    for i, (wd, t, col) in enumerate((("speed", "FULL SPEED", GREEN), ("plants", "WIDE PLANT", YEL), ("leans", "LEAN AWAY", KT.CREAM))):
        tw = c.w(wd) - 0.1
        if u >= tw: stamp(im, t, u - tw, 330 + i * 420, 250, size=46, bg=col, fg=INK, name="r" + t)
    if u > te - 0.05: stamp(im, "HE GOES DOWN", u - te + 0.05, 1500, 640, size=56, bg=RED, name="down")
    illus16(im); return im

def s_forward(u, c):
    im = ground(u, 4); kicker(im, "THE MOST LIKED EXPLANATION", u)
    L = ccard("forward", 1500, 46, who="A FORWARD, IN THE COMMENTS"); put_ccard(im, L, u - 0.1, W / 2 - L.width / 2, 250, "fwd")
    if u > c.w("angle") - 0.1: stamp(im, "MORE TIME TO ANGLE IT", u - c.w("angle") + 0.1, 1420, 800, size=46, bg=YEL, fg=INK, name="angle")
    return im

EXPLAIN = ["power", "reach", "followthrough", "henry", "habit", "freedom"]
def s_explain(u, c):
    """E1-E2: six more explanations, scrolling like the comment section; each key word stamps on the right as it is said."""
    im = ground(u, 5); kicker(im, "SIX MORE OF YOU EXPLAINED IT", u)
    sp = feed(im, u, c.D, EXPLAIN, (110, 236, 1290, 880), 36)
    for i, (wd, t, col) in enumerate((("power", "POWER", GREEN), ("reach", "REACH", YEL), ("follow", "FOLLOW THROUGH", KT.CREAM), ("muscle", "MUSCLE MEMORY", RED))):
        tw = c.w(wd, key="E2") - 0.05
        if u >= tw: stamp(im, t, u - tw, 1560, 300 + i * 140, size=44, bg=col, fg=WHITE if col == RED else INK, name="ex" + t)
    return im

def s_landing(u, c):
    """L09: Cunha on the grass, the ball in the net; STOP CARING ABOUT THE LANDING."""
    J, K, b, tr = cunha_shot(TC + 0.75 + 0.1 * u); p = J["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p[0] - 2.4 + 0.6 * k, 1.0, p[2] - 3.4 + 0.5 * k], [p[0] + 3, 0.4, p[2] + 2.5], foc=1350 + 120 * k, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["cunha"], "cunha")], [(b, None)])
    if u > c.w("stop") - 0.1: stamp(im, "STOP CARING ABOUT THE LANDING", u - c.w("stop") + 0.1, 620, 640, size=58, bg=GREEN, fg=WHITE, name="stop")
    if u > c.w("more") - 0.1: stamp(im, "DO MORE WITH THE BALL", u - c.w("more") + 0.1, 620, 760, size=48, bg=KT.CREAM, fg=INK, name="more")
    illus16(im); return im

def s_dot(u, c):
    """L10-L12: one man, his centre as a red dot; the feet zone; the dot leaves it and he has to step or fall."""
    t_dot = c.w("dot", key="L11") - 0.1; t_zone = c.w("over", key="L12") - 0.1; t_out = c.w("outside", key="L12") - 0.1; t_fall = c.w("fall", key="L12") - 0.1
    k1 = sstep(t_out, t_out + 1.2, u); k2 = sstep(t_fall, t_fall + 0.7, u)
    p = mix7(P.STAND, P.TIP, k1) if k2 <= 0 else mix7(P.TIP, P.TIP_FALL, k2)
    J = skeleton7(p, (-12, 0), yaw=90); cam = front_cam(-12, 0, d=5.6 - 0.4 * sstep(0, 3, u), foc=1550, cy=640)
    im = scene3d(cam, [(J, KIT["grey"], "grey")]); d = ImageDraw.Draw(im, "RGBA")
    if u < c.ls("L11"): tifo(im, "NOT JUST SHOTS", 1380, 330, size=64, s=pop(u - 0.1), name="nj")
    if u > t_zone:
        out = u > t_out + 0.6; feet_zone(d, cam, J, RED if out else GREEN)
        label(im, "YOUR FEET", 1450, 860 - 140, size=34, bg=(RED if out else GREEN), fg=WHITE, name="feet")
    if u > t_dot:
        a, g = com_dot(d, cam, J); label(im, "YOUR CENTRE", a[0] + 250, a[1] - 20, size=34, bg=KT.CREAM, fg=INK, name="centre")
    if u > t_out + 0.6: stamp(im, "STEP OR FALL", u - t_out - 0.6, 520, 300, size=60, bg=RED, name="step")
    if u > c.ls("L12") - 0.1: srcline(im, "Balance: centre over the base of support (biomechanics)")
    illus16(im); return im

def three_men(im, u, t_in, labels, poses, yaws, kit="grey", out=True):
    for i in range(3):
        if u < t_in[i]: continue
        J = skeleton7(poses[i], (0, 0), yaw=yaws[i]); a = math.radians(yaws[i])
        Lm = mini(J, KIT[kit], 340, [J["pelvis"][0] + 0.3, 1.1, J["pelvis"][2] + 4.0], [J["pelvis"][0] + 0.3, 0.7, J["pelvis"][2]], name="m%d" % i)
        cx = 380 + i * 580; k = eout(min(1, (u - t_in[i]) / 0.3)); y = 640 - Lm.height + (1 - k) * 60
        panel(im, (cx - 250, 300, cx + 250, 700)); comp(im, Lm, cx - Lm.width / 2, y)
        d = ImageDraw.Draw(im); gy = 676; d.ellipse([cx - 120, gy - 14, cx + 120, gy + 14], outline=GREEN, width=5)
        if out: d.ellipse([cx + 150, gy - 22 - 300, cx + 186, gy + 14 - 300], fill=RED); dotted(d, (cx + 168, gy - 286), (cx + 168, gy), col=WHITE, w=4)
        tifo(im, labels[i], cx, 770, size=44, name="tm" + labels[i])
def s_three(u, c):
    im = ground(u, 5); t = [c.w("bend") - 0.1, c.w("reach") - 0.1, c.w("hit") - 0.1]
    three_men(im, u, t, ["BEND A RUN", "REACH A BALL", "HIT IT HARD"], [P.CUT_LEAN, P.LUNGE, P.TIP], [90, 0, 90])
    if u > c.w("past") - 0.1: stamp(im, "CENTRE OUTSIDE YOUR FEET", u - c.w("past") + 0.1, W / 2, 230, size=48, bg=RED, name="past")
    return im

def lunge_scene(u, c, kit, safe):
    """L14/L15: the same reach, side-on. Safe: the dot comes back in, short reach, he stays up. All in: long reach, down."""
    k = sstep(0.2, 1.4, u); k2 = sstep(1.5, 2.3, u)
    if safe: p = mix7(P.STAND, P.LUNGE_SAFE, k) if k2 <= 0 else mix7(P.LUNGE_SAFE, P.STAND, k2 * 0.6)
    else: p = mix7(P.STAND, P.LUNGE, k) if k2 <= 0 else mix7(P.LUNGE, P.OH_LAND, k2 * 0.85)
    J = skeleton7(p, (-12, 0), yaw=0); cam = cam16([-11.2, 1.1, 5.6], [-11.2, 0.7, 0], foc=1450, cy=620)
    bx = -12 + (1.3 if safe else 1.75); ball = np.array([bx + 0.25, 0.11, 0.0])
    im = scene3d(cam, [(J, KIT[kit], kit)], [(ball, None)]); d = ImageDraw.Draw(im)
    toe = cam.p(J["toeL"]); st = cam.p([-12, 0.05, 0])
    if k > 0.3: arrow(d, (st[0], st[1] + 40), (toe[0], st[1] + 40), col=GREEN if not safe else (200, 206, 220), w=10, head=28)
    return im
def s_safe(u, c):
    im = lunge_scene(u, c, "grey", True); kicker(im, "MOST PLAYERS", u)
    if u > c.w("give") - 0.1: stamp(im, "LESS REACH", u - c.w("give") + 0.1, 1450, 300, size=56, bg=KT.CREAM, fg=INK, name="less")
    if u > c.w("standing") - 0.1: stamp(im, "STAYS UP", u - c.w("standing") + 0.1, 1450, 420, size=56, bg=GREEN, name="up")
    illus16(im); return im
def s_allin(u, c):
    im = lunge_scene(u, c, "cunha", False); kicker(im, "THE PLAYERS YOU NAMED", u, col=GREEN)
    if u > c.w("all") - 0.1: stamp(im, "ALL IN", u - c.w("all") + 0.1, 1450, 300, size=70, bg=GREEN, name="allin")
    if u > c.w("landing") - 0.1: stamp(im, "LANDING: LATER", u - c.w("landing") + 0.1, 1450, 430, size=50, bg=RED, name="later")
    illus16(im); return im

# ================================================================== CHAPTER: THE TURN
CONE = (-14.0, 0.0)
def drib_at(t, t_cut=1.6, slip=False):
    """A dribbler runs along +x towards the cone, then cuts hard to his left (+z...) and leans in; slip: the outside foot goes."""
    if t < t_cut:
        x = CONE[0] - 7.5 * (t_cut - t); p = run_pose(t, 1.6); return skeleton7(p, (x, CONE[1]), yaw=0), np.array([x + 0.55, 0.11, CONE[1]])
    v = t - t_cut; ang = min(70.0, 70 * v / 0.35); r = math.radians(ang)
    x = CONE[0] + 2.4 * math.sin(r) * min(1, v / 0.35) + (0 if v < 0.35 else 0.0); z = CONE[1] + 2.0 * (1 - math.cos(r)) + (max(0, v - 0.35) * 4.0 * (0 if slip else 1))
    if slip:
        if v < 0.3: p = mix7(run_pose(t_cut, 1.6), P.CUT_LEAN, ease(v / 0.3))
        elif v < 0.6: p = mix7(P.CUT_LEAN, P.CUT_SLIP, ease((v - 0.3) / 0.3))
        else: p = mix7(P.CUT_SLIP, P.CUT_DOWN, ease((v - 0.6) / 0.4))
    else: p = mix7(run_pose(t_cut, 1.6), P.CUT_LEAN, ease(min(1, v / 0.3)))
    bz = CONE[1] + 2.0 * (1 - math.cos(r)) + v * 5.0
    return skeleton7(p, (x, z), yaw=-ang), np.array([x + 0.5 * math.cos(r), 0.11, bz])
def cone(d, cam, x, z):
    a = cam.p([x, 0.45, z]); b1 = cam.p([x - 0.2, 0, z]); b2 = cam.p([x + 0.2, 0, z])
    d.polygon([a[:2], b1[:2], b2[:2]], fill=(255, 140, 20), outline=DARK)
def turn_cam(u): return cam16([CONE[0] - 6.0, 3.2, -4.0], [CONE[0] - 0.3, 0.5, 0.8], foc=1350, cy=540)
def s_turn_setup(u, c):
    t = min(1.55, 0.2 + u * 0.75); J, b = drib_at(t); cam = turn_cam(u)
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)]); d = ImageDraw.Draw(im); cone(d, cam, CONE[0] + 0.6, CONE[1] - 0.6)
    pts = [cam.p([CONE[0] - 6 + 6 * i / 10, 0.02, CONE[1]])[:2] for i in range(11)] + [cam.p([CONE[0] + 2.4 * math.sin(math.radians(a)), 0.02, CONE[1] + 2.0 * (1 - math.cos(math.radians(a)))])[:2] for a in range(0, 71, 7)]
    drawn_line(d, pts, sstep(0.2, 1.4, u), col=YEL, w=9)
    if u > c.w("sharp") - 0.1: stamp(im, "SHARP TURN", u - c.w("sharp") + 0.1, 520, 260, size=56, bg=YEL, fg=INK, name="sharp")
    if u > c.w("full") - 0.1: stamp(im, "FULL SPEED", u - c.w("full") + 0.1, 1400, 260, size=56, bg=GREEN, name="fs")
    illus16(im); return im

def s_tradeoff(u, c):
    im = ground(u, 6); kicker(im, "SPORTS SCIENCE", u)
    tifo(im, "THE ANGLE-VELOCITY TRADE-OFF", W / 2, 260, size=54, s=pop(u - c.w("angle") + 0.1) if u > c.w("angle") - 0.1 else 0, name="avt")
    t1 = c.w("faster") - 0.1; k = sstep(t1, t1 + 2.4, u)
    d = ImageDraw.Draw(im)
    for i, (nm, v, col) in enumerate((("SPEED IN", 0.25 + 0.7 * k, GREEN), ("HOW SHARP THE TURN", 0.9 - 0.65 * k, RED))):
        y = 430 + i * 190; x0, x1 = 420, 1500
        d.rectangle([x0 + 10, y + 10, x1 + 10, y + 90], fill=(14, 17, 22)); d.rectangle([x0, y, x1, y + 80], fill=(40, 46, 58))
        d.rectangle([x0, y, x0 + (x1 - x0) * v, y + 80], fill=col); label(im, nm, x0 + 260, y - 34, size=32, bg=KT.CREAM, fg=INK, name="bar" + nm)
    srcline(im, "Source: Dos'Santos et al., Sports Medicine, 2018"); return im

def s_lean(u, c):
    """L18: front-on, the dribbler drops low and leans into the cut; a tilt line through him; LIKE A MOTORBIKE."""
    k = sstep(0.1, 1.5, u); p = mix7(run_pose(0.3, 1.6), P.CUT_LEAN, k)
    J = skeleton7(p, (-12, 0), yaw=90); cam = front_cam(-12, 0, d=5.0, foc=1500, cy=620)
    im = scene3d(cam, [(J, KIT["drib"], "drib")]); d = ImageDraw.Draw(im)
    if k > 0.5:
        a = cam.p(J["head"])[:2]; g = cam.p([J["pelvis"][0], 0, J["pelvis"][2]])[:2]
        mid = ((J["ankL"] + J["ankR"]) / 2); f = cam.p([mid[0], 0, mid[2]])[:2]; drawn_line(d, [f, a], sstep(0.5, 1, k), col=YEL, w=8)
    if u > c.w("lean") - 0.1: stamp(im, "LEAN", u - c.w("lean") + 0.1, 520, 260, size=70, bg=YEL, fg=INK, name="lean")
    if u > c.w("drop") - 0.1: stamp(im, "DROP LOW", u - c.w("drop") + 0.1, 520, 390, size=50, bg=KT.CREAM, fg=INK, name="drop")
    if u > c.w("motorbike") - 0.1: stamp(im, "LIKE A MOTORBIKE IN A CORNER", u - c.w("motorbike") + 0.1, 1300, 820 - 40, size=46, bg=GREEN, name="moto")
    illus16(im); return im

def s_skid(u, c):
    """L19-L20: the full cut from above, the outside foot goes, he skids down on his hip, the ball runs on."""
    t = 1.25 + min(u, 3.0) * 0.45 if u < c.ls("L20") else 1.25 + min(c.ls("L20"), 3.0) * 0.45 + (u - c.ls("L20")) * 0.05
    J, b = drib_at(t, t_cut=1.6, slip=True); cam = turn_cam(u)
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)]); d = ImageDraw.Draw(im); cone(d, cam, CONE[0] + 0.6, CONE[1] - 0.6)
    if u > c.w("turn") - 0.1: stamp(im, "YOU MAKE THE TURN", u - c.w("turn") + 0.1, 520, 260, size=48, bg=GREEN, name="turn")
    if u > c.w("next") - 0.1: stamp(im, "NOT THE NEXT STEP", u - c.w("next") + 0.1, 1400, 260, size=48, bg=RED, name="next")
    tb = c.w("bill", key="L20") - 0.1
    if u > tb: stamp(im, "THE BILL FOR THE TURN", u - tb, W / 2, 770, size=64, bg=YEL, fg=INK, name="bill")
    illus16(im); return im

# ================================================================== CHAPTER: BELLINGHAM
def fig_fixed(im, J, kit, cx, base_y, sc=1.0, name="fx"):
    """One 3D man, full body, at a FIXED scale (so he doesn't grow or shrink as he moves), feet on base_y."""
    from fig3d_snap import Cam
    cam = Cam([-11.3, 1.0, 5.0], [-11.3, 0.8, 0], fov=40, W=700, H=700, cy=350); L = Image.new("RGBA", (700, 700), (0, 0, 0, 0))
    draw_men7(L, cam, [(J, kit, name)], text=False, boxes=False)
    a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; L = Image.fromarray(a)
    L = L.resize((int(700 * sc), int(700 * sc)), Image.LANCZOS); gy = cam.p([-11.3, 0.0, 0])[1] * sc
    KT.flat_shadow(im, L, cx - L.width / 2, base_y - gy); comp(im, L, cx - L.width / 2, base_y - gy)
    reg("fx:fig", (cx - L.width / 2, base_y - gy, cx + L.width / 2, base_y))
def s_bell(u, c):
    """L21-L22: his cut-out, then three 3D cards: a block, a stretch pass, a shot, each ending on the grass."""
    im = ground(u, 7); fig_fixed(im, bell_lunge(max(0.0, u - 0.4) * 0.8, t_down=1.8)[0], KIT["bellrm"], 420, 840, 1.1)
    tifo(im, "JUDE BELLINGHAM", 360, 240, size=40, s=pop(u - 0.3), name="bname")
    t0 = c.ls("L22") + 0.4
    for i, (t, pz) in enumerate((("BLOCK", P.LUNGE_DOWN), ("PASS", P.LUNGE), ("SHOT", P.OH_LAND))):
        tt = t0 + 0.45 * i
        if u < tt: continue
        J = skeleton7(pz, (0, 0), yaw=0); Lm = mini(J, KIT["bell"], 240, [J["pelvis"][0] + 0.3, 1.1, 4.0], [J["pelvis"][0] + 0.3, 0.5, 0], name="b%d" % i)
        cx = 920 + i * 330; panel(im, (cx - 150, 330, cx + 150, 640)); comp(im, Lm, cx - Lm.width / 2, 610 - Lm.height)
        tifo(im, t, cx, 700, size=38, name="bb" + t)
    tt = c.w("everything", key="L22") - 0.1
    if u > tt: stamp(im, "EVERYTHING AT THE BALL", u - tt, 1250, 250, size=50, bg=RED, name="ev")
    if u > t0: d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; d.text((SAFE[2] - d.textlength(t, font=f), 760), t, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im

def scoreboard(im, a, sa, b, sb, clock=None, sub=None, y=470, s=1.0):
    f = AN(120); d = ImageDraw.Draw(im); w1 = 560; x0 = W / 2 - w1 - 140
    d.rectangle([x0 + 16, y - 100 + 16, W - x0 + 16, y + 100 + 16], fill=(14, 17, 22)); d.rectangle([x0, y - 100, W - x0, y + 100], fill=KT.CREAM)
    d.rectangle([W / 2 - 140, y - 100, W / 2 + 140, y + 100], fill=(14, 17, 22))
    for t, cx in ((a, x0 + w1 / 2), (b, W - x0 - w1 / 2)):
        ff = PX(64); tw = d.textlength(t, font=ff)
        while tw > w1 - 40: ff = PX(ff.size - 2); tw = d.textlength(t, font=ff)
        d.text((cx - tw / 2, y - 42), t, font=ff, fill=INK)
    sc = f"{sa}-{sb}"; tw = d.textlength(sc, font=f); d.text((W / 2 - tw / 2, y - 92), sc, font=f, fill=WHITE)
    reg("label:score", (x0, y - 100, W - x0, y + 100))
    if clock: tifo(im, clock, W / 2, y + 160, size=50, bg=RED, fg=WHITE, edge=None, name="clock")
    if sub: label(im, sub, W / 2, y - 170, size=34, bg=(14, 17, 22), fg=WHITE, name="sub")
def s_score(u, c):
    im = ground(u, 8); kicker(im, "EURO 2024 · ROUND OF 16 · 30 JUNE 2024", u)
    t9 = c.w("ninety") - 0.4; k = sstep(t9 - 1.2, t9, u); mins = 88 + int(7 * k) if u < t9 + 0.01 else 95
    clk = f"{mins}'" if mins <= 90 else f"90+{mins - 90}'"
    scoreboard(im, "ENGLAND", 0, "SLOVAKIA", 1, clock=clk, sub="GELSENKIRCHEN"); srcline(im, "Sources: UEFA match report via Wikipedia; Sky Sports")
    return im

def oh_at(t):
    """Overhead kick: he jumps back from x=-8 towards his own half... facing away from goal (yaw 180), kicks, lands flat."""
    if t < 0.35: p = mix7(P.STAND, P.OH_JUMP, ease(t / 0.35))
    elif t < 0.7: p = mix7(P.OH_JUMP, P.OH_KICK, ease((t - 0.35) / 0.35))
    elif t < 1.2: p = mix7(P.OH_KICK, P.OH_LAND, ease((t - 0.7) / 0.5))
    else: p = P.OH_LAND
    return skeleton7(p, (-8.2, -0.6), yaw=180)
def oh_ball(t):
    a = np.array([-11.5, 2.6, -2.0]); c_ = np.array([-8.3, 2.1, -0.6]); g = np.array([0.4, 1.6, -1.2])
    if t < 0.62: u = t / 0.62; return a + (c_ - a) * u, None

    u = min(1, (t - 0.62) / 0.5); p = c_ + (g - c_) * u
    if u >= 1: p = g + np.array([0.6, -min(1.5, (t - 1.12) * 4), 0])
    return p, [c_ + (p - c_) * i / 10 for i in range(11)]
def s_overhead(u, c):
    t_k = c.w("overhead") - 0.1; t = 0.62 + (u - t_k) * 0.6
    b, tr = oh_ball(max(-1.5, t)); t = max(0.0, t); J = oh_at(t)
    K = keeper_at(TC - 0.5 if t < 0.8 else TC + (t - 0.8), -1.2, TC + 0.05)
    cam = cam16([-12.8, 1.5, 4.2], [-7.0, 1.1, -0.6], foc=1250, cy=560)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["bell"], "bell")], [(b, tr)])
    if u > c.w("upside") - 0.1: stamp(im, "UPSIDE DOWN", u - c.w("upside") + 0.1, 460, 260, size=52, bg=YEL, fg=INK, name="ud")
    if u > c.w("one") - 0.1: stamp(im, "ENGLAND 1-1 SLOVAKIA", u - c.w("one") + 0.1, 1350, 260, size=52, bg=GREEN, name="11")
    if u > c.w("extra") - 0.1: stamp(im, "2-1 AFTER EXTRA TIME (KANE)", u - c.w("extra") + 0.1, 1350, 380, size=44, bg=KT.CREAM, fg=INK, name="21")
    illus16(im); return im

def s_flat(u, c):
    J = oh_at(2.0); b, _ = oh_ball(2.0); p = J["pelvis"]; k = sstep(0, c.D, u)
    cam = cam16([p[0] - 3.0 + 0.6 * k, 1.3 - 0.2 * k, p[2] + 3.2 - 0.5 * k], [p[0] + 1.0, 0.2, p[2]], foc=1300, cy=560)
    im = scene3d(cam, [(J, KIT["bell"], "bell")], [(b, None)])
    if u > c.w("nobody") - 0.1: stamp(im, "NOBODY LANDS ON THEIR FEET", u - c.w("nobody") + 0.1, 520, 230, size=44, bg=KT.CREAM, fg=INK, name="nb")
    if u > c.w("fall") - 0.1: stamp(im, "THE FALL IS PART OF THE MOVE", u - c.w("fall") + 0.1, 520, 330, size=44, bg=GREEN, name="part")
    illus16(im); return im

def s_columns(u, c):
    im = ground(u, 9); d = ImageDraw.Draw(im)
    for i, (h, t, wd, good) in enumerate((("STAY UP", "MISS", "stay", False), ("REACH IT", "GOAL", "reach", True))):
        tt = c.w(wd) - 0.1; cx = 620 + i * 680
        if u < 0.1 + 0.25 * i: continue
        panel(im, (cx - 280, 260, cx + 280, 760)); tifo(im, h, cx, 340, size=56, bg=KT.CREAM, edge=GREEN if good else RED, name="ch" + h)
        if u < tt: continue
        k = min(1, (u - tt - 0.3) / 0.25)
        if k > 0:
            if good: tick(ImageDraw.Draw(im), cx, 520, 140, GREEN)
            else: cross(ImageDraw.Draw(im), cx, 520, 140, RED, k)
            big_text(im, t, cx, 680, 70, fg=GREEN if good else RED, name="cr" + t)
    if u > c.w("land") - 0.1: stamp(im, "LAND BADLY", u - c.w("land") + 0.1, 1300, 840 - 40, size=40, bg=RED, name="lb")
    return im

def s_fair(u, c):
    im = ground(u, 10); kicker(im, "CAUGHT IN PART 1 ITSELF", u)
    L = ccard("arsenal", 1100, 50); put_ccard(im, L, u - 0.1, W / 2 - L.width / 2, 300, "fair")
    if u > c.w("arsenal") - 0.1: stamp(im, "FAIR", u - c.w("arsenal") + 0.1, 1560, 260, size=80, bg=GREEN, name="fairs")
    if u > c.w("not") - 0.1: stamp(im, "NOT EVERY TIME", u - c.w("not") + 0.1, 700, 700, size=56, bg=KT.CREAM, fg=INK, name="net")
    if u > c.w("needs") - 0.1: stamp(im, "WHEN IT NEEDS EVERYTHING", u - c.w("needs") + 0.1, 1260, 810, size=48, bg=YEL, fg=INK, name="needs")
    return im

def s_passjoke(u, c):
    """L28: the joke comment; a 3D man lying on the grass, pointing for the ball back."""
    J = skeleton7(P.LIE_POINT, (-12, 0), yaw=0); cam = cam16([-11.6, 1.3, 4.6], [-11.6, 0.3, 0], foc=1400, cy=700)
    b = np.array([-12 + 3.2 - 0.6 * min(u, 3), 0.11, 0.2])
    im = scene3d(cam, [(J, KIT["drib"], "drib")], [(b, None)])
    L = ccard("passjoke", 1040, 46); put_ccard(im, L, u - 0.1, W / 2 - L.width / 2, 210, "pj")
    if u > c.w("allow") - 0.1: stamp(im, "WE'LL ALLOW IT", u - c.w("allow") + 0.1, 1480, 820 - 30, size=50, bg=GREEN, name="allow")
    illus16(im); return im

# ================================================================== CHAPTER: THE DOUBTERS (17 Dec)
DOUBTERS = ["bs", "flawed", "hardly", "arsenal", "lottery", "hojlund", "sevengoals"]
def s_doubt(u, c):
    """X1: the push-back, all at once (7 shown; the 8th is left out for a racist line)."""
    im = ground(u, 26); kicker(im, "NOT CONVINCED", u, col=RED)
    grid(im, u, ["bs", "flawed", "hardly", "arsenal", "hojlund"], (110, 236, 1810, 880), 3, 32, [0.05 + 0.12 * i for i in range(5)])   # the two long ones get their own scenes (X3, X5)
    if u > 0.3: label(im, "8 OF YOU", 1640, 196, size=34, bg=RED, fg=WHITE, name="d8")
    return im
def s_flawed(u, c):
    im = ground(u, 27); kicker(im, "FLAWED TECHNIQUE?", u, col=RED)
    L = ccard("flawed", 1300, 50); put_ccard(im, L, u - 0.05, 200, 250, "fl")
    R = ccard("howflawed", 1100, 46); tr = c.w("if") - 0.2; put_ccard(im, R, u - tr, 330, 270 + L.height, "hf")
    if u > c.w("skill") - 0.1: stamp(im, "IF IT GOES IN: A SKILL", u - c.w("skill") + 0.1, 1400, 800, size=48, bg=YEL, fg=INK, name="sk")
    return im
def s_lottery(u, c):
    im = ground(u, 28); kicker(im, "\"BASICALLY A LOTTERY\"", u, col=RED)
    L = ccard("lottery", 1600, 38); put_ccard(im, L, u - 0.05, W / 2 - L.width / 2, 240, "lot")
    if u > c.w("lottery") - 0.1: stamp(im, "LOTTERY?", u - c.w("lottery") + 0.1, 1640, 200, size=54, bg=RED, rot=4, name="lo")
    return im
def s_hardly(u, c):
    im = ground(u, 29); kicker(im, "HE WENT AND CHECKED", u, col=RED)
    L = ccard("hardly", 1300, 52); put_ccard(im, L, u - 0.05, W / 2 - L.width / 2, 300, "hd")
    if u > c.w("hardly") - 0.1: stamp(im, "HE HARDLY FALLS?", u - c.w("hardly") + 0.1, 1380, 760, size=56, bg=RED, name="hf2")
    return im
def s_rate(u, c):
    """X5: two comment sections side by side: DON'T RATE HIM | DEFEND HIM."""
    im = ground(u, 30)
    tifo(im, "DON'T RATE HIM", 520, 200, size=40, bg=KT.CREAM, edge=RED, name="r1")
    feed(im, u, c.D, ["sevengoals", "hojlund", "bs"], (110, 250, 930, 880), 30)
    tl = c.w("some", nth=1) - 0.2
    if u > tl:
        tifo(im, "DEFEND HIM", 1400, 200, size=40, bg=KT.CREAM, edge=GREEN, name="r2", s=pop(u - tl))
        feed(im, u - tl, c.D - tl, ["hater", "dontcare", "versatile", "loveman"], (990, 250, 1810, 880), 30, indent=50)
    return im
def s_notes(u, c):
    """X6: the comments about our 3D, and our real reply (working on it!). AI/Claude comments cut (Harry, 17 Dec)."""
    im = ground(u, 31); kicker(im, "YOUR NOTES ON US", u)
    feed(im, u, c.D, ["animations", "cartoonist", "us_working"], (110, 236, 1300, 880), 36)
    if u > c.w("arms") - 0.1: stamp(im, "ARMS + ELBOWS", u - c.w("arms") + 0.1, 1570, 360, size=46, bg=RED, name="ae")
    if u > c.w("working") - 0.1: stamp(im, "WORKING ON IT", u - c.w("working") + 0.1, 1570, 500, size=50, bg=GREEN, name="woi")
    return im
def s_top(u, c):
    """X7: the top comment (103 likes) and the other one that liked the graphics (the two AI replies are cut: Harry, 17 Dec)."""
    im = ground(u, 32); kicker(im, "THE TOP COMMENT ON PART 1", u)
    tl = c.w("hundred") - 0.1; L = ccard("top", 1230, 40, glow=u > tl); put_ccard(im, L, u - 0.05, 110, 236, "top")
    y2 = 236
    for i, cid in enumerate(("fantastic", "us_love")):
        R = ccard(cid, 460 - (40 if i else 0), 30); put_ccard(im, R, u - 0.9 - 0.25 * i, 1370 + (40 if i else 0), y2, cid); y2 += R.height + 14
    if u > tl: stamp(im, "103 LIKES", u - tl, 1590, 750, size=56, bg=RED, name="l103")
    if u > c.w("thank") - 0.1: stamp(im, "THANK YOU", u - c.w("thank") + 0.1, 1590, 835, size=40, bg=GREEN, name="ty")
    return im
REST = ["everytime", "askmbappe", "mbappetoo", "mbappesilp", "dorgu", "sliding", "aesthetics", "plantfoot", "ronaldo", "ronaldoreply", "bruhh"]
def s_rest(u, c):
    """J1: the questions, theories and jokes: short ones, a grid, all readable."""
    im = ground(u, 33); kicker(im, "QUESTIONS, THEORIES, JOKES", u)
    grid(im, u, REST, (110, 236, 1810, 880), 4, 30, [0.1 + 0.14 * i for i in range(len(REST))])
    if u > c.w("read") - 0.1: stamp(im, "WE READ THOSE TOO", u - c.w("read") + 0.1, 1560, 196, size=40, bg=GREEN, name="rt")
    return im

# ================================================================== CHAPTER: THE PENALTY
def s_penq(u, c):
    im = ground(u, 11); kicker(im, "THE BEST QUESTION IN THE THREAD", u)
    tq = c.w("why") - 0.15
    if u < tq + 0.2: big_text(im, "THE BEST QUESTION", W / 2, 480, 150, fg=WHITE, name="bq", alpha=1 - sstep(tq - 0.1, tq + 0.2, u))
    L = ccard("penq", 1100, 56); put_ccard(im, L, u - tq, W / 2 - L.width / 2, 420, "penq")
    return im
def s_terry_name(u, c):
    im = ground(u, 12)
    Q = ccard("penq", 1240, 34); comp(im, Q, W / 2 - 620, 210); reg("label:card:q", (W / 2 - 620, 210, W / 2 + 620, 210 + Q.height))
    L = ccard("terry", 1170, 46); put_ccard(im, L, u - 0.05, W / 2 - 550, 230 + Q.height, "terry")
    tt = c.w("john") - 0.1
    if u > tt: stamp(im, "JOHN TERRY", u - tt, W / 2, 760, size=110, bg=KT.CREAM, fg=INK, name="jt")
    return im
def s_moscow(u, c):
    im = ground(u, 13); kicker(im, "21 MAY 2008 · LUZHNIKI STADIUM, MOSCOW", u)
    tc = c.w("champions") - 0.1
    if u < tc + 0.2:
        al = sstep(0.0, 0.3, u) * (1 - sstep(tc - 0.1, tc + 0.2, u))
        big_text(im, "MOSCOW", W / 2, 430, 190, fg=WHITE, name="msk", alpha=al)
        if u > c.w("may") - 0.15: big_text(im, "21 MAY 2008", W / 2, 640, 110, fg=YEL, name="date", alpha=al)
    if u > tc: tifo(im, "CHAMPIONS LEAGUE FINAL", W / 2, 260, size=54, s=pop(u - c.w("champions") + 0.1), name="clf")
    if u > c.w("chelsea") - 0.1: scoreboard(im, "CHELSEA", 1, "MAN UNITED", 1, clock="AFTER EXTRA TIME" if u > c.w("extra") - 0.1 else None, y=520)
    srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_shootout(u, c):
    im = ground(u, 14); d = ImageDraw.Draw(im)
    tifo(im, "PENALTIES", W / 2, 230, size=58, s=pop(u), name="pens")
    if u > c.w("four") - 0.1: big_text(im, "4 - 4", W / 2, 440, 170, fg=WHITE, name="44")
    if u > c.w("fifth") - 0.1:
        g = 0.5 + 0.5 * math.sin(u * 7); x, y = W / 2, 640
        d.ellipse([x - 60 - 14 * g, y - 60 - 14 * g, x + 60 + 14 * g, y + 60 + 14 * g], fill=YEL); d.ellipse([x - 50, y - 50, x + 50, y + 50], fill=(18, 64, 160))
        label(im, "CHELSEA'S 5TH: TERRY", W / 2, 750, size=36, bg=(14, 17, 22), fg=WHITE, name="c5")
    if u > c.w("win") - 0.1: stamp(im, "SCORE = CHAMPIONS", u - c.w("win") + 0.1, 1460, 640, size=52, bg=GREEN, name="win")
    return im

SPOT = (-11.0, 0.0)
def terry_at(t, t_plant):
    """Penalty from the spot: a short slow run-up along +x, plant at t_plant, the standing foot slides, he sits down."""
    x0 = SPOT[0] - 3.2
    if t < t_plant - 0.15: x = x0 + 2.6 * (t / max(0.2, t_plant - 0.15)) if t > 0 else x0; p = run_pose(t, 1.0) if t > 0 else P.STAND; p = mix7(P.STAND, p, min(1, max(t, 0) / 0.3))
    elif t < t_plant: x = x0 + 2.6 + 0.25 * (t - t_plant + 0.15) / 0.15; p = mix7(run_pose(t_plant - 0.15, 1.0), P.P_PLANT, ease((t - t_plant + 0.15) / 0.15))
    else:
        v = t - t_plant; x = x0 + 2.85 + 0.25 * min(1, v / 0.3)
        p = mix7(P.P_PLANT, P.P_SLIP, ease(v / 0.18)) if v < 0.18 else mix7(P.P_SLIP, P.P_SIT, ease((v - 0.18) / 0.55))
    return skeleton7(p, (x, SPOT[1] + 0.25), yaw=0)
def pen_ball(t, t_plant):
    s = np.array([SPOT[0], 0.11, SPOT[1]]); post = np.array([0.0, 1.0, 3.66 + 0.12])
    tk = t_plant + 0.12
    if t < tk: return s, None
    u = (t - tk) / 0.55
    if u <= 1: p = s + (post - s) * u; p[1] = 0.11 + (1.0 - 0.11) * u + 0.3 * math.sin(math.pi * u); return p, [s + (p - s) * i / 8 for i in range(9)]
    v = t - tk - 0.55; return post + np.array([-2.2 * v, -min(0.89, 2.5 * v * v + 0.4 * v), 3.5 * v]), None
def s_pen3d(u, c):
    """L33-L34: from behind Terry: run-up, plant, the standing foot slides (on 'goes'), the ball hits the outside of the post."""
    t_plant = c.w("goes") - 0.2; t = u
    J = terry_at(t, t_plant); b, tr = pen_ball(t, t_plant); K = keeper_at(TC - 0.6 if t < t_plant + 0.1 else TC + (t - t_plant - 0.1), -2.6, TC + 0.02)
    slow = sstep(t_plant - 0.4, t_plant, u)
    cam = cam16([SPOT[0] - 6.5 + 1.5 * slow, 1.7, SPOT[1] - 1.8 + 0.4 * slow], [0.0, 1.0, 0.8], foc=1250 + 200 * slow, cy=520)
    im = scene3d(cam, [(K, KIT["keeper"], "keeper"), (J, KIT["terry"], "terry")], [(b, tr)])
    if u > c.w("plants") - 0.1: stamp(im, "PLANTS", u - c.w("plants") + 0.1, 460, 260, size=50, bg=KT.CREAM, fg=INK, name="pl")
    if u > c.w("goes") - 0.05: stamp(im, "SLIP", u - c.w("goes") + 0.05, 460, 380, size=80, bg=RED, name="slip")
    tp = c.ls("L34") + c.w("post", key="L34") - c.ls("L34") - 0.1
    if u > tp: stamp(im, "OUTSIDE OF THE POST", u - tp, 1400, 260, size=52, bg=YEL, fg=INK, name="post")
    if u > c.w("wide", key="L34") - 0.1: stamp(im, "WIDE", u - c.w("wide", key="L34") + 0.1, 1400, 380, size=60, bg=RED, name="wide")
    kicker(im, "CHELSEA'S 5TH PENALTY · 4-4", u)
    illus16(im); return im
def s_final(u, c):
    im = ground(u, 15); kicker(im, "MAN UNITED WIN ON PENALTIES", u)
    if u > c.w("six") - 0.1: scoreboard(im, "MAN UNITED", 6, "CHELSEA", 5, y=470)
    if u > c.w("van") - 0.1: tifo(im, "VAN DER SAR SAVES FROM ANELKA", W / 2, 720, size=46, bg=GREEN, fg=WHITE, edge=None, s=pop(u - c.w("van") + 0.1), name="vds")
    srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_panenka(u, c):
    im = ground(u, 16); kicker(im, "JOHN TERRY, ON THE BUILD-UP", u)
    q = "“We'd been doing that for two weeks at the training ground, and I'd been dinking them down the middle like the panenka!”"
    f = PB(54); lines = wrap(q, f, 1400); d = ImageDraw.Draw(im); k = sstep(0, 0.4, u)
    panel(im, (220, 290, 1700, 330 + 74 * len(lines) + 70))
    for i, ln in enumerate(lines): d.text((270, 340 + i * 74), ln, font=f, fill=KT.CREAM if k >= 1 else (int(250 * k), int(246 * k), int(236 * k)))
    reg("label:quote", (220, 290, 1700, 330 + 74 * len(lines) + 70))
    if u > c.w("two") - 0.1: stamp(im, "2 WEEKS OF CHIPS", u - c.w("two") + 0.1, 1450, 800 - 20, size=50, bg=YEL, fg=INK, name="chips")
    srcline(im, "Source: Goal, 1 May 2020"); return im

# ================================================================== CHAPTER: THE PRICE
def split(u, lab=(None, None), stamps=()):
    """Left: our Cunha on the grass after a goal. Right: our Terry sat by the spot. Each in its own panel."""
    im = ground(u, 17)
    J, K, b, tr = cunha_shot(TC + 0.9); p = J["pelvis"]
    L1 = mini(J, KIT["cunha"], 300, [p[0] - 0.5, 1.2, p[2] + 4.2], [p[0] + 0.2, 0.4, p[2]], name="lc")
    T = terry_at(3.0, 0.5); q = T["pelvis"]; L2 = mini(T, KIT["terry"], 300, [q[0] + 0.3, 1.2, q[2] + 4.2], [q[0] + 0.3, 0.4, q[2]], name="lt")
    for i, (Lm, nm, sub) in enumerate(((L1, "CUNHA", "AT FULL SPEED"), (L2, "TERRY", "FROM A STANDING START"))):
        cx = 520 + i * 880; panel(im, (cx - 340, 260, cx + 340, 700)); comp(im, Lm, cx - Lm.width / 2, 650 - Lm.height)
        tifo(im, nm, cx, 300, size=44, name="sp" + nm); label(im, sub, cx, 740, size=30, bg=(14, 17, 22), fg=WHITE, name="sub" + nm)
    for t, side, txt, col in stamps:
        if u > t: stamp(im, txt, u - t, 520 + side * 880, 470, size=52, bg=col, fg=INK if col in (YEL, KT.CREAM) else WHITE, name="ss" + txt)
    d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; d.text((SAFE[2] - d.textlength(t, font=f), 150), t, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im
def s_why(u, c): return split(u)
def s_buys(u, c):
    im = ground(u, 18); kicker(im, "WHAT THE FALL BUYS", u)
    for i, (wd, t) in enumerate((("speed", "SPEED"), ("reach", "REACH"), ("angle", "ANGLE"))):
        tt = c.w(wd) - 0.1
        if u < tt: continue
        cx = 420 + i * 540; panel(im, (cx - 220, 300, cx + 220, 700)); big_text(im, t, cx, 420, 80, fg=KT.CREAM, name="by" + t)
        if u > tt + 0.25: tick(ImageDraw.Draw(im), cx, 580, 120, GREEN)
    if u < c.w("speed") - 0.1:
        for i, (wd, t) in enumerate((("cunha", "CUNHA"), ("bellingham", "BELLINGHAM"), ("dribbler", "A DRIBBLER"))):
            tt = c.w(wd) - 0.1
            if u > tt: stamp(im, t, u - tt, 420 + i * 540, 500, size=56, bg=KT.CREAM, fg=INK, name="who" + t)
        if u > c.w("moving") - 0.1: stamp(im, "ALL MOVING FAST", u - c.w("moving") + 0.1, W / 2, 700, size=56, bg=GREEN, name="mf")
    return im
def s_nothing(u, c):
    im = ground(u, 19); kicker(im, "ON A PENALTY", u, col=RED)
    for i, (wd, t) in enumerate((("still", "THE BALL IS STILL"), ("nobody", "NOBODY CLOSING YOU"), ("nothing", "NOTHING TO REACH"))):
        tt = c.w(wd) - 0.1 if i else min(c.w(wd) - 0.1, 0.35)     # the first row lands as the line starts (no empty frame)
        if u < tt: continue
        y = 300 + i * 150; panel(im, (420, y - 55, 1500, y + 55)); d = ImageDraw.Draw(im)
        cross(d, 500, y, 60, RED, min(1, (u - tt) / 0.2)); d.text((580, y - 34), t, font=PX(50), fill=KT.CREAM); reg("label:n" + t, (420, y - 55, 1500, y + 55))
    if u > c.w("buys") - 0.1: stamp(im, "THE SLIP BUYS NOTHING", u - c.w("buys") + 0.1, W / 2, 790, size=62, bg=RED, name="bn")
    return im
def s_verdict(u, c):
    return split(u, stamps=((c.w("price") - 0.1, 0, "THE PRICE OF A GOAL", GREEN), (c.w("just") - 0.1, 1, "JUST A SLIP", RED)))
def s_terry_end(u, c):
    T = terry_at(1.5, 0.5); q = T["pelvis"]; k = sstep(0, c.D, u); b, _ = pen_ball(9.0, 0.5)
    cam = cam16([q[0] + 3.2 - 0.8 * k, 1.2, q[2] + 3.6 - 0.9 * k], [q[0], 0.4, q[2]], foc=1300 + 180 * k, cy=560)
    im = scene3d(cam, [(T, KIT["terry"], "terry")], [])
    if u > c.w("biggest") - 0.1: stamp(im, "THE BIGGEST NIGHT OF HIS CAREER", u - c.w("biggest") + 0.1, 1440, 230, size=44, bg=KT.CREAM, fg=INK, name="big")
    illus16(im); return im
def s_dive(u, c):
    """D1-D2: a dive wants something from the referee; his falls want the ball (our reading). Pays off the hook."""
    im = ground(u, 21); kicker(im, "OUR READING", u)
    rows = ((0, "A DIVE", "WANTS THE REFEREE", RED, 0.1, c.w("referee", key="D1") - 0.1),
            (1, "HIS FALLS", "WANT THE BALL", GREEN, c.w("bellingham", key="D2") - 0.1, c.w("ball", key="D2") - 0.1))
    for i, h, t, col, t_in, t_ans in rows:
        if u < t_in: continue
        cx = 620 + i * 680; panel(im, (cx - 300, 260, cx + 300, 780)); tifo(im, h, cx, 330, size=56, bg=KT.CREAM, edge=col, name="dh" + h)
        if i == 1:
            J, b = bell_lunge(9.0); Lm = mini(J, KIT["bellrm"], 120, [J["pelvis"][0], 0.9, 4.2], [J["pelvis"][0], 0.3, 0], name="dm")
            if Lm.width > 460: Lm = Lm.resize((460, int(Lm.height * 460 / Lm.width)), Image.LANCZOS)
            comp(im, Lm, cx - Lm.width / 2, 610 - Lm.height)
        else:
            d = ImageDraw.Draw(im); d.rounded_rectangle([cx - 46, 440, cx + 46, 560], 10, fill=(232, 40, 56)); d.rounded_rectangle([cx - 46, 440, cx + 46, 560], 10, outline=WHITE, width=4)
        if u > t_ans: stamp(im, t, u - t_ans, cx, 700, size=46, bg=col, fg=WHITE, name="da" + t)
    return im
def s_allwall(u, c):
    """Z1: every comment again, slowly, dimmed; part 1 in the middle: REAL, WORD FOR WORD."""
    im = ground(u, 34); wall_bg(im, 0.15 + 0.25 * sstep(0, c.D, u), dim=140)
    L = part1_card(700); comp(im, L, W / 2 - L.width / 2, 190); reg("label:card:p1", (W / 2 - L.width / 2, 190, W / 2 + L.width / 2, 190 + L.height))
    label(im, "PART 1", W / 2 - L.width / 2 + 90, 230, size=34, bg=RED, fg=WHITE, name="p1e")
    if u > c.w("word") - 0.1: stamp(im, "EVERY COMMENT: REAL, WORD FOR WORD", u - c.w("word") + 0.1, W / 2, 810, size=48, bg=YEL, fg=INK, name="real")
    return im
def s_end(u, c):
    """L42 + the end-screen hold: the question on the left, the right half clear for YouTube's end-screen boxes."""
    im = ground(u, 20)
    tifo(im, "WHO ELSE HITS THE DECK", 600, 360, size=60, s=pop(u - 0.1), name="e1")
    tifo(im, "ON PURPOSE?", 600, 470, size=60, bg=YEL, edge=RED, s=pop(u - 0.4), name="e2")
    if u > c.w("comments") - 0.1:
        L = comment_card("Part three might be yours.", None, who="YOU, IN THE COMMENTS", w=760, size=44); drop_card(im, L, u - c.w("comments") + 0.1, 600, 680, "end")
    return im

# ================================================================== the list (which scene starts on which line)
def build_list():
    _FAST.clear(); out = []
    def add(key, fn, at=None, name=None, nth=0, pre=0.12, **kw):
        if at is None: t = B.S(key) - pre
        elif isinstance(at, str): t = B.wt(key, at, nth) - pre
        else: t = at
        out.append(dict(start=round(max(0.0, t), 3), fn=fn, key=key, name=name or fn.__name__[2:] + "·" + key, **kw))
    # v5 opening: Bellingham x3, then one beat per player (each starts on his name; every beat over 1.2 s), the still, the hook, the proof
    t_pass = max(1.9, B.wt("H1", "pass") - 0.9); t_tack = max(t_pass + 1.4, B.wt("H1", "tackle") - 0.6)
    add("H1", s_open_shot, at=0.0); add("H1", s_open_pass, at=t_pass, name="open_pass"); add("H1", s_open_tackle, at=t_tack, name="open_tackle")
    add("O1", s_o_cunha, at="matheus", pre=0.25)
    for w_, fn in (("kylian", s_o_mbappe), ("christian", s_o_pulisic), ("edin", s_o_dzeko), ("danny", s_o_welbeck)): add("O2", fn, at=w_, pre=0.03)   # on the name, with its caption
    add("O3", s_o_alaves); add("Q1", s_hookq); add("PR", s_proof)
    add("C1", s_names2); add("C3", s_welbeck); add("C4", s_bell_comment2); add("C5", s_reply); add("C6", s_noticed); add("C7", s_metoo); add("L05", s_question)
    add("L06", s_numbers); add("L07", s_recap3d); add("L08", s_forward); add("E1", s_explain); add("L09", s_landing); add("L10", s_dot)
    add("L13", s_three); add("L14", s_safe); add("L15", s_allin)
    add("L16", s_turn_setup); add("L17", s_tradeoff); add("L18", s_lean); add("L19", s_skid)
    add("L21", s_bell); add("L23", s_score); add("L24", s_overhead); add("L25", s_flat); add("L26", s_columns)
    add("X1", s_doubt); add("X2", s_flawed); add("X3", s_lottery); add("X4", s_hardly); add("L27", s_fair); add("X5", s_rate); add("X6", s_notes); add("X7", s_top)
    add("L28", s_passjoke); add("J1", s_rest)
    add("L29", s_penq); add("L30", s_terry_name); add("L31", s_moscow); add("L32", s_shootout); add("L33", s_pen3d); add("L35", s_final); add("L36", s_panenka)
    add("L37", s_why); add("L38", s_buys); add("L39", s_nothing); add("L40", s_verdict); add("L41", s_terry_end); add("D1", s_dive); add("Z1", s_allwall); add("L42", s_end)
    out.sort(key=lambda s: s["start"]); return out
