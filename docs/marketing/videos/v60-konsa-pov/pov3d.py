"""Shared first-person helpers for the two POV Shorts of the Mbappé chop (v60 Konsa POV, v61 ref POV; Harry, 14 Dec 2026).

Everything 3D comes from v58 (`../v58-mbappe-chop-3d/build.py`, imported as a module, not copied): the same move
(v56 chop3d.konsa(): right edge of the box, Konsa #15, Real Madrid's dark green third kit, Arsenal red/white), the same
men (draw_clean), stands, crowd, film grade, captions (Tifo boxes, stamps, chips), sound helpers and loudness.
What is new here:
  - fpcam(): a camera AT a man's eyes, with roll (the world tips when Konsa's feet go);
  - own_body(): the POV man's own boots, legs and arms, drawn from his real joints, so you glimpse them;
  - scene(): v58's film() with a free cast (the POV man is never drawn as a whole body) and a few extra men in the
    background so the box is not empty;
  - a TauRamp (seconds on screen -> match seconds, from a rate per match second), the render / sheet / sound / mux
    pipeline, and the end card, parametrised per Short.
ILLUSTRATION on every 3D frame (RUL-KIB-002). Sounds only of things on screen (RUL-KIB-010). Logo only via brand_big
(RUL-KIB-012)."""
import importlib.util, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("v58build", os.path.join(HERE, "../v58-mbappe-chop-3d/build.py"))
B = importlib.util.module_from_spec(_spec); _argv = sys.argv; sys.argv = [sys.argv[0]]; _spec.loader.exec_module(B); sys.argv = _argv
from fig3d_snap import Cam, pitch, goal          # (on the path through v58)
import men3d, chop3d
from men3d import skeleton7, run_pose

W, H, FPS = B.W, B.H, B.FPS
SAFE = B.SAFE
SIM, KON, MBG, GK1 = B.SIM, B.KON, B.MBG, B.GK1
WHITE, DARK, RED, YEL, INK, GREEN = B.WHITE, B.DARK, B.RED, B.YEL, B.INK, B.GREEN
sstep, eout, lerp = B.sstep, B.eout, B.lerp
tifo, stamp, chip, illus, name_tags, speed_tag, post, fit = B.tifo, B.stamp, B.chip, B.illus, B.name_tags, B.speed_tag, B.post, B.fit
PX = B.PX

# ================================================================== the camera at a man's eyes
def fpcam(eye, yaw, pitch_, roll=0.0, foc=640, cy=960):
    """eye in world metres; yaw in degrees (0 = towards the goal, +x; +90 = +z); pitch_ up/down in degrees; roll in
    degrees (positive tips the world clockwise on screen)."""
    y, p = math.radians(yaw), math.radians(pitch_)
    f = np.array([math.cos(p) * math.cos(y), math.sin(p), math.cos(p) * math.sin(y)])
    c = Cam(list(eye), list(np.array(eye) + f * 5.0), fov=2 * math.degrees(math.atan((W / 2) / foc)), W=W, H=H, cy=cy)
    if abs(roll) > 1e-3:
        a = math.radians(roll); r, u = c.r.copy(), c.u.copy()
        c.r = r * math.cos(a) + u * math.sin(a); c.u = -r * math.sin(a) + u * math.cos(a)
    c.dist = 5.0; return c
def yaw_to(a, b): return math.degrees(math.atan2(b[2] - a[2], b[0] - a[0]))
def pitch_to(a, b): return math.degrees(math.atan2(b[1] - a[1], math.hypot(b[0] - a[0], b[2] - a[2])))

# ================================================================== a few men in the background (no shirt text, far from the move)
EXTRA_KITS = {"ars": dict(KON, look=None), "rma": dict(MBG, look=None)}
for _k in EXTRA_KITS.values(): _k.pop("look", None)
# (kit, x at tau 0, z at tau 0, speed along x, speed along z, stride phase): an Arsenal centre-back tracking back,
# an Arsenal midfielder chasing, a Real runner into the box. Their paths never come within 4 m of the ball's.
EXTRAS = [("ars", -7.5, 3.0, 2.2, 1.0, 0.0), ("ars", -24.0, 9.0, 6.0, 0.6, 0.3), ("rma", -16.0, 2.5, 6.2, -0.3, 0.55)]
def extras(tau):
    out = []
    for kit, x0, z0, vx, vz, ph in EXTRAS:
        t = min(tau, 1.6); slow = 1.0 if tau < 1.0 else max(0.2, 1 - (tau - 1.0))
        x, z = x0 + vx * t, z0 + vz * t; yaw = math.degrees(math.atan2(vz, vx))
        out.append((skeleton7(run_pose(tau + ph, 1.5 * slow), (x, z), yaw=yaw), EXTRA_KITS[kit], "extra"))
    return out

_YY, _XX = np.mgrid[0:H, 0:W].astype(np.float32)
def ground_fill(bg, cam, sky, col=(34, 128, 50)):
    """fig3d's pitch drops a stripe that reaches behind a low, tipped lens: any sky-coloured pixel whose ray points at the
    ground is grass. (Needed only for the first-person cameras.)"""
    a = np.asarray(bg).astype(np.int16); s0, s1 = np.array(sky[0]), np.array(sky[1])
    skyrow = (s0 + (s1 - s0) * (np.arange(H) / H)[:, None]).astype(np.int16)
    is_sky = np.abs(a - skyrow[:, None, :]).sum(2) <= 6
    dy = cam.f[1] + (_XX - W / 2) / cam.foc * cam.r[1] - (_YY - cam.cy) / cam.foc * cam.u[1]
    m = is_sky & (dy < -0.002)
    if m.any(): a[m] = col; bg.paste(Image.fromarray(a.astype(np.uint8)))

# ================================================================== the picture: v58's film look with a free cast
def scene(cam, tau, men, dof=1.0, smear=0.0, trail=False, ball=None, with_extras=True, sky=B.SKY):
    bg = Image.new("RGB", (W, H)); pitch(bg, cam, gx=0.0, sky=sky, stand=(20, 24, 36)); ground_fill(bg, cam, sky)
    B.lines_extra(bg, cam); B.stands(bg, cam); goal(bg, cam, gx=0.0)
    if smear > 1.5:
        k = int(min(60, smear)); bg = bg.resize((max(8, W // k), H), Image.BILINEAR).resize((W, H), Image.BILINEAR)
    if dof > 0.3: bg = bg.filter(ImageFilter.GaussianBlur(dof))
    b = B.ball_at(tau)[0] if ball is None else ball
    B._BALLS[:] = [(b, B.ball_trail(tau) if trail else None)]
    cast = list(men) + (extras(tau) if with_extras else [])
    cast = [m for m in cast if cam.p(m[0]["pelvis"])[2] > 0.6]          # never draw a man standing in the lens
    try: B.draw_clean(bg, cam, cast)
    finally: B._BALLS[:] = []
    return bg

LIMBS = [("hipL", "kneeL", "shorts", 0.2), ("hipR", "kneeR", "shorts", 0.2), ("kneeL", "ankL", "socks", 0.14), ("kneeR", "ankR", "socks", 0.14),
         ("ankL", "toeL", "boots", 0.11), ("ankR", "toeR", "boots", 0.11), ("shoL", "elbL", "shirt", 0.13), ("shoR", "elbR", "shirt", 0.13),
         ("elbL", "handL", "skin", 0.1), ("elbR", "handR", "skin", 0.1)]
def own_body(im, cam, J, kt, parts=LIMBS, near=0.22, maxw=260):
    """The POV man's own limbs, from his real joints: only what is in front of the lens (both ends past `near`)."""
    d = ImageDraw.Draw(im); items = []
    for a, b, part, w in parts:
        pa, pb = cam.p(J[a]), cam.p(J[b])
        da, db = (np.array(J[a]) - cam.e) @ cam.f, (np.array(J[b]) - cam.e) @ cam.f
        if da < near or db < near: continue
        col = kt.get("sleeve", kt["shirt"]) if (part == "shirt") else kt[part]
        items.append(((da + db) / 2, pa, pb, col, min(maxw, cam.foc * w / ((da + db) / 2))))
    for _, pa, pb, col, px in sorted(items, key=lambda t: -t[0]):
        d.line([pa[:2], pb[:2]], fill=(14, 17, 22), width=int(px + 6)); d.line([pa[:2], pb[:2]], fill=col, width=int(px))
        for q in (pa, pb): r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
        o = px * 0.22; d.line([(pa[0] - o * 0.3, pa[1] - o), (pb[0] - o * 0.3, pb[1] - o)], fill=men3d.shade(col, 1.18), width=max(2, int(px * 0.26)))
    return im

# ================================================================== time: seconds on screen -> match seconds
class TauRamp:
    """rate(tau) given as [(tau, rate)] keys, smooth between keys; tau(u) integrates it from tau0."""
    def __init__(s, tau0, keys, tau1):
        tg = np.arange(tau0, tau1 + 0.004, 0.002); kt, kr = zip(*keys); r = np.interp(tg, kt, kr)
        s.tg, s.r = tg, r; s.u = np.concatenate([[0], np.cumsum(0.002 / r[:-1])]); s.span = float(s.u[-1])
    def __call__(s, u): return float(np.interp(u, s.u, s.tg))
    def rate(s, u): return float(np.interp(s(u), s.tg, s.r))
    def inv(s, tau): return float(np.interp(tau, s.tg, s.u))

# ================================================================== a Short = a list of segments
class Short:
    def __init__(s, rec, scr, name):
        s.rec, s.scr, s.name, s.seg = rec, scr, name, []
    def add(s, obj, dur):
        obj.start = s.seg[-1].end if s.seg else 0.0; obj.end = obj.start + dur; s.seg.append(obj); return obj
    @property
    def total(s): return s.seg[-1].end
    def seg_at(s, t):
        for g in s.seg:
            if g.start <= t < g.end: return g
        return s.seg[-1]
    def frame_at(s, t):
        g = s.seg_at(t); u = t - g.start; n = g.nsub(u) if hasattr(g, "nsub") else 1
        if n <= 1: arr = np.asarray(g.frame(u), np.float32)
        else:
            acc = None
            for i in range(n):
                a = np.asarray(g.frame(max(0.0, u - (i / n) * 0.6 / FPS)), np.float32); acc = a if acc is None else acc + a
            arr = acc / n
        im = post(arr, **(g.fx(u) if hasattr(g, "fx") else {})); g.over(im, u)
        return im.convert("RGB")

_SH = None
def _render_range(args):
    i0, i1, out = args
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(i0, i1): p.stdin.write(_SH.frame_at(i / FPS).tobytes())
    p.stdin.close(); p.wait(); return out
def _sheet_job(t): return _SH.frame_at(float(t)).resize((270, 480), Image.LANCZOS)

def picture(sh, procs=4):
    global _SH; _SH = sh
    n = int(round(sh.total * FPS)); os.makedirs(sh.rec + "/parts", exist_ok=True)
    cuts = np.linspace(0, n, procs * 3 + 1).astype(int)
    jobs = [(cuts[i], cuts[i + 1], f"{sh.rec}/parts/p{i:02d}.mp4") for i in range(len(cuts) - 1)]
    with Pool(procs) as pool: outs = pool.map(_render_range, jobs)
    lst = sh.rec + "/parts/list.txt"; open(lst, "w").write("".join(f"file '{o}'\n" for o in outs))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", sh.rec + "/picture.mp4"], check=True)
    print(sh.rec + "/picture.mp4", n, "frames")
def stills(sh, ts):
    for t in ts: p = f"{sh.scr}/still_{float(t):05.2f}.jpg"; sh.frame_at(float(t)).save(p, quality=90); print(p)
def sheet(sh, step=1.0, name="sheet.jpg", cols=6, w=270, t0=0.0, t1=None):
    global _SH; _SH = sh
    ts = np.arange(t0, t1 or sh.total, step); h = int(w * H / W); rows = int(math.ceil(len(ts) / cols))
    with Pool(4) as pool: ims = pool.map(_sheet_job, list(ts))
    S = Image.new("RGB", (cols * w, rows * (h + 24)), (30, 30, 30)); d = ImageDraw.Draw(S)
    for i, (t, im) in enumerate(zip(ts, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 24); S.paste(im.resize((w, h), Image.LANCZOS), (x, y + 24)); d.text((x + 6, y + 2), f"{t:.2f}s", font=PX(16), fill=WHITE)
    S.save(f"{sh.scr}/{name}", quality=88); print(f"{sh.scr}/{name}")

# ================================================================== the end card (v58's, shorter, no URL)
class EndCard:
    def __init__(s, bg_fn, line1="THE MBAPPÉ", line2="CHOP"):
        s.bg_fn, s.l1, s.l2, s._bg, s.logo = bg_fn, line1, line2, None, None
    def frame(s, u):
        if s._bg is None:
            a = Image.fromarray(B.film_grade(np.asarray(s.bg_fn(), np.float32)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))
            s._bg = Image.blend(a, Image.new("RGB", (W, H), (10, 12, 22)), 0.6)
        return s._bg
    def fx(s, u): return dict(punch=1.0 + 0.02 * u / 3.0, grade=0.0)
    def over(s, im, u):
        d = ImageDraw.Draw(im)
        B.KT.big_text(im, s.l1, W / 2, 470, 110, fg=WHITE, name="e1")
        B.KT.big_text(im, s.l2, W / 2, 670, 170, fg=YEL, name="e2")
        tifo(im, "FULL BREAKDOWN", 880, size=72, k=min(1, u * 3 + 0.34))
        tifo(im, "ON YOUTUBE", 995, size=72, bg=RED, fg=WHITE, edge=INK, k=(u - 0.15) * 3)
        if u > 0.5:
            k = min(1, (u - 0.5) * 3); bob = 10 * math.sin((u - 0.5) * 6)
            chip(im, "LINK BELOW", W / 2, 1100, size=40, bg=YEL, fg=INK, anchor="c")
            x, y = W / 2, 1190 + bob; d.polygon([(x - 44, y), (x + 44, y), (x, y + 56 * k)], fill=YEL, outline=INK)
        if s.logo is None:
            Lg = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); B.brand_big(Lg, cx=W // 2, y=40, icon=104, size=58); s.logo = Lg
        im.alpha_composite(s.logo, (0, 1250))

# ================================================================== sound: cues read off each segment's own match time
SR = B.SR
def crossings(g, tau, rising_only=True):
    """Seconds into segment g at which its match time passes tau going forwards (a rewind never fires a sound)."""
    if not hasattr(g, "tau"): return []
    us = np.arange(0, g.end - g.start, 1 / 600.0); ts = np.array([g.tau(u) for u in us]); out = []
    for i in range(1, len(us)):
        if ts[i - 1] < tau <= ts[i]: out.append(float(us[i]))
    return out
def seg_rate(g, u): return g.rate(u) if hasattr(g, "rate") else 1.0
def make_sound(sh, cues, crowd_level, extra=None):
    """cues: [(tau, sample, gain, minrate, only_seg_classes or None)]; crowd_level(g, u) -> 0..1."""
    N = int(sh.total * SR); mix = np.zeros(N + SR * 4, np.float32)
    def put(x, t, gain):
        i = int(t * SR)
        if 0 <= i < N: mix[i:i + len(x)] += x[:max(0, N + SR * 4 - i)] * gain
    tt = np.arange(N) / SR; rate = np.ones(N, np.float32); level = np.ones(N, np.float32)
    for g in sh.seg:
        m = (tt >= g.start) & (tt < g.end); uu = tt[m][::480] - g.start
        rate[m] = np.interp(tt[m] - g.start, uu, np.array([seg_rate(g, u) for u in uu]))
        level[m] = np.interp(tt[m] - g.start, uu, np.array([crowd_level(g, u) for u in uu]))
    bed = B.crowd_bed(int(sh.total * SR * 1.1) + SR)
    ar = np.maximum(0.45, rate) ** 0.8; pos = np.concatenate([[0], np.cumsum(ar[:-1])])
    b = np.interp(pos, np.arange(len(bed)), bed).astype(np.float32); k = np.clip((1 - ar) / 0.55, 0, 1)
    b = b * (1 - k) + B.lowpass(b, 800) * k * 1.5
    mix[:N] += b * level * 0.5
    for g in sh.seg:
        for tau, x, gain, minrate, only in cues:
            if only and not isinstance(g, only): continue
            for u in crossings(g, tau):
                r = max(minrate, min(1.0, seg_rate(g, u))); put(B.resample(x, r), g.start + u, gain)
    if extra: extra(put)
    mix = mix[:N]; fo = int(0.5 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
    import soundfile as sf
    sf.write(sh.rec + "/sound_raw.wav", mix / max(1.0, float(np.abs(mix).max()) / 0.95), SR, subtype="FLOAT"); print(sh.rec + "/sound_raw.wav")
def mux(sh):
    B.loudnorm(sh.rec + "/sound_raw.wav", sh.rec + "/sound.wav")
    out = f"{sh.rec}/{sh.name}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sh.rec + "/picture.mp4", "-i", sh.rec + "/sound.wav", "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    print(out); print("\n".join(l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))))

def cover(sh, still, words, sub, out_name="cover.jpg", drop=0, scale=1.0, logo_y=1640, chip_y=1540, after=None):
    """Short-cover style: a 3D POV still (darkened at the top), a huge 2-4 word hook, a Tifo sub-line, ILLUSTRATION, the mark.
    drop/scale move the still down so the hook sits on dark ground above the action, not over a face."""
    if drop or scale != 1.0:
        st = still.convert("RGB").resize((int(W * scale), int(H * scale)), Image.LANCZOS); c = Image.new("RGB", (W, H), (6, 8, 14))
        c.paste(st, ((W - st.width) // 2, drop)); still = c
    a = np.asarray(still.convert("RGB"), np.float32)
    yy = np.arange(H, dtype=np.float32)[:, None, None] / H
    a = a * (0.45 + 0.55 * np.clip((yy - 0.18) / 0.5, 0, 1)) * (1 - 0.35 * np.clip((yy - 0.8) / 0.2, 0, 1))
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); d = ImageDraw.Draw(im)
    y = 360
    for t, size, col in words:
        f = PX(fit(t, size, maxw=W - 110)); d.text((W / 2 + 8, y + 12), t, font=f, fill=(0, 0, 0), anchor="mm")
        d.text((W / 2, y), t, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=DARK); y += int(size * 0.98)
    B.KT.tifo(im, sub, W / 2, y + 20, size=58, bg=WHITE, edge=RED)
    if after: after(im)
    chip(im, "ILLUSTRATION", SAFE[2], chip_y, size=22, anchor="r")
    B.brand_big(im, cx=W // 2, y=logo_y, icon=96, size=54)
    p = f"{sh.rec}/{out_name}"; im.convert("RGB").save(p, quality=94); print(p)
    im.convert("RGB").resize((200, 356), Image.LANCZOS).save(sh.scr + "/cover_grid.jpg")

def main(sh, cover_fn=None, sound_fn=None):
    os.makedirs(sh.scr, exist_ok=True); os.makedirs(sh.rec, exist_ok=True); A = sys.argv[1:]
    def arg(n, d=None): return A[A.index(n) + 1] if n in A and A.index(n) + 1 < len(A) else d
    if "--list" in A:
        for g in sh.seg: print(f"{g.start:6.2f} - {g.end:6.2f}  {type(g).__name__}")
        print("total", round(sh.total, 2))
    if "--still" in A: stills(sh, [a for a in A[A.index("--still") + 1:] if not a.startswith("--")])
    if "--range" in A:
        a, b = (float(x) for x in arg("--range").split("-")); sheet(sh, 0.25, f"range_{a:g}-{b:g}.jpg", cols=8, w=180, t0=a, t1=b)
    if "--picture" in A or "--all" in A: picture(sh, int(arg("--procs", "4")))
    if "--sound" in A or "--all" in A: sound_fn()
    if "--mux" in A or "--all" in A: mux(sh)
    if "--cover" in A or "--all" in A: cover_fn()
    if "--sheet" in A or "--all" in A: sheet(sh); sheet(sh, 0.25, "sheet_4fps.jpg", cols=10, w=180)
