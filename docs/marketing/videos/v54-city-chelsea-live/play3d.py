"""play3d: rebuild one match moment in our own 3D (an ILLUSTRATION, never footage).

Built 12 Dec 2026 for the fast City v Chelsea analysis (Harry: "we can use our 3d models to create an
entertaining video"). Same drawn men and pitch as the Cunha explainer (v31 fig3d.py), on a full pitch.

A moment is DATA (see moments/example.json):
  world: metres. x = towards the goal being attacked (that goal's line is x = 52.5), z = across (touchlines z = +-34),
         y = up. Always write the moment so the scoring side attacks +x.
  actors: {"name", "team": "home"|"away"|"home_gk"|"away_gk", "path": [[t, x, z], ...], "acts": [{"t", "kind"}], "hl": bool}
          kind = shot | pass | header | slide | dive | celebrate | fall
  ball:   [{"t0", "t1", "kind": "carry", "by": name} | {"t0", "t1", "kind": "pass"|"shot"|"cross", "to": [x, y, z], "h": peak}]
  fill:   true = the other men are placed in a shape around the ball so the picture is never empty.
  notes:  [{"t", "text", "who"}]: a label in the replay (frozen for "hold" seconds).
Cameras: tv (main stand), behind (behind the attacker), goal (from the net), top (tactics view).
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../..")
sys.path.insert(0, REPO + "/docs/marketing/videos/v31-cunha-slip")
import fig3d as F
import poses as P

FONTS = REPO + "/.recordings/fonts"
def font(n, size): return ImageFont.truetype(f"{FONTS}/{n}.ttf", size)
GX = 52.5
MARKS = True   # the bottom ILLUSTRATION / PAUSED marks; the vertical short sets False and draws its own in the safe area

# ---------- kits ----------
def load_match():
    return json.load(open(os.environ.get("V54_MATCH", HERE + "/match.json")))

def kits(m):
    k = m["kits"]; out = {}
    for side in ("home", "away", "home_gk", "away_gk"):
        c = k[side]; out[side] = dict(shirt=tuple(c["shirt"]), shorts=tuple(c["shorts"]), socks=tuple(c["socks"]),
                                       skin=(200, 150, 118), hair=(40, 30, 22), boots=(240, 240, 240))
    return out
SKINS = {"light": (226, 184, 152), "mid": (184, 132, 98), "dark": (118, 80, 58)}
HAIRS = {"blond": (214, 180, 110), "brown": (70, 46, 30), "dark": (28, 20, 16), "ginger": (176, 92, 40)}

# ---------- poses ----------
STAND = F.pose(pitch=4, Lf=4, Lab=6, Lk=8, Rf=4, Rab=6, Rk=8, aLf=8, aLab=10, aLe=-20, aRf=8, aRab=10, aRe=-20)
HEAD_UP = F.pose(pitch=-6, Lf=20, Lk=60, Rf=10, Rk=40, aLf=-60, aLab=40, aLe=-30, aRf=-60, aRab=40, aRe=-30, air=0.55)
SLIDE = F.pose(pitch=-55, roll=10, Lf=80, Lk=5, Rf=40, Rk=70, aLf=-40, aLab=50, aRf=-20, aRab=40, aLe=-20, aRe=-20)
CELEB = F.pose(pitch=-8, Lf=6, Lab=8, Rf=-20, Rk=60, aLf=-150, aLab=30, aLe=0, aRf=-150, aRab=30, aRe=0)
FALL = F.pose(pitch=-70, roll=20, Lf=60, Lk=20, Rf=50, Rk=40, aLf=-80, aLab=60, aRf=-60, aRab=60)

def C(eye, look, fov=40, W=1080, H=1920):
    """F.Cam that remembers where it sits and looks, so two cameras can be blended (analysis holds)."""
    c = F.Cam(eye, look, fov=fov, W=W, H=H); c.eye = np.array(eye, float); c.look = np.array(look, float); c.fov = fov; return c

def interp_path(path, t):
    if t <= path[0][0]: return path[0][1], path[0][2], 0.0, 0.0
    for (t0, x0, z0), (t1, x1, z1) in zip(path, path[1:]):
        if t0 <= t <= t1:
            u = (t - t0) / max(1e-6, t1 - t0); return x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, (x1 - x0) / max(1e-6, t1 - t0), (z1 - z0) / max(1e-6, t1 - t0)
    return path[-1][1], path[-1][2], 0.0, 0.0

def act_pose(kind, u):
    """u = -1..1 around the moment of the act."""
    if kind in ("shot", "pass", "cross"):
        if u < 0: return F.mix(P.M_PLANT, P.M_STRIKE, F.ease(1 + u))
        return F.mix(P.M_STRIKE, P.M_LAND, F.ease(u))
    if kind == "header":
        h = F.mix(STAND, HEAD_UP, math.sin(math.pi * (u + 1) / 2)); return h
    if kind == "slide": return F.mix(STAND, SLIDE, F.ease(min(1, (u + 1) * 1.5)))
    if kind == "dive": return F.mix(P.K_SET, P.K_DIVE_L, F.ease(min(1, (u + 1) * 1.5)))
    if kind == "fall": return F.mix(STAND, FALL, F.ease(min(1, (u + 1) * 1.5)))
    if kind == "celebrate": return F.mix(STAND, CELEB, F.ease(min(1, (u + 1) * 1.5)))
    return STAND

# ---------- the moment ----------
class Moment:
    def __init__(s, spec, m):
        s.spec, s.m = spec, m; s.K = kits(m); s.dur = spec["dur"]
        s.actors = {a["name"]: a for a in spec["actors"]}
        s.fillers = s._fill() if spec.get("fill", True) else []
        ts = np.arange(0, s.dur + 0.5, 1 / 30); bp = np.array([s.ball(t) for t in ts])
        k = 15; pad = np.pad(bp, ((k, k), (0, 0)), mode="edge")   # smoothed ball, for the camera
        s._cam_ts, s._cam_b = ts, np.array([pad[i:i + 2 * k + 1].mean(0) for i in range(len(bp))])
        hl = [a for a in spec["actors"] if a.get("hl")]
        fp = np.array([np.mean([bp[i]] + [[interp_path(a["path"], t)[0], 0, interp_path(a["path"], t)[1]] for a in hl], 0) for i, t in enumerate(ts)])
        pad = np.pad(fp, ((20, 20), (0, 0)), mode="edge"); s._cam_f = np.array([pad[i:i + 41].mean(0) for i in range(len(fp))])
        spr = np.array([max([abs(bp[i][2] - s._cam_f[i][2])] + [abs(interp_path(a["path"], t)[1] - s._cam_f[i][2]) for a in hl]) for i, t in enumerate(ts)])
        pad = np.pad(spr, (20, 20), mode="edge"); s._cam_s = np.array([pad[i:i + 41].max() for i in range(len(spr))])

    def _fill(s):
        """The other men: a home block and an away block that slide with the ball, so the picture is never empty."""
        named = {a["team"] for a in s.spec["actors"]}; out = []
        att = s.spec.get("attacking", "home"); dfn = "away" if att == "home" else "home"
        n_att = 10 - sum(1 for a in s.spec["actors"] if a["team"] == att)
        n_def = 10 - sum(1 for a in s.spec["actors"] if a["team"] == dfn)
        rng = np.random.default_rng(7)
        shape_def = [(-6, -18), (-6, -6), (-6, 6), (-6, 18), (-16, -20), (-16, -7), (-16, 7), (-16, 20), (-26, -6), (-26, 6)]
        shape_att = [(-4, -26), (-4, 26), (-14, -12), (-14, 12), (-24, 0), (-30, -18), (-30, 18), (-40, -8), (-40, 8), (-6, 0)]
        for i, (dx, dz) in enumerate(shape_def[:max(0, n_def)]):
            out.append(dict(team=dfn, off=(dx + 10, dz), lag=0.6 + rng.random() * 0.3, ph=rng.random()))
        for i, (dx, dz) in enumerate(shape_att[:max(0, n_att)]):
            out.append(dict(team=att, off=(dx, dz), lag=0.8 + rng.random() * 0.3, ph=rng.random()))
        if not any(a["team"] == dfn + "_gk" for a in s.spec["actors"]): out.append(dict(team=dfn + "_gk", gk=True, ph=0))
        return out

    def ball(s, t):
        b = s.spec["ball"]; pos = np.array(s.spec.get("ball_start", [0, 0.11, 0]), float)
        for seg in b:
            if t < seg["t0"]: break
            if seg["kind"] == "carry":
                a = s.actors[seg["by"]]; x, z, vx, vz = interp_path(a["path"], min(t, seg["t1"]))
                sp = math.hypot(vx, vz); fx, fz = (vx / sp, vz / sp) if sp > 0.3 else (1, 0)
                pos = np.array([x + fx * 0.55, 0.11, z + fz * 0.55])
            else:
                a0 = np.array(seg.get("from", s.ball(seg["t0"] - 1e-4)), float); a1 = np.array(seg["to"], float)
                u = min(1, (t - seg["t0"]) / max(1e-6, seg["t1"] - seg["t0"])); h = seg.get("h", 0.3)
                p = a0 + (a1 - a0) * u; p[1] = a0[1] + (a1[1] - a0[1]) * u + 4 * h * u * (1 - u)
                pos = p
        return pos

    def men(s, t):
        out = []; b = s.ball(t)
        for a in s.spec["actors"]:
            x, z, vx, vz = interp_path(a["path"], t); sp = math.hypot(vx, vz)
            pz = None
            for act in a.get("acts", []):
                u = (t - act["t"]) / 0.28
                if act["kind"] in ("celebrate", "fall", "slide", "dive") and u > -1: pz = act_pose(act["kind"], min(u, 1))
                elif -1 <= u <= 1: pz = act_pose(act["kind"], u)
            if pz is None:
                pz = P.RUN1 if sp < 0.5 else None
                if sp < 0.5: pz = STAND
                else:
                    ph = (t * (1.2 + sp * 0.13)) % 1; pz = F.mix(P.RUN1, P.RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * ph))
            if sp > 0.5: yaw = math.atan2(vz, vx)
            else: yaw = math.atan2(b[2] - z, b[0] - x)
            if a.get("face") is not None: yaw = math.radians(a["face"])
            kit = dict(s.K[a["team"]])
            if a.get("skin"): kit["skin"] = SKINS[a["skin"]]
            if a.get("hair"): kit["hair"] = HAIRS[a["hair"]]
            if a.get("hl"): kit["look"] = "std"
            out.append((F.skeleton(pz, (x, z), yaw), kit, a))
        for f in s.fillers:
            if f.get("gk"):
                gx = -GX + 1.2 if f["team"].startswith(s.spec.get("attacking", "home")) else GX - 1.2
                z = max(-2.5, min(2.5, b[2] * 0.15)); pz = P.K_SET; yaw = math.pi if gx > 0 else 0
                out.append((F.skeleton(pz, (gx, z), yaw), dict(s.K[f["team"]]), None)); continue
            i = int(np.searchsorted(s._cam_ts, max(0, t - f["lag"]))); bb = s._cam_b[min(i, len(s._cam_b) - 1)]
            x = max(-GX + 3, min(GX - 2, bb[0] * 0.8 + f["off"][0])); z = max(-32, min(32, bb[2] * 0.5 + f["off"][1]))
            j = int(np.searchsorted(s._cam_ts, max(0, t - f["lag"] - 0.2))); bb0 = s._cam_b[min(j, len(s._cam_b) - 1)]
            vx = (bb[0] - bb0[0]) / 0.2 * 0.8; sp = abs(vx)
            if sp > 0.8:
                ph = (t * 1.6 + f["ph"]) % 1; pz = F.mix(P.RUN1, P.RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * ph)); yaw = 0 if vx > 0 else math.pi
            else: pz = STAND; yaw = math.atan2(b[2] - z, b[0] - x)
            out.append((F.skeleton(pz, (x, z), yaw), dict(s.K[f["team"]]), None))
        return out

    def cam(s, name, t, W, H):
        if isinstance(name, tuple):   # ("blend", cam_from, cam_to, u): an eased move between two cameras (analysis holds)
            _, a, b, u = name; ca, cb = s.cam(a, t, W, H), s.cam(b, t, W, H)
            if u <= 0 or a == b: return ca
            if u >= 1: return cb
            e = ca.eye + (cb.eye - ca.eye) * u; e[1] += math.sin(math.pi * u) * 0.15 * np.linalg.norm(cb.eye - ca.eye)   # a slight crane arc
            lk = ca.look + (cb.look - ca.look) * u; return C(e, lk, fov=ca.fov + (cb.fov - ca.fov) * u, W=W, H=H)
        i = min(int(np.searchsorted(s._cam_ts, t)), len(s._cam_b) - 1); b = s._cam_b[i]; fo = s._cam_f[i]; spread = s._cam_s[i]
        wide = H > W   # a phone frame needs a closer camera
        if name == "tv":
            if wide: return C([b[0] - 4, 12, b[2] + 11], [b[0] + 2, 0, b[2] - 1], fov=50, W=W, H=H)
            ex = b[0] * 0.92; return C([ex, 22, 50], [b[0] + 2, 0, b[2] * 0.6], fov=30, W=W, H=H)
        if name == "behind":
            dist = max(13, (spread + 3) * 2.0) if not wide else max(9, (spread + 3) * 1.15)
            return C([fo[0] - dist, dist * (0.42 if not wide else 0.8), fo[2] * 0.85], [fo[0] + 3, 0.4, fo[2] * 0.9], fov=46 if not wide else 66, W=W, H=H)
        if name == "goal":
            return C([GX + 6, 3.2, 0], [b[0], 0.8, b[2]], fov=38 if not wide else 58, W=W, H=H)
        if name == "top":
            return C([fo[0] - 16, 34, fo[2] * 0.6], [fo[0] + 5, 0, fo[2] * 0.6], fov=46 if not wide else 70, W=W, H=H)
        raise ValueError(name)

# ---------- drawing ----------
def full_pitch(im, cam):
    F.pitch(im, cam, gx=GX, lines=True)
    d = ImageDraw.Draw(im)
    def L(a, b, w=4):
        q = F.clip_poly(cam, [a, b, b])
        if len(q) >= 2: d.line(q[:2], fill=(236, 244, 236), width=w)
    L([-GX, 0, -34], [GX, 0, -34]); L([-GX, 0, 34], [GX, 0, 34]); L([0, 0, -34], [0, 0, 34]); L([-GX, 0, -34], [-GX, 0, 34])
    for (dx, hz) in ((16.5, 20.16), (5.5, 9.16)):
        L([-GX, 0, -hz], [-GX + dx, 0, -hz]); L([-GX + dx, 0, -hz], [-GX + dx, 0, hz]); L([-GX + dx, 0, hz], [-GX, 0, hz])
    a = np.linspace(0, 2 * math.pi, 40)
    for i in range(39): L([9.15 * math.cos(a[i]), 0, 9.15 * math.sin(a[i])], [9.15 * math.cos(a[i + 1]), 0, 9.15 * math.sin(a[i + 1])])
    F.goal(im, cam, gx=GX)

def ring(im, cam, x, z, col, r=1.1):
    d = ImageDraw.Draw(im, "RGBA"); pts = [cam.p([x + r * math.cos(a), 0.02, z + r * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, 28)]
    if min(p[2] for p in pts) > 0.3: d.polygon([p[:2] for p in pts], outline=col + (255,), fill=col + (70,), width=5)

def run_arrow(im, cam, path, t_from, t_to, col):
    pts = []
    for t in np.linspace(t_from, t_to, 24):
        x, z, _, _ = interp_path(path, t); q = cam.p([x, 0.05, z])
        if q[2] > 0.3: pts.append(q[:2])
    if len(pts) < 2: return
    d = ImageDraw.Draw(im)
    for i in range(0, len(pts) - 1, 2): d.line([pts[i], pts[i + 1]], fill=col, width=7)
    (x0, y0), (x1, y1) = pts[-2], pts[-1]; ang = math.atan2(y1 - y0, x1 - x0); s = 22
    d.polygon([(x1 + math.cos(ang) * s, y1 + math.sin(ang) * s), (x1 + math.cos(ang + 2.4) * s, y1 + math.sin(ang + 2.4) * s),
               (x1 + math.cos(ang - 2.4) * s, y1 + math.sin(ang - 2.4) * s)], fill=col)

def tag(im, cam, J, text, col, y=None, layer=None):
    h = cam.p(J["head"] + np.array([0, 0.55, 0]))
    if h[2] < 0.3: return
    if y is not None: h = (h[0], y, h[2])
    f = font("Poppins-ExtraBold", max(20, min(40, int(cam.foc * 0.5 / h[2]))))
    d = im if layer is not None else ImageDraw.Draw(im)
    if layer is not None: f = font("Poppins-ExtraBold", max(30, min(48, int(cam.foc * 0.6 / h[2]))))
    w = d.textlength(text, font=f); x, y = h[0], h[1]
    d.rounded_rectangle([x - w / 2 - 14, y - f.size - 10, x + w / 2 + 14, y + 4], radius=12, fill=col)
    d.text((x, y - f.size / 2 - 3), text, font=f, fill=(255, 255, 255) if sum(col) < 450 else (16, 16, 24), anchor="mm")

def frame(mo, t, camname, W, H, labels=True, arrows=None, note=None, ana=None):
    cam = mo.cam(camname, t, W, H); im = Image.new("RGB", (W, H))
    full_pitch(im, cam)
    men = mo.men(t); m = mo.m
    if ana: im = analysis_draw(im, mo, cam, t, men, ana, "under")
    for J, kit, a in men:
        if a and a.get("hl"): ring(im, cam, J["pelvis"][0], J["pelvis"][2], tuple(m["kits"][a["team"].replace("_gk", "")]["tag"]))
    if arrows:
        for name, t0, t1 in arrows: run_arrow(im, cam, mo.actors[name]["path"], t0, t1, (255, 214, 60))
    b = mo.ball(t)
    F.draw_men(im, cam, [(J, kit, 1) for J, kit, _ in men])
    F.ball(im, cam, b)
    if ana: im = analysis_draw(im, mo, cam, t, men, ana, "over")
    if labels:
        tags = [(J, a) for J, kit, a in men if a and (a.get("hl") or a.get("label"))]
        placed = []
        for J, a in sorted(tags, key=lambda q: -cam.p(q[0]["head"])[1]):
            h = cam.p(J["head"] + np.array([0, 0.55, 0])); y = h[1]
            for (px, py) in placed:
                if abs(px - h[0]) < 190 and abs(py - y) < 52: y = py - 54
            placed.append((h[0], y)); tag(im, cam, J, a["name"].upper(), tuple(m["kits"][a["team"].replace("_gk", "")]["tag"]), y)
    d = ImageDraw.Draw(im); f = font("Poppins-ExtraBold", 22 if W > H else 26)
    if MARKS: d.text((W - 24, H - 22), "ILLUSTRATION", font=f, fill=(255, 255, 255, 150), anchor="rd")
    if note:
        f = font("Poppins-ExtraBold", 54 if W > H else 58); lines = wrap(note, f, W * 0.8)
        y = int(H * (0.12 if W > H else 0.58))
        for ln in lines:
            w = d.textlength(ln, font=f); d.rectangle([W / 2 - w / 2 - 22, y - 8, W / 2 + w / 2 + 22, y + f.size + 14], fill=(255, 214, 60))
            d.text((W / 2, y + f.size / 2 + 2), ln, font=f, fill=(16, 16, 24), anchor="mm"); y += f.size + 26
    return im

# ---------- pause and analyse: drawings on the frozen frame, in pitch coordinates ----------
# A moment's "analysis": [{"t", "hold", "cam_from", "cam_to", "cam_after"?, "draw": [overlay, ...]}]
# Overlays: {"ring": name} | {"arrow": [[x, z], ...]} | {"zone": [[x, z], ...]} | {"line": [name, name, ...]}
#           | {"label": name, "text": "..."} | {"text": "caption at top"}
# Optional on any overlay: "color": yellow | red | white, "at": seconds into the hold it appears (default 0.25 + 0.35 * index).
ACOL = {"yellow": (255, 214, 60), "red": (233, 40, 60), "white": (255, 255, 255)}
FADE = 0.3

def _apos(mo, name, t):
    a = mo.actors.get(name)
    if a is None: raise KeyError(f"analysis: no actor called {name!r} in this moment")
    x, z, _, _ = interp_path(a["path"], t); return x, z

def _smooth(pts, n=10):
    """Catmull-Rom through the given points, so a 3+ point arrow curves."""
    if len(pts) < 3: return pts
    P = [pts[0]] + pts + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        for u in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return out + [np.array(pts[-1], float)]

def _ground(cam, pts, y=0.04):
    q = [cam.p([p[0], y, p[1]]) for p in pts]; return [(a, b) for a, b, z in q if z > 0.3]

def _layer(W, H): L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); return L, ImageDraw.Draw(L)

def analysis_draw(im, mo, cam, t, men, ana, stage):
    """ana = {"draw": [...], "age": seconds into the hold}. stage "under" = on the grass (zones, rings), "over" = on top."""
    W, H = im.size; age = ana["age"]; base = im.convert("RGBA")
    for i, o in enumerate(ana["draw"]):
        k = max(0.0, min(1.0, (age - o.get("at", 0.25 + 0.35 * i)) / FADE))
        if k <= 0: continue
        col = ACOL.get(o.get("color"), None)
        under = "zone" in o or "ring" in o
        if under != (stage == "under"): continue
        L, d = _layer(W, H)
        if "zone" in o:
            c = col or ACOL["yellow"]; q = F.clip_poly(cam, [[p[0], 0.03, p[1]] for p in o["zone"]])
            if len(q) > 2: d.polygon(q, fill=c + (80,)); d.line(q + [q[0]], fill=c + (230,), width=5, joint="curve")
        elif "ring" in o:
            c = col or ACOL["yellow"]; x, z = _apos(mo, o["ring"], t); r = o.get("r", 1.5)
            for rr, w, al in ((r * 1.35, 4, 120), (r, 9, 255)):
                pts = _ground(cam, [(x + rr * math.cos(a), z + rr * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48)])
                if len(pts) > 2: d.line(pts + [pts[0]], fill=c + (al,), width=w, joint="curve")
            pts = _ground(cam, [(x + r * math.cos(a), z + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48)])
            if len(pts) > 2: d.polygon(pts, fill=c + (60,))
        elif "arrow" in o:
            c = col or ACOL["yellow"]; P = _smooth([list(p) for p in o["arrow"]])
            seg = np.cumsum([0] + [np.linalg.norm(np.array(P[j + 1]) - np.array(P[j])) for j in range(len(P) - 1)])
            cut = seg[-1] * F.ease(k)   # the arrow draws itself as it fades in
            Q = [P[0]]
            for j in range(1, len(P)):
                if seg[j] <= cut: Q.append(P[j])
                else:
                    u = (cut - seg[j - 1]) / max(1e-6, seg[j] - seg[j - 1]); Q.append(np.array(P[j - 1]) + (np.array(P[j]) - np.array(P[j - 1])) * u); break
            pts = _ground(cam, Q, 0.06)
            if len(pts) >= 2:
                d.line(pts, fill=(16, 16, 24, 150), width=16, joint="curve"); d.line(pts, fill=c + (255,), width=9, joint="curve")
                (x0, y0), (x1, y1) = pts[max(0, len(pts) - 3)], pts[-1]; ang = math.atan2(y1 - y0, x1 - x0); sz = 30
                tri = [(x1 + math.cos(ang) * sz, y1 + math.sin(ang) * sz), (x1 + math.cos(ang + 2.5) * sz, y1 + math.sin(ang + 2.5) * sz),
                       (x1 + math.cos(ang - 2.5) * sz, y1 + math.sin(ang - 2.5) * sz)]
                d.polygon(tri, fill=c + (255,), outline=(16, 16, 24, 180))
        elif "line" in o:
            c = col or ACOL["white"]; ps = [_apos(mo, n, t) for n in o["line"]]
            pts = [cam.p([x, 0.05, z]) for x, z in ps]; pts = [(a, b) for a, b, zz in pts if zz > 0.3]
            if len(pts) >= 2:
                d.line(pts, fill=(16, 16, 24, 140), width=13); d.line(pts, fill=c + (255,), width=7)
                for a, b in pts: d.ellipse([a - 11, b - 11, a + 11, b + 11], fill=c + (255,), outline=(16, 16, 24, 200), width=3)
        elif "label" in o:
            J = next((J for J, kit, a in men if a and a["name"] == o["label"]), None)
            if J is None: raise KeyError(f"analysis: no actor called {o['label']!r} in this moment")
            c = col or ACOL["yellow"]; tag(d, cam, J, o.get("text", o["label"]).upper(), c, None, L)
        elif "text" in o:
            c = col or ACOL["yellow"]; f = font("Poppins-ExtraBold", 54 if W > H else 58); y = int(H * (0.10 if W > H else 0.2))
            for ln in wrap(o["text"], f, W * 0.8):
                w = d.textlength(ln, font=f); d.rectangle([W / 2 - w / 2 - 22, y - 8, W / 2 + w / 2 + 22, y + f.size + 14], fill=c + (255,))
                d.text((W / 2, y + f.size / 2 + 2), ln, font=f, fill=(16, 16, 24), anchor="mm"); y += f.size + 26
        if k < 1:
            a = L.getchannel("A").point(lambda v: int(v * k)); L.putalpha(a)
        base = Image.alpha_composite(base, L)
    if stage == "over" and MARKS:   # small PAUSED chip so the viewer knows the play is frozen
        d = ImageDraw.Draw(base); f = font("Poppins-ExtraBold", 22 if W > H else 26)
        d.rounded_rectangle([24, H - 62, 24 + d.textlength("PAUSED", font=f) + 56, H - 20], radius=10, fill=(16, 16, 24))
        d.rectangle([40, H - 52, 46, H - 30], fill=ACOL["yellow"]); d.rectangle([52, H - 52, 58, H - 30], fill=ACOL["yellow"])
        d.text((70, H - 41), "PAUSED", font=f, fill=(255, 255, 255), anchor="lm")
    return base.convert("RGB")

def wrap(text, f, maxw):
    d = ImageDraw.Draw(Image.new("RGB", (8, 8))); out, cur = [], ""
    for w in text.split():
        nxt = (cur + " " + w).strip()
        if d.textlength(nxt, font=f) > maxw and cur: out.append(cur); cur = w
        else: cur = nxt
    return out + ([cur] if cur else [])

# ---------- a shot list for one moment: real speed, then the replay ----------
def shots(spec, W, H, long=False):
    """[(t_moment, camera, labels, arrows, note[, ana])] per output frame, 30 fps.
    A 6th item (ana) marks a frame of a pause-and-analyse hold (moment "analysis"): camera is then ("blend", from, to, u).
    A hold with "long_only": true is used only by the long video (build.py passes long=True); the short never sees it."""
    fps = 30; out = []; dur = spec["dur"]; rp = spec.get("replay", {})
    live_cam = spec.get("live_cam", "tv")
    holds = sorted([a for a in spec.get("analysis", []) if long or not a.get("long_only")], key=lambda a: a["t"]); hi = 0
    for i in range(int(dur * fps)):
        t = i / fps
        while hi < len(holds) and holds[hi]["t"] < t + 1 / fps - 1e-9:
            a = holds[hi]; hi += 1; n = int(round(a.get("hold", 3.0) * fps)); cf = a.get("cam_from", live_cam); ct = a.get("cam_to", cf)
            m0, m1 = 0.12, 0.88   # still a beat, move, still a beat
            for j in range(n):
                u = max(0.0, min(1.0, (j / max(1, n - 1) - m0) / (m1 - m0))); u = u * u * u * (u * (u * 6 - 15) + 10)
                ana = dict(draw=a.get("draw", []), age=j / fps)
                if long and a.get("board", True): ana.update(board=True, n=n, minute=spec.get("minute", ""))   # long video only (every hold, Frame.io 12 Dec)
                out.append((a["t"], ("blend", cf, ct, u), False, None, None, ana))
            live_cam = a.get("cam_after", ct)
        out.append((t, live_cam, False, None, None))
    out += [(dur, live_cam, False, None, None)] * int(0.4 * fps)
    r0, r1 = rp.get("from", max(0, dur - 4)), rp.get("to", dur); sp = rp.get("speed", 0.5); cam = rp.get("cam", "behind")
    arrows = [(a["who"], a["t0"], a["t1"]) for a in rp.get("arrows", [])]
    notes = sorted(spec.get("notes", []), key=lambda n: n["t"]); t = r0
    while t <= r1:
        held = [n for n in notes if abs(n["t"] - t) < sp / fps / 2 + 1e-6]
        out.append((t, cam, True, arrows, None))
        for n in held:
            out += [(n["t"], cam, True, arrows, n["text"])] * int(n.get("hold", 1.6) * fps)
        t += sp / fps
    if rp.get("then_top", True):
        for i in range(int(min(dur, 3.0) * fps)):
            tt = max(0, r1 - 3.0) + i / fps; out.append((tt, "top", True, arrows, None))
    return out

def is_live(p):
    """A real-speed frame (not the replay, not an analysis hold)."""
    return not p[2] and (len(p) < 6 or p[5] is None)

HOLD_CYCLE, HOLD_BOARD, REPLAY, REPLAY_SPEED = 7.5, 5.0, 2.5, 0.75
def _hold_times(t0, age, n, lead=False):
    """A long-video hold never sits still (Frame.io 12 Dec: "never just be static like this for 12 seconds", "change the
    shot every 5-7 seconds"). -> (board time, 3D time or None, 3D camera). In each 7.5 s cycle: the board 5 s (1.2 s on
    the frozen moment, then the lead-up replayed at 0.75x, then back on the moment), then 2.5 s of slow 3D from behind.
    The last few seconds always land on the frozen moment, so the cut back to the live play is clean."""
    a = age - 0.7
    if a <= 0: return t0, None, None
    ci, c = int(a // HOLD_CYCLE), a % HOLD_CYCLE; cstart = 0.7 + ci * HOLD_CYCLE; rl = REPLAY / REPLAY_SPEED
    if lead or t0 < 1.0:   # before the play (or a pause at the very start): the shape drifts forward slowly, a 3D look every cycle
        tb = t0 + min(1.6, a * 0.12) * (1 - F.ease(min(1, max(0, (age - (n - 1.2)) / 1.0))))
        # Frame.io 12 Dec (812): "a bit flat just having moving players for 8 seconds - show different angles": a new picture
        # every 2.5 s (board, 3D from behind, 3D low by the goal), landing on the board for the last 2 s.
        ph = int(a // 2.5) % 3
        if ph and n - age > 2.0: return tb, tb, ("behind" if ph == 1 else "goal")
        return tb, None, None
    if c >= HOLD_BOARD and n - (cstart + HOLD_BOARD) >= HOLD_CYCLE - HOLD_BOARD + 1.2:
        return t0, max(0.0, t0 - 1.6 + (c - HOLD_BOARD) * 0.64), ("behind" if ci % 2 == 0 else "tv")
    r = c - 1.2
    if r < 0 or r > rl or n - (cstart + 1.2) < rl + 0.8: return t0, None, None
    return max(0.0, t0 - REPLAY + r * REPLAY_SPEED), None, None

def shot_key(p):
    """Which picture a plan frame shows (board, a 3D camera, ...), the same choice plan_frame makes. Used to find shots
    that would be on screen for only a few frames."""
    ana = p[5] if len(p) > 5 else None
    if ana and ana.get("board"):
        n = ana["n"] / 30; age = ana["age"]; bw = min(max((age - 0.7) / 0.45, 0), 1, max((n - age - 0.15) / 0.45, 0))
        if ana.get("lead"): bw = 1.0 if n - age > 0.35 else 0.0
        tb, t3, cam = _hold_times(p[0], age, n, ana.get("lead"))
        if t3 is not None: return ("3d", cam)
        return ("board",) if bw >= 0.5 else ("freeze",)
    return ("live" if not p[2] else "replay", p[1] if isinstance(p[1], str) else "move")

def no_short_shots(plan, min_frames):
    """Any run of frames showing one picture for fewer than min_frames is replaced by the frame before it (a short hold
    of the previous shot), so no shot flashes up for a split second (Frame.io 12 Dec, 3493/3621/7165)."""
    if not plan: return plan
    keys = [shot_key(p) for p in plan]; out = list(plan); i = 0
    while i < len(out):
        j = i
        while j + 1 < len(out) and keys[j + 1] == keys[i]: j += 1
        if j - i + 1 < min_frames and i > 0:
            for k in range(i, j + 1): out[k] = out[i - 1]; keys[k] = keys[i - 1]
        i = j + 1
    return out

def plan_frame(mo, p, W, H):
    ana = p[5] if len(p) > 5 else None
    if ana and ana.get("board"):   # a hold (long video): 3D freeze -> cross-fade to the moving board -> back
        n = ana["n"] / 30; age = ana["age"]; bw = min(max((age - 0.7) / 0.45, 0), 1, max((n - age - 0.15) / 0.45, 0))
        if ana.get("lead"): bw = 1.0 if n - age > 0.35 else 0.0   # a lead-in opens ON the board (no empty 3D pitch first)
        bw = 1.0 if bw >= 0.5 else 0.0   # Frame.io 12 Dec (1825) "weird visuals in between cuts": hard cuts, never a half-and-half blend
        tb, t3, cam = _hold_times(p[0], age, n, ana.get("lead"))
        if t3 is not None: return frame(mo, t3, cam, W, H, False, None, None, dict(ana, draw=[o for o in ana["draw"] if "text" not in o]))
        if bw >= 1: return board_frame(mo, tb, W, H, ana)
        im = frame(mo, p[0], p[1], W, H, p[2], p[3], p[4], dict(ana, draw=[o for o in ana["draw"] if "text" in o]))
        return im if bw <= 0 else Image.blend(im, board_frame(mo, tb, W, H, ana), F.ease(bw))
    return frame(mo, p[0], p[1], W, H, p[2], p[3], p[4], ana)

# ---------- the tactics board: the same moment seen straight from above, flat discs (Harry, 12 Dec: like Football Made Simple) ----------
# Turned so the attacked goal is at the top; the full width of the pitch fills the frame. Same "draw" list as the 3D hold,
# plus {"x": name | [x, z]} (a red X for the mistake). Default play3d output never calls this.
_BOARD_BG = {}
def _board_map(W, H):
    s = (W - 120) / 68.0 if W > H else (W - 40) / 68.0; top = 70 if W > H else 260
    return s, (lambda x, z: (W / 2 + z * s, top + (GX + 2.5 - x) * s))

def _board_bg(W, H):
    if (W, H) in _BOARD_BG: return _BOARD_BG[(W, H)].copy()
    s, P = _board_map(W, H)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H * 0.42) / (H * 0.8))
    # charcoal board, #4D4D4D in the middle fading to #171717 at the edges (Football Made Simple style decode, 12 Dec)
    k = np.clip(r ** 1.4, 0, 1)[..., None]; a = np.array([77, 77, 77], np.float32) * (1 - k) + np.array([23, 23, 23], np.float32) * k
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, "RGBA"); c = (240, 246, 240, 200); w = 4
    def L(p, q): d.line([P(*p), P(*q)], fill=c, width=w)
    L((GX, -34), (GX, 34)); L((GX, -34), (-GX, -34)); L((GX, 34), (-GX, 34)); L((0, -34), (0, 34))
    for dx, hz in ((16.5, 20.16), (5.5, 9.16)):
        L((GX, -hz), (GX - dx, -hz)); L((GX - dx, -hz), (GX - dx, hz)); L((GX - dx, hz), (GX, hz))
    sx, sy = P(GX - 11, 0); d.ellipse([sx - 6, sy - 6, sx + 6, sy + 6], fill=c)
    arc = [P(GX - 11 - 9.15 * math.cos(t), 9.15 * math.sin(t)) for t in np.linspace(-0.93, 0.93, 30)]
    d.line(arc, fill=c, width=w)
    cc = [P(9.15 * math.cos(t), 9.15 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 60)]; d.line(cc, fill=c, width=w)
    gx0, gy0 = P(GX + 2.0, -3.66); gx1, gy1 = P(GX, 3.66); d.rectangle([gx0, gy0, gx1, gy1], outline=c, width=w, fill=(255, 255, 255, 40))
    _BOARD_BG[(W, H)] = im; return im.copy()

BOARD_COL = {"home": (108, 171, 221), "away": (38, 56, 120)}
def _team_of(mo, kit):
    for side in ("home_gk", "away_gk", "home", "away"):
        if tuple(kit["shirt"]) == mo.K[side]["shirt"]: return side
    return "home"

BOARD_RING = (254, 255, 15)   # the key man's ring on the board (#FEFF0F, style decode 12 Dec)
def board_frame(mo, t, W, H, ana):
    m = mo.m; s, P = _board_map(W, H); im = _board_bg(W, H).convert("RGBA"); age = ana.get("age", 9)
    if ana.get("minute"):   # big faint minute stamp
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(L).text((W - 40, H - 30), ana["minute"], font=font("Anton-Regular", int(H * 0.42)),
                                                                            fill=(255, 255, 255, 34), anchor="rd"); im.alpha_composite(L)
    men = mo.men(t); rd = max(11, int(s * 0.62))
    def lay(i, o):
        k = max(0.0, min(1.0, (age - o.get("at", 0.25 + 0.35 * i)) / FADE)); return k
    def comp(L, k):
        if k < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * k)))
        im.alpha_composite(L)
    for i, o in enumerate(ana.get("draw", [])):   # under the discs: zones and rings
        k = lay(i, o)
        if k <= 0 or not ("zone" in o or "ring" in o): continue
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        if "zone" in o:
            q = [P(x, z) for x, z in o["zone"]]; d.polygon(q, fill=(255, 176, 40, 70)); d.line(q + [q[0]], fill=(255, 176, 40, 230), width=5)
        else:
            x, z = _apos(mo, o["ring"], t); cx, cy = P(x, z); col = ACOL.get(o.get("color"), BOARD_RING); r = rd * 2.1
            d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col + (255,), width=7, fill=col + (50,))
        comp(L, k)
    d = ImageDraw.Draw(im)
    tagged = {o["label"]: o.get("text", o["label"]) for o in ana.get("draw", []) if "label" in o}
    pos = []
    for J, kit, a in men:
        x, z = J["pelvis"][0], J["pelvis"][2]; cx, cy = P(x, z); side = _team_of(mo, kit)
        col = BOARD_COL.get(side, tuple(kit["shirt"])); edge = (255, 255, 255) if side != "away" else (236, 196, 48)
        d.ellipse([cx - rd + 3, cy - rd + 5, cx + rd + 3, cy + rd + 5], fill=(0, 0, 0, 90))
        d.ellipse([cx - rd, cy - rd, cx + rd, cy + rd], fill=col, outline=edge, width=4)
        if a and a.get("hl") and a["name"] not in tagged: pos.append((cx, cy, a["name"].upper(), col))
    bx, by = P(mo.ball(t)[0], mo.ball(t)[2]); d.ellipse([bx - 9, by - 9, bx + 9, by + 9], fill=(255, 255, 255), outline=(16, 16, 24), width=3)
    f = font("Poppins-ExtraBold", 26 if W > H else 24)
    for cx, cy, name, col in pos:
        w = d.textlength(name, font=f); y = cy - rd - 34
        d.rounded_rectangle([cx - w / 2 - 10, y - 16, cx + w / 2 + 10, y + 18], radius=9, fill=(16, 16, 24, 220)); d.text((cx, y), name, font=f, fill=(255, 255, 255), anchor="mm")
    for i, o in enumerate(ana.get("draw", [])):   # over: arrows, lines, X, labels, the caption box
        k = lay(i, o)
        if k <= 0 or "zone" in o or "ring" in o: continue
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d2 = ImageDraw.Draw(L); col = ACOL.get(o.get("color"))
        if "arrow" in o:
            c = col or ACOL["yellow"]; Pp = _smooth([list(p) for p in o["arrow"]]); n = max(2, int(len(Pp) * F.ease(k)))
            pts = [P(p[0], p[1]) for p in Pp[:n]]
            d2.line(pts, fill=(16, 16, 24, 150), width=15, joint="curve"); d2.line(pts, fill=c + (255,), width=8, joint="curve")
            (x0, y0), (x1, y1) = pts[max(0, len(pts) - 3)], pts[-1]; ang = math.atan2(y1 - y0, x1 - x0); sz = 26
            d2.polygon([(x1 + math.cos(ang) * sz, y1 + math.sin(ang) * sz), (x1 + math.cos(ang + 2.5) * sz, y1 + math.sin(ang + 2.5) * sz),
                        (x1 + math.cos(ang - 2.5) * sz, y1 + math.sin(ang - 2.5) * sz)], fill=c + (255,))
        elif "line" in o:
            c = col or ACOL["white"]; pts = [P(*_apos(mo, nm, t)) for nm in o["line"]]
            d2.line(pts, fill=c + (255,), width=6)
        elif "x" in o:
            x, z = _apos(mo, o["x"], t) if isinstance(o["x"], str) else o["x"]; cx, cy = P(x, z); r = rd * 1.1
            for dx in (-1, 1): d2.line([(cx - r, cy - r * dx), (cx + r, cy + r * dx)], fill=(16, 16, 24, 200), width=17); d2.line([(cx - r, cy - r * dx), (cx + r, cy + r * dx)], fill=ACOL["red"] + (255,), width=10)
        elif "label" in o:
            x, z = _apos(mo, o["label"], t); cx, cy = P(x, z); c = col or ACOL["yellow"]; txt = o.get("text", o["label"]).upper()
            ff = font("Poppins-ExtraBold", 34); w = d2.textlength(txt, font=ff); y = cy - rd - 34 if o.get("side") == "above" else cy + rd + 34
            d2.rounded_rectangle([cx - w / 2 - 14, y - 22, cx + w / 2 + 14, y + 24], radius=10, fill=c + (255,))
            d2.text((cx, y), txt, font=ff, fill=(255, 255, 255) if sum(c) < 450 else (16, 16, 24), anchor="mm")
        elif "text" in o:
            c = col or ACOL["yellow"]; ff = font("Poppins-ExtraBold", 50 if W > H else 54); y = 100 if W > H else 150
            for ln in wrap(o["text"], ff, W * 0.5):
                w = d2.textlength(ln, font=ff); d2.rectangle([44, y - 8, 44 + w + 44, y + ff.size + 14], fill=c + (255,))
                d2.text((66, y + ff.size / 2 + 2), ln, font=ff, fill=(16, 16, 24), anchor="lm"); y += ff.size + 26
        comp(L, k)
    d = ImageDraw.Draw(im); f = font("Poppins-ExtraBold", 22 if W > H else 26)
    if MARKS: d.text((W - 24, H - 22), "ILLUSTRATION", font=f, fill=(255, 255, 255, 150), anchor="rd")
    return im.convert("RGB")

def render(spec, out_mp4, W=1920, H=1080, jobs=4, plan=None):
    m = load_match(); plan = plan or shots(spec, W, H)
    import multiprocessing as mp
    n = len(plan); parts = []; chunk = (n + jobs - 1) // jobs
    procs = []
    for j in range(jobs):
        a, b = j * chunk, min(n, (j + 1) * chunk)
        if a >= b: continue
        part = f"{out_mp4}.part{j}.mp4"; parts.append(part)
        p = mp.Process(target=_render_part, args=(spec, m, plan[a:b], part, W, H)); p.start(); procs.append(p)
    for p in procs: p.join()
    lst = out_mp4 + ".txt"; open(lst, "w").write("".join(f"file '{os.path.abspath(p)}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out_mp4], check=True)
    for p in parts + [lst]: os.remove(p)
    return out_mp4, n / 30

def _render_part(spec, m, plan, part, W, H):
    mo = Moment(spec, m)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", part], stdin=subprocess.PIPE)
    for p in plan: ff.stdin.write(plan_frame(mo, p, W, H).tobytes())
    ff.stdin.close(); ff.wait()

if __name__ == "__main__":
    # python3 play3d.py moments/example.json [--still t,cam] [--out x.mp4] [--short]
    a = sys.argv[1:]; spec = json.load(open(a[0])); W, H = (1080, 1920) if "--short" in a else (1920, 1080)
    if "--still" in a:
        t, cam = a[a.index("--still") + 1].split(","); mo = Moment(spec, load_match())
        o = REPO + f"/.recordings/v54-live/still_{os.path.basename(a[0])[:-5]}_{cam}_{t}.jpg"
        frame(mo, float(t), cam, W, H, True).save(o, quality=88); print(o)
    else:
        o = a[a.index("--out") + 1] if "--out" in a else REPO + f"/.recordings/v54-live/{os.path.basename(a[0])[:-5]}{'_short' if '--short' in a else ''}.mp4"
        print(render(spec, o, W, H))
