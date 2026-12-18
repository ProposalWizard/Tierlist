"""v56 LONG: "Why Does Everyone Fall For The Mbappé Chop?" (YouTube, 16:9, 1920x1080, 30 fps). The picture.

The Cunha formula (RUL-KIB-013) in the v32 Tifo print look (v32 long's kit32: flat chapter colour, grain, greyscale
cut-outs, chunky blocks). Every time comes from .recordings/v56-mbappe-chop/timings.json (timings.py), so Harry's voice
re-times everything. Our own 3D men (chop3d.py) are marked ILLUSTRATION. No match video, no AI or altered faces.

v3 (Harry's Frame.io notes on v2, 14 Dec 2026):
  0:06  the cold open is the Konsa chop where it happened (right edge of the box), Konsa #15, cleaner men, a 3D SLOW-MO
        through the trick with sound effects (the same slow-mo returns for Gvardiol and for the ??? chop)
  0:08  Mbappé full body with Tifo-style depth          0:09  pictures behind the name blocks
  0:15  the title drawn in by a pencil                  0:16  a rewind of the opening, out to defenders watching a TV,
                                                              the screen goes black and white with the headline
  0:24  the ??? structure: the Ronaldo reveal moves to the end, teased all the way through (lines.json)
  0:37  caption overlap      0:40 / 0:58 / 1:00  diagrams: the chops further into the box, no label overlaps
  0:58  Gvardiol in 3D       1:16  the slow-mo side view the right way round (broadcast side, attacking to screen-left)

  python3 build.py --list                   # the scene list with start, length (flags any shot under 1.2 s)
  python3 build.py --still 12.5 40          # full-size stills -> scratchpad/v56/still_*.jpg
  python3 build.py --events                 # the sound-effect cue list -> .recordings/v56-mbappe-chop/sfx_events.json
  python3 build.py --picture [--procs 4]    # each chapter rendered on its own and cached (sections/), then joined
Frames never touch the disk: each section pipes straight into ffmpeg."""
import hashlib, json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = os.path.join(HERE, "../../v32-raphinha-explainer/long")
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import core_long as K
from core_long import W, H, SAFE, WHITE, DARK, GREEN, RED, YEL, INK, PX, BOX, reg, sstep, eout, fade, pad, sized, paste_at, cam16, scene3d
import men3d
import kit32 as KT
import chop3d
from chop3d import Chop
from poses_snap import K_SET, K_DIVE_L, M_FOLD
from men3d import mix7, skeleton7, mirror as mirror_pose
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
from kit2 import brand_big

FPS = 30
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
SCR = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v56"
ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
RUN = os.environ.get("V56_RUN", REC)              # v7: V56_RUN=.recordings/v56-mbappe-chop/v7 (the clone voice) keeps v6's files untouched
TJ = json.load(open(RUN + "/timings.json")); LINES = TJ["lines"]; LB = {r["key"]: r for r in LINES}; TOTAL = TJ["total"]
def S(k): return LB[k]["start"]
def E(k): return LB[k]["start"] + LB[k]["dur"]
def _nw(x): return "".join(c for c in x.lower() if c.isalnum())
def wt(k, word, nth=0, end=False):
    """Absolute time the nth word of line k that starts with `word` is said (its end with end=True)."""
    key = _nw(word); hits = [(a, b) for w, a, b in LB[k]["words"] if _nw(w).startswith(key)]
    if not hits: print(f"!! {k}: no word '{word}'", file=sys.stderr); return S(k)
    a, b = hits[min(nth, len(hits) - 1)]; return S(k) + (b if end else a)
SFXEV = []                                         # (time, name, gain): the sound-effect cues, read by mix.py
def sfx(t, name, gain=1.0): SFXEV.append((round(t, 3), name, gain))

# ================================================================== the look: one flat colour per chapter (Tifo print)
CHAPTERS = []
for i, r in enumerate(LINES):
    if i == 0 or r["chapter"] != LINES[i - 1]["chapter"]: CHAPTERS.append((r["chapter"], 0.0 if i == 0 else E(LINES[i - 1]["key"]) + 0.1))
CH_T = [t for _, t in CHAPTERS]
def chapter_at(T): return max(i for i in range(len(CH_T)) if T >= CH_T[i] or i == 0)
KT.PALC[:] = [(18, 32, 74), (238, 228, 206), (36, 84, 170), (150, 28, 62), (22, 120, 72), (24, 24, 30)]
KT.CHAP[0] = chapter_at
K.SKY_FN[0] = lambda: KT.tifo_ground(lines=False).convert("RGB")
K.SKY_COL[0] = lambda: (KT.shade(KT.chap_col(), 0.86), KT.chap_col(), KT.shade(KT.chap_col(), 0.62))
T_REVEAL = wt("L34", "Cristiano")

# ================================================================== people, kits (v3: the real kits of each night)
_F = dict(look="mbappe")
# v5 skin (Harry, 14 Dec: "skin colours must match the real players"). Measured: the median skin pixel of a real photo,
# face area, skin-hue mask (scratchpad check, photos in .recordings): Mbappé Commons portrait lit side (203,141,106) / shade
# (125,84,62) -> the mid tone; Ronaldo Commons portrait (188,136,105); Gvardiol Commons photo (203,167,133); Konsa from the
# 9 Dec broadcast (mb-ref4, dark grade) (86,50,34) -> lifted for the grade. Florenzi, Raya, Ederson: no photo on disk, our reading.
SKIN = dict(mb=(158, 106, 78), konsa=(98, 63, 45), gva=(203, 167, 133), cr=(190, 140, 110), flo=(206, 162, 128), raya=(212, 170, 138), ederson=(192, 146, 116))
MBG = dict(_F, shirt=(20, 58, 44), shorts=(20, 58, 44), socks=(20, 58, 44), skin=SKIN["mb"], hair=(24, 18, 14), boots=(255, 120, 40), trim=(236, 236, 226))   # Real third, Arsenal away 9 Dec 2026
MBW = dict(_F, shirt=(246, 246, 248), shorts=(246, 246, 248), socks=(246, 246, 248), skin=SKIN["mb"], hair=(24, 18, 14), boots=(255, 120, 40))              # Real home, Feb 2025
KON = dict(_F, shirt=(204, 22, 40), sleeve=(246, 246, 248), shorts=(246, 246, 248), socks=(204, 22, 40), skin=SKIN["konsa"], hair=(20, 16, 12), boots=(20, 20, 20))   # Arsenal home
GVA = dict(_F, shirt=(122, 182, 230), shorts=(246, 246, 248), socks=(122, 182, 230), skin=SKIN["gva"], hair=(30, 22, 16), boots=(20, 20, 20))
CRG = dict(_F, shirt=(200, 204, 212), shorts=(200, 204, 212), socks=(200, 204, 212), skin=SKIN["cr"], hair=(30, 22, 16), boots=(250, 120, 40))           # Real away, Rome 2016
FLO = dict(_F, shirt=(128, 22, 38), shorts=(128, 22, 38), socks=(128, 22, 38), skin=SKIN["flo"], hair=(40, 30, 20), boots=(20, 20, 20))
SIL = dict(shirt=(16, 18, 24), shorts=(16, 18, 24), socks=(16, 18, 24), skin=(16, 18, 24), hair=(16, 18, 24), boots=(16, 18, 24))
OPP = dict(_F, shirt=(240, 240, 244), shorts=(30, 34, 44), socks=(240, 240, 244), skin=(180, 130, 100), hair=(30, 22, 16), boots=(20, 20, 20))
GK1 = dict(shirt=(40, 170, 150), shorts=(30, 34, 44), socks=(40, 170, 150), skin=SKIN["raya"], hair=(40, 30, 20), boots=(20, 20, 20))
GK2 = dict(shirt=(240, 196, 40), shorts=(30, 34, 44), socks=(240, 196, 40), skin=SKIN["ederson"], hair=(30, 22, 16), boots=(20, 20, 20))
men3d.SHIRT_TXT.update({"mbg": ((236, 236, 226), "10"), "mbw": ((30, 40, 80), "9"), "konsa": ((255, 255, 255), "15"), "gva": ((24, 34, 70), "24"),
                        "crg": ((30, 40, 80), "7"), "flo": ((250, 190, 60), "24"), "opp": ((30, 40, 80), "4"), "mb": ((30, 40, 80), "10")})
men3d.SHIRT_TXT.update({"wk": ((255, 255, 255), "15"), "wg": ((24, 34, 70), "24")})
# v6 (Harry 24 s: "player names instead of FOLLOW ... KONSA, GVARDIOL"): the watchers wear their names; FOLLOW stays elsewhere
BACKNAME = {"wk": "KONSA", "wg": "GVARDIOL"}
_ST = men3d.shirt_text
def _shirt_text(im, cam, J, who):
    if who not in BACKNAME: return _ST(im, cam, J, who)
    col, num = men3d.SHIRT_TXT[who]
    right = J["shoR"] - J["shoL"]; fw = np.cross([0, 1, 0], right); fw = fw / (np.linalg.norm(fw) + 1e-9)
    mid = (J["shoL"] + J["shoR"]) / 2; hip = (J["hipL"] + J["hipR"]) / 2
    view = cam.e - mid; view = view / np.linalg.norm(view)
    a = np.array(cam.p(J["shoL"])[:2]); b = np.array(cam.p(J["shoR"])[:2]); sw = np.linalg.norm(a - b); torso_px = cam.foc * 0.36 / cam.p(mid)[2]
    if sw < 26 or float(fw @ view) > -0.35: return
    if a[0] > b[0]: a, b = b, a
    ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); width = min(sw * 0.82, torso_px * 0.80)
    for t_, c3, wf in ((BACKNAME[who], mid * 0.80 + hip * 0.20, 0.86), (num, mid * 0.45 + hip * 0.55, 0.42)):
        L = men3d._word(t_, col); sc = width * wf / L.width
        L = L.resize((max(1, int(L.width * sc)), max(1, int(L.height * sc))), Image.LANCZOS).rotate(-ang, expand=True, resample=Image.BICUBIC)
        c = cam.p(c3); im.paste(L, (int(c[0] - L.width / 2), int(c[1] - L.height / 2)), L)
men3d.shirt_text = _shirt_text
KONSA, GVAR, ROME = chop3d.konsa(), chop3d.gvardiol(), chop3d.rome()
STAY = chop3d.konsa(stay=True, defend_v=6.0)
CUTS = {"mb": "/home/user/Tierlist/.recordings/faces/Kylian_Mbappe_cut.png", "cr": REC + "/cuts/ronaldo_rm.png",
        "mbfull": "/home/user/Tierlist/.recordings/v31/photos/cut_mbappe_strike.png"}
CREDIT = {"mb": "Photo: Wikimedia Commons", "cr": "Photo: Wikimedia Commons (2012)", "mbfull": "Photo: 2022 World Cup final, via web"}
_CC = {}
def cut(name, h, mono=True):
    key = (name, int(h), mono)
    if key not in _CC:
        L = K.trim(Image.open(CUTS[name]).convert("RGBA")); L = sized(L, int(h))
        if mono: L = KT.mono_cut(L)
        _CC[key] = pad(L, 12)
    return _CC[key]
def put_cut(im, name, h, cx, bottom, mono=True, shadow=True, cred=True, T=0.0):
    L = cut(name, h, mono); x = cx - L.width / 2; y = bottom - L.height + 6 * math.sin(T * 1.6)
    if shadow: KT.flat_shadow(im, L, x, y)
    im.alpha_composite(L, (int(x), int(y))); reg("cut:" + name, (x, y, x + L.width, y + L.height))
    if cred: credit(im, CREDIT[name], x + L.width - 10, min(H - 40, bottom - 36), "r")
def credit(im, t, x, y, anchor="l"):
    d = ImageDraw.Draw(im); f = PX(20); w = d.textlength(t, font=f); x = x - w if anchor == "r" else (x - w / 2 if anchor == "c" else x)
    if x + w > BADGE[0] - 10 and y + 26 > BADGE[1] - 10: y = BADGE[1] - 40          # v5: never under the badge (bottom right)
    d.text((x, y), t, font=f, fill=(236, 236, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (x, y, x + w, y + 26))
def ground(): return KT.tifo_ground()
def name_tag(im, key, name, col, a=1.0, num=None):
    """v6 (Harry 0.0 s: "a Pro Clubs style name tag floating over Mbappé's head"): a dark tag, a kit-colour edge, the name
    (and number), a pointer down to his head. Reads the head box draw_clean registered this frame."""
    b = BOX.get("head:" + key)
    if not b or a <= 0.01: return
    f = PX(34); g = PX(26); dd = ImageDraw.Draw(im); w = dd.textlength(name, font=f) + (dd.textlength(num, font=g) + 18 if num else 0)
    L = Image.new("RGBA", (int(w) + 52, 66), (0, 0, 0, 0)); d = ImageDraw.Draw(L); cw = int(w) + 46
    d.rounded_rectangle([0, 0, cw, 50], 9, fill=(14, 17, 22, 230)); d.rounded_rectangle([0, 0, 10, 44], 4, fill=tuple(col) + (255,))
    d.text((22, 6), name, font=f, fill=WHITE)
    if num: d.text((22 + dd.textlength(name, font=f) + 14, 11), num, font=g, fill=(255, 205, 60))
    d.polygon([(cw / 2 - 11, 50), (cw / 2 + 11, 50), (cw / 2, 62)], fill=(14, 17, 22, 230))
    if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
    cx = (b[0] + b[2]) / 2; y = b[1] - 66 + 6 * (1 - a)
    im.alpha_composite(L, (int(cx - cw / 2), int(y))); reg("label:tag" + key, (cx - cw / 2, y, cx + cw / 2, y + 58))
BADGE = (W - 250, H - 74, W - 22, H - 22)          # v5 (Harry: "the Knowitball badge ... bottom left or the bottom right"): bottom right, small
def ink(): return KT.NAVY if KT.is_light(KT.chap_col()) else KT.CREAM
def illus(im): K.illus(im, y=150)
_SILC = {}
def mystery_sil(h, q=True):
    """The Ronaldo photo as a black silhouette, a "?" fully inside the body."""
    if (h, q) not in _SILC:
        S_ = K.silhouette(cut("cr", h, mono=False))
        if q: qx, qy, g = K.fit_q(S_, margin=max(8, h // 60), top=max(60, h // 4)); S_ = S_.copy(); S_.alpha_composite(g, (int(qx), int(qy)))
        _SILC[(h, q)] = K.outline2(S_, 5)
    return _SILC[(h, q)]

# ================================================================== cleaner 3D men (note 0:06: "clean up the models a little")
SEGS = men3d.SEGS
def draw_clean(im, cam, men, outline_=True, text=True, boxes=True):
    """men3d.draw_men7, tidied: a thinner ink outline, a soft two-step contact shadow, a lit edge on every limb (round, not
    flat), white sleeves where the kit has them, and the shirt number on the back (men3d.SHIRT_TXT)."""
    d = ImageDraw.Draw(im, "RGBA"); items = []
    if NECK[0]: men = [(neck_fix(J), kt, name) for J, kt, name in men]
    for J, kt, name in men:            # v4: every contact shadow first, so a shadow never greys the ball
        pc = J["pelvis"]; s0 = cam.p([pc[0], 0, pc[2]]); rx_ = cam.foc * 0.45 / s0[2]
        d.ellipse([s0[0] - rx_ * 1.15, s0[1] - rx_ * 0.33, s0[0] + rx_ * 1.15, s0[1] + rx_ * 0.33], fill=(0, 0, 0, 40))
        d.ellipse([s0[0] - rx_ * 0.8, s0[1] - rx_ * 0.22, s0[0] + rx_ * 0.8, s0[1] + rx_ * 0.22], fill=(0, 0, 0, 70))
    for B in _BALLS: items.append((cam.p(B[0])[2], "ball", B))     # v4: the ball sorted with the limbs (in front of a leg = drawn in front)
    for J, kt, name in men:
        tz = tzt = 1e9
        for a, b, part, w in SEGS + (COLLAR if NECK[0] else []):
            col = kt.get("sleeve", kt["shirt"]) if (part == "shirt" and a[:3] == "sho" and b[:3] == "elb") else kt[part]
            pa, pb = cam.p(J[a]), cam.p(J[b]); zz = (pa[2] + pb[2]) / 2; items.append((zz, "seg", pa, pb, col, w))
            if part == "shirt" and a in ("pelvis", "chest"): tz = min(tz, zz)
            tzt = min(tzt, zz)
        items.append((min(cam.p(J["head"])[2] - 0.05, tzt - 0.02), "head", cam.p(J["head"]), kt, J))
        if text and name in men3d.SHIRT_TXT: items.append((tz - 0.012, "txt", J, name))
        if boxes:
            pts = np.array([cam.p(v)[:2] for v in J.values()]); r = cam.foc * 0.16 / cam.p(J["head"])[2]
            reg("body:" + name, (pts[:, 0].min() - r, pts[:, 1].min() - r, pts[:, 0].max() + r, pts[:, 1].max() + r))
            h = cam.p(J["head"]); reg("head:" + name, (h[0] - r * 1.2, h[1] - r * 1.3, h[0] + r * 1.2, h[1] + r))
    items.sort(key=lambda t: -t[0]); d = ImageDraw.Draw(im)
    for it in items:
        if it[1] == "seg":
            _, _, pa, pb, col, w = it; z = (pa[2] + pb[2]) / 2; px = max(2, cam.foc * w / z)
            if outline_: d.line([pa[:2], pb[:2]], fill=(14, 17, 22), width=int(px + 4))
            d.line([pa[:2], pb[:2]], fill=col, width=int(px))
            for q in (pa, pb):
                r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
            if px > 7:                          # a lit edge (light from above): reads as a round limb
                o = px * 0.22; hl = men3d.shade(col, 1.22) if sum(col) < 600 else men3d.shade(col, 1.04)
                d.line([(pa[0] - o * 0.3, pa[1] - o), (pb[0] - o * 0.3, pb[1] - o)], fill=hl, width=max(2, int(px * 0.28)))
        elif it[1] == "txt":
            men3d.shirt_text(im, cam, it[2], it[3]); d = ImageDraw.Draw(im)
        elif it[1] == "ball":
            K.draw_ball(im, cam, it[2][0], it[2][1]); d = ImageDraw.Draw(im)
        else:
            _, _, ph, kt, J = it; r = cam.foc * (0.15 if kt.get("look") else 0.13) / ph[2]
            d.ellipse([ph[0] - r - 2, ph[1] - r - 2, ph[0] + r + 2, ph[1] + r + 2], fill=(14, 17, 22))
            if kt.get("look"): men3d.draw_head(im, cam, J, ph, r, kt); d = ImageDraw.Draw(im)
            else:
                d.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=kt["skin"])
                d.chord([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], 180, 360, fill=kt["hair"])
K.draw_men7 = draw_clean
# v5 (Harry, 14 Dec: "the models show too much neck"): the head sits lower on the shoulders (the drawn head only: the bodies,
# the physics and the camera aims do not move) and a shirt collar rises round the base of the neck.
NECK = [os.environ.get("V56_NECK", "1") == "1"]
COLLAR = [("chest", "collar", "shirt", 0.22)]
NECK_K = [0.12]          # v6 (Harry: the necks "barely changed"): head centre 0.75 -> 0.61 above the pelvis (v5 0.67), chin on the collar
def neck_fix(J):
    J = dict(J); n, h, c = J["neck"], J["head"], J["chest"]
    J["head"] = n + (h - n) * NECK_K[0]; J["collar"] = c + (n - c) * 0.80; J["neck"] = c + (n - c) * 0.70; return J
_BALLS = []
def scene3d(cam, men, balls=(), gx=K.GX, size=None):
    """core_long.scene3d, but the balls go into the men's depth sort (v4: no ball greyed by a shadow or wrongly hidden)."""
    _BALLS[:] = list(balls) if men else []
    try: im = K.scene3d(cam, men, balls=() if men else balls, gx=gx, size=size)
    finally: _BALLS[:] = []
    return im

# ================================================================== 3D helpers
def keeper(sim, tau):
    """The keeper on the near post side; dives at the shot."""
    tg = sim.W3([sim.shot[1][0] - sim.x0, sim.shot[1][1], sim.shot[1][2] - sim.z0]) if sim.shot else np.array([0, 0, 0])
    kz0 = float(np.clip(tg[2] * 0.35, -1.6, 1.6)); u = sstep(sim.shot[0] + 0.05, sim.shot[0] + 0.4, tau) if sim.shot else 0
    side = 1 if tg[2] > kz0 else -1
    if GK_LAND[0] and sim.shot:                       # the cold open's hold: the dive carries on, he lands, rolls a little, lies there
        t0 = sim.shot[0]; u = sstep(t0 + 0.05, t0 + 0.48, tau); g = sstep(t0 + 0.40, t0 + 0.56, tau); r = sstep(t0 + 0.56, t0 + 0.82, tau)
        w = sstep(t0 + 0.82, t0 + 1.15, tau)                                      # then pushes up on one arm to look at the net
        p = mix7(mix7(mix7(mix7(K_SET, K_DIVE_L, u), K_LANDED, g), K_LIE, r), K_UP, w)
        if side < 0: p = mirror_pose(p)
        return skeleton7(p, (-0.7 - 0.25 * g, kz0 + side * (1.2 * u + 0.15 * g + 0.05 * r)), yaw=180)
    p = mix7(K_SET, K_DIVE_L if side > 0 else mirror_pose(K_DIVE_L), u)
    return skeleton7(p, (-0.7, kz0 + side * 1.2 * u), yaw=180)
GK_LAND = [False]
K_LANDED = dict(K_DIVE_L, air=0.0, roll=94, Rab=10, Rk=18, aLab=165, aRab=140)     # hits the grass on his side, arms still reaching
K_UP = dict(K_DIVE_L, air=0.0, roll=70, pitch=-8, Rab=4, Rk=60, Lk=50, aLf=10, aLab=40, aLe=-10, aRf=40, aRab=100, aRe=-40)   # up on one arm
K_LIE = dict(K_DIVE_L, air=0.0, roll=98, Rab=6, Rk=30, Lk=20, aLf=40, aLab=120, aRf=30, aRab=95, aRe=-30)   # stays down, arms drop to the grass
def cast(sim, tau, akit, aname, dkit, dname, gk=None):
    m = [(sim.att(tau), akit, aname), (sim.dfd(tau), dkit, dname)]
    if gk is not None and sim.shot: m.append((keeper(sim, tau), gk, "gk"))
    return m
def ball_trail(sim, tau, n=8, dt=0.03):
    return [sim.ball(tau - i * dt) for i in range(n, -1, -1)]
def draw3d(cam, sim, tau, akit, aname, dkit, dname, gk=None, trail=False, film=True):
    """v5 (Harry, watching the v4 cold open: "this animation is sick ... we need to do this for every clip, the crowd, the
    colours, the transitions"): every 3D shot gets the cold open's film look: the crowd and boards, soft background, the grade."""
    if film: return film_grade(draw3d_film(cam, sim, tau, akit, aname, dkit, dname, gk=gk, trail=trail))
    b = sim.ball(tau); return scene3d(cam, cast(sim, tau, akit, aname, dkit, dname, gk), balls=[(b, ball_trail(sim, tau) if trail else None)])
def mid_xz(sim, tau): return (sim.att_xz(tau) + sim.def_xz(tau)) / 2
def bcast(sim, tau, dist=11.0, up=4.6, back=-1.0, lead=2.4, foc=1500, look_y=0.6, cy=560):
    """The broadcast side: the camera on the near touchline (-z side), so the attack runs to screen-left, as on TV."""
    m = mid_xz(sim, tau); return cam16([m[0] + back, up, m[1] - dist], [m[0] + lead, look_y, m[1]], foc=foc, cy=cy)
def orbit(c0, c1, k, foc0=1500, foc1=1500, cy=560):
    e = np.array(c0[0]) + (np.array(c1[0]) - np.array(c0[0])) * k; l = np.array(c0[1]) + (np.array(c1[1]) - np.array(c0[1])) * k
    return cam16(list(e), list(l), foc=foc0 + (foc1 - foc0) * k, cy=cy)
_WARP = {}
def warp(t, t_touch, tau_touch=0.05, pre=1.0, lo=0.2, post=0.7, a=-0.45, b=-0.25, c=0.32, d=0.6):
    """Scene time -> match time with a slow-motion dip through the chop: rate `pre` before tau=a, eased down to `lo` by b,
    held to c, eased back to `post` by d. tau = tau_touch exactly at t_touch (the word the chop lands on)."""
    key = (pre, lo, post, a, b, c, d, tau_touch)
    if key not in _WARP:
        tg = np.arange(-9.0, 3.0, 0.002)
        r = pre + (lo - pre) * np.array([sstep(a, b, x) for x in tg]); r = r + (post - lo) * np.array([sstep(c, d, x) for x in tg])
        s = np.concatenate([[0], np.cumsum(0.002 / r[:-1])]); s -= np.interp(tau_touch, tg, s); _WARP[key] = (s, tg)
    s, tg = _WARP[key]; return float(np.interp(t - t_touch, s, tg))
def slow_amt(tau, a=-0.45, b=-0.25, c=0.32, d=0.6, **_): return sstep(a, b, tau) * (1 - sstep(c, d, tau))
def slowmo_fx(im, k, T):
    """While the slow motion is on: letterbox bars ease in, a cool grade, a SLOW-MO tag."""
    if k <= 0.01: return im
    im = K.tint(im, 1 - 0.18 * k, 1 - 0.06 * k); d = ImageDraw.Draw(im); bh = int(64 * eout(k))
    d.rectangle([0, 0, W, bh], fill=(8, 10, 14)); d.rectangle([0, H - bh, W, H], fill=(8, 10, 14))
    if k > 0.5: KT.label(im, "SLOW-MO", W - 210, 236, size=28, bg=(14, 17, 22), fg=YEL, name="slowmo")
    return im
# ---- v4 THE CINEMATIC SLOW-MO (Harry on v3, 14 Dec: "rebuild the chop and I think we can make the zoom in/camera movement slow
# mo even better"). One method for every chop (cold open, Gvardiol, Rome): real speed in, ramp into slow motion just before
# the touch, push in tight on the feet as the foot wraps behind the standing leg, hold, orbit round to show the ball going
# behind that leg, ramp back to speed and pull out wide as the defender slides. Every move eased, no cuts.
CINE_RATE = [(-0.30, 1.0), (-0.10, 0.25), (-0.015, 0.07), (0.06, 0.07), (0.13, 0.25), (0.42, 1.0)]     # (match tau, playback rate)
_CW = {}
def _cine_table(pre=1.0):
    if pre not in _CW:
        tg = np.arange(-9.0, 3.0, 0.002); ks = [(-9.0, pre)] + [(a, (pre if r == 1.0 and a < 0 else r)) for a, r in CINE_RATE]
        r = np.full(len(tg), pre)
        for (a, ra), (b, rb) in zip(ks, ks[1:]):
            m = (tg >= a) & (tg < b); x = np.clip((tg[m] - a) / (b - a), 0, 1); r[m] = ra + (rb - ra) * x * x * (3 - 2 * x)
        r[tg >= ks[-1][0]] = ks[-1][1]
        s = np.concatenate([[0], np.cumsum(0.002 / r[:-1])]); _CW[pre] = (s, tg, r)
    return _CW[pre]
TAU_HIT = chop3d.T_CONTACT + 0.5 * (chop3d.T_RELEASE - chop3d.T_CONTACT)     # the middle of the touch lands on the anchor time
def cine_tau(t, t_hit, pre=1.0):
    s, tg, _ = _cine_table(pre); return float(np.interp(t - t_hit + np.interp(TAU_HIT, tg, s), s, tg))
def cine_t(tau, t_hit, pre=1.0):
    s, tg, _ = _cine_table(pre); return float(t_hit + np.interp(tau, tg, s) - np.interp(TAU_HIT, tg, s))
def cine_slow(tau, pre=1.0):
    """0 at full speed, 1 at the deepest slow motion (drives the letterbox and the grade)."""
    _, tg, r = _cine_table(pre); return float(np.clip((pre - np.interp(tau, tg, r)) / (pre - 0.065), 0, 1))
# camera keys: (tau, azimuth in the chop's own frame (180 = straight behind him, 90 = his right, 270 = his left; "bc" = the TV
# side), distance, height, focal px, pivot (0 = follow the pair, 1 = locked on the touch), look height)
CINE_KEYS = [(-3.0, "bc", 10.5, 3.8, 1650, 0.0, 0.7), (-0.30, "bc", 7.5, 3.0, 1650, 0.3, 0.7),
             (-0.17, 232, 5.0, 3.4, 1650, 0.75, 0.7),          # rising over the defender's shoulder, so he never hides the attacker
             (-0.06, 200, 3.4, 1.35, 1600, 1.0, 0.72),         # pushed in behind his left shoulder: both men head to feet, the ball between his feet
             (0.015, 188, 2.5, 0.72, 1900, 1.0, 0.34),        # the key frame: the foot wrapping behind the standing leg fills the screen
             (0.075, 152, 2.65, 0.85, 1850, 1.0, 0.38),        # orbit round behind him: the ball comes out past the standing heel
             (0.42, 120, 7.5, 3.9, 1550, 0.0, 0.5), (1.1, 135, 10.5, 5.4, 1450, 0.0, 0.5)]     # back to speed: pull out wide, high, from his right
LEAD = [0.8]                         # how far ahead of the pair the camera aims (the long lens wants less)
def _pivots(sim, tau):
    a, d = sim.att_l(tau), sim.def_l(tau); tr = np.array([(a[0] + d[0]) / 2 + LEAD[0], (a[1] + d[1]) / 2])
    pin = sim._pin; tc = (pin + sim._bc) / 2 + np.array([-0.05, 0.0])
    return tr, tc
def cine_cam(sim, t, t_hit, pre=1.0, keys=None, drift=0.0):
    keys = keys or CINE_KEYS; tau = cine_tau(t, t_hit, pre); kt = [cine_t(k[0], t_hit, pre) for k in keys]
    i = max([j for j in range(len(keys)) if t >= kt[j]] or [0]); j = min(i + 1, len(keys) - 1)
    q = 0.0 if i == j else sstep(kt[i], kt[j], t)
    def az(k): return (90.0 if sim.mir else 270.0) if keys[k][1] == "bc" else float(keys[k][1])
    A = az(i) + (az(j) - az(i)) * q
    r, h, foc, pw, ly = [keys[i][n] + (keys[j][n] - keys[i][n]) * q for n in (2, 3, 4, 5, 6)]
    tr, tc = _pivots(sim, tau); pv = tr + (tc - tr) * pw
    eye = sim.W3([pv[0] + r * math.cos(math.radians(A)), h, pv[1] + r * math.sin(math.radians(A))]); look = sim.W3([pv[0], ly, pv[1]])
    if drift:                        # handheld: a slow wander of the aim, bigger on the long lens
        a_ = drift * r * 0.0035; look = look + np.array([0.0, a_ * (math.sin(1.7 * t) + 0.5 * math.sin(3.1 * t + 1.0)), a_ * (math.sin(1.1 * t + 2.0) + 0.4 * math.sin(2.6 * t))])
    c = cam16(list(eye), list(look), foc=foc, cy=560); c.dist = r
    _, tg, rr = _cine_table(pre); rate = float(np.interp(tau, tg, rr))
    c.smear = (1 - pw) * 8.0 * rate * foc / max(r, 0.5) / FPS * 0.5          # px the background streaks when the camera pans at running pace
    return c, tau
def contact_ring(im, cam, sim, tau):
    """The touch made visible: a white ring bursts off the ball the moment the foot meets it (and a small one on the push)."""
    for t0, big in ((chop3d.T_CONTACT, 1.0), (chop3d.T_PUSH, 0.55)):
        q = (tau - t0) / 0.03
        if 0 <= q < 1:
            b = cam.p(sim.ball(min(tau, chop3d.T_RELEASE))); r0 = cam.foc * 0.11 / b[2]; r = r0 * (1.2 + 0.75 * eout(q) * big); d = ImageDraw.Draw(im, "RGBA")
            d.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], outline=(255, 255, 255, int(220 * (1 - q))), width=max(3, int(r0 * 0.22 * (1 - q)) + 2))
def cine_sfx(sim, t_hit, pre=1.0, net=True, gain=1.0):
    """The chop's sounds, read off its own contact frames: the whoosh as the slow motion starts, the push, the touch,
    the defender's foot going (slip + thud), the crowd as he lands, the net."""
    sfx(cine_t(-0.30, t_hit, pre) - 0.15, "slowmo", 0.85 * gain); sfx(cine_t(chop3d.T_PUSH, t_hit, pre) - 0.02, "touch", 0.35 * gain)
    sfx(cine_t(chop3d.T_CONTACT, t_hit, pre) - 0.02, "touch", 1.0 * gain); sfx(cine_t(chop3d.T_SKID, t_hit, pre) - 0.05, "slide", 0.85 * gain)
    sfx(cine_t(chop3d.T_LAND, t_hit, pre) + 0.1, "gasp", 0.5 * gain)
    if net and sim.shot: sfx(cine_t(sim.shot[0] + sim.shot[2], t_hit, pre), "net", 0.55 * gain)
# ---- v4 THE FILM LOOK for the cold open (Harry, 14 Dec, on a Konsa-chop fan edit, mb-ref4: "like this angle, this pace,
# everything is so cool, id love if we can recreate this look ... make the intro super interesting"). A look reference only:
# no match footage. Pitch-level, side-on, long lens, tracking at running pace with a little handheld drift; a blurred body
# passing the lens to open; the background soft (depth of field) and smeared when the camera pans; a stand + ad boards behind;
# a dark, contrasty, slightly desaturated grade with warm reds; a hard cut to behind the net on the strike; a body wipe out.
_RNG = np.random.default_rng(56)
_CROWD = []
for _side in (1, -1):
    xs = _RNG.uniform(-70, 40, 5200); hs = _RNG.uniform(0.0, 1.0, 5200)
    zs = _side * (40.0 + hs * 18.0); ys = 1.4 + hs * 11.0
    cols = _RNG.choice(np.array([[150, 40, 46], [210, 200, 196], [60, 54, 62], [120, 30, 40], [40, 44, 56], [190, 60, 60]]), 5200)
    _CROWD.append((np.stack([xs, ys, zs], 1), cols))
def _proj(cam, P):
    d = P - cam.e; z = d @ cam.f; ok = z > 0.5
    return cam.W / 2 + cam.foc * (d @ cam.r) / np.maximum(z, 0.5), cam.cy - cam.foc * (d @ cam.u) / np.maximum(z, 0.5), z, ok
def side_stands(im, cam):
    """Both touchline stands: a dark rake of seats, a crowd (dots), a band of LED ad boards at pitch level."""
    from fig3d_snap import clip_poly
    d = ImageDraw.Draw(im)
    for sd in (1, -1):
        st = clip_poly(cam, [[-90, 1.2, sd * 39.5], [50, 1.2, sd * 39.5], [50, 14.0, sd * 59.0], [-90, 14.0, sd * 59.0]])
        if len(st) > 2: d.polygon(st, fill=(26, 22, 30))
    for P, cols in _CROWD:
        x, y, z, ok = _proj(cam, P); r = np.clip(cam.foc * 0.28 / np.maximum(z, 0.5), 1, 30)
        for i in np.flatnonzero(ok & (x > -40) & (x < W + 40) & (y > -40) & (y < H + 40)):
            d.ellipse([x[i] - r[i], y[i] - r[i] * 1.3, x[i] + r[i], y[i] + r[i] * 1.3], fill=tuple(int(c) for c in cols[i]))
    pal = [(200, 40, 52), (236, 236, 240), (30, 60, 140), (200, 40, 52), (250, 196, 40), (236, 236, 240)]
    for sd in (1, -1):
        for k, x0 in enumerate(range(-90, 50, 6)):
            q = clip_poly(cam, [[x0, 0, sd * 37.0], [x0 + 6, 0, sd * 37.0], [x0 + 6, 0.95, sd * 37.0], [x0, 0.95, sd * 37.0]])
            if len(q) > 2: d.polygon(q, fill=pal[k % len(pal)])
def draw3d_film(cam, sim, tau, akit, aname, dkit, dname, gk=None, trail=False, dof=None, smear=0.0, ball=None, men=None):
    """draw3d with the film look: the background (pitch, stands, goal) rendered alone, blurred for depth of field (and
    smeared sideways when the camera pans), then the men and the ball drawn sharp on top in one depth sort."""
    bg = K.scene3d(cam, [], balls=()).convert("RGB"); side_stands(bg, cam)
    if dof is None: dof = float(np.clip(cam.foc / max(1.0, getattr(cam, "dist", 8.0)) / 110.0, 0, 7))      # long lens = shallow focus
    if smear > 1.5:
        k = int(min(60, smear)); bg = bg.resize((max(8, W // k), H), Image.BILINEAR).resize((W, H), Image.BILINEAR)
    if dof > 0.3: bg = bg.filter(ImageFilter.GaussianBlur(dof))
    im = bg; b = sim.ball(tau) if ball is None else ball     # (RGB canvas: the soft contact shadows blend, as in scene3d)
    _BALLS[:] = [(b, ball_trail(sim, tau) if trail else None)]
    men = cast(sim, tau, akit, aname, dkit, dname, gk) if men is None else men
    men = [m for m in men if (m[0]["pelvis"] - cam.e) @ cam.f > 0.7]          # (a man behind the lens is not drawn: POV shots)
    try: draw_clean(im, cam, men, boxes=True)
    finally: _BALLS[:] = []
    return im.convert("RGBA")
def film_grade(im, k=1.0):
    """Dark, contrasty, a little desaturated, crushed blacks, warm reds, a soft vignette."""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0; g = a.mean(2, keepdims=True)
    a = g + (a - g) * (1 - 0.16 * k)
    a = np.clip((a - 0.06 * k) / (1 - 0.06 * k), 0, 1); a = a + (a - 0.5) * 0.22 * k * (1 - np.abs(a - 0.5) * 1.2)
    red = np.clip(a[..., 0] - (a[..., 1] + a[..., 2]) / 2, 0, 1); a[..., 0] += red * 0.10 * k; a[..., 1] -= red * 0.03 * k
    a[..., 2] *= 1 - 0.04 * k
    yy, xx = np.ogrid[:H, :W]; v = 1 - 0.38 * k * (((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2); a *= np.clip(v, 0.55, 1)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert("RGBA")
def path_pts(cam, fn, a, b, n=40):
    out = []
    for i in range(n + 1):
        xz = fn(a + (b - a) * i / n); q = cam.p([xz[0], 0.02, xz[1]])
        if q[2] > 0.2: out.append((q[0], q[1]))
    return out
def speed_bars(im, sim, tau, x=SAFE[0] + 10, y=800):
    va, vd = sim.speeds(tau); d = ImageDraw.Draw(im)
    for i, (nm, v, col) in enumerate((("MBAPPÉ", va, MBG["shirt"]), ("DEFENDER", vd, KON["shirt"]))):
        yy = y + i * 70; d.rectangle([x + 8, yy + 8, x + 548, yy + 56], fill=(14, 17, 22)); d.rectangle([x, yy, x + 540, yy + 48], fill=(30, 34, 44))
        d.rectangle([x + 190, yy + 8, x + 190 + int(330 * min(1, v / 8.5)), yy + 40], fill=col if i else (60, 150, 110))
        d.text((x + 14, yy + 6), nm, font=PX(28), fill=WHITE)
    reg("label:speedbars", (x, y, x + 548, y + 126))
def head_q(im, cam, J, u):
    """A yellow "?" over a mystery man's head."""
    h = cam.p(J["head"]); g = K.q_glyph(90); s = KT.pop(u) if u < 0.4 else 1.0
    if h[1] - 110 < 200 or not (60 < h[0] < W - 60): return          # v4: his head is out of the close-up: no half-cut "?"
    if s > 0.02: paste_at(im, g, s, h[0], h[1] - 110, "label:q")

# ================================================================== the scenes. fn(t, u, span): t = absolute time, u = time into the scene
SC = []
def scene(start, name, nobar=False, three_d=False):
    def deco(fn): SC.append(dict(start=start, fn=fn, name=name, nobar=nobar, three_d=three_d)); return fn
    return deco

# ---------------------------------------------------------------- THE CHOP: the cold open, the Konsa chop in 3D with the slow-mo
T_TOUCH = wt("L02", "touch") + 0.12                # the middle of the touch lands just after he says "touch"
def open_tau(t): return min(1.6, cine_tau(t, T_TOUCH))
T_DOWN = cine_t(chop3d.T_LAND, T_TOUCH)
T_NET = cine_t(KONSA.shot[0], T_TOUCH)               # the strike: hard cut to behind the net (mb-ref4 0:17)
OPEN_END = wt("L03", "He") - 0.1                     # (the open hands over to the victims here: the body wipe covers the cut)
# the cold open's camera: the shared slow-mo moves (push in behind, hold on the touch, orbit), but the run in and the pull out
# are the fan-edit angle: pitch level, side-on, long lens, tracking (mb-ref4 0:02-0:08, 0:12)
OPEN_KEYS = [(-3.2, "bc", 19.0, 1.05, 6400, 0.0, 1.0), (-0.30, "bc", 16.5, 1.0, 6000, 0.0, 0.85),
             (-0.06, 205, 3.4, 1.3, 1600, 1.0, 0.72), (0.015, 188, 2.5, 0.72, 1900, 1.0, 0.34),
             (0.075, 150, 2.65, 0.85, 1850, 1.0, 0.38), (0.42, 112, 15.0, 0.95, 4000, 0.0, 0.7), (1.0, 104, 17.0, 0.95, 3600, 0.0, 0.7)]
FGK = dict(_F, shirt=(240, 240, 244), shorts=(240, 240, 244), socks=(240, 240, 244), skin=(214, 172, 140), hair=(40, 30, 20), boots=(20, 20, 20))
men3d.SHIRT_TXT["fg"] = ((30, 40, 80), "1")
def fg_pass(im, cam, t, t0=0.0, dur=0.9):
    """A body crossing very close to the lens, out of focus: the deep foreground layer that opens the fan edit (0:02)."""
    q = (t - t0) / dur
    if not 0 <= q <= 1: return im
    side = -1.6 + 3.4 * q; P = cam.e + cam.f * 3.2 + cam.r * side; J = skeleton7(men3d.run_pose(t * 1.3), (P[0], P[2]), yaw=math.degrees(math.atan2(-cam.r[2], cam.r[0])))
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); draw_clean(L, cam, [(J, FGK, "fg")], boxes=False)
    L = L.filter(ImageFilter.GaussianBlur(22)); im.alpha_composite(L); return im
NET_X = 2.2                                          # the back netting (world x; the goal line is x = 0)
def net_tau(t):
    """Match time in the net shot: it cuts in at full speed and eases to 0.55x, so the ball, the dive, the landing and the
    bulge all play out across the hold (nothing freezes)."""
    v = max(0.0, t - T_NET); vs = np.linspace(0, v, 40)
    return KONSA.shot[0] + float(np.trapezoid(0.55 + 0.45 * (1 - np.array([sstep(0, 0.35, x) for x in vs])), vs)) if v > 0 else KONSA.shot[0]
def net_ball(tau):
    """The ball over the line carries on into the back netting, pushes it out, then drops and rolls back."""
    t0, tg, fly, _ = KONSA.shot; ta = t0 + fly
    if tau <= ta: return KONSA.ball(tau), 0.0
    v = tau - ta; tgv = np.array(tg, float)
    if v < 0.16: q = eout(v / 0.16); return np.array([tgv[0] + (NET_X - 0.15) * q, tgv[1] + 0.12 * q, tgv[2] + 0.25 * q]), 0.0
    w = v - 0.16; push = math.exp(-w * 7.0) * math.cos(w * 18.0)                    # the netting gives, then springs back
    y = max(0.11, tgv[1] + 0.12 - 4.9 * w * w); x = NET_X - 0.15 + 0.18 * max(0.0, push) - 1.1 * sstep(0.12, 0.9, w)
    return np.array([x, y, tgv[2] + 0.25]), max(0.0, push) * (1 if w < 0.6 else 0) + 0.0 * w
def open_net(t, tau):
    """Behind the net (mb-ref4 0:16-0:18): the mesh across the lens, out of focus, the ball flying at us and into the netting,
    the keeper beaten in the corner of the frame, Mbappé behind it."""
    u = t - T_NET; a = KONSA.att_xz(KONSA.shot[0] + 0.3); tg = np.array(KONSA.shot[1], float)
    m = eout(min(1.0, u / 1.8))                                        # a slow dolly round the back of the net
    e = np.array([5.6 + 0.3 * m, 0.75 + 0.1 * m, tg[2] - 1.9 + 0.5 * m])       # behind the net, inside the posts, low
    l = np.array([(a[0] + NET_X) * 0.5, 0.45, a[1] * 0.5 + (tg[2] + 0.25) * 0.5])  # aimed between the shooter and where the ball meets the net
    cam = cam16(list(e), list(l), foc=1500 + 350 * m, cy=560); cam.dist = 14.0
    b, bulge = net_ball(tau)
    GK_LAND[0] = True
    try: im = draw3d_film(cam, KONSA, tau, MBG, "mbg", KON, "konsa", gk=GK1, trail=tau < KONSA.shot[0] + KONSA.shot[2] + 0.12, dof=1.6, ball=b).convert("RGB")
    finally: GK_LAND[0] = False
    hit = np.array([NET_X, tg[1] + 0.12, tg[2] + 0.25])
    def P(y, z):                                                       # a net point, pushed out toward the lens round the ball
        r2 = (y - hit[1]) ** 2 + (z - hit[2]) ** 2; return cam.p([NET_X + 0.45 * bulge * math.exp(-r2 / 0.35), y, z])
    N = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(N)
    ys, zs = np.arange(0.0, 2.21, 0.11), np.arange(-3.66, 3.67, 0.11)
    for zz in zs:
        pts = [P(yy, zz) for yy in ys]
        if min(p_[2] for p_ in pts) > 0.1: d.line([p_[:2] for p_ in pts], fill=(225, 230, 236, 140), width=max(2, int(cam.foc * 0.01 / pts[0][2])))
    for yy in ys:
        pts = [P(yy, zz) for zz in zs]
        if min(p_[2] for p_ in pts) > 0.1: d.line([p_[:2] for p_ in pts], fill=(225, 230, 236, 140), width=max(2, int(cam.foc * 0.01 / pts[len(pts) // 2][2])))
    for zs_ in (-3.66, 3.66):                                         # the side netting, back net to goal line, so the mesh has edges that make sense
        for xx in np.arange(0.0, NET_X + 0.01, 0.11):
            p0, p1 = cam.p([xx, 0.0, zs_]), cam.p([xx, 2.2, zs_])
            if p0[2] > 0.1 and p1[2] > 0.1: d.line([p0[:2], p1[:2]], fill=(225, 230, 236, 110), width=max(1, int(cam.foc * 0.008 / p0[2])))
        for yy in ys:
            p0, p1 = cam.p([0.0, yy, zs_]), cam.p([NET_X, yy, zs_])
            if p0[2] > 0.1 and p1[2] > 0.1: d.line([p0[:2], p1[:2]], fill=(225, 230, 236, 110), width=max(1, int(cam.foc * 0.008 / p1[2])))
    N = N.filter(ImageFilter.GaussianBlur(1.6)); im = im.convert("RGBA"); im.alpha_composite(N)
    return im
def open_cam(tau):
    """The cold open's own camera at match time tau (the rewind on the TV replays it)."""
    LEAD[0] = -0.35
    try: cam, _ = cine_cam(KONSA, cine_t(max(-3.2, min(1.0, tau)), T_TOUCH), T_TOUCH, keys=OPEN_KEYS)
    finally: LEAD[0] = 0.8
    return cam
@scene(0.0, "open3d", three_d=True)
def s_open(t, u, span):
    tau = min(1.6, cine_tau(t, T_TOUCH))
    if t >= T_NET: tau = net_tau(t); im = open_net(t, tau)
    else:
        LEAD[0] = -0.35
        try: cam, tau = cine_cam(KONSA, t, T_TOUCH, keys=OPEN_KEYS, drift=1.0)
        finally: LEAD[0] = 0.8
        tau = min(1.6, tau)
        im = draw3d_film(cam, KONSA, tau, MBG, "mbg", KON, "konsa", trail=chop3d.T_RELEASE < tau < 0.9, smear=cam.smear); chop_path(im, cam, KONSA, tau); contact_ring(im, cam, KONSA, tau)
        im = fg_pass(im, cam, t)
    im = film_grade(im)
    k = t - max(wt("L02", "floor") - 0.1, T_DOWN)
    if k > 0 and t < T_NET: KT.stamp(im, "ON THE FLOOR", k, W * 0.70, 330, size=56, bg=RED)      # only on the shot where he slides
    if t < wt("L01", "Side") + 1.4 and t > 0.3:
        KT.label(im, "ARSENAL 2-4 REAL MADRID · 9 DEC 2026", 1380, 250, size=30, bg=(14, 17, 22), fg=WHITE, name="openmatch")
    im = slowmo_fx(im, cine_slow(tau), t)
    if t < 3.0 and t < T_NET: name_tag(im, "mbg", "MBAPPÉ", (236, 236, 226), a=min(1.0, (t - 0.15) / 0.3, (3.0 - t) / 0.3), num="10")
    illus(im); return im
cine_sfx(KONSA, T_TOUCH, net=False)
sfx(next(x for x in np.arange(T_NET, T_NET + 3, 0.01) if net_tau(x) >= KONSA.shot[0] + KONSA.shot[2] + 0.16), "net", 0.6)   # the ball hits the netting
_WIPE = {}
def body_wipe(im, T, t0=None, dur=0.5):
    """Konsa's back (#15) fills the lens and wipes across, out of focus (mb-ref4 0:14-0:16): the cut hides behind him."""
    t0 = OPEN_END - dur / 2 if t0 is None else t0; q = (T - t0) / dur
    if not 0 <= q <= 1: return im
    if "L" not in _WIPE:
        J = skeleton7(men3d.run_pose(0.12), (0.0, 0.0), yaw=0.0); c = cam16([-1.05, 1.15, 0.0], [0.0, 1.05, 0.0], foc=1250, cy=560)
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); draw_clean(L, c, [(J, KON, "konsa")], boxes=False); _WIPE["L"] = L.filter(ImageFilter.GaussianBlur(9))
    L = _WIPE["L"]; x = int((-1.15 + 2.3 * sstep(0, 1, q)) * W)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); lay.alpha_composite(L, (max(-W, min(W, x)), 0)) if -W < x < W else None
    im = im.convert("RGBA"); im.alpha_composite(lay); return im

# ---- Mbappé, full body, with depth (note 0:08: "make him full body and give him depth like s tifo video ... a better effect")
def quad_tilt(L, e):
    """Turn a flat cut-out a few degrees about its upright axis: the right edge recedes (e > 0) or comes forward (e < 0)."""
    w, h = L.size; ee = abs(e) * h
    data = (0, -ee, 0, h + ee, w, h, w, 0) if e < 0 else (0, 0, 0, h, w, h + ee, w, -ee)
    return L.transform((w, h), Image.QUAD, data, Image.BICUBIC)
_RAYS = {}
def rays(col, ang):
    key = (col, int(ang * 4) % 1440)
    if key not in _RAYS:
        L = Image.new("RGBA", (2400, 2400), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = 1200
        for i in range(18):
            a0 = math.radians(i * 20 + ang); a1 = a0 + math.radians(9)
            d.polygon([(c, c), (c + 1700 * math.cos(a0), c + 1700 * math.sin(a0)), (c + 1700 * math.cos(a1), c + 1700 * math.sin(a1))], fill=col + (255,))
        if len(_RAYS) > 60: _RAYS.clear()
        _RAYS[key] = L
    return _RAYS[key]
def hero(im, t, u, cx=1380, h=930, intro=0.0):
    """Layers at different depths, like a Tifo explainer: a giant 10 far back (slow), rays (turning), Mbappé's full-body
    print cut-out (a slow turn and push, a lit rim, a hard shadow that grows with the depth), dust in front (fast)."""
    col = KT.chap_col(); sh = KT.shade(col, 0.78)
    paste_at(im, rays(KT.shade(col, 1.12), u * 6), 1.0, cx - 40 * u, 560)
    big = Image.new("RGBA", (900, 760), (0, 0, 0, 0)); ImageDraw.Draw(big).text((450, 380), "10", font=KT.AN(700), fill=sh + (255,), anchor="mm")
    paste_at(im, big, 1.0 + 0.02 * u, cx - 60 - 18 * u, 520)
    L = cut("mbfull", h); s = (1.0 + 0.035 * u) * (0.6 + 0.4 * eout(intro)) if intro < 1 else 1.0 + 0.035 * u
    L2 = quad_tilt(L, 0.05 * math.sin(0.6 * u + 0.4))
    L2 = L2.resize((int(L2.width * s), int(L2.height * s)), Image.BICUBIC)
    rim = Image.new("RGBA", L2.size, YEL + (255,)); rim.putalpha(L2.getchannel("A").filter(ImageFilter.MaxFilter(9)))
    x = cx - L2.width / 2 + 16 * u; y = H - 40 - L2.height + 30 * (1 - eout(min(1, intro))) * (1 if intro < 1 else 0)
    KT.flat_shadow(im, L2, x, y, off=(int(26 + 6 * u), int(20 + 4 * u)))
    im.alpha_composite(rim, (int(x) - 0, int(y) - 0)); im.alpha_composite(K.outline2(L2, 6) if False else L2, (int(x), int(y)))
    reg("cut:mbfull", (x, y, x + L2.width, y + L2.height))
    d = ImageDraw.Draw(im, "RGBA"); rng = np.random.default_rng(3)
    for i in range(26):
        px_ = (rng.uniform(0, W) - 120 * u * rng.uniform(1.5, 3)) % W; py_ = rng.uniform(250, 1000) + 10 * math.sin(u * 2 + i); r = rng.uniform(2, 6)
        d.ellipse([px_ - r, py_ - r, px_ + r, py_ + r], fill=(255, 255, 255, int(rng.uniform(40, 110))))
    credit(im, CREDIT["mbfull"], W - 40, H - 40, "r")

# ---- the name blocks with a picture behind each (note 0:09: "let's show the images behind the text")
_PRINT = {}
def print_card(key, w, h, src=None, img=None, rot=-3):
    if (key, w, h) not in _PRINT:
        P = img if img is not None else Image.open(src).convert("RGB")
        P = ImageOps.fit(P.convert("RGB"), (w, h), centering=(0.5, 0.3)); P = KT.mono_cut(P.convert("RGBA")).convert("RGB")
        L = Image.new("RGBA", (w + 28, h + 28), (250, 246, 236, 255)); L.paste(P, (14, 14)); _PRINT[(key, w, h)] = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    return _PRINT[(key, w, h)]
GV_PHOTO = "/home/user/Tierlist/.recordings/ratings-photos/Josko_Gvardiol/raw.jpg"
KO_PHOTO = REC + "/cuts/konsa_raw.jpg"
_KO3D = {}
def konsa_still():
    """Fallback when no Konsa photo is on disk: our 3D Konsa (#15) from behind at the chop (ILLUSTRATION)."""
    if "k" not in _KO3D:
        tau = 0.3; dpos = KONSA.def_xz(tau); cam = cam16([dpos[0] - 3.2, 1.5, dpos[1] - 1.8], [dpos[0] + 0.6, 0.9, dpos[1] + 0.4], foc=1100, Wd=760, Hd=560, cy=300)
        KT.NOW[0] = 0.0; im = scene3d(cam, cast(KONSA, tau, MBG, "mbg", KON, "konsa"), size=(760, 560)); _KO3D["k"] = im.convert("RGB")
    return _KO3D["k"]
@scene(S("L03") - 0.1, "victims")
def s_victims(t, u, span):
    im = ground(); hero(im, t, t - (S("L03") - 0.1) + 0.0, intro=min(1.0, u / 0.45))
    for i, (word, nm, sub) in enumerate((("Konsa", "EZRI KONSA", "ARSENAL · 9 DEC 2026"), ("Gvardiol", "JOŠKO GVARDIOL", "MAN CITY · 19 FEB 2025"))):
        k = t - wt("L03", word)
        if k > 0:
            cy = 300 + i * 390; cx = 500 + i * 40
            if i == 0: C = print_card("ko", 400, 270, KO_PHOTO, rot=-4) if os.path.exists(KO_PHOTO) else print_card("ko3d", 400, 270, img=konsa_still(), rot=-4)
            else: C = print_card("gv", 400, 270, GV_PHOTO, rot=3)
            s_ = KT.pop(k + 0.05); C2 = C.resize((max(1, int(C.width * s_)), max(1, int(C.height * s_))), Image.BILINEAR) if s_ != 1 else C
            KT.flat_shadow(im, C2, cx - C2.width / 2, cy - C2.height / 2 - 20, off=(16, 14)); im.alpha_composite(C2, (int(cx - C2.width / 2), int(cy - C2.height / 2 - 20)))
            KT.tifo(im, nm, cx, cy + 70, size=58, bg=WHITE, edge=RED, s=KT.pop(k - 0.08))
            if k > 0.3: KT.label(im, sub, cx, cy + 150, size=28, bg=(14, 17, 22), fg=WHITE)
            if k < 0.3 and k > 0: pass
            cr = "Photo: Bryan Berlin, CC BY-SA 4.0" if i else ("Photo: Wikimedia Commons" if os.path.exists(KO_PHOTO) else "Our 3D, ILLUSTRATION")
            credit(im, cr, cx - 200, cy - 182)
    return im
for _w in ("Konsa", "Gvardiol"): sfx(wt("L03", _w) - 0.02, "shutter", 0.5)

# ---- the title, drawn in by a pencil (note 0:15: "have the text enter with more motion, maybe being drawn in by a pencil")
_TXL = {}
def text_layer(t, size, fg):
    key = (t, size, fg)
    if key not in _TXL:
        f = KT.AN(size * 1.2); m = ImageDraw.Draw(Image.new("L", (1, 1))); bb = m.textbbox((0, 0), t, font=f); w, h = bb[2] - bb[0], bb[3] - bb[1]
        o = max(4, int(size / 16)); L = Image.new("RGBA", (w + o + 4, h + o + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        d.text((o - bb[0], o - bb[1]), t, font=f, fill=(14, 17, 22, 255)); d.text((-bb[0], -bb[1]), t, font=f, fill=fg); _TXL[key] = L
    return _TXL[key]
_PEN = {}
def pencil():
    if "p" not in _PEN:
        L = Image.new("RGBA", (360, 70), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        d.polygon([(0, 35), (46, 18), (46, 52)], fill=(222, 184, 135)); d.polygon([(0, 35), (16, 29), (16, 41)], fill=(40, 40, 44))
        d.rectangle([46, 18, 300, 52], fill=(255, 200, 40)); d.line([(46, 29), (300, 29)], fill=(230, 170, 20), width=3); d.line([(46, 42), (300, 42)], fill=(255, 220, 110), width=3)
        d.rectangle([300, 16, 322, 54], fill=(190, 190, 196)); d.rounded_rectangle([320, 18, 356, 52], 10, fill=(240, 130, 150))
        L2 = Image.new("RGBA", (380, 90), (0, 0, 0, 0)); sh = Image.new("RGBA", L.size, (0, 0, 0, 90)); sh.putalpha(L.getchannel("A").point(lambda v: v * 90 // 255))
        L2.alpha_composite(sh, (10, 14)); L2.alpha_composite(L, (0, 0)); _PEN["p"] = L2.rotate(-38, expand=True, resample=Image.BICUBIC)
    return _PEN["p"]
def pencil_text(im, t, cx, cy, size, fg, k, name, wob=0.0):
    """Write t on: revealed left to right, a pencil riding the edge, a graphite line under it."""
    if k <= 0: return
    L = text_layer(t, size, fg); w, h = L.size; x0, y0 = int(cx - w / 2), int(cy - h / 2); kk = min(1.0, k)
    rx = int(w * kk); d = ImageDraw.Draw(im, "RGBA")
    if rx > 0: im.alpha_composite(L.crop((0, 0, rx, h)), (x0, y0))
    reg("label:" + name, (x0, y0, x0 + w, y0 + h))
    if kk < 1:
        py = y0 + h * (0.5 + 0.42 * math.sin(k * 55 + wob)); P = pencil(); im.alpha_composite(P, (int(x0 + rx - 18), int(py - P.height + 20)))
# ---- v5: Harry's FACECAM, only in two places (his recording: "not face cam until it says fans have given it a name ... that's
# when I come on the screen"; "the intro and the outro will be face cams"): from "Fans" in L03, and the L38 outro.
FACE_DIR = REC + "/harry"; FACE_SRC = "/home/user/Tierlist/.recordings/mb-facecam/video.mp4"
FACE_CROP = "crop=1152:648:110:58,scale=1920:1080:flags=lanczos"     # 1280x720 -> a 1.11x crop (less ceiling), scaled to 1080p
def face_window(k):
    """(timeline start, timeline end, source time at the timeline start) of his face on line k."""
    a = wt(k, TJ["face"][k]) - 0.05; b = E(k) + 0.12; pa, pb, t0 = LB[k]["src"][0]; return a, b, pa + (a - t0)
def ensure_faces():
    for k in TJ.get("face", {}):
        a, b, sa = face_window(k); d = f"{FACE_DIR}/face_{k}_{sa:.2f}"
        if os.path.isdir(d) and len(os.listdir(d)) > 10: continue
        os.makedirs(d, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{sa:.3f}", "-i", FACE_SRC, "-t", f"{b - a + 0.2:.3f}", "-vf", f"fps={FPS}," + FACE_CROP,
                        "-q:v", "3", f"{d}/%05d.jpg"], check=True)
_FC = {}
def face_img(k, t):
    """His face at timeline t (frame-exact from the recording), with a light version of the film grade so it sits in the look."""
    a, b, sa = face_window(k); d = f"{FACE_DIR}/face_{k}_{sa:.2f}"; i = int(round((t - a) * FPS)) + 1
    fs = sorted(os.listdir(d)); f = f"{d}/{fs[min(len(fs) - 1, max(0, i - 1))]}"
    if f not in _FC:
        if len(_FC) > 8: _FC.clear()
        im = Image.open(f).convert("RGB"); _FC[f] = film_grade(im, 0.45)
    return _FC[f].copy()
@scene(wt("L03", "Fans") - 0.1, "title")
def s_title(t, u, span):
    """v6 (Harry 16.4 s: the facecam here was "very low res" and "we lose the Mbappé transition"): v4's title back, full frame.
    The hero Mbappé carries straight on from the victims shot; the pencil writes THE MBAPPÉ CHOP big across the left."""
    im = ground(); hero(im, t, t - (S("L03") - 0.1))
    ka = t - wt("L03", "Fans"); kb = t - wt("L03", "Mbappé"); kc = t - wt("L03", "chop", 0)
    if ka > 0: KT.label(im, "WHAT FANS CALL IT", 640, 250, size=40, bg=(14, 17, 22), fg=WHITE)
    pencil_text(im, "THE MBAPPÉ", 640, 440, 150, ink(), kb / 0.55, "t1")
    pencil_text(im, "CHOP", 640, 700, 260, YEL, kc / 0.4, "t2", wob=1.3)
    return im
sfx(wt("L03", "Mbappé") - 0.05, "pencil", 0.6)

# ---- L04: a rewind of the opening, out to defenders watching it on a TV; the TV goes black and white with the headline
_ROOM = {}
def watchers():
    """Three defenders from behind, arms folded, watching (our 3D: Konsa 15, Gvardiol 24, one more)."""
    if "w" not in _ROOM:
        L = Image.new("RGBA", (W, 520), (0, 0, 0, 0)); men = []
        for i, (x, kitd, nm) in enumerate(((-1.25, KON, "wk"), (0.05, GVA, "wg"), (1.3, OPP, "opp"))):
            p = dict(M_FOLD); p["pitch"] = -2; men.append((skeleton7(p, (0.0, x), yaw=0), kitd, nm))
        cam = cam16([-3.2, 1.55, 0.0], [0.0, 1.35, 0.0], foc=1250, Wd=W, Hd=520, cy=120)
        draw_clean(L, cam, men, boxes=False); _ROOM["w"] = L
    return _ROOM["w"]
TV = (430, 250, 1490, 846)                            # the TV screen in the room shot
def room(inner, bw, T):
    im = ground(); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = TV
    d.rectangle([x0 - 50, y1 + 40, x1 + 50, y1 + 64], fill=(36, 26, 20)); d.rectangle([x0 - 50, y1 + 64, x0 - 30, H], fill=(36, 26, 20)); d.rectangle([x1 + 30, y1 + 64, x1 + 50, H], fill=(36, 26, 20))
    d.rounded_rectangle([x0 - 30 + 16, y0 - 30 + 16, x1 + 30 + 16, y1 + 30 + 16], 22, fill=(14, 17, 22))
    d.rounded_rectangle([x0 - 30, y0 - 30, x1 + 30, y1 + 30], 22, fill=(26, 28, 34)); d.rectangle([x1 - 90, y1 + 8, x1 - 40, y1 + 20], fill=(80, 220, 120))
    scr = inner.resize((x1 - x0, y1 - y0), Image.BILINEAR)
    if bw > 0: scr = K.tint(scr, 1 - bw, 1 - 0.1 * bw)
    im.alpha_composite(scr.convert("RGBA"), (x0, y0))
    g = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
    for yy in range(0, y1 - y0, 4): gd.line([(0, yy), (x1 - x0, yy)], fill=(0, 0, 0, 26))
    gd.polygon([(0, 0), (int((x1 - x0) * 0.35), 0), (0, int((y1 - y0) * 0.5))], fill=(255, 255, 255, 18)); im.alpha_composite(g, (x0, y0))
    Wt = watchers(); im.alpha_composite(Wt, (0, H - Wt.height + 40)); reg("fx:watchers", (0, H - Wt.height + 40, W, H))
    return im
T_RW = max(min(S("L04") - 0.95, E("L03") + 0.12), wt("L03", "chop", 0) + 0.9)      # v6: the title holds till CHOP is written (0.9 s)
RW_LEN, OUT_LEN = 1.25, 1.35
def rewind_tau(u): return 1.6 - (1.6 + 1.4) * sstep(0, 1, u / RW_LEN)
@scene(T_RW, "rewind_tv", three_d=True)
def s_rewind(t, u, span):
    if u < RW_LEN:                                       # the opening, rewinding fast (VHS look)
        tau = rewind_tau(u); im = draw3d(open_cam(tau), KONSA, tau, MBG, "mbg", KON, "konsa")
        a = np.array(im.convert("RGB")); rng = np.random.default_rng(max(0, int(u * 30)))
        for _ in range(5):
            y = int(rng.uniform(0, H - 40)); hgt = int(rng.uniform(6, 28)); sh_ = int(rng.uniform(-60, 60)); a[y:y + hgt] = np.roll(a[y:y + hgt], sh_, axis=1)
        a[..., 0] = np.roll(a[..., 0], 6, axis=1); im = K.tint(Image.fromarray(a), 0.7, 0.95)
        d = ImageDraw.Draw(im)
        for x in (W - 250, W - 170): d.polygon([(x + 70, 180), (x, 220), (x + 70, 260)], fill=WHITE)
        KT.label(im, "REWIND", W - 210, 300, size=28, bg=(14, 17, 22), fg=WHITE, name="rw"); return im
    v = u - RW_LEN; tk = wt("L04", "know") - T_RW - RW_LEN
    tau = min(1.6, -1.4 + 0.75 * min(v, tk))              # plays again on the TV; freezes as the screen goes black and white
    inner = draw3d(open_cam(tau), KONSA, tau, MBG, "mbg", KON, "konsa").convert("RGB")
    bw = sstep(0, 0.35, t - wt("L04", "know"))
    R = room(inner, bw, t)
    z = 1.0 + (W / (TV[2] - TV[0]) - 1.0) * (1 - eout(min(1, v / OUT_LEN)))          # zoom out from the TV screen to the room
    im = K.zoom(R, z, (TV[0] + TV[2]) / 2, (TV[1] + TV[3]) / 2)
    for j, (w_, txt, bg_, fg_) in enumerate((("know", "THEY KNOW IT'S COMING", WHITE, INK), ("why", "SO WHY DO THEY STILL FALL?", WHITE, INK), ("worse", "WORSE THE FASTER YOU ARE?", YEL, INK))):
        k = t - wt("L04", w_)
        if k > 0: KT.tifo(im, txt, W / 2, 330 + j * 120, size=50, bg=bg_, fg=fg_, edge=RED, s=KT.pop(k), name="hl" + str(j))
    if v > 0.2: illus(im)
    return im
sfx(T_RW + 0.02, "rewind", 0.6); sfx(wt("L04", "know") - 0.03, "tv", 0.6)

# ---- L05 + L06: the promise, and the open loop (note 0:24: "a ??? section that hooks people until the end")
_PAN = {}
def panel3d(which):
    if which not in _PAN:
        Wd, Hd = 640, 400; KT.NOW[0] = S("L05")
        if which == "feet":
            tau = 0.06; a = KONSA.att_xz(0.0); cam = cam16([a[0] + 3.6, 1.0, a[1] - 2.6], [a[0] + 0.2, 0.4, a[1] + 0.1], foc=900, Wd=Wd, Hd=Hd, cy=200)
        else:
            tau = 1.6; dpos = KONSA.def_xz(tau); cam = cam16([dpos[0] - 2.5, 1.6, dpos[1] - 3.6], [dpos[0] + 0.4, 0.3, dpos[1]], foc=900, Wd=Wd, Hd=Hd, cy=200)
        im = scene3d(cam, cast(KONSA, tau, MBG, "mbg", KON, "konsa"), balls=[(KONSA.ball(tau), None)], size=(Wd, Hd)).convert("RGB")
        L = Image.new("RGBA", (Wd + 24, Hd + 24), (250, 246, 236, 255)); L.paste(im, (12, 12)); _PAN[which] = L
    return _PAN[which]
@scene(S("L05") - 0.1, "promise")
def s_promise(t, u, span):
    im = ground(); t6 = S("L06"); slide = eout((t - t6 + 0.1) / 0.6) if t > t6 - 0.1 else 0.0
    for i, (w, which, txt) in enumerate((("feet", "feet", "1 · HIS FEET"), ("defenders", "fall", "2 · WHY THEY FALL"))):
        k = t - wt("L05", w)
        if k > 0:
            P = panel3d(which); s_ = KT.pop(k); cx = 520 + i * 640 - slide * (300 + i * 120); cy = 520 - 0 * slide
            sc = s_ * (1 - 0.45 * slide); P2 = P.resize((max(1, int(P.width * sc)), max(1, int(P.height * sc))), Image.BILINEAR)
            KT.flat_shadow(im, P2, cx - P2.width / 2, cy - P2.height / 2, off=(16, 14)); im.alpha_composite(P2, (int(cx - P2.width / 2), int(cy - P2.height / 2)))
            KT.tifo(im, txt, cx, cy + P2.height / 2 + 40 * (1 - slide) + 10, size=int(44 - 14 * slide), bg=WHITE, edge=GREEN, s=KT.pop(k - 0.1), name="p" + str(i))
    if slide > 0:                                     # the third card: the other one, a black silhouette with a "?"
        M = mystery_sil(820); k = t - t6; x = W + M.width / 2 - (W + M.width / 2 - 1360) * eout(k / 0.6)
        paste_at(im, M, 1.0, x, H - 30 - M.height / 2, "cut:sil")
        if k > 0.5: KT.tifo(im, "3 · ???", 860, 300, size=56, bg=(14, 17, 22), fg=YEL, edge=YEL, s=KT.pop(k - 0.5), name="p3")
        ke = t - wt("L06", "end")
        if ke > 0: KT.stamp(im, "STAY TO THE END", ke, 860, 430, size=58, bg=RED)
        kd = t - wt("L06", "definitely")
        if kd > 0: KT.stamp(im, "YOU'VE SEEN HIM DO IT", kd, 860, 560, size=44, bg=YEL, fg=INK)
    if t > S("L05") + 0.4: illus(im)
    return im
sfx(wt("L06", "only") - 0.3, "riser", 0.45)

# ---------------------------------------------------------------- THE NUMBERS
@scene(S("L07") - 0.1, "doesitwork")
def s_work(t, u, span):
    im = ground(); KT.big_text(im, "DOES IT", W / 2, 420, 150, fg=ink(), name="d1"); KT.big_text(im, "ACTUALLY WORK?", W / 2, 600, 150, fg=RED, name="d2")
    k = t - wt("L07", "clip")
    if k > 0: KT.stamp(im, "OR JUST A GOOD CLIP?", k, W / 2, 790, size=48, bg=(14, 17, 22))
    return im

def diagram(im, t, sim, t_go, rate, title, sub, minute, att_lbl, def_lbl, keeper_lbl, finish_t, score=None, dkit=KON, zwin=(-6.0, 24.0), akit_col=MBG["shirt"]):
    """A flat top-down diagram (ILLUSTRATION), same scale both ways: the goal on the right, Mbappé's run, the defender,
    the chop at the real spot, the shot. zwin = the strip of pitch shown (metres across)."""
    d = ImageDraw.Draw(im); y0, y1 = 236, 872; ppm = (y1 - y0) / (zwin[1] - zwin[0]); x1 = 1560; x0 = x1 - 44 * ppm
    def P(x, z): return (x1 - (2.0 - x) * ppm + 0 * x0, y0 + (z - zwin[0]) * ppm)
    gl = P(0, 0)[0]
    d.rectangle([x0 + 14, y0 + 14, x1 + 14, y1 + 14], fill=(14, 17, 22)); d.rectangle([x0, y0, x1, y1], fill=(46, 128, 58))
    for i in range(int(44 / 4) + 1):
        xa = gl - (i + 1) * 4 * ppm
        if xa > x0 - 4 * ppm and i % 2 == 0: d.rectangle([max(x0, xa), y0, min(x1, xa + 4 * ppm), y1], fill=(52, 140, 64))
    lc = (236, 244, 236)
    def Lz(z): return min(y1, max(y0, P(0, z)[1]))
    d.line([(gl, y0), (gl, y1)], fill=lc, width=5)
    for dx, hz in ((16.5, 20.16), (5.5, 9.16)):
        d.line([(gl, Lz(-hz)), (P(-dx, 0)[0], Lz(-hz)), (P(-dx, 0)[0], Lz(hz)), (gl, Lz(hz))], fill=lc, width=5)
    sp = P(-11, 0); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=lc)
    r = 9.15 * ppm; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 127, 233, fill=lc, width=5)
    g0, g1 = P(0, -3.66), P(1.6, 3.66); d.rectangle([g0[0], min(g0[1], g1[1]), g1[0], max(g0[1], g1[1])], outline=lc, width=5)
    tau = (t - t_go) * rate; tt = max(-2.6, min(tau, sim.shot[0]))
    A = lambda x: tuple(sim.att_xz(x)); Dd = lambda x: tuple(sim.def_xz(x))
    pts = [P(*A(-2.6 + i * 0.04)) for i in range(int((tt + 2.6) / 0.04) + 1)]
    if len(pts) > 1: K.drawn_line(d, pts, 1.0, col=WHITE, w=8)
    a = A(tt); dd = Dd(max(-2.6, min(tau, 1.6))); fallen = tau > 0.75
    def dot(p, col, lbl, below, x_=False):
        q = P(*p); d.ellipse([q[0] - 24, q[1] - 24, q[0] + 24, q[1] + 24], fill=col, outline=(14, 17, 22), width=5)
        if x_: d.line([q[0] - 15, q[1] - 15, q[0] + 15, q[1] + 15], fill=(14, 17, 22), width=6); d.line([q[0] - 15, q[1] + 15, q[0] + 15, q[1] - 15], fill=(14, 17, 22), width=6)
        KT.label(im, lbl, q[0] + (0 if below else -10), q[1] + (60 if below else -60), size=26, bg=(14, 17, 22), fg=WHITE, name="dot:" + lbl)
    kz = sim.W3([0, 0, sim.shot[1][2] - sim.z0])[2] * 0.35
    kp = P(-0.8, kz); d.ellipse([kp[0] - 20, kp[1] - 20, kp[0] + 20, kp[1] + 20], fill=(40, 200, 120), outline=(14, 17, 22), width=4)
    KT.label(im, keeper_lbl, kp[0] - 70, kp[1], size=24, bg=(14, 17, 22), fg=WHITE, name="dot:k")
    # the defender is on the attacker's inside: label him on the side away from the attacker
    dz_side = (dd[1] - a[1]); dot(dd, dkit["shirt"], def_lbl, below=dz_side > 0, x_=fallen); dot(a, akit_col if sum(akit_col) < 600 else (246, 246, 248), att_lbl, below=dz_side <= 0)
    k = t - finish_t
    if k > 0:
        tg = sim.W3([sim.shot[1][0] - sim.x0, 0, sim.shot[1][2] - sim.z0]); q0 = P(*a); q1 = P(tg[0] + 0.3, tg[2]); K.drawn_line(d, [q0, q1], min(1, k / 0.4), col=YEL, w=10)
        if score and k > 0.4: KT.stamp(im, score, k - 0.4, x0 + 140, y1 - 70, size=70, bg=RED)
    KT.tifo(im, title, W / 2, 175, size=40, bg=WHITE, edge=RED, name="dtitle")
    KT.stamp(im, minute, 1, x0 + 80, y0 + 66, size=54, bg=(14, 17, 22)); KT.label(im, sub, x0 + 330, y0 + 66, size=24, bg=(14, 17, 22), fg=WHITE, name="dsub")
    if -0.05 < tau < 0.7:
        c = P(*sim.att_xz(0.0)); KT.stamp(im, "CHOP", (tau + 0.05) * 3, c[0] - 150, c[1] + (-70 if c[1] > (y0 + y1) / 2 else 70), size=44, bg=YEL, fg=INK)
    box = P(-16.5, 0)[0]
    illus(im)
@scene(S("L08") - 0.1, "konsa_diag")
def s_konsa(t, u, span):
    im = ground()
    diagram(im, t, KONSA, wt("L09", "chop"), 0.8, "ARSENAL 2-4 REAL MADRID", "CHAMPIONS LEAGUE · 9 DEC 2026", "19'", "MBAPPÉ", "KONSA", "RAYA",
            wt("L09", "finishes"), score="3-1", zwin=(-4.0, 24.5))
    return im
# ---- v5 Harry's note: "a Konsa POV version of the shot mixed in with ref POV would be cool on one of the replays". L09, the
# moment it happens: the referee's view (trailing the play, handheld), cut on "chop" to KONSA'S EYES (shoulder to shoulder, the
# ball goes behind him, he looks back, the world tips as his feet go), cut back to the referee on the finish. Same chop, one clock.
T9C = wt("L09", "chop") + 0.1; T9G = wt("L09", "grass") + 0.15
def pov_tau(t):
    if t < T9C: return t - T9C
    if t < T9G: return chop3d.T_LAND * (t - T9C) / (T9G - T9C)
    return chop3d.T_LAND + 0.6 * (t - T9G)
POV_IN, POV_OUT = wt("L09", "chop") - 0.3, T9G + 0.45
def konsa_eye(tau):
    """Konsa's own camera: his eye, looking where he runs, turning back after the ball once it goes behind him; the roll as he falls."""
    J = KONSA.dfd(tau); h = J["head"]; v = KONSA.def_xz(tau + 0.05) - KONSA.def_xz(tau - 0.05)
    hd = np.array([v[0], 0.0, v[1]]) / (np.linalg.norm(v) + 1e-6) if np.linalg.norm(v) > 0.02 else np.array([1.0, 0.0, 0.0])
    e = h + hd * 0.12 + np.array([0, 0.04, 0]); fwd = e + hd * 8.0 + np.array([0, -1.2, 0])
    b = KONSA.ball(tau); m = KONSA.att(tau)["pelvis"]
    lk = 0.78 * (1 - sstep(0.0, 0.15, tau))                                               # watching Mbappé beside him
    lb = sstep(0.02, 0.35, tau)                                                          # then whipping round after the ball
    nz = lambda v: v / (np.linalg.norm(v) + 1e-9)
    dv = nz(fwd - e) * (1 - lk) + nz(m + np.array([0, 0.3, 0]) - e) * lk; dv = nz(dv) * (1 - lb) + nz(b - e) * lb; look = e + nz(dv) * 6.0
    bob = 0.03 * math.sin(tau * 2 * math.pi * 1.7) * (1 - sstep(0.4, 0.6, tau))
    cam = cam16(list(e + np.array([0, bob, 0])), list(look), foc=1050, cy=560); cam.dist = 6.0
    roll = -38 * sstep(chop3d.T_SKID, chop3d.T_LAND + 0.05, tau); return cam, roll
def ref_cam(t, tau):
    m = mid_xz(KONSA, min(tau, 1.2)); a = KONSA.att_xz(min(tau, 1.3)); f = sstep(0.4, 1.4, tau)
    ex, ez = m[0] - 8.5 + 1.5 * f, m[1] + 2.6
    bob = np.array([0.0, 0.05 * math.sin(t * 9.0), 0.04 * math.sin(t * 4.5)])
    look = np.array([m[0] + 2.0 + 4.0 * f, 0.9, m[1] + (a[1] - m[1]) * 0.6])
    cam = cam16([ex, 1.78, ez] + bob, list(look + bob * 0.5), foc=1550, cy=560); cam.dist = 9.0; return cam
@scene(wt("L08", "with") - 0.1, "pov", three_d=True)
def s_pov(t, u, span):
    tau = pov_tau(t)
    if POV_IN <= t < POV_OUT:
        cam, roll = konsa_eye(tau)
        men = [m for m in cast(KONSA, tau, MBG, "mbg", KON, "konsa", GK1) if m[2] != "konsa"]
        im = film_grade(draw3d_film(cam, KONSA, tau, MBG, "mbg", KON, "konsa", men=men, dof=1.2))
        contact_ring(im, cam, KONSA, tau)
        if abs(roll) > 0.5: im = K.zoom(im.rotate(roll, resample=Image.BICUBIC, fillcolor=(20, 26, 20)), 1.0 + 0.5 * abs(math.sin(math.radians(roll))), W / 2, H / 2)
        if tau > chop3d.T_SKID:                                   # the knock: a blur kick as he hits the grass
            k = 1 - abs(tau - chop3d.T_LAND) / 0.15
            if k > 0: im = Image.blend(im.convert("RGB"), im.convert("RGB").filter(ImageFilter.GaussianBlur(10)), 0.7 * k).convert("RGBA")
        KT.label(im, "KONSA'S EYES", 300, 250, size=32, bg=KON["shirt"], fg=WHITE, name="pov")
    else:
        cam = ref_cam(t, tau); im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa", gk=GK1, trail=chop3d.T_RELEASE < tau < 1.4)
        contact_ring(im, cam, KONSA, tau)
        KT.label(im, "REFEREE'S VIEW", 300, 250, size=32, bg=YEL, fg=INK, name="pov")
        kg = t - T9G
        if kg > 0 and t >= POV_OUT: KT.stamp(im, "ON THE GRASS", kg, 1450, 330, size=54, bg=RED)
        kf = t - wt("L09", "Three")
        if kf > 0: KT.stamp(im, "3-1", kf, 1450, 460, size=80, bg=RED)
    illus(im); return im
sfx(T9C - 0.02, "touch", 1.0); sfx(T9C + (T9G - T9C) * chop3d.T_SKID / chop3d.T_LAND - 0.05, "slide", 0.85); sfx(T9G + 0.05, "gasp", 0.5)
sfx(T9G + (KONSA.shot[0] + KONSA.shot[2] - chop3d.T_LAND) / 0.6, "net", 0.55)
@scene(S("L10") - 0.1, "record")
def s_record(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    k = t - wt("L10", "seventy")
    n = int(round(78 * eout(min(1, max(0, k) / 1.4)))) if k > 0 else 0
    KT.big_text(im, str(n), 560, 470, 300, fg=RED, name="78"); KT.label(im, "CHAMPIONS LEAGUE GOALS", 560, 680, size=34, bg=(14, 17, 22), fg=WHITE)
    k2 = t - wt("L10", "Nobody")
    if k2 > 0: KT.tifo(im, "THE MOST BEFORE TURNING 28", 560, 800, size=40, bg=WHITE, edge=GREEN, s=KT.pop(k2))
    k3 = t - wt("L10", "Messi")
    bx = 1150
    for i, (nm, v, col, kk) in enumerate((("MBAPPÉ", 78, (246, 246, 248), k), ("MESSI", 77, (150, 160, 180), k3))):
        if kk > 0:
            y = 400 + i * 170; L = int(520 * v / 80 * eout(min(1, kk / 0.8)))
            d.rectangle([bx + 10, y + 10, bx + 10 + L, y + 110], fill=(14, 17, 22)); d.rectangle([bx, y, bx + L, y + 100], fill=col)
            d.text((bx + 20, y + 22), f"{nm} {v}", font=KT.AN(56), fill=INK); reg("label:bar" + nm, (bx, y, bx + 540, y + 110))
    K.source(im, "Source: Opta via The Analyst; Al Jazeera", x=SAFE[0], y=860)
    return im
@scene(S("L11") - 0.1, "subbed")
def s_subbed(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    bx0, by0, bx1, by1 = 560, 300, 1360, 760
    d.rectangle([bx0 + 16, by0 + 16, bx1 + 16, by1 + 16], fill=(14, 17, 22)); d.rectangle([bx0, by0, bx1, by1], fill=(18, 20, 26), outline=(60, 64, 72), width=10)
    k = t - wt("L11", "Subbed")
    on = k > 0 and (int(k * 6) % 2 == 0 or k > 0.6)
    if on:
        d.polygon([(bx0 + 80, by0 + 110), (bx0 + 200, by0 + 110), (bx0 + 140, by0 + 200)], fill=(232, 40, 56)); d.text((bx0 + 240, by0 + 70), "KONSA", font=KT.AN(150), fill=(232, 40, 56))
        d.text((bx0 + 70, by0 + 260), "45'", font=KT.AN(120), fill=(255, 214, 40)); d.text((bx0 + 300, by0 + 280), "HALF-TIME", font=KT.AN(90), fill=(255, 214, 40))
    reg("label:board", (bx0, by0, bx1 + 16, by1 + 16)); return im

# ---- Gvardiol: the diagram, then the same 3D slow-mo (note 0:58: "show this one in 3d with the same slow mo mechanic")
T_GV = wt("L12", "chops") + 0.15
def gv_tau(t): return min(1.9, cine_tau(t, T_GV))
@scene(S("L12") - 0.1, "gvardiol_diag")
def s_gvardiol(t, u, span):
    im = ground()
    diagram(im, t, GVAR, T_GV - 2.4, 1.0, "REAL MADRID 3-1 MAN CITY", "CHAMPIONS LEAGUE · 19 FEB 2025", "33'", "MBAPPÉ", "GVARDIOL", "EDERSON",
            1e9, dkit=GVA, zwin=(-24.0, 4.5), akit_col=MBW["shirt"])
    KT.label(im, "POSITION: OUR READING", 1380, 236 - 0, size=22, bg=(14, 17, 22), fg=WHITE, name="ours")
    return im
@scene(wt("L12", "Thirty") - 0.1, "gvardiol3d", three_d=True)
def s_gv3d(t, u, span):
    cam, tau = cine_cam(GVAR, t, T_GV); tau = min(1.9, tau)
    im = draw3d(cam, GVAR, tau, MBW, "mbw", GVA, "gva", gk=GK2, trail=chop3d.T_RELEASE < tau < 1.6); chop_path(im, cam, GVAR, tau); contact_ring(im, cam, GVAR, tau)
    KT.tifo(im, "REAL MADRID 3-1 MAN CITY · 33'", 600, 250, size=34, bg=WHITE, edge=(122, 182, 230), name="gvt")
    kk = t - wt("L12", "flying")
    if kk > 0: KT.stamp(im, "SENT FLYING", kk, 1450, 360, size=56, bg=RED)
    kb = t - wt("L12", "buries")
    if kb > 0: KT.stamp(im, "NEAR POST", kb, 1450, 480, size=50, bg=YEL, fg=INK)
    KT.label(im, "POSITION: OUR READING", 470, 330, size=22, bg=(14, 17, 22), fg=WHITE, name="ours")
    im = slowmo_fx(im, cine_slow(tau), t); illus(im); return im
cine_sfx(GVAR, T_GV, gain=0.95)

@scene(S("L13") - 0.1, "tally")
def s_tally(t, u, span):
    im = ground()
    k0 = t - wt("L13", "hat")
    if k0 > 0: KT.stamp(im, "HAT-TRICK", k0, W / 2, 300, size=70, bg=RED)
    for i, (w, nth, big, small) in enumerate((("Two", 0, "2", "CL NIGHTS"), ("two", 1, "2", "PL DEFENDERS"), ("one", 0, "1", "MOVE"))):
        k = t - wt("L13", w, nth); x = 470 + i * 490
        if k > 0: KT.big_text(im, big, x, 520, 200, fg=ink() if i < 2 else YEL, name="n" + str(i)); KT.tifo(im, small, x, 700, size=40, bg=WHITE, edge=GREEN, s=KT.pop(k))
    ks = t - wt("L13", "someone")
    if ks > 0:                                         # a small silhouette peeks in from the right: the open loop
        M = mystery_sil(420); x = W + M.width / 2 - (W + M.width / 2 - (W - 230)) * eout(ks / 0.5); paste_at(im, M, 1.0, x, H - 40 - M.height / 2, "cut:sil")
        KT.label(im, "SEEN IT BEFORE?", W - 560, 840, size=32, bg=(14, 17, 22), fg=YEL, name="seen")
    k = t - wt("L13", "how")
    if k > 0: KT.stamp(im, "SO HOW?", k, W / 2, 860, size=56, bg=(14, 17, 22))
    return im

# ---------------------------------------------------------------- THE MOVE (3D, slowed right down; note 1:16 "the right way")
@scene(S("L14") - 0.1, "slowmo_side", three_d=True)
def s_slow1(t, u, span):
    tau = min(-0.25, (t - (E("L15") + 0.6)) * 0.5)
    im = draw3d(bcast(KONSA, tau, dist=9.0, up=3.6, back=-0.6, lead=1.6, foc=1600), KONSA, tau, MBG, "mbg", KON, "konsa")
    KT.label(im, "SLOW MOTION", W - 260, 236, size=30, bg=(14, 17, 22), fg=WHITE)
    name_tag(im, "mbg", "MBAPPÉ", (236, 236, 226), num="10"); name_tag(im, "konsa", "KONSA", RED, num="15")     # v6 (Harry 89 s): the tags back
    k = t - wt("L15", "shoulder")                       # v6 (Harry 89 s: "the text sits right on top of the players"): the other side
    if k > 0: KT.tifo(im, "SHOULDER TO SHOULDER", 520, 330, size=46, bg=WHITE, edge=GREEN, s=KT.pop(k))
    k = t - wt("L15", "pushes")
    if k > 0: KT.tifo(im, "BALL PUSHED AHEAD", 520, 440, size=46, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
    illus(im); return im
T_PLANT = wt("L16", "standing")
# ---- v5 the explaining shot (Frame.io: "clearer explaining shot: game-like models, perfect behind-the-leg mechanics, central
# framing, satisfying camera"): the camera is locked on the touch (the standing foot and the ball in the middle of the frame),
# low and close, and orbits slowly round from behind his left shoulder to behind him as the foot wraps behind the leg.
def feet_tau(t):
    ks = [(S("L16") - 0.1, -0.30), (wt("L16", "standing"), chop3d.T_PLANT), (wt("L16", "slices"), chop3d.T_CONTACT - 0.004),
          (wt("L16", "leg", end=True), chop3d.T_RELEASE + 0.05), (S("L17") - 0.1, 0.30)]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if t <= b: return x + (y - x) * sstep(a, b, t) if b > a else y
    return ks[-1][1]
def feet_cam(t):
    q = sstep(S("L16") - 0.1, S("L17") - 0.1, t); A = 172 - 42 * q; r = 4.3 - 0.5 * q        # behind him, round to his right
    pv = (KONSA._pin + KONSA._bc) / 2; e = KONSA.W3([pv[0] + r * math.cos(math.radians(A)), 1.15, pv[1] + r * math.sin(math.radians(A))])
    c = cam16(list(e), list(KONSA.W3([pv[0], 0.62, pv[1]])), foc=1350, cy=600); c.dist = r; return c
@scene(S("L16") - 0.1, "feet", three_d=True)
def s_feet(t, u, span):
    tau = feet_tau(t); cam = feet_cam(t)
    im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa"); chop_path(im, cam, KONSA, tau); contact_ring(im, cam, KONSA, tau)
    d = ImageDraw.Draw(im); J = KONSA.att(tau)
    k = t - wt("L16", "standing")
    if k > 0:
        p = cam.p(J["ankL"]); KT.tifo(im, "STANDING FOOT PAST THE BALL", 520, 300, size=40, bg=WHITE, edge=GREEN, s=KT.pop(k))
        K.arrow(d, (520, 345), (p[0], p[1] - 40), col=WHITE, w=8)
    k = t - wt("L16", "inside")
    if k > 0:
        p = cam.p(J["toeR"]); KT.tifo(im, "INSIDE OF THE OTHER FOOT", 1400, 300, size=40, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
        d = ImageDraw.Draw(im); K.arrow(d, (1400, 345), (p[0], p[1] - 40), col=YEL, w=8)
    k = t - wt("L16", "behind")
    if k > 0: KT.stamp(im, "BEHIND THE LEG", k, 1450, 780, size=52, bg=RED)
    im = slowmo_fx(im, 0.7, t); illus(im); return im
def chop_path(im, cam, sim, tau):
    """v5 (exaggerate the chop): the ball's path drawn on the grass as it happens: a yellow line from the push, round behind the
    standing heel, out the new way, with an arrowhead. Only near the touch."""
    if not (-0.12 < tau < 0.9): return
    pts = [cam.p(sim.ball(x)) for x in np.arange(chop3d.T_PUSH + 0.05, min(tau, 0.6), 0.01)]
    pts = [(p[0], p[1]) for p in pts if p[2] > 0.3]
    if len(pts) < 3: return
    a = 1.0 if tau < 0.6 else max(0.0, 1 - (tau - 0.6) / 0.3)
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.line(pts, fill=(14, 17, 22, int(200 * a)), width=16, joint="curve"); d.line(pts, fill=YEL + (int(255 * a),), width=9, joint="curve")
    (x1, y1), (x0, y0) = pts[-1], pts[-4]; ang = math.atan2(y1 - y0, x1 - x0); s_ = 28
    d.polygon([(x1 + s_ * math.cos(ang), y1 + s_ * math.sin(ang)), (x1 + s_ * math.cos(ang + 2.4), y1 + s_ * math.sin(ang + 2.4)),
               (x1 + s_ * math.cos(ang - 2.4), y1 + s_ * math.sin(ang - 2.4))], fill=YEL + (int(255 * a),))
    im.alpha_composite(L)
def top_cam(): x, z = KONSA.x0, KONSA.z0; return cam16([x - 3.0, 10.5, z - 1.8], [x + 3.0, 0.0, z - 3.0], foc=1450)
def top_pic(tau, akit=MBG, aname="mbg"):
    cam = top_cam(); im = draw3d(cam, KONSA, tau, akit, aname, KON, "konsa"); d = ImageDraw.Draw(im)
    pb = path_pts(cam, lambda x: KONSA.ball(x)[[0, 2]], -0.6, max(-0.6, min(tau, 0.9)))
    pa = path_pts(cam, KONSA.att_xz, -0.6, max(-0.6, min(tau, 0.9))); pd = path_pts(cam, KONSA.def_xz, -0.6, max(-0.6, tau))
    if len(pa) > 1: d.line(pa, fill=(60, 190, 130) if akit is MBG else (230, 230, 230), width=6)
    if len(pd) > 1: d.line(pd, fill=(232, 40, 56), width=6)
    if len(pb) > 1: d.line(pb, fill=YEL, width=6)
    return im, cam
@scene(S("L17") - 0.1, "top", three_d=True)
def s_top(t, u, span):
    tau = min(1.1, (t - (S("L17") + 0.4)) * 0.45)
    im, cam = top_pic(tau)
    k = t - wt("L17", "ball")
    if k > 0: KT.label(im, "THE BALL: ONE TOUCH, NEW DIRECTION", 640, 260, size=34, bg=YEL, fg=INK)
    k = t - wt("L18", "defender")
    if k > 0: KT.tifo(im, "DEFENDER: STILL GOING THE OLD WAY", 1180, 860, size=40, bg=RED, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    illus(im); return im
@scene(S("L19") - 0.1, "loop1", three_d=True)
def s_loop1(t, u, span):
    """'Remember that picture': the same top view, frozen; on 'someone else' Mbappé turns into a black silhouette with a '?'."""
    ks = t - wt("L19", "someone"); sil = ks > 0
    im, cam = top_pic(1.1, SIL if sil else MBG, "sil" if sil else "mbg")
    im = K.zoom(im, 1.0 + 0.05 * u / span, W * 0.5, H * 0.55)
    if not sil: im = K.tint(im, 1 - 0.6 * sstep(0, 0.6, u), 1.0)
    if sil:
        J = KONSA.att(1.1); h = cam.p(J["head"]); z = 1.0 + 0.05 * u / span; hx, hy = W * 0.5 + (h[0] - W * 0.5) * z, H * 0.55 + (h[1] - H * 0.55) * z
        paste_at(im, K.q_glyph(110), KT.pop(ks), hx, hy - 120, "label:q")
    k = t - wt("L19", "Remember")
    if k > 0: KT.tifo(im, "REMEMBER THIS PICTURE", 600, 300, size=46, bg=WHITE, edge=YEL, s=KT.pop(k))
    if sil: KT.stamp(im, "SEE YOU AT THE END", ks - 0.3, 1350, 840, size=50, bg=RED)
    illus(im); return im
sfx(wt("L19", "someone") - 0.03, "impact", 0.35)

# ---------------------------------------------------------------- THE SPEED TRAP
@scene(S("L20") - 0.1, "knows", three_d=True)
def s_knows(t, u, span):
    tau = -0.35 + 0.25 * sstep(0, span, u)
    cam = bcast(KONSA, tau, dist=8.5, up=3.4, back=-0.6, lead=1.4); im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa")
    A = KONSA.att(tau); Dd = KONSA.dfd(tau); pa = cam.p(A["head"]); pd = cam.p(Dd["head"])
    k = t - wt("L20", "knows")
    if k > 0: KT.tifo(im, "KNOWS WHEN", pa[0] - 40, pa[1] - 170, size=42, bg=GREEN, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    k = t - wt("L20", "find")
    if k > 0: KT.tifo(im, "HAS TO FIND OUT", pd[0] + 260, pd[1] - 60, size=42, bg=RED, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    illus(im); return im
@scene(S("L21") - 0.1, "brake", three_d=True)
def s_brake(t, u, span):
    t0 = wt("L22", "one"); tau = min(1.0, (t - t0) * 0.35)
    im = draw3d(bcast(KONSA, tau, dist=11.0, up=4.2, lead=1.8), KONSA, tau, MBG, "mbg", KON, "konsa"); speed_bars(im, KONSA, tau)
    k = t - wt("L21", "keeps")
    if k > 0 and t < S("L22"): KT.tifo(im, "BRAKING ≠ STOPPING", 1300, 300, size=46, bg=WHITE, edge=RED, s=KT.pop(k))
    k = t - wt("L22", "step")
    if k > 0: KT.stamp(im, "ONE STEP", k, 1300, 300, size=60, bg=YEL, fg=INK)
    k = t - wt("L22", "gone")
    if k > 0: KT.stamp(im, "GONE", k, 1300, 420, size=60, bg=GREEN)
    illus(im); return im
@scene(S("L23") - 0.1, "slip", three_d=True)
def s_slip(t, u, span):
    t0 = wt("L23", "turn"); tau = min(1.6, 0.25 + max(0, t - t0) * 0.32)
    d_ = KONSA.def_xz(min(tau, 1.2))
    cam = cam16([d_[0] + 0.5, 1.7, d_[1] - 6.5], [d_[0] + 0.6, 0.6, d_[1]], foc=1500)
    im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa")
    k = t - wt("L23", "feet")
    if k > 0: KT.stamp(im, "FEET GO", k, 1400, 320, size=64, bg=RED)
    k = t - wt("L23", "floor")
    if k > 0: KT.stamp(im, "ON THE FLOOR", k, 1400, 450, size=50, bg=(14, 17, 22))
    KT.label(im, "OUR READING", W - 220, 800, size=24, bg=(14, 17, 22), fg=WHITE)
    illus(im); return im
@scene(S("L24") - 0.1, "more_speed")
def s_more(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    rows = (("faster", "JOGGING NEXT TO HIM", 0.35, GREEN), ("more", "SPRINTING NEXT TO HIM", 1.0, RED))
    for i, (w, lbl, f, col) in enumerate(rows):
        k = t - wt("L24", w); y = 380 + i * 230
        KT.label(im, lbl, 560, y, size=40, bg=(14, 17, 22), fg=WHITE, name="r" + str(i))
        if k > 0:
            L = int(820 * f * eout(min(1, k / 0.7))); d = ImageDraw.Draw(im)
            d.rectangle([960 + 10, y - 50 + 10, 960 + L + 10, y + 50 + 10], fill=(14, 17, 22)); d.rectangle([960, y - 50, 960 + L, y + 50], fill=col)
            reg("label:sbar" + str(i), (960, y - 50, 1790, y + 60))
    KT.tifo(im, "SPEED YOU HAVE TO GET RID OF", W / 2, 240, size=44, bg=WHITE, edge=RED)
    return im                                         # v6 (Harry 136 s: "get rid of cut off"): the last stamp lived 5 frames before the card

# ---------------------------------------------------------------- HOW TO STOP IT
@scene(S("L26") - 0.1, "stop_it", three_d=True)
def s_stopit(t, u, span):
    tau = -1.3 + 0.9 * u / span                       # v6 (Harry 146 s: "the same visual over and over is boring"): from behind, high
    im = draw3d(chase_cam(KONSA, tau), KONSA, tau, MBG, "mbg", KON, "konsa")
    k = t - S("L26")
    KT.tifo(im, "HOW DO YOU STOP IT?", W / 2, 280, size=52, bg=WHITE, edge=GREEN, s=KT.pop(k))
    ko = t - wt("L26", "older")
    if ko > 0 and t < S("L27"): KT.stamp(im, "OLDER THAN HIS CAREER", ko, W / 2, 380, size=48, bg=YEL, fg=INK)
    for j, (w, txt) in enumerate((("stay", "STAY WITH HIM"), ("Match", "MATCH HIS SPEED"))):
        k = t - wt("L27", w)
        if k > 0: KT.stamp(im, txt, k, 400 + j * 1120, 420, size=46, bg=GREEN)
    illus(im); return im
def chase_cam(sim, tau):
    m = mid_xz(sim, tau); return cam16([m[0] - 7.0, 4.4, m[1] - 2.2], [m[0] + 2.6, 0.5, m[1] + 0.2], foc=1400)
def front_cam(sim, tau):
    m = mid_xz(sim, min(tau, 0.1)); return cam16([m[0] + 11.5, 3.4, m[1] + 4.0], [m[0] - 0.2, 0.35, m[1] + 0.3], foc=1500, cy=470)
T_TRAP0 = wt("L28", "chops")
TRAP_RATE = 0.7
def trap_tau(t): return min(1.6, (t - T_TRAP0) * (1.0 if t < T_TRAP0 else TRAP_RATE))
def _trap_pos(tau):
    J = [m for m in cast(KONSA, tau, MBG, "mbg", KON, "konsa") if m[2] == "konsa"][0][0]
    a = min((J["ankL"], J["ankR"]), key=lambda v: v[1]); return np.array([a[0], 0.0, a[2]])
TRAP_SNAP = chop3d.T_SKID
def bear_trap(im, cam, tau):
    """v6 (Harry 152 s: "a cartoon bear trap snapping on him"): open on the grass where his foot lands, snaps on T_SKID, then
    rides his ankle down."""
    if tau < chop3d.T_CONTACT - 0.12: return
    pos = _trap_pos(min(tau, TRAP_SNAP)) if tau < TRAP_SNAP else _trap_pos(tau)
    p = cam.p(pos)
    if p[2] < 0.3: return
    sc = cam.foc * 0.62 / p[2]; x, y = p[0], p[1]; d = ImageDraw.Draw(im, "RGBA")
    pop = min(1.0, (tau - (chop3d.T_CONTACT - 0.12)) / 0.08); sc *= 0.6 + 0.4 * pop
    d.ellipse([x - sc * 0.75 + 6, y - sc * 0.2 + 6, x + sc * 0.75 + 6, y + sc * 0.2 + 6], fill=(10, 12, 16, 120))
    d.ellipse([x - sc * 0.62, y - sc * 0.16, x + sc * 0.62, y + sc * 0.16], fill=(70, 74, 82), outline=(14, 17, 22), width=4)
    if tau < TRAP_SNAP:                                   # open: the two jaws flat, teeth up
        for sgn in (-1, 1):
            cx = x + sgn * sc * 0.42; d.ellipse([cx - sc * 0.36, y - sc * 0.13, cx + sc * 0.36, y + sc * 0.13], outline=(150, 156, 166), width=max(4, int(sc * 0.07)))
            for k in range(5):
                tx = cx - sc * 0.24 + k * sc * 0.12; d.polygon([(tx - sc * 0.04, y - sc * 0.05), (tx + sc * 0.04, y - sc * 0.05), (tx, y - sc * 0.2)], fill=(214, 218, 226), outline=(14, 17, 22))
        d.ellipse([x - sc * 0.08, y - sc * 0.05, x + sc * 0.08, y + sc * 0.05], fill=(200, 160, 40), outline=(14, 17, 22), width=2)
    else:                                                 # shut: two jaws up round the ankle, teeth locked
        k = min(1.0, (tau - TRAP_SNAP) / 0.05); hgt = sc * (0.25 + 0.45 * k)
        for sgn in (-1, 1):
            d.chord([x - sc * 0.4, y - hgt - sc * 0.1, x + sc * 0.4, y + sc * 0.1], 180 if sgn < 0 else 180, 360, fill=None, outline=(150, 156, 166), width=max(5, int(sc * 0.09)))
        zz = [(x - sc * 0.38 + i * sc * 0.095, y - hgt * (0.55 if i % 2 else 0.35)) for i in range(9)]
        d.line(zz, fill=(230, 232, 238), width=max(3, int(sc * 0.05)), joint="curve"); d.line([(x - sc * 0.4, y), (x + sc * 0.4, y)], fill=(14, 17, 22), width=3)
        if tau - TRAP_SNAP < 0.35:                        # the comic burst
            r = sc * (0.6 + 0.8 * (tau - TRAP_SNAP) / 0.35); pts = [(x + r * (1.0 if i % 2 else 0.55) * math.cos(i * math.pi / 8), y - hgt * 0.5 + r * (1.0 if i % 2 else 0.55) * math.sin(i * math.pi / 8)) for i in range(16)]
            d.polygon(pts, outline=(255, 205, 60, 230), width=6)
@scene(S("L28") - 0.1, "trap", three_d=True)
def s_trap(t, u, span):
    tau = trap_tau(t)                                    # v6 (Harry 146 s): a new angle, from in front of them
    cam = front_cam(KONSA, tau); im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa"); bear_trap(im, cam, tau)
    k = t - wt("L28", "trap")
    if k > 0: KT.stamp(im, "THE TRAP", k, 1440, 300, size=70, bg=RED)
    ks = t - (T_TRAP0 + TRAP_SNAP / TRAP_RATE)
    if ks > 0: KT.stamp(im, "SNAP!", ks, 470, 330, size=80, bg=YEL, fg=INK)
    illus(im); return im
sfx(T_TRAP0 + (chop3d.T_CONTACT - 0.12) / 0.5, "pop", 0.35)
sfx(T_TRAP0 + TRAP_SNAP / TRAP_RATE - 0.02, "trapsnap", 0.9)
sfx(T_TRAP0 + TRAP_SNAP / TRAP_RATE + 0.12, "scream", 0.55)
@scene(max(S("L29") - 0.1, T_TRAP0 + chop3d.T_SKID / 0.7 + 1.1), "yard", three_d=True)          # v6: the trap shot holds till he is down
def s_yard(t, u, span):
    t0 = wt("L29", "yard") + 0.4; tau = min(1.3, (t - t0) * 0.6)
    im = draw3d(bcast(STAY, tau, dist=11.5, up=4.2, lead=1.8), STAY, tau, MBG, "mbg", KON, "konsa")
    k = t - wt("L29", "yard")
    if k > 0: KT.tifo(im, "A YARD OFF", 1380, 300, size=48, bg=WHITE, edge=GREEN, s=KT.pop(k))
    k = t - wt("L29", "turn")
    if k > 0: KT.tifo(im, "READY TO TURN", 1380, 410, size=48, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
    KT.label(im, "OUR READING", W - 220, 800, size=24, bg=(14, 17, 22), fg=WHITE)
    illus(im); return im
@scene(S("L30") - 0.1, "scared")
def s_scared(t, u, span):
    im = ground()
    KT.big_text(im, "LOOKS SCARED.", W / 2, 420, 150, fg=ink(), name="s1")
    k = t - wt("L30", "actually")
    if k > 0: KT.big_text(im, "STAYS STANDING.", W / 2, 640, 150, fg=YEL, name="s2")
    return im
@scene(S("L31") - 0.1, "kept_up", three_d=True)
def s_kept(t, u, span):
    tau = 1.6; dpos = KONSA.def_xz(tau)
    cam = cam16([dpos[0] - 3.5, 1.9, dpos[1] - 5.0], [dpos[0] + 1.0, 0.4, dpos[1] + 0.5], foc=1500)
    im = draw3d(cam, KONSA, tau, MBG, "mbg", KON, "konsa"); im = K.zoom(im, 1.06 - 0.04 * u / span, W * 0.5, H * 0.6)
    k = t - wt("L31", "kept")
    if k > 0: KT.stamp(im, "HE KEPT UP", k, W / 2, 300, size=64, bg=(14, 17, 22))
    k = t - wt("L31", "happened")
    if k > 0: KT.stamp(im, "AND THEN...", k, W / 2, 430, size=56, bg=RED)
    illus(im); return im

# ---------------------------------------------------------------- ??? -> RONALDO (the payoff at the end)
T_RO = wt("L33", "behind") + 0.1
def rome_tau(t): return min(2.2, cine_tau(t, T_RO, pre=0.42))
@scene(S("L32") - 0.1, "rome_sil", three_d=True)
def s_rome(t, u, span):
    """The other one, as a black silhouette with a '?': Rome 2016, from the left, Florenzi on his inside, the same slow-mo."""
    cam, tau = cine_cam(ROME, t, T_RO, pre=0.42); tau = min(2.2, tau)
    tf = ROME.shot[0] + 0.1          # the curler: the camera rises and turns to the far top corner
    if tau > tf:                     # behind and above him, wide enough to keep him in the picture as it flies in
        a_ = ROME.att_xz(min(tau, tf + 0.3)); g_ = np.array([0.0, ROME.shot[1][2] * (-1 if ROME.mir else 1)]); dv = (a_ - g_) / np.linalg.norm(a_ - g_)
        e_ = a_ + dv * 4.8; l_ = a_ + (g_ - a_) * 0.8                          # (v4: aimed further on, and the lens closes in on the goal as it flies)
        cam = orbit((cam.e, cam.e + cam.f * 10), ([e_[0], 2.7, e_[1]], [l_[0], 1.15, l_[1]]), eout((tau - tf) / 0.6), cam.foc, 1300 + 1100 * sstep(tf + 0.2, tf + 0.9, tau))
    im = draw3d(cam, ROME, tau, SIL, "sil", FLO, "flo", gk=GK1, trail=chop3d.T_RELEASE < tau < 2.0); chop_path(im, cam, ROME, tau); contact_ring(im, cam, ROME, tau)
    if tau < ROME.shot[0]: head_q(im, cam, ROME.att(tau), u)          # off once he strikes it: the ball into the top corner is the picture
    KT.tifo(im, "ROME · 17 FEB 2016 · 57'", 560, 250, size=36, bg=WHITE, edge=YEL, name="rt")
    for j, (w_, txt) in enumerate((("run", "SAME RUN"), ("defender", "SAME DEFENDER NEXT TO HIM"))):
        k_ = t - wt("L32", w_)
        if k_ > 0 and t < min(S("L33"), cine_t(-0.2, T_RO, 0.42)): KT.tifo(im, txt, 1400, 300 + j * 100, size=40, bg=WHITE, edge=YEL, s=KT.pop(k_), name="r" + str(j))   # off before the push-in
    kg = t - wt("L33", "ground")
    if kg > 0: KT.stamp(im, "DEFENDER DOWN", kg, 1450, 330, size=52, bg=RED)
    kc = t - wt("L33", "corner")
    if kc > 0: KT.stamp(im, "TOP CORNER", kc, 1450, 450, size=52, bg=YEL, fg=INK)
    im = slowmo_fx(im, cine_slow(tau, 0.42), t); illus(im); return im
cine_sfx(ROME, T_RO, pre=0.42)
sfx(T_REVEAL - 1.6, "riser", 0.6); sfx(T_REVEAL - 0.02, "impact", 0.7)
@scene(S("L34") - 0.95, "reveal")
def s_reveal(t, u, span):
    """v5 (Frame.io: "this reveal should be better ... slower, with great motion"): the silhouette turns slowly to camera under
    turning rays; on "Cristiano" a white flash, then the real photo sweeps up through him over 1.2 s behind a bright gold edge,
    the camera keeps pushing in, the name stamps in, then the pencil re-writes the name of the move."""
    im = ground(); k = t - T_REVEAL; cx, bot, h = 1400, H - 30, 900
    col = KT.chap_col(); paste_at(im, rays(KT.shade(col, 1.25 if k > 0 else 1.08), u * (10 if k < 0 else 4)), 1.0 + 0.1 * sstep(0, 2, k), cx, 520)
    turn = 0.10 * (1 - sstep(-1.2, 0.2, k))
    if k < 0:
        M = quad_tilt(mystery_sil(h), turn); sc = 0.94 + 0.05 * sstep(-1.5, 0, k); paste_at(im, M, sc, cx, bot - M.height * sc / 2, "cut:sil")
        KT.tifo(im, "SO WHO IS IT?", 600, 400, size=56, bg=(14, 17, 22), fg=YEL, edge=YEL)
    else:
        q = sstep(0.05, 1.25, k); M = mystery_sil(h, q=False); R = cut("cr", h, mono=True)
        Mx = M.copy(); Rp = Image.new("RGBA", M.size, (0, 0, 0, 0)); Rp.alpha_composite(R, ((M.width - R.width) // 2, (M.height - R.height) // 2))
        yl = int(M.height * (1 - q)); mk = Image.new("L", M.size, 0); ImageDraw.Draw(mk).rectangle([0, yl, M.width, M.height], fill=255); mk = mk.filter(ImageFilter.GaussianBlur(14))
        Rp.putalpha(Image.fromarray(np.minimum(np.array(Rp.getchannel("A")), np.array(mk)))); Mx.alpha_composite(Rp)
        if 0 < q < 1:                                                    # the gold edge riding up through him
            ed = Image.new("L", M.size, 0); ImageDraw.Draw(ed).rectangle([0, yl - 10, M.width, yl + 10], fill=255); ed = ed.filter(ImageFilter.GaussianBlur(8))
            G = Image.new("RGBA", M.size, (255, 214, 80, 0)); G.putalpha(Image.fromarray(np.minimum(np.array(M.getchannel("A")), np.array(ed))))
            Mx.alpha_composite(G)
        z = 1.0 + 0.06 * sstep(0, 3.0, k); Mz = Mx.resize((int(Mx.width * z), int(Mx.height * z)), Image.LANCZOS)
        KT.flat_shadow(im, Mz, cx - Mz.width / 2, bot - Mz.height, off=(int(26 * q), int(20 * q))) if q > 0.3 else None
        im.alpha_composite(Mz, (int(cx - Mz.width / 2), int(bot - Mz.height))); reg("cut:cr", (cx - Mz.width / 2, bot - Mz.height, cx + Mz.width / 2, bot))
        if k < 0.25: im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(235 * (1 - k / 0.25)))))
        credit(im, CREDIT["cr"], W - 30, bot - 80, "r")
        kn = k - 0.35
        if kn > 0: KT.stamp(im, "CRISTIANO RONALDO", kn, 600, 230, size=74, bg=YEL, fg=INK)
        kb = t - wt("L34", "Mbappé")
        if kb > 0:
            KT.big_text(im, "THE MBAPPÉ", 600, 500, 110, fg=WHITE, name="m1"); KT.big_text(im, "CHOP", 600, 670, 170, fg=YEL, name="m2")
            d = ImageDraw.Draw(im); KT.strike(d, (330, 440, 870, 560), min(1, (t - wt("L34", "It's")) / 0.3) if t > wt("L34", "It's") else 0, col=RED, w=16)
        kr = t - wt("L34", "Ronaldo", 1)
        if kr > 0: pencil_text(im, "RONALDO", 600, 380, 96, RED, kr / 0.45, "rn")
    return im
sfx(wt("L34", "Ronaldo", 1) - 0.05, "pencil", 0.5)
# ---- v5 the side by side (Frame.io: "full body, central, 50/50 with Ronaldo"; "exaggerate Ronaldo's movement; each has their
# own flair in the side by side"): each half follows its man, full body, in the middle of his half; then each celebrates his
# own way: Ronaldo's jump-turn and "SIU" landing, Mbappé's folded arms.
from fig3d_snap import pose as _pose
CR_SIU = _pose(pitch=-4, roll=0, Lf=-10, Lab=22, Lk=14, Rf=-10, Rab=22, Rk=14, aLf=-10, aLab=58, aLe=-6, aRf=-10, aRab=58, aRe=-6)
CR_JUMP = dict(CR_SIU, air=0.55, Lk=60, Rk=60, Lf=30, Rf=30, aLab=150, aRab=150)
def celebrate(sim, tau, who):
    """The attacker after the goal: his own celebration, facing the camera side, where he finished."""
    t_end = sim.shot[0] + sim.shot[2] + 0.25
    if tau < t_end: return sim.att(tau)
    v = tau - t_end; P = sim.att_xz(t_end)
    if who == "cr":
        p = mix7(CR_JUMP, CR_SIU, sstep(0.45, 0.7, v)) if v > 0.2 else mix7(dict(men3d.run_pose(t_end, 1.6)), CR_JUMP, sstep(0, 0.2, v))
        yaw = 90 - 180 * sstep(0.1, 0.5, v)                       # the spin in the air, landing facing the camera
    else:
        p = mix7(dict(men3d.run_pose(t_end, 1.6)), M_FOLD, sstep(0, 0.45, v)); yaw = 90 if not sim.mir else -90
    return skeleton7(p, (P[0], P[1]), yaw=yaw)
def split_cam(sim, tau):
    """Side-on from the near touchline, close: the pair full body in the middle of the half."""
    tt = min(tau, sim.shot[0] + sim.shot[2] + 0.3); a = sim.att_xz(tt); dz = 1 if not sim.mir else -1     # on HIS side: the defender never hides him
    return cam16([a[0] - 1.0, 1.35, a[1] + dz * 6.4], [a[0] + 0.3, 0.9, a[1]], foc=1150, Wd=W // 2, Hd=H, cy=600)
_SPL = {}
@scene(S("L35") - 0.1, "split", three_d=True)
def s_split(t, u, span):
    t0 = wt("L35", "Ronaldo") - 0.2; tau = -1.3 + (t - t0) * 0.62 if t > t0 else -1.3
    out = Image.new("RGBA", (W, H))
    for i, (sim, ak, an, dk, dn, gk, lbl, who, fl) in enumerate(((ROME, CRG, "crg", FLO, "flo", GK1, "RONALDO · 2016 · FROM THE LEFT", "cr", "THE SIU"),
                                                                 (KONSA, MBG, "mbg", KON, "konsa", GK1, "MBAPPÉ · 2026 · FROM THE RIGHT", "mb", "ARMS FOLDED"))):
        tt = min(tau, 3.2); cam = split_cam(sim, tt); KT.NOW[0] = t
        men = [(celebrate(sim, tt, who), ak, an), (sim.dfd(tt), dk, dn)]
        bg = K.scene3d(cam, [], balls=(), size=(W // 2, H)).convert("RGB"); side_stands(bg, cam); bg = bg.filter(ImageFilter.GaussianBlur(1.6))
        b = sim.ball(tt); _BALLS[:] = [(b, ball_trail(sim, tt) if -0.2 < tt < 2 else None)]
        try: draw_clean(bg, cam, [m for m in men if (m[0]["pelvis"] - cam.e) @ cam.f > 0.7], boxes=False)
        finally: _BALLS[:] = []
        half = bg.convert("RGBA")
        out.alpha_composite(half, (i * W // 2, 0))
        KT.label(out, lbl, i * W // 2 + W // 4, 250, size=30, bg=(14, 17, 22), fg=WHITE, name="sl" + str(i))
        kf_ = tt - (sim.shot[0] + sim.shot[2] + 0.4)
        if kf_ > 0: KT.stamp(out, fl, kf_, i * W // 2 + W // 4, 345, size=50, bg=YEL if who == "cr" else GREEN, fg=INK if who == "cr" else WHITE)
    out = film_grade(out)
    d = ImageDraw.Draw(out); d.rectangle([W // 2 - 6, 0, W // 2 + 6, H], fill=(14, 17, 22))
    kc = t - wt("L35", "curled")
    if kc > 0 and t < wt("L35", "Same"): KT.stamp(out, "TOP CORNER", kc, W // 4, 450, size=44, bg=YEL, fg=INK)
    kd = t - wt("L35", "drilled")
    if kd > 0 and t < wt("L35", "Same"): KT.stamp(out, "LOW, NEAR POST", kd, 3 * W // 4, 450, size=44, bg=YEL, fg=INK)
    kf = t - wt("L35", "Same")
    if kf > 0: KT.stamp(out, "SAME MOVE, JUST FLIPPED", kf, W / 2, 800, size=56, bg=RED)
    illus(out); return out
@scene(S("L36") - 0.1, "idol")
def s_idol(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    d.rectangle([260, 240, 1000, 960], fill=(230, 222, 204)); d.rectangle([260, 240, 1000, 960], outline=(14, 17, 22), width=8)
    L = cut("cr", 560, mono=True); px, py = 630 - L.width / 2, 300
    d.rectangle([px - 10 + 14, py - 10 + 14, px + L.width + 10 + 14, py + 560 + 50], fill=(14, 17, 22)); d.rectangle([px - 10, py - 10, px + L.width + 10, py + 600], fill=(250, 248, 240))
    crop = L.crop((0, 0, L.width, min(L.height, 600))); im.alpha_composite(crop, (int(px), int(py)))
    d.ellipse([620, 268, 640, 288], fill=RED)
    credit(im, CREDIT["cr"], 990, 920, "r")
    k = t - wt("L36", "idol")
    if k > 0:
        KT.tifo(im, "“MY OTHER BIG IDOL”", 1400, 420, size=50, bg=WHITE, edge=(200, 146, 36), s=KT.pop(k))
        KT.label(im, "KYLIAN MBAPPÉ, VIA FOURFOURTWO", 1400, 520, size=26, bg=(14, 17, 22), fg=WHITE)
    k = t - wt("L36", "posters")
    if k > 0: KT.label(im, "ON HIS BEDROOM WALL AS A KID", 1400, 300, size=32, bg=(14, 17, 22), fg=WHITE)
    reg("label:wall", (260, 240, 1014, 974)); return im
@scene(S("L37") - 0.1, "streak")
def s_streak(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    k0 = t - wt("L37", "eighth")
    for i in range(8):
        x = 360 + i * 170; on = k0 > i * 0.12
        d.ellipse([x - 60 + 8, 400 - 60 + 8, x + 60 + 8, 400 + 60 + 8], fill=(14, 17, 22))
        d.ellipse([x - 60, 400 - 60, x + 60, 400 + 60], fill=YEL if on else (90, 70, 30))
        if on: d.text((x, 400), str(i + 1), font=KT.AN(70), fill=INK, anchor="mm")
    reg("label:balls", (300, 340, 1630, 468))
    KT.tifo(im, "UCL GAMES IN A ROW WITH A GOAL, FOR MADRID", W / 2, 560, size=40, bg=WHITE, edge=(200, 146, 36))
    k = t - wt("L37", "Ronaldo"); kin = t - wt("L37", "Only")    # v6 (Harry 209.5 s: "Ronaldo cut off"): in full, above the captions, from "Only"
    if kin > 0:
        L = KT.mono_cut(full_cut("cr", 400)); q = eout(min(1.0, kin / 0.4)); x = 1560 - L.width / 2 + (1 - q) * 300; y = 870 - L.height
        rim = Image.new("RGBA", L.size, YEL + (255,)); rim.putalpha(L.getchannel("A").filter(ImageFilter.MaxFilter(9)))
        KT.flat_shadow(im, L, x, y, off=(18, 14)); im.alpha_composite(rim, (int(x), int(y))); im.alpha_composite(L, (int(x), int(y)))
        reg("cut:streakcr", (x, y, x + L.width, y + L.height)); credit(im, CREDIT["cr"], W - 40, 832, "r")
    if k > 0: KT.stamp(im, "ONLY OTHER: RONALDO", k, 700, 760, size=52, bg=RED)
    K.source(im, "Source: Opta via The Analyst", x=SAFE[0], y=860)
    return im
# ---- the YouTube end screen (Harry, in his recording: "I don't like this cut out, it's cut off at the bottom. I prefer the
# full screen one ... a side by side of Ronaldo and Mbappé in the middle, the two videos on the other side and the subscribe
# thing at the top"). 20 s. The two slots are empty frames: YouTube puts the video cards on them.
SLOT_W, SLOT_H = 460, 259
SLOTS = [(50, 470), (W - 50 - SLOT_W, 470)]
_ES = {}
def full_cut(name, h):
    if (name, h) not in _ES:
        L = K.trim(Image.open(CUTS[name]).convert("RGBA")); L = sized(L, h); _ES[(name, h)] = pad(L, 12)
    return _ES[(name, h)]
FACE_BOX = (620, 345)
def face_window_img(t):
    im = face_img("L38", t); cw, ch = 1100, 619; cx, cy = W * 0.55, H * 0.45
    return im.crop((int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2))).resize(FACE_BOX, Image.LANCZOS)
@scene(wt("L38", "If") - 0.05, "endscreen")
def s_endscreen(t, u, span):
    """v6 (Harry 220.5 s: the end screen starts at the last facecam): his face in a window in the middle of the end screen
    (subscribe on top, Ronaldo and Mbappé behind, the two video slots at the sides); when he stops, the window closes."""
    im = ground(); col = KT.chap_col()
    paste_at(im, rays(KT.shade(col, 1.12), u * 5), 1.0, W / 2, 640)
    d = ImageDraw.Draw(im)
    for i, (n, x0) in enumerate((("cr", 0), ("mbfull", 1))):
        up_ = t - (E("L38") + 0.35) - 0.15 * i            # v6: they slide in as his window closes (while he talks: his face, the slots, subscribe)
        q = eout(min(1.0, up_ / 0.6)) if up_ > 0 else 0.0
        if q <= 0: continue
        L = full_cut("cr", 700) if n == "cr" else full_cut("mbfull", 560)
        cx = (W / 2 - 230) if n == "cr" else (W / 2 + 215); bot = H - 70
        L2 = KT.mono_cut(L); x = cx - L2.width / 2 + (1 - q) * (-500 if n == "cr" else 500); y = bot - L2.height + 4 * math.sin(u * 1.4 + i)
        rim = Image.new("RGBA", L2.size, YEL + (255,)); rim.putalpha(L2.getchannel("A").filter(ImageFilter.MaxFilter(9)))
        KT.flat_shadow(im, L2, x, y, off=(22, 18)); im.alpha_composite(rim, (int(x), int(y))); im.alpha_composite(L2, (int(x), int(y)))
        reg("cut:end" + n, (x, y, x + L2.width, y + L2.height))
        KT.label(im, "RONALDO" if n == "cr" else "MBAPPÉ", cx, bot + 30, size=30, bg=(14, 17, 22), fg=YEL if n == "cr" else WHITE, name="en" + n)
    for j, (x0, y0) in enumerate(SLOTS):
        q = eout(min(1.0, max(0.0, u - 0.4 - 0.15 * j) / 0.5))
        if q <= 0: continue
        yy = y0 + (1 - q) * 80; d = ImageDraw.Draw(im, "RGBA")
        d.rectangle([x0 + 12, yy + 12, x0 + SLOT_W + 12, yy + SLOT_H + 12], fill=(14, 17, 22, 255))
        d.rectangle([x0, yy, x0 + SLOT_W, yy + SLOT_H], fill=(20, 24, 34, 255), outline=WHITE, width=5)
        KT.label(im, ("WATCH NEXT", "MORE LIKE THIS")[j], x0 + SLOT_W / 2, yy - 34, size=28, bg=WHITE, fg=INK, name="slot" + str(j))
        reg("fx:slot" + str(j), (x0, yy, x0 + SLOT_W, yy + SLOT_H))
    q = KT.pop(u - 0.2)                                       # subscribe, at the top
    if u > 0.2:
        d = ImageDraw.Draw(im); bw, bh, cx, cy = 520, 96, W / 2, 200
        B = Image.new("RGBA", (bw + 16, bh + 16), (0, 0, 0, 0)); bd = ImageDraw.Draw(B)
        bd.rounded_rectangle([12, 12, bw + 12, bh + 12], 48, fill=(14, 17, 22)); bd.rounded_rectangle([0, 0, bw, bh], 48, fill=(232, 30, 40))
        bd.text((bw / 2, bh / 2), "SUBSCRIBE", font=KT.AN(64), fill=WHITE, anchor="mm")
        paste_at(im, B, q, cx, cy, "label:sub")
        if u > 0.7: KT.label(im, "ONE NEW EXPLAINER EVERY WEEK", W / 2, 300, size=28, bg=(14, 17, 22), fg=WHITE, name="subtxt")
    credit(im, "Photos: Wikimedia Commons (2012);", 40, H - 74); credit(im, "2022 World Cup final, via web", 40, H - 44)          # v5: bottom left, clear of the MBAPPÉ label
    kc = t - (E("L38") + 0.25); op = 1.0 if kc < 0 else max(0.0, 1 - eout(min(1.0, kc / 0.45)))
    if op > 0.01 and t < E("L38") + 0.12 + 0.01 + 0.5:
        F_ = face_window_img(min(t, E("L38") + 0.1)).convert("RGBA"); fw_, fh_ = FACE_BOX
        fr = Image.new("RGBA", (fw_ + 16, fh_ + 16), WHITE + (255,)); fr.alpha_composite(F_, (8, 8)); s_ = 0.6 + 0.4 * op if kc > 0 else min(1.0, 0.85 + u / 2)
        fr = fr.resize((max(1, int(fr.width * s_)), max(1, int(fr.height * s_))), Image.BICUBIC)
        if op < 1: fr.putalpha(fr.getchannel("A").point(lambda v: int(v * op)))
        x, y = W / 2 - fr.width / 2, 590 - fr.height / 2; KT.flat_shadow(im, fr, x, y, off=(18, 14)); im.alpha_composite(fr, (int(x), int(y)))
        reg("fx:face", (x, y, x + fr.width, y + fr.height))
    return im

SC.sort(key=lambda s: s["start"]); SB = [s["start"] for s in SC]
WIPE_AT = {}
_WK = [(KON, "konsa"), (MBG, "mbg"), (GVA, "gva"), (KON, "konsa"), (FLO, "flo"), (MBG, "mbg")]
for _i in range(1, len(SC)):
    if SC[_i]["three_d"] and SC[_i - 1]["three_d"] and SC[_i - 1]["name"] != "open3d":
        _k = _WK[len(WIPE_AT) % len(_WK)]; WIPE_AT[_i] = (SC[_i]["start"], _k[0], _k[1], 1 if len(WIPE_AT) % 2 == 0 else -1)
# v6 (Harry: "more sound effects to raise the level, but never over the voice and not annoying"): a whoosh on every whip,
# a thud on each chapter card, a soft pop on each stamp; mix.py lays a quiet crowd under the 3D shots and ducks these under him.
for _v in WIPE_AT.values(): sfx(_v[0] - 0.22, "whoosh", 0.35)
for _k in ("L07", "L14", "L20", "L26", "L32"): sfx(S(_k) - 0.75, "thud", 0.4)
for _k, _w in (("L02", "floor"), ("L15", "shoulder"), ("L15", "pushes"), ("L26", "older"), ("L27", "stay"), ("L27", "Match"), ("L28", "trap"),
               ("L29", "yard"), ("L29", "turn"), ("L37", "Ronaldo")): sfx(wt(_k, _w) - 0.03, "pop", 0.22)
AMB = [(SC[_i]["start"], SC[_i + 1]["start"] if _i + 1 < len(SC) else TOTAL) for _i in range(len(SC)) if SC[_i]["three_d"]]
def scene_idx(T): return max(i for i in range(len(SC)) if T >= SC[i]["start"] or i == 0)
def scene_end(i): return SC[i + 1]["start"] if i + 1 < len(SC) else TOTAL

# ================================================================== the bar, the captions, the chapter cards
_LOGO = {}
def _disc(col, draw):
    """A 58 px chapter icon: a coloured disc with a drawn picture (the bar's rider for that chapter)."""
    L = Image.new("RGBA", (64, 64), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([2, 2, 61, 61], fill=(14, 17, 22)); d.ellipse([5, 5, 58, 58], fill=col); draw(d); return L
def _icons():
    if _LOGO: return
    Lg = Image.new("RGBA", (520, 150), (0, 0, 0, 0)); brand_big(Lg, x1=470, y=24, icon=70, size=40); Lg = Lg.crop(Lg.getchannel("A").getbbox())
    Lg = Lg.resize((int(Lg.width * 46 / Lg.height), 46), Image.LANCZOS)
    Sh = Image.new("RGBA", Lg.size, (14, 17, 22, 0)); Sh.putalpha(Lg.getchannel("A").point(lambda a: 200 if a > 60 else 0))
    B = Image.new("RGBA", (Lg.width + 4, Lg.height + 4), (0, 0, 0, 0)); B.alpha_composite(Sh, (3, 3)); B.alpha_composite(Lg); _LOGO["logo"] = B
    _LOGO["mb"] = K.outline(pad(sized(KT.mono_cut(K.trim(Image.open(CUTS["mb"]).convert("RGBA"))), 54)), 4)
    _LOGO["sil"] = K.outline(pad(sized(K.trim(K.silhouette(cut("cr", 300, mono=False))), 54)), 4)
    _LOGO["cr"] = K.outline(pad(sized(KT.mono_cut(K.trim(Image.open(CUTS["cr"]).convert("RGBA"))), 54)), 4)
    _LOGO["num"] = _disc(YEL, lambda d: d.text((32, 33), "78", font=KT.AN(34), fill=INK, anchor="mm"))           # THE NUMBERS: his 78th
    def boot(d):                                                                                                 # THE MOVE: boot + ball
        d.ellipse([33, 30, 51, 48], fill=WHITE, outline=INK, width=2); d.polygon([(12, 22), (24, 22), (26, 38), (38, 44), (36, 50), (12, 50)], fill=(255, 120, 40), outline=INK)
    _LOGO["move"] = _disc(GREEN, boot)
    def gauge(d):                                                                                                # THE SPEED TRAP: a speedo in the red
        d.arc([12, 14, 52, 54], 180, 360, fill=WHITE, width=5); d.line([(32, 36), (48, 22)], fill=YEL, width=5); d.ellipse([28, 32, 36, 40], fill=WHITE)
    _LOGO["speed"] = _disc(RED, gauge)
    def shirt(d):                                                                                                # HOW TO STOP IT: Konsa's 15
        d.polygon([(18, 18), (26, 14), (38, 14), (46, 18), (50, 28), (43, 30), (43, 50), (21, 50), (21, 30), (14, 28)], fill=KON["shirt"], outline=WHITE)
        d.text((32, 34), "15", font=KT.AN(18), fill=WHITE, anchor="mm")
    _LOGO["stop"] = _disc((36, 40, 52), shirt)
CH_ICON = ["mb", "num", "move", "speed", "stop", None]
def bar_x(T, x0, x1):
    """v5 (Frame.io note: "fills quickly then slows per chapter"): each chapter's stretch of bar is sized by its length, and
    inside it the fill eases out: it jumps ahead as the chapter starts, then creeps."""
    ch = chapter_at(T); c0 = CH_T[ch]; c1 = CH_T[ch + 1] if ch + 1 < len(CH_T) else TOTAL
    q = min(1.0, max(0.0, (T - c0) / max(0.1, c1 - c0))); q = 1 - (1 - q) ** 2.6
    X = lambda t: x0 + (x1 - x0) * min(1, max(0, t / TOTAL)); return X(c0) + (X(c1) - X(c0)) * q, X
def top_bar(im, T):
    """v5 (Harry, in his recording: "the bar at the top should be the full screen"): the chapter bar runs edge to edge; the
    KNOWITBALL badge sits small in the bottom-right corner."""
    ch = chapter_at(T); _icons()
    lg = _LOGO["logo"]; im.alpha_composite(lg, (BADGE[2] - lg.width, BADGE[3] - lg.height)); reg("fx:badge", (BADGE[2] - lg.width, BADGE[3] - lg.height, BADGE[2], BADGE[3]))
    d = ImageDraw.Draw(im); x0, x1, y = 40, W - 40, 40
    d.rounded_rectangle([x0 - 4, y - 14, x1 + 4, y + 14], 14, fill=(20, 24, 34), outline=(255, 190, 30), width=2)
    xc, X = bar_x(T, x0, x1)
    if xc - x0 > 4: d.rounded_rectangle([x0, y - 10, xc, y + 10], 10, fill=GREEN)
    for i, (n, c0) in enumerate(CHAPTERS):
        if n == "???" and T >= T_REVEAL: n = "RONALDO"
        x = X(c0) if i else x0 + 6; nx = X(CH_T[i + 1]) if i + 1 < len(CH_T) else x1; mid = (x + nx) / 2
        if i < ch: d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(255, 205, 60), outline=(60, 22, 0), width=2)
        elif i == ch: d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=WHITE, outline=(255, 190, 30), width=5)
        else: d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(70, 78, 96))
        on = i == ch; f = PX(22 if on else 17); w = d.textlength(n, font=f)
        while w > (nx - x) - 4 and f.size > 11: f = PX(f.size - 1); w = d.textlength(n, font=f)
        if n in ("???",) and not on:                      # the ??? node glows, all the way through (the open loop)
            pr = 0.5 + 0.5 * math.sin(T * 4); d.rounded_rectangle([mid - w / 2 - 10, y + 20, mid + w / 2 + 10, y + 52], 10, fill=(int(60 + 120 * pr), int(50 + 100 * pr), 0))
            d.text((mid - w / 2, y + 24), n, font=f, fill=YEL); continue
        if on:
            d.rounded_rectangle([mid - w / 2 - 14, y + 20, mid + w / 2 + 14, y + 58], 10, fill=(255, 196, 40)); d.text((mid - w / 2, y + 22), n, font=f, fill=(20, 12, 0))
        else: d.text((mid - w / 2, y + 24), n, font=f, fill=(255, 220, 140) if i < ch else (190, 196, 210), stroke_width=3, stroke_fill=(14, 17, 22))
    key = CH_ICON[ch] if ch < len(CH_ICON) and CH_ICON[ch] else ("cr" if T >= T_REVEAL else "sil")
    paste_at(im, _LOGO[key], 0.8, min(max(xc, x0 + 28), x1 - 30), y)
    reg("bar", (x0, y - 30, x1 + 6, y + 62))

SUBS = [(("seventy-eighth",), "78th"), (("twenty-eight.",), "28."), (("seventy-seven.",), "77."), (("nineteen",), "19"), (("three-one.",), "3-1."),
        (("thirty-three",), "33"), (("twenty", "twenty-five."), "2025."), (("twenty", "twenty-five,"), "2025,"), (("twenty-sixteen.",), "2016."),
        (("twenty-sixteen,",), "2016,"), (("eighth",), "8th"), (("ninth",), "9th"), (("Nineteen",), "19")]
CAP_SIZE, CAP_W, CAP_Y = 46, 1440, (904, 966)
def _cap_words(k):
    ws = LB[k]["words"]; out = []; j = 0
    while j < len(ws):
        hit = None
        for pat, rep in SUBS:
            n = len(pat); seg = tuple(x[0] for x in ws[j:j + n])
            if tuple(s.lower() for s in seg) == tuple(p.lower() for p in pat): hit = (n, rep); break
        if hit: out.append((hit[1], S(k) + ws[j][1])); j += hit[0]
        else: out.append((ws[j][0], S(k) + ws[j][1])); j += 1
    return out
_CAPB = {}
def cap_blocks(k):
    if k in _CAPB: return _CAPB[k]
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP_SIZE); lines, cur = [], []
    for wd, t in _cap_words(k):
        trial = " ".join(x for x, _ in cur + [(wd, t)])
        if cur and m.textlength(trial, font=f) > CAP_W: lines.append(cur); cur = []
        cur.append((wd, t))
        if wd[-1] in ".?!": lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!": blocks.append(b); b = []
    if b: blocks.append(b)
    _CAPB[k] = blocks; return blocks
def line_at(T):
    k = None
    for r in LINES:
        if T >= r["start"] - 0.05: k = r["key"]
    return k
def caption(im, T):
    k = line_at(T)
    if k is None or T > E(k) + 0.4: return
    blocks = cap_blocks(k); flat = [(bi, li, wi) for bi, b in enumerate(blocks) for li, ln in enumerate(b) for wi in range(len(ln))]
    cur = max([x for x in flat if blocks[x[0]][x[1]][x[2]][1] <= T + 0.03] or [flat[0]])
    blk = blocks[cur[0]]; d = ImageDraw.Draw(im); f = PX(CAP_SIZE); spoken = T <= E(k) + 0.05
    ys = CAP_Y if len(blk) == 2 else CAP_Y[1:]
    for li, ln in enumerate(blk):
        txt = " ".join(x for x, _ in ln); w_ = d.textlength(txt, font=f); x = W / 2 - w_ / 2; y = ys[li]
        d.rectangle([x - 22 + 8, y - 6 + 8, x + w_ + 22 + 8, y + 60 + 8], fill=(14, 17, 22)); d.rectangle([x - 22, y - 6, x + w_ + 22, y + 60], fill=KT.CREAM)
        reg(f"caption:{li}", (x - 22, y - 6, x + w_ + 22, y + 60))
        for wi, (wd, t) in enumerate(ln):
            on = spoken and cur[1] == li and cur[2] == wi
            d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if on else INK); x += d.textlength(wd + " ", font=f)

CARD = {}
for n, (nm, c0) in enumerate(CHAPTERS):
    if n: CARD[n] = (c0 - 0.05, c0 + 1.35, nm)
def chapter_card(im, T):
    """The chapter card: the chapter's flat colour, its name huge, PART n above. In and out on the same dissolve."""
    for n, (a, b, nm) in CARD.items():
        if a <= T < b:
            q = min(1, (T - a) / TR, (b - T) / TR)
            G = KT.tifo_ground(KT.PALC[n]); ink_ = KT.NAVY if KT.is_light(KT.PALC[n]) else KT.CREAM
            if nm == "???":
                M = mystery_sil(640); G.alpha_composite(M, (int(W / 2 - M.width / 2 + 560), int(H - 20 - M.height)))
                KT.big_text(G, "???", W / 2 - 160, 600, 260, fg=YEL, name="card")
            else: KT.big_text(G, nm, W / 2, 560, 200, fg=ink_, name="card")
            L = KT.block("THE OTHER ONE" if nm == "???" else f"PART {n}", PX(46), (14, 17, 22), WHITE, edge=(255, 190, 30))
            G.alpha_composite(L, (int((W / 2 - 160 if nm == "???" else W / 2) - L.width / 2), 320))
            return (Image.blend(im, G, q) if q < 1 else G), (T > b - 0.2)
    return im, True
for n, (a, b, nm) in CARD.items(): sfx(a + 0.05, "impact" if nm == "???" else "shutter", 0.45 if nm == "???" else 0.25)

# ================================================================== a frame
TR = 0.3                                            # the ONE transition: a 0.3 s dissolve
# v5 (Harry on the v4 cold open: "the crowd, the colours, the transitions ... for the whole clip"): every cut from one 3D shot
# to the next hides behind a body crossing the lens, out of focus, like the cold open's out. Each a different man and side.
BAR_IN, BAR_FADE = 9.0, 0.6
WD = 0.5
def whip(img, T, t0, dirn, dur=WD):
    """v6 (Harry 104/113/128/146 s: "a weird Gvardiol flash", "half a transition", "too quick"): the body crossing only
    covered the middle of the frame, so the cut showed at the sides. Now a whip pan: the whole frame slides and smears
    sideways, the cut sits at the peak of the blur, the next shot slides in out of the same smear."""
    q = min(1.0, max(0.0, (T - (t0 - dur / 2)) / dur)); s_ = math.sin(math.pi * q)
    sh = -dirn * W * 0.9 * ((q if T < t0 else q - 1.0)); a = np.asarray(img.convert("RGB"))
    a = np.roll(a, int(sh), axis=1)
    r = int(2 + 46 * s_)
    sm = np.asarray(Image.fromarray(a).resize((W // 4, H // 4), Image.BILINEAR)).astype(np.float32)
    c = np.cumsum(np.pad(sm, ((0, 0), (r + 1, r), (0, 0)), mode="edge"), axis=1); bl = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    bl = Image.fromarray(np.clip(bl, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    return Image.blend(Image.fromarray(a), bl, min(1.0, s_ * 1.5)).convert("RGBA")
def scene_pic(i, T):
    KT.NOW[0] = T; s = SC[i]; im = s["fn"](T, T - s["start"], scene_end(i) - s["start"]).convert("RGBA")
    return im
def frame(T):
    BOX.clear(); i = scene_idx(T)
    wipe = WIPE_AT.get(i + 1) if i + 1 < len(SC) else None
    if wipe is None and i in WIPE_AT and T < SC[i]["start"] + WD / 2: wipe = WIPE_AT[i]
    if wipe is not None and abs(T - wipe[0]) < WD / 2: im = whip(scene_pic(i, T), T, wipe[0], wipe[3])
    elif i + 1 < len(SC) and T > SC[i + 1]["start"] - TR and SC[i]["name"] != "open3d":
        q = (T - (SC[i + 1]["start"] - TR)) / TR; A = scene_pic(i, T); B = scene_pic(i + 1, T); im = Image.blend(A, B, sstep(0, 1, q))
    else: im = scene_pic(i, T)
    im = body_wipe(im, T)
    im, card = chapter_card(im, T)
    if T >= BAR_IN + BAR_FADE: top_bar(im, T)
    elif T >= BAR_IN:                                   # v6 (Harry 0.0 s: no bar for the first 9 s, then it fades in where it would be)
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); top_bar(L, T); a_ = sstep(0, 1, (T - BAR_IN) / BAR_FADE)
        L.putalpha(L.getchannel("A").point(lambda v: int(v * a_))); im.alpha_composite(L)
    if card: caption(im, T)
    return im.convert("RGB")

# ================================================================== RENDER (RUL-KIB-015: never from scratch). Each SCENE is cached on its own
# key: its own code and its neighbours' (the cuts and wipes at its edges), the words said over it, its start and end, and
# everything shared (this file above this line with the scene code taken out, chop3d.py, the chapter times). A run renders only
# the scenes whose key changed; a full redraw only with --from-scratch (and Harry's yes).
import inspect
sys.path.insert(0, os.path.join(HERE, "../../_shared")); import scene_cache
def scene_jobs():
    txt = open(os.path.join(HERE, "build.py")).read(); txt = txt[: txt.index("# ================================================================== RENDER (RUL-KIB-015")]
    srcs = [inspect.getsource(sc["fn"]) for sc in SC]
    common = scene_cache.common_key(txt, srcs, extra=[open(os.path.join(HERE, "chop3d.py")).read(), json.dumps([TOTAL, CH_T, TJ.get("face")])])
    jobs = []
    for i, sc in enumerate(SC):
        a, b = sc["start"], scene_end(i); f0, f1 = int(round(a * FPS)), int(round(b * FPS))
        near = json.dumps([[r["key"], r["start"], r["dur"], r["words"]] for r in LINES if r["start"] < b + 1 and r["start"] + r["dur"] > a - 1])
        key = scene_cache.scene_key(common, srcs[max(0, i - 1): i + 2], near, f"{f0}-{f1}")
        jobs.append((sc["name"], f0, f1, key))
    return jobs
def picture(procs=4):
    parts = scene_cache.render_scenes(scene_jobs(), frame, RUN + "/scenes", fps=FPS, size=(W, H), procs=procs, from_scratch="--from-scratch" in ARGS, sec_per_frame=0.25)
    lst = RUN + "/scenes/list.txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", RUN + "/picture.mp4"], check=True)
    print(RUN + "/picture.mp4")
def seed_from(mp4):
    """One-off: cut an existing full render made from THIS code into the per-scene cache (no redraw)."""
    os.makedirs(RUN + "/scenes", exist_ok=True)
    for name, f0, f1, key in scene_jobs():
        out = f"{RUN}/scenes/{f0:06d}_{name}_{key}.mp4"
        if f1 > f0 and not os.path.exists(out):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", f"trim=start_frame={f0}:end_frame={f1},setpts=PTS-STARTPTS", "-an",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out], check=True); print("seeded", os.path.basename(out))

def listing():
    bad = 0
    for i, s in enumerate(SC):
        L = scene_end(i) - s["start"]; flag = "  <-- UNDER 1.2 s" if L < 1.2 else ""; bad += L < 1.2
        print(f"{s['start']:7.2f}  {L:5.2f} s  {s['name']}{flag}")
    for n, (a, b, nm) in CARD.items(): print(f"card {nm}: {a:.2f}-{b:.2f}")
    print(f"{len(SC)} scenes, total {TOTAL:.1f} s, {bad} under 1.2 s")

def cine_report():
    for nm, sim, th, pre, a, b in (("open3d", KONSA, T_TOUCH, 1.0, 0.0, SB[1]), ("gvardiol3d", GVAR, T_GV, 1.0, wt("L12", "Thirty") - 0.1, S("L13") - 0.1),
                                   ("rome_sil", ROME, T_RO, 0.42, S("L32") - 0.1, wt("L34", "Cristiano") - 0.95)):
        row = [f"{k}={cine_t(v, th, pre):.2f}" for k, v in (("slow-in", -0.30), ("push", chop3d.T_PUSH), ("touch", chop3d.T_CONTACT), ("release", chop3d.T_RELEASE),
                                                       ("orbit-end", 0.10), ("full-speed", 0.42), ("skid", chop3d.T_SKID), ("land", chop3d.T_LAND))]
        if sim.shot: row.append(f"net={cine_t(sim.shot[0] + sim.shot[2], th, pre):.2f}")
        print(f"{nm} [{a:.2f}-{b:.2f}] tau at start {cine_tau(a, th, pre):.2f}, at end {cine_tau(b, th, pre):.2f}: " + " ".join(row))
if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True)
    if any(a in ARGS for a in ("--still", "--picture", "--clipsheet", "--range")): ensure_faces()
    if "--cine" in ARGS: cine_report()
    if "--clipsheet" in ARGS:          # a frame-by-frame sheet of a stretch: --clipsheet a b fps name
        a_, b_, fps_, nm = float(ARGS[ARGS.index("--clipsheet") + 1]), float(ARGS[ARGS.index("--clipsheet") + 2]), float(ARGS[ARGS.index("--clipsheet") + 3]), ARGS[ARGS.index("--clipsheet") + 4]
        ts = list(np.arange(a_, b_ + 1e-6, 1 / fps_)); cols, w, h = 4, 480, 270; per = 24
        for pg in range(0, len(ts), per):
            S_ = Image.new("RGB", (cols * w, ((min(per, len(ts) - pg) + cols - 1) // cols) * (h + 26)), (16, 16, 16)); d_ = ImageDraw.Draw(S_)
            for n, tt in enumerate(ts[pg:pg + per]):
                x, y = (n % cols) * w, (n // cols) * (h + 26); S_.paste(frame(tt).resize((w, h), Image.BILINEAR), (x, y + 26)); d_.text((x + 6, y + 2), f"{tt:7.2f}s", font=PX(18), fill=YEL)
            fn = f"{SCR}/clip_{nm}_{pg // per + 1}.jpg"; S_.save(fn, quality=85); print(fn)
    if "--list" in ARGS: listing(); print("POV", round(POV_IN, 2), round(T9C, 2), round(T9G, 2), round(POV_OUT, 2), "wipes", {SC[k]["name"]: round(v[0], 2) for k, v in WIPE_AT.items()})
    if "--events" in ARGS:
        json.dump(sorted(SFXEV), open(RUN + "/sfx_events.json", "w"), indent=0); print(len(SFXEV), "sound cues ->", RUN + "/sfx_events.json")
        json.dump(AMB, open(RUN + "/amb.json", "w")); print(len(AMB), "crowd spans ->", RUN + "/amb.json")
    if "--still" in ARGS:
        for a in ARGS[ARGS.index("--still") + 1:]:
            try: t = float(a)
            except ValueError: break
            frame(t).save(f"{SCR}/still_{t:06.2f}.jpg", quality=88); print(f"{SCR}/still_{t:06.2f}.jpg")
    if "--seed-from" in ARGS: seed_from(arg("--seed-from"))
    if "--picture" in ARGS: picture(int(arg("--procs", "4")))
