"""v55 short v2 (9:16, 1080x1920, 30 fps): the case in 40 seconds, verdict teased, points to the long video. Script: ../short-v2.md.
The long film's renderer, men, clips and sounds (film55, anim6, scenes6, sfx55, mix55), but every camera here is set for a tall frame:
nothing is a crop of the long video. Layout: bar and badge y 285-425, words y 470-700, the men y 600-1210, captions y 1240-1430 (SKILL.md section 5).

  python3 vo_short.py ; python3 short55.py --times       # the voice, then the one timing table (.recordings/v55-slip2/short2/timings.json)
  Harry's own voice: ../long/drop_in.py <take> --short   # does all of it in its own folder (V55_SHORT_RUN), the guide version is never touched
  python3 short55.py --list | --still 1.2 5 | --sheet | --check [--step 3] [--procs 1]
  python3 short55.py --mix ; python3 short55.py --final <out.mp4> [--procs 1]      # --final never overwrites a file
  V55_SHORT_VER=B python3 short55.py ...                # version B, the clock hook (Facebook A/B test, SKILL.md 6b): line B0 for B1 and B2, exactly 40.0 s,
                                                        # the stopwatch, dark captions. Same voice folder; its timings and mix are in <folder>/B/"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); LONG = os.path.abspath(HERE + "/../long"); V32 = LONG + "/../../v32-raphinha-explainer/long"
for p in (V32, LONG, HERE): sys.path.insert(0, p)
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2"); FOLDER = os.environ.get("V55_SHORT_RUN", REC + "/short2")
VER = os.environ.get("V55_SHORT_VER", "A"); RUN = FOLDER if VER == "A" else FOLDER + "/B"; os.environ["V55_RUN"] = RUN; LONG_B = 40.0          # B says "in forty seconds"
ARGS = sys.argv[1:]
def _arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS else d
def exact(TT, build, af, floor):
    """Version B is exactly 40.0 s, because he says so. Too short: a longer last hold (up to 2 s), then every pause a little longer. Too long: a shorter last
    hold (0.5 s at least), then shorter pauses (0.1 s at least). The voice itself is never sped up: if that is not enough there is no B, and it says why."""
    rows = json.load(open(RUN + "/timings.json"))["lines"]; n = len(rows) - 1; end = rows[-1]["start"] + rows[-1]["dur"]; slack = LONG_B - end - TT.TAIL
    gaps = [rows[i + 1]["start"] - rows[i]["start"] - rows[i]["dur"] for i in range(n)]
    if slack >= 0: hold = min(0.9, slack); add = [min(0.25, (slack - hold) / n)] * n
    else:
        need = -slack - min(TT.TAIL - 0.5, -slack); room = [max(0.0, g - 0.10 - floor.get(r["key"], 0.0)) for g, r in zip(gaps, rows)]
        if need > sum(room) + 1e-6:
            slow = sorted(rows, key=lambda r: len(r["text"].split()) / r["dur"])[:2]
            raise SystemExit(f"NO VERSION B: this reading is {need - sum(room):.1f} s too long for 'in forty seconds', with every pause at its shortest. "
                             f"A quicker read of {' and '.join(r['key'] for r in slow)} (his slowest lines) with --pickup would fix it.")
        add = [-r * need / sum(room) if need else 0.0 for r in room]
    af = dict(af)
    for r, x in zip(rows, add): af[r["key"]] = af.get(r["key"], 0.0) + x
    TT.TAIL = LONG_B - end - sum(add)
    for _ in range(3):
        build(af); off = LONG_B - json.load(open(RUN + "/timings.json"))["total"]
        if off == 0: break
        TT.TAIL += off
    print(f"version B: 40.0 s exactly: pauses {'+' if add[0] >= 0 else ''}{1000 * sum(add) / n:.0f} ms each on average, last hold {TT.TAIL:.2f} s" + ("  (a long hold: he reads fast)" if TT.TAIL > 3 else ""))
if "--times" in ARGS and __name__ == "__main__":
    import timings55 as TT
    TT.LEAD, TT.GAP, TT.GAP_Q, TT.GAP_CHAPTER, TT.GAP_LAST, TT.TAIL = 0.10, 0.20, 0.26, 0.26, 0.34, 1.1
    os.makedirs(RUN, exist_ok=True); keys = [l[0] for l in json.load(open(FOLDER + "/lines.json"))]; keys = [k for k in keys if k != "B0"] if VER == "A" else ["B0"] + [k for k in keys if k not in ("B0", "B1", "B2")]
    ft = RUN + "/fit.json"; ft = json.load(open(ft)) if os.path.exists(ft) else {}; af = {"B4": 0.05}
    for k, x in ft.get("after", {}).items(): af[k] = af.get(k, 0.0) + x
    build = lambda af: TT.build(FOLDER, RUN, af, ft.get("beats"), keys); build(af)
    if VER == "B": exact(TT, build, af, ft.get("after", {}))
    sys.exit()
import core_long as K                                          # the tall frame goes in first: every module below reads these
K.W, K.H, K.SAFE = 1080, 1920, (60, 268, 1020, 1440)
import numpy as np
from PIL import Image, ImageDraw
import kit32 as KT
from kit32 import *
import film55 as F
F.W, F.H = 1080, 1920; F.Cam.__init__.__defaults__ = (1500, 520, 0.0, 1080, 1920); F.cam.__defaults__ = (1500, 520, 0.0, 0.0, 0.0, 1080, 1920)
import scenes6 as SC, anim6 as A
W, H, SAFE = 1080, 1920, K.SAFE; FPS = 30; SCRATCH = RUN + "/stills"
TM = json.load(open(RUN + "/timings.json")); LINES = TM["lines"]; L = {r["key"]: r for r in LINES}; TOTAL = TM["total"]; CARD = {}
def S(k): return L[k]["start"]
def E(k): return L[k]["start"] + L[k]["dur"]
def _nw(x): return "".join(c for c in x.lower() if c.isalnum())
def wt(k, word, nth=0, end=False):
    hits = [(a, b) for w, a, b in L[k]["words"] if _nw(w).startswith(_nw(word))]
    if not hits: raise SystemExit(f"{k}: no word '{word}'")
    a, b = hits[min(nth, len(hits) - 1)]; return S(k) + (b if end else a)
SC.bind(sys.modules[__name__])
def DIPS(): return ([[E("B1") - 0.10, wt("B2", "or") - 0.10]] if VER == "A" else []) + [[wt("B9", "our") - 0.35, wt("B9", "answer", end=True) + 0.10]]

# ================================================================== helpers for the tall frame
MID = W / 2
def vm(u, D, a, b=None, cy=900, hand=0.016): return SC.cm(u, D, a, b, hand=hand, cy=cy, z=1.0)
def at(im, u, t, txt, y, size=62, bg=YEL, x=MID, name=None): SC.at(im, u, t, txt, x, y, size, bg, name=name)
def ill(im): illus(im, x=SAFE[0] + 4, y=436)
def tag(im, C, who, t, bg=YEL, side=None, dy=0, size=32):
    b, h = C.names.get("body:" + who), C.names.get("head:" + who)
    if not b or b[2] < 0 or b[0] > W: return
    d = ImageDraw.Draw(im); f = PX(size); w = d.textlength(t, font=f) + 36; hh = size * 1.55
    if side: x = b[0] - 34 - w / 2 if side == "l" else b[2] + 34 + w / 2; y = (b[1] + b[3]) / 2 - hh / 2
    else: x = (h[0] + h[2]) / 2; y = min(b[1], h[1]) - hh - 20
    x = min(max(x, SAFE[0] + w / 2), SAFE[2] - w / 2); y = max(y + dy, 450)
    d.rectangle([x - w / 2 + 6, y + 6, x + w / 2 + 6, y + hh + 6], fill=(14, 17, 22)); d.rectangle([x - w / 2, y, x + w / 2, y + hh], fill=bg); d.text((x, y + hh / 2), t, font=f, fill=INK, anchor="mm"); reg("label:tag:" + who, (x - w / 2, y, x + w / 2, y + hh))
def src(im, *ls):
    """The study's credit: small, on the left under the ILLUSTRATION tag, in short lines, so no box, counter or man comes near it (25 Dec note: on the
    right it touched the boxes). It counts as a label now, so --check sees it; before, it was "fx" and the check never looked."""
    d = ImageDraw.Draw(im); f = PX(20); x, y = SAFE[0] + 4, 470
    for i, t in enumerate(ls): d.text((x, y + 25 * i), t, font=f, fill=(236, 238, 242), stroke_width=3, stroke_fill=DARK)
    reg("label:source", (x - 3, y, x + max(d.textlength(t, font=f) for t in ls) + 3, y + 25 * len(ls) + 3))

# ================================================================== THE CHARGE
def _fall(u, c, t):
    x0, z0 = -21.0, 1.5; J = A.shotfall(t, x0, z0); tg = (0.6, 1.3, -2.7); (b, sp), tr = SC.ball_kick(t, A.TC, SC.ST + [x0, 0, z0], tg, 0.75, 0.5, 0.6); p = SC.look(J)
    C = vm(u, c.D, ((-9.4, 0.75, 7.0), (p[0] + 0.45, 0.72, p[2]), 2080), ((-9.8, 0.75, 6.2), (p[0] + 0.25, 0.50, p[2]), 2150), cy=975)
    return SC.pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(1.4, 2, t), far=[(A.keeper(t, A.TC + 0.12, -2.4), "keeper"), (A.run(t, -31, -8, v=4.0), "t1")])
def v_shot(u, c):
    """0:00: he shoots, he is down. The title is there from frame 0."""
    im = _fall(u, c, 0.66 + u * 0.90)
    tifo(im, "WHY IS BELLINGHAM", MID, 520, size=60, name="t1"); tifo(im, "ALWAYS ON THE FLOOR?", MID, 616, size=60, bg=YEL, edge=RED, name="t2"); ill(im); return im
def v_floor(u, c):
    """CHEATING? He is on the grass, from above."""
    J = A.pose_at(A.LIEUP, -20.0, 0.0, -32); C = vm(u, c.D, ((-16.6, 2.3, 4.6), (-19.6, 0.30, 0.10), 2050), ((-17.1, 1.9, 4.0), (-19.6, 0.32, 0.10), 2100), cy=960); im = SC.pic("red", C, [(J, "bellrm", "bell")], t=u); at(im, u, c.w("cheating") - 0.1, "CHEATING?", 575, 120, KT.CREAM, name="q1"); ill(im); return im
def _over(u, c):
    t = SC.slow(u, (0, 0.24), (0.78, A.TO), (1.5, 0.98), (3.2, 1.6)); to = (0.7, 1.75, 1.3); J = A.overhead(t, -8.4, 0.3, 180); (b, sp), tr = SC._oh_ball(t, -8.4, 0.3, to, 0.55)
    C = vm(u, c.D, ((-13.4, 0.75, 4.6), (-8.2, 1.30, 0.35), 1640), ((-12.9, 0.75, 4.3), (-8.1, 0.78, 0.35), 1760), cy=925); return SC.pic("euro", C, [(J, "bell", "bell")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(1.05, 1.4, t), far=[(A.keeper(t, A.TO + 0.05, 1.2), "kgold")])
def v_over(u, c):
    """Or this: the overhead kick, England white."""
    im = _over(u, c); at(im, u, c.w("one") - 0.02, "OR ONE OF THE BEST?", 532, 72, YEL, name="q2"); ill(im); return im
def vb_fall(u, c):
    """Version B, 0:00: the same fall, the ball already off his boot. No title box; CHEATING? on the word."""
    im = _fall(u, c, SC.slow(u, (0, A.TC + 0.05), (0.50, 1.66), (2.4, 2.9))); at(im, u, c.w("cheating") - 0.1, "CHEATING?", 575, 120, KT.CREAM, name="q1"); ill(im); return im
def vb_case(u, c):
    """Version B: the overhead kick, and both sides named on their words."""
    im = _over(u, c); at(im, u, c.w("for") - 0.1, "THE CASE FOR", 518, 50, GREEN, x=285, name="cf"); at(im, u, c.w("against") - 0.1, "THE CASE AGAINST", 518, 50, RED, x=755, name="ca"); ill(im); return im
def v_call(u, c):
    """The November call, our 3D: he goes over, the referee shows red."""
    t = SC.slow(u, (0, 0.10), (0.55, 0.48), (1.0, 0.80), (3, 1.5)); J = A.dive(min(t, 1.3), -19.0, 1.4); ts = c.w("sent") - 0.25; k = sstep(ts, ts + 0.30, u); R = A.pose_at(A.mix(A.ps(A.STAND, nod=10), A.ps(A.STAND, aRf=172, aRab=8, aRe=4, nod=6), k), -12.35, 0.5, 180); D = A.run(t * 0.8, -20.6, -1.2, 0, v=3.6)
    h = R["handR"]; ex = [F.capsule(h + [0, 0.05 + 0.02 * i, 0.028 * j], h + [0, 0.07 + 0.02 * i, 0.028 * j], 0.021, (232, 24, 36), em=0.25) for i in range(4) for j in (-1, 0, 1)] if k > 0.15 else ()
    C = vm(u, c.D, ((-14.6, 1.25, 9.4), (-14.05, 1.0, 1.1), 1740), ((-14.3, 1.15, 8.8), (-14.0, 1.0, 1.1), 1740), cy=950); im = SC.pic("bernabeu", C, [(J, "bellrm", "bell"), (R, "ref", "ref")], t=u + 3, extra=ex, far=[(D, "alaves")])
    at(im, u, 0.1, "REAL MADRID 1-2 ALAVÉS", 502, 46, KT.CREAM, name="al"); at(im, u, c.w("diving") - 0.2, "SECOND YELLOW: DIVING", 608, 58, RED, name="sy"); ill(im); return im

# ================================================================== THE STUDY
def v_study(u, c):
    J = A.hurt(0, u - 0.45, -32.6, 0.0, 0); C = vm(u, c.D, ((-29.2, 1.7, 7.0), (-31.6, 0.70, 0.0), 2150), ((-29.8, 1.4, 6.3), (-31.2, 0.45, 0.0), 2150), cy=960); im = SC.pic("euro", C, [(J, "t0", "m"), (A.run(u, -34.4, -3.2, 5, v=4.3), "t1", "o")], t=u)
    at(im, u, 0.05, "A NEW STUDY", 530, 84, YEL, name="ns"); at(im, u, c.w("euro") - 0.1, "EURO 2016 · 51 GAMES", 652, 54, KT.CREAM, name="e16"); ill(im); src(im, "Nandi et al.,", "Football", "Studies, 2026"); return im
def _cc(u, D): return vm(u, D, ((-92, 33, 0.0), (-62, 0, 0.0), 1130), ((-94, 41, 0.0), (-60, 0, 0.0), 1130), cy=960, hand=0)
_FL = {}
def v_count(u, c):
    """The whole pitch, standing up the frame: they go down one after another, the counter runs to 490."""
    D = c.D
    if D not in _FL: cs = [_cc(q * D / 5, D) for q in range(6)]; _FL[D] = SC._clear(sorted(SC.FALLS, key=lambda f: abs(f[0] + 58) + abs(f[1])), cs, ((0, 0, W, 770), (0, 1215, W, 1920)))
    fs = _FL[D]; C = _cc(u, D); men = [(A.hurt(i % 5, u - (-1.0 if i < 5 else 0.1 + (i - 5) / max(1, len(fs) - 5) * (D - 1.0)), x, z, y), SC.TEAMS[(i * 5 + i // 3) % 6], f"s{i}") for i, (x, z, y, _) in enumerate(fs)]
    im = SC.pic("euro", C, men, t=u, ap=0.0, selfsh=False); n = int(1 + 489 * sstep(0, D - 0.45, u)); big_text(im, f"{n}", MID, 560, 210, fg=YEL, name="count"); label(im, "TIMES A PLAYER WENT DOWN LOOKING HURT", MID, 712, size=32, bg=(14, 17, 22), fg=WHITE, name="csub"); NUM[0] = n; ill(im); src(im, "Nandi et al.,", "Football", "Studies, 2026"); return im
NUM = [0]
def v_goalup(u, c):
    J = A.hurt(0, u - 0.42, -37.2, 1.2); C = vm(u, c.D, ((-37.4, 1.5, 8.9), (-35.6, 0.78, 0.6), 1800), ((-36.6, 1.2, 8.2), (-35.5, 0.70, 0.6), 1750), cy=960); im = SC.pic("grey", C, [(J, "t0", "a"), (A.pose_at(A.STAND, -34.1, -0.4, 170), "t1", "b")], balls=[((-34.4, 0.11, -0.15),)], t=u)
    SC.score(im, u - c.w("one") + 0.2 if u > c.w("one") - 0.2 else 0, "RED", 1, "BLUE", 0, None, x=300, y=478, big=1.4); at(im, u, c.w("goal") - 0.05, "ONE GOAL UP", 625, 62, YEL, name="gu"); ill(im); return im
def _grid(n, z0, seed): r = np.random.default_rng(seed); return [(-51.5 + (i % 17 - 8) * 2.36 + r.uniform(-.22, .22), z0 - (i // 17) * 1.85 + r.uniform(-.15, .15), float(r.uniform(-25, 25)) + (180 if r.random() < 0.5 else 0), i) for i in range(n)]
_G = (_grid(100, -8.5, 1), _grid(134, 14.2, 2))
def v_134(u, c):
    """Men, not bars: 100 at level on top, 134 at one goal up below."""
    t1 = c.w("thirty") - 0.1; men = []
    for sd, kit in ((0, "grey"), (1, "t0")):
        q = sstep(0, 0.45, u) * 100 + (34 * sstep(t1, t1 + 0.9, u) if sd else 0); men += [(SC._lying(f"v{sd}", i, x, z, y), "t4" if i >= 100 else kit, f"{sd}_{i}") for x, z, y, i in _G[sd] if (i if sd == 0 else (i - 34 if i >= 34 else 100 + i)) < q]
    C = vm(u, c.D, ((-51.5, 47, 40), (-51.5, 0, -1.6), 1310), ((-51.5, 45, 39), (-51.5, 0, -1.6), 1290), cy=932, hand=0); im = F.shot("euro", C, men, t=u, ap=0.0, selfsh=False, ink=0.5); C.names = {}
    ya = C.p((-51.5, 0, -20.6))[1] - 44; yb = C.p((-51.5, 0, -1.9))[1]
    for y, a, n, col in ((ya, "LEVEL", "100", WHITE), (yb, "ONE GOAL UP", "134" if u > t1 else "100", YEL if u > t1 else WHITE)): label(im, a, 330, y, size=40, bg=(14, 17, 22), fg=WHITE, name="h" + a); big_text(im, n, 760, y, 92, fg=col, name="n" + a)
    at(im, u, t1, "34% MORE OFTEN", 513, 58, RED, name="34"); ill(im); src(im, "Rate, not", "a count.", "Nandi et al.,", "2026"); return im
def v_faking(u, c):
    """Two men, the same fall."""
    a, b = [A.hurt(0, 0.05 + u, x, z, 0) for x, z in ((-47.5, -4.4), (-47.5, 0.9))]; C = vm(u, c.D, ((-45.2, 5.2, 9.4), (-46.2, 0.0, -1.7), 2350), ((-45.6, 4.8, 8.8), (-46.2, 0.0, -1.7), 2350), cy=930); im = SC.pic("morning", C, [(a, "t2", "a"), (b, "t2", "b")], t=u); tf = c.w("faking")
    at(im, u, tf - 0.75, "HURT?", 545, 80, KT.CREAM, name="f1"); at(im, u, tf - 0.1, "FAKING?", 925, 84, RED, name="f2"); ill(im); return im
def v_twelve(u, c):
    J = A.walk(u, -48.6, 0.0, -62, v=1.0); p = np.array([-48.6 + 0.47 * u, 0, 0.88 * u]); C = vm(u, c.D, (p + [2.6, 1.1, 6.2], p + [0, 0.92, 0], 1900), (p + [2.0, 1.1, 6.2], p + [0, 0.92, 0], 1900), cy=925); im = SC.pic("training", C, [(J, "bellrm", "bell")], t=u); at(im, u, c.w("twelve") - 0.12, "HE WAS 12 IN JUNE 2016", 535, 74, YEL, name="tw"); ill(im); return im

# ================================================================== THE DIFFERENCE
def v_notice(u, c):
    t = SC.slow(u, (0, 0.0), (0.4, 0.1), (2.6, 1.3)); J = A.put(A.getup(A.LIEUP, t, 1.3), -24.5, 1.0, -58); C = vm(u, c.D, ((-20.4, 1.2, 7.4), (-24.15, 0.86, 1.4), 1850), ((-20.8, 1.1, 6.8), (-24.15, 0.90, 1.5), 1850), cy=950); im = SC.pic("paris", C, [(J, "bellrm", "bell")], t=u); at(im, u, 0.1, "A VIEWER NOTICED", 510, 50, KT.CREAM, name="vn"); at(im, u, c.w("different") - 0.1, "A DIFFERENT MOMENT", 604, 64, YEL, name="dm"); ill(im); return im
def v_four(u, c):
    """Four of him on one pitch, one lane each, each the moment it is said. They stay down."""
    acts = [("shot", SC._r_shot(-43.6, -8.0), 1.02, "r"), ("pass", SC._r_pass(-43.6, -5.6), 0.42, "r"), ("tackle", SC._r_tack(-45.4, -3.4), 0.42, "r"), ("interception", SC._r_int(-44.6, -1.5), 0.42, "r")]; men, balls = [], []
    for wd, fn, tk, _ in acts:
        J, b = fn(tk + (u - c.w(wd) - 0.10) * 0.95); men.append((J, "bellrm", wd)); balls += b
    C = vm(u, c.D, ((-42.8, 8.0, 12.0), (-43.0, 0.0, -4.4), 2080), ((-42.8, 7.7, 11.7), (-43.0, 0.0, -4.4), 2080), cy=895); im = SC.pic("training", C, men, balls=balls, t=u)
    at(im, u, 0.0, "HE GOES DOWN AFTER A...", 508, 48, KT.CREAM, name="ga")
    for wd, _, _, sd in acts:
        if u > c.w(wd) - 0.06: tag(im, C, wd, wd.upper(), side=sd, size=36)
    ill(im); return im
def v_played(u, c):
    """The pass goes, then he lands: the ball has already left."""
    t = SC.slow(u, (0, 0.24), (0.95, 0.52), (1.9, 1.05), (3.4, 1.9)); J = A.stretch(t, -30, 0, 0); q = A.stretch(0.5, -30, 0)["toeL"]; k = max(0, t - 0.5); b = np.array([q[0] + 0.14 + 7 * k, 0.11, q[2] - 3 * k]); p = SC.look(J)
    C = vm(u, c.D, ((-23.9, 0.8, 5.9), (p[0] + 0.45, 0.66, 0), 2150), ((-23.4, 0.9, 5.4), (p[0] + 0.30, 0.42, 0), 2250), cy=960); im = SC.pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, (0, 0, -30 * t))], t=u)
    at(im, u, c.w("played") - 0.1, "BALL'S GONE", 520, 74, KT.CREAM, name="bg"); at(im, u, c.w("falling") - 0.15, "WHAT DOES IT GET HIM?", 630, 70, YEL, name="wh"); ill(im); return im

# ================================================================== ???
def v_six(u, c):
    """The six men of the long film, one behind the other down the pitch."""
    men = []
    for i, (nm, kit, p) in enumerate(SC.SIX): x = -31.0 + (0.9, 3.4, 6.3, 9.7, 13.3, 17.0)[i]; P_ = dict(p(u)); P_["py"] += 0.006 * math.sin(u * 2 + i); men.append((A.pose_at(P_, x, (-0.55, 0.75, -0.8, 0.9, -1.0, 1.1)[i], (112, 84, 96, 100, 80, 95)[i]), kit, nm))
    C = vm(u, c.D, ((-39.8, 4.3, 0.0), (-26.0, 0.0, 0.0), 2100), ((-39.2, 4.3, 0.0), (-26.0, 0.0, 0.0), 2100), cy=903); im = SC.pic("bernabeu", C, men, t=u, ap=1.6)
    for i, (nm, _, _) in enumerate(SC.SIX): tag(im, C, nm, nm, bg=WHITE if i == 0 else YEL, side="rlrrlr"[i], size=(34, 32, 29, 26, 24, 22)[i])
    at(im, u, c.w("for") - 0.1, "THE CASE FOR", 518, 50, GREEN, x=285, name="cf"); at(im, u, c.w("against") - 0.1, "THE CASE AGAINST", 518, 50, RED, x=755, name="ca"); ill(im); return im
def v_answer(u, c):
    """He sits up. The answer is not here."""
    t = 0.10 + 0.22 * sstep(0, c.D * 0.8, u); J = A.put(A.getup(A.LIEUP, t, 1.3), -20.0, 0.0, -40); C = vm(u, c.D, ((-15.8, 0.95, 5.2), (-19.65, 0.42, 0.2), 2150), ((-16.4, 0.90, 4.6), (-19.65, 0.44, 0.2), 2200), cy=985); im = SC.pic("red", C, [(J, "bellrm", "bell")], t=u + 2)
    at(im, u, 0.05, "OUR ANSWER: ?", 546, 98, KT.CREAM, name="oa"); at(im, u, c.w("full") - 0.1, "FULL VIDEO ON YOUTUBE", 672, 66, YEL, name="fv"); ill(im); return im
F.KITS["alaves"] = SC._t((40, 92, 176), (40, 92, 176), (222, 180, 150), (170, 130, 80))

SHOTS = [("B1", v_shot, None, 0, 0), ("B2", v_floor, None, 0, .3), ("B2", v_over, "or", -0.02, .3), ("B3", v_call, None, 0, .4), ("B4", v_study, None, 0, .4), ("B4", v_count, "counted", -0.12, 0), ("B5", v_goalup, None, 0, .4), ("B5", v_134, "players", -0.25, .4),
         ("B6", v_faking, None, 0, .4), ("B6", v_twelve, "bellingham", -0.12, .4), ("B7", v_notice, None, 0, .4), ("B7", v_four, "after", -0.14, .4), ("B8", v_played, None, 0, .4), ("B9", v_six, None, 0, .4), ("B9", v_answer, "our", -0.12, .3)]
if VER == "B": SHOTS = [("B0", vb_fall, None, 0, 0), ("B0", vb_case, "the", -0.10, .3)] + SHOTS[3:]
SCENES = [dict(start=0.0 if i == 0 else (S(k) - (0.22 if k == "B2" else 0.10) if wd is None else wt(k, wd) + off), fn=f, name=f.__name__, key=k, whip=wh) for i, (k, f, wd, off, wh) in enumerate(SHOTS)]
EXTRA = {"v_call": [(0.80, "whistle", 0, "the referee stops play"), (wt("B3", "sent") - S("B3") + 0.05, "gasp", -2, "the red card goes up")],
         "v_count": [(0.10 + (k / 24) * (S("B5") - 0.10 - wt("B4", "counted") - 0.5), "tick", 0, "the counter turns") for k in range(24)],
         "v_134": [(wt("B5", "thirty") - wt("B5", "players") + 0.15 + 0.1 * k, "tick", 0, "34 more men") for k in range(9)]}
if VER == "B":
    PILL = wt("B0", "in"); ZERO = TOTAL - 0.35                   # the stopwatch jumps on "in forty seconds"; 0:00 sits for the last third of a second
    EXTRA.update(vb_fall=[(0.0, "kick", 0, "the film opens on his strike")], vb_case=[(PILL - wt("B0", "the") + 0.10 + 0.06, "tick", 3, "the stopwatch jumps")])
CH = []
for i, r in enumerate(LINES):
    if i == 0 or r["chapter"] != LINES[i - 1]["chapter"]: CH.append((r["chapter"], 0.0 if i == 0 else S(r["key"]) - 0.10))
def scene_end(i): return SCENES[i + 1]["start"] if i + 1 < len(SCENES) else TOTAL
def scene_idx(T): return max(n for n, s in enumerate(SCENES) if T >= s["start"])
def scene_pic(i, T): KT.NOW[0] = T; s = SCENES[i]; return s["fn"](T - s["start"], SC.Ctx(s, T, scene_end(i))).convert("RGBA")

# ================================================================== the bar, the badge, the captions
_L = {}
def clock_pill(im, T):
    """Version B's stopwatch (v31's pill): there from the first frame and in real time, 0:40 to 0:00 over the film's own 40 seconds, red for its last 10.
    It jumps once, on the words "in forty seconds". (Until 25 Dec it started on those words and ran 40 on the clock in 36 s: a viewer can time that.)"""
    rem = 0 if T >= ZERO else min(40, math.ceil(ZERO - T - 1e-6)); hot = rem <= 10; col = YEL if hot else WHITE; f, fn = PX(42), PX(32)
    m = ImageDraw.Draw(Image.new("L", (1, 1))); tw, nw = m.textlength("0:00", font=f), m.textlength("KNOWITBALL", font=fn); w = int(64 + tw + 36 + nw + 28); P_ = Image.new("RGBA", (w + 4, 64), (0, 0, 0, 0)); d = ImageDraw.Draw(P_)
    d.rounded_rectangle([1, 1, w + 2, 62], 31, fill=(200, 30, 40) if hot else DARK); cx, cy, r = 38, 35, 17
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=5); d.rectangle([cx - 5, cy - r - 10, cx + 5, cy - r - 2], fill=col); an = 2 * math.pi * T / 4.0
    d.line([(cx, cy), (cx + r * 0.62 * math.sin(an), cy - r * 0.62 * math.cos(an))], fill=col, width=5)
    d.text((64 + tw / 2, 32), f"0:{rem:02d}", font=f, fill=col, anchor="mm"); d.line([(64 + tw + 18, 16), (64 + tw + 18, 48)], fill=(255, 190, 190) if hot else (120, 128, 142), width=3); d.text((64 + tw + 36 + nw / 2, 32), "KNOWITBALL", font=fn, fill=WHITE, anchor="mm")
    q = (T - PILL) / 0.36; s = 1.0 + (0.17 * math.sin(math.pi * q) if 0 < q < 1 else 0.0)                                             # one small jump on his words
    if s != 1.0: P_ = P_.resize((int(P_.width * s), int(P_.height * s)), Image.LANCZOS)
    im.alpha_composite(P_, (int(MID - P_.width / 2), int(402 - P_.height / 2)))
def top_bar(im, T):
    d = ImageDraw.Draw(im); X0, X1, Y = 80, 1000, 292; X = lambda t: X0 + (X1 - X0) * min(1, t / TOTAL); cur = max(i for i, (_, a) in enumerate(CH) if T >= a)
    d.rounded_rectangle([X0 - 6, Y - 6, X1 + 6, Y + 26], 16, fill=DARK, outline=(255, 190, 30), width=2); d.rounded_rectangle([X0, Y, max(X0 + 20, X(T)), Y + 20], 10, fill=GREEN)
    for i, (n, a) in enumerate(CH):
        nx = CH[i + 1][1] if i + 1 < len(CH) else TOTAL; x = X(a); on = i == cur
        if i: d.ellipse([x - 11, Y - 1, x + 11, Y + 21], fill=WHITE if T >= a else (120, 128, 142), outline=DARK, width=4)
        f = PX(27 if on else 22); w = d.textlength(n, font=f); cx = min(max((x + X(nx)) / 2, X0 + w / 2), X1 - w / 2)
        if on: d.rounded_rectangle([cx - w / 2 - 12, Y + 32, cx + w / 2 + 12, Y + 70], 9, fill=(255, 190, 30))
        d.text((cx, Y + 51), n, font=f, fill=INK if on else (200, 206, 216), anchor="mm", stroke_width=0 if on else 3, stroke_fill=DARK)
    if "ball" not in _L: _L["ball"] = KT.real_ball(19)
    bl = _L["ball"].rotate(-T * 240, resample=Image.BICUBIC); im.alpha_composite(bl, (int(min(max(X(T), X0 + 14), X1 - 14) - bl.width / 2), int(Y + 10 - bl.height / 2)))
    if VER == "B": clock_pill(im, T); reg("bar", (X0 - 6, 280, X1 + 6, 434)); return
    f = PX(34); w = d.textlength("KNOWITBALL", font=f); d.rounded_rectangle([MID - w / 2 - 24, 374, MID + w / 2 + 24, 424], 25, fill=DARK); d.text((MID, 399), "KNOWITBALL", font=f, fill=WHITE, anchor="mm"); reg("bar", (X0 - 6, 280, X1 + 6, 424))
SUBS = [(("thirty", "four", "percent"), "34%"), (("euro", "twenty", "sixteen"), "Euro 2016"), (("forty",), "40")]; CAP, CAPW, CAPY = 56, 880, (1248, 1342); _CB = {}
def blocks(k):
    if k in _CB: return _CB[k]
    ws = L[k]["words"]; out = []; j = 0
    while j < len(ws):
        for pat, rep in SUBS:
            if tuple(x[0].lower() for x in ws[j:j + len(pat)]) == pat: out.append((rep, S(k) + ws[j][1])); j += len(pat); break
        else: out.append((ws[j][0], S(k) + ws[j][1])); j += 1
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP); wd = lambda ln: m.textlength(" ".join(x for x, _ in ln), font=f); bl, sen = [], [[]]
    for w in out:                                             # a sentence at a time: as few blocks as fit, the words shared out evenly, a comma pulls the split
        sen[-1].append(w)
        if w[0][-1] in ".?!" or (k, w[0]) == ("B2", "cheating,"): sen.append([])
    def two(ln):
        if wd(ln) <= CAPW * 0.8 or len(ln) < 2: return [ln]
        q = min(range(1, len(ln)), key=lambda q: max(wd(ln[:q]), wd(ln[q:]))); return [ln[:q], ln[q:]]
    for sn in [x for x in sen if x]:
        n = 1
        while True:
            goal, i, part = wd(sn) / n, 0, []
            for b in range(n - 1): j = min(range(i + 1, len(sn) - (n - 2 - b)), key=lambda j: abs(wd(sn[i:j]) - goal) - (goal * 0.22 if sn[j - 1][0][-1] == "," else 0)); part.append(sn[i:j]); i = j
            part = [two(p) for p in part + [sn[i:]]]
            if all(wd(l) <= CAPW for p in part for l in p): break
            n += 1
        bl += part
    _CB[k] = bl; return bl
def caption(im, T):
    k = [r["key"] for r in LINES if T >= r["start"] - (0.05 if VER == "A" or r is not LINES[0] else 0.2)]                 # B's first words are there on frame 0
    if not k or T > E(k[-1]) + 0.4: return
    k = k[-1]; bl = blocks(k); flat = [(b, l, w) for b, B_ in enumerate(bl) for l, ln in enumerate(B_) for w in range(len(ln))]; cur = max([x for x in flat if bl[x[0]][x[1]][x[2]][1] <= T + 0.03] or [flat[0]]); d = ImageDraw.Draw(im); f = PX(CAP); B_ = bl[cur[0]]
    for li, ln in enumerate(B_):
        w = d.textlength(" ".join(x for x, _ in ln), font=f); x = MID - w / 2; y = CAPY[li]; box = (x - 22, y - 6, x + w + 22, y + 78); d.rectangle((box[0] + 8, box[1] + 8, box[2] + 8, box[3] + 8), fill=(14, 17, 22)); d.rectangle(box, fill=WHITE); reg(f"caption:{li}", box)
        if VER == "B":                                         # B's own captions (SKILL.md section 4): dark label, white text, a green line under the spoken word
            d.rectangle(box, fill=(10, 12, 16))
            for wi, (wd, _) in enumerate(ln):
                if (li, wi) == cur[1:] and T <= E(k) + 0.05: d.rectangle([x - 4, y + 67, x + d.textlength(wd, font=f) + 4, y + 74], fill=GREEN)
                d.text((x, y - 4), wd, font=f, fill=WHITE); x += d.textlength(wd + " ", font=f)
            continue
        for wi, (wd, _) in enumerate(ln): d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if (li, wi) == cur[1:] and T <= E(k) + 0.05 else INK); x += d.textlength(wd + " ", font=f)
def whip(img, T, t0, dr, dur):
    q = min(1.0, max(0.0, (T - (t0 - dur / 2)) / dur)); s_ = math.sin(math.pi * q); a = np.roll(np.asarray(img.convert("RGB")), int(-dr * W * 0.9 * (q if T < t0 else q - 1.0)), axis=1); r = int(2 + 34 * s_)
    sm = np.asarray(Image.fromarray(a).resize((W // 4, H // 4), Image.BILINEAR)).astype(np.float32); c = np.cumsum(np.pad(sm, ((0, 0), (r + 1, r), (0, 0)), mode="edge"), axis=1); bl = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    return Image.blend(Image.fromarray(a), Image.fromarray(np.clip(bl, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), min(1.0, s_ * 1.5)).convert("RGBA")
def frame(T, check=None):
    BOX.clear(); F.MASK[0] = None; i = scene_idx(T); im = scene_pic(i, T); w = next((s for s in SCENES if s["whip"] and abs(T - s["start"]) < s["whip"] / 2), None)
    if w: im = whip(im, T, w["start"], 1 if SCENES.index(w) % 2 else -1, w["whip"]); BOX.clear(); F.MASK[0] = None
    top_bar(im, T); caption(im, T)
    if check is not None: check.append((T, SCENES[i]["name"], problems()))
    return im.convert("RGB")
def problems():
    bad = []; ks = list(BOX); m = F.MASK[0]
    for i, a in enumerate(ks):
        for b in ks[i + 1:]:
            A_, B_ = BOX[a], BOX[b]; pr = {a.split(":")[0], b.split(":")[0]}
            if A_[0] < B_[2] and B_[0] < A_[2] and A_[1] < B_[3] and B_[1] < A_[3] and "fx" not in pr and pr != {"caption"} and pr != {"head"}: bad.append(f"{a} x {b}")
    for k, (x0, y0, x1, y1) in BOX.items():
        c = k.split(":")[0]
        if isinstance(m, np.ndarray) and c in ("label", "caption", "bar", "fx"):
            q = int(m[max(0, int(y0) // 4):int(y1) // 4 + 1, max(0, int(x0) // 4):int(x1) // 4 + 1].sum())
            if q > 12: bad.append(f"{k} on a man ({q * 16} px)")
        if c in ("label", "caption", "bar") and (x0 < 40 or x1 > W - 40 or y0 < 268 or y1 > 1440): bad.append(f"{k} outside the safe area {int(x0), int(y0), int(x1), int(y1)}")
    for k, b in BOX.items():                                       # full body: the man the shot is about is never cut by the frame
        if k.startswith("head") and (b[0] < 0 or b[2] > W) and b[2] > 60 and b[0] < W - 60: bad.append(f"{k} cut by the frame")
    return bad
def render_frame(i): return frame(min(i / FPS, TOTAL - 1e-3)).tobytes()
def _chk(i): o = []; frame(i / FPS, o); return o[0]
if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True); N = int(round(TOTAL * FPS)); print(f"{TOTAL:.2f} s, {len(SCENES)} shots, shortest {min(scene_end(i) - s['start'] for i, s in enumerate(SCENES)):.2f} s")
    if "--shots" in ARGS:                                      # for ../long/fit55.py: every shot, and what starts the next one (line key, index of its word)
        out = []
        for i, s in enumerate(SCENES):
            e = scene_end(i); k, _, wd, _, _ = SHOTS[i + 1] if i + 1 < len(SHOTS) else (None, None, None, 0, 0); last = [r["key"] for r in LINES if r["start"] <= e - 0.02][-1]
            out.append(dict(start=s["start"], dur=e - s["start"], name=s["name"], next=k, word=next((j for j, w in enumerate(L[k]["words"]) if _nw(w[0]).startswith(_nw(wd))), None) if wd else None, last=last))
        json.dump(out, open(_arg("--shots"), "w"))
    if "--list" in ARGS: [print(f"{s['start']:6.2f} {scene_end(i) - s['start']:5.2f}  {s['name']}") for i, s in enumerate(SCENES)]; [print(k, [" / ".join(" ".join(w for w, _ in ln) for ln in b) for b in blocks(k)]) for k in L]
    if "--still" in ARGS or "--sheet" in ARGS:
        ts = [float(a) for a in ARGS[ARGS.index("--still") + 1:]] if "--still" in ARGS else [s["start"] + (scene_end(i) - s["start"]) * q for i, s in enumerate(SCENES) for q in (0.35, 0.85)]; ims = []
        for t in ts: o = []; im = frame(t, o); print(f"{t:.2f}", o[0][1:]); im.save(f"{SCRATCH}/s_{t:05.2f}.jpg", quality=90); ims.append(im.resize((324, 576), Image.LANCZOS))
        c = min(8, len(ims)); Sh = Image.new("RGB", (c * 330, (len(ims) + c - 1) // c * 582), (235, 235, 238)); [Sh.paste(im, ((i % c) * 330, i // c * 582)) for i, im in enumerate(ims)]; Sh.save(SCRATCH + "/sheet.jpg", quality=86)
    if "--check" in ARGS:
        with Pool(int(_arg("--procs", "1"))) as p: res = p.map(_chk, range(0, N, int(_arg("--step", "3"))), chunksize=4)
        per = {}
        for T, nm, bad in res:
            for b in bad: per.setdefault(nm + ": " + b.split(" (")[0].split(" outside")[0], []).append((round(T, 2), b))
        for k, v in per.items(): print(k, len(v), "frames", v[0][0], "..", v[-1][0], "|", v[0][1])
        print(f"CHECKED {len(res)} frames, {sum(bool(b) for _, _, b in res)} with problems")
    if "--mix" in ARGS: import mix55; mix55.main(sys.modules["__main__"])
    if "--final" in ARGS:
        out = os.path.abspath(_arg("--final"))
        if os.path.exists(out): raise SystemExit(out + " is there already: pick a new name")
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", RUN + "/mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-g", "60", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out + ".part.mp4"], stdin=subprocess.PIPE)
        with Pool(int(_arg("--procs", "1"))) as pool:
            for n, by in enumerate(pool.imap(render_frame, range(N), chunksize=3)):
                p.stdin.write(by)
                if n % 150 == 0: print(f"   frame {n}/{N}", flush=True)
        p.stdin.close(); p.wait(); os.replace(out + ".part.mp4", out); print("->", out)
