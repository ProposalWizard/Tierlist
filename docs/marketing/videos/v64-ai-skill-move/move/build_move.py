"""Put a football move on our 3D footballer: solve, check, export, film. How-to: ../kit/BUILD-THE-MOVE.md

  python3 build_move.py move_test --check                 numbers only (about 10 s): feet on the ball, limbs, sizes, foot slide
  python3 build_move.py move_test --sheet                 12 frames on one picture, side + front
  python3 build_move.py move_test --film [--half]         the film (stadium, our look), 30 fps, silent
  python3 build_move.py move_test --glb                   the clips on the GAME's skeleton (attacker + defender), to look at on the real body
Everything goes to .recordings/v64-ai-skill-move/<NAME>/ (never git). It never writes into public/ or the game."""
import importlib, math, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + "/../../../../.."); V55 = ROOT + "/docs/marketing/videos/v55-slip-part2/long"
for p in (V55, ROOT + "/tools/anims3d", HERE, os.environ.get("MOVES", HERE)): sys.path.insert(0, p)   # MOVES=<folder>: where the move files are
from rig import Rig, solve, qrot, CANON
MV = importlib.import_module(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "move_test")
OUT = f"{ROOT}/.recordings/{os.environ.get('MOVES_OUT', 'v64-ai-skill-move')}/{MV.NAME}"; os.makedirs(OUT, exist_ok=True)
RIG = Rig("p3", ROOT + "/public/star/people3d/anims.glb"); FPS = 30; BR = 0.11
BOOT = 0.044                                                        # the boot's half width in the film

def joints(ctx):
    """The game skeleton -> the film's joints. Same bones, so the man's size can never change (RUL-3D-006)."""
    P = ctx.pos; J = {}; J["pelvis"] = (P("thighL") + P("thighR")) / 2 + qrot(ctx.delta("hips"), np.array([0, 0.02, 0])); nk = P("neck"); up = nk - J["pelvis"]; up = up / np.linalg.norm(up)
    J["chest"] = J["pelvis"] + up * 0.42; J["neck"] = J["pelvis"] + up * 0.57; J["head"] = J["neck"] + qrot(ctx.delta("head"), np.array([0, 0.16, 0.01]))
    for s in "LR":
        J["sho" + s], J["elb" + s] = P("arm" + s), P("fore" + s); w = P("hand" + s); d = w - J["elb" + s]; J["hand" + s] = w + d / np.linalg.norm(d) * 0.02
        J["hip" + s], J["knee" + s] = P("thigh" + s), P("shin" + s); f, q = P("foot" + s), ctx.delta("foot" + s); sx = 1 if s == "L" else -1
        J["ank" + s] = f + qrot(q, np.array([0, -0.10, -0.02])); J["toe" + s] = f + qrot(q, np.array([sx * 0.02, -0.105, 0.165]))
        # the drawn heel sits under the ankle bone, so bend the knee again: thigh 0.365 and shin 0.53 m, always
        h, e = J["hip" + s], J["ank" + s]; v = e - h; L1, L2 = 0.365, 0.53; dd = min(float(np.linalg.norm(v)), L1 + L2 - 0.002); v = v / np.linalg.norm(v); boot = J["toe" + s] - e; e = h + v * dd
        c = J["knee" + s] - h; c = c - v * float(c @ v); c = c / max(1e-6, np.linalg.norm(c)); x = (L1 * L1 + dd * dd - L2 * L2) / (2 * dd); J["knee" + s] = h + v * x + c * math.sqrt(max(0.0, L1 * L1 - x * x)); J["ank" + s] = e; J["toe" + s] = e + boot
    return J
_C = {}
def solved(who, t):
    k = (who, round(t, 4))
    if k not in _C: _C[k] = solve(RIG, (MV.attacker if who == "a" else MV.defender)(RIG, t))
    return _C[k]
def to_world(J):                                                    # the defender's own frame -> the attacker's
    x, z, a = MV.DEF_AT; c, s = math.cos(a), math.sin(a); return {k: np.array([v[0] * c + v[2] * s + x, v[1], v[2] * c - v[0] * s + z]) for k, v in J.items()}
def men(t): return joints(solved("a", t)[2]), to_world(joints(solved("d", t)[2]))
def seg(p, a, b): v = b - a; k = np.clip(float((p - a) @ v) / max(1e-9, float(v @ v)), 0, 1); return float(np.linalg.norm(p - a - v * k))
def ballpos(t): b = MV.ball(t); return np.array([b[0], BR + (max(0.0, float(b[2])) if len(b) > 2 else 0.0), b[1]])   # ball(t) = (x, z) or (x, z, height off the grass)
def segseg(a, b, c, d):
    K = np.linspace(0, 1, 13); P = a + (b - a) * K[:, None]; Q = c + (d - c) * K[:, None]; return float(np.linalg.norm(P[:, None] - Q[None], axis=2).min())
LIMB = [("pelvis", "chest", 0.13), ("neck", "head", 0.10)] + [(a + s, b + s, r) for s in "LR" for a, b, r in (("hip", "knee", 0.08), ("knee", "ank", 0.06), ("ank", "toe", BOOT), ("sho", "elb", 0.055), ("elb", "hand", 0.04))]

def check():
    from anim6 import overlaps
    bad, n = [], int(round(MV.DUR * FPS * 2)); ln = {}; slide = 0.0; prev = None; turn = (0, 0)
    for i in range(n + 1):
        t = i / (FPS * 2); A, D = men(t); b = ballpos(t); on = [s for a, e, s in MV.TOUCHES if a - 0.051 <= t <= e + 0.051]
        for who, J in (("attacker", A), ("defender", D)):
            for x, y, g in overlaps(J, 0.02): bad.append((round(t, 2), who, f"{x} in {y}", round(g * 100, 1)))
            g = 0.0 if segseg(J["ankL"], J["toeL"], J["ankR"], J["toeR"]) > 2 * BOOT - 0.01 else 1
            if g: bad.append((round(t, 2), who, "boot in boot", 0))
            for a, c, r in LIMB:
                e = seg(b, J[a], J[c]) - r - BR; L = float(np.linalg.norm(J[c] - J[a])); k = (who, a, c); ln[k] = (min(L, ln.get(k, (9, 0))[0]), max(L, ln.get(k, (9, 0))[1]))
                if e < -0.015: bad.append((round(t, 2), who, f"ball in {a}-{c}", round(-e * 100, 1)))
        for a, c, r in LIMB:
            for d, e, r2 in LIMB:
                g = segseg(A[a], A[c], D[d], D[e]) - r - r2
                if g < -0.01: bad.append((round(t, 2), "both", f"{a}-{c} in {d}-{e}", round(-g * 100, 1)))
        for w in "ad":                                              # no bone may flip between two frames (60 fps)
            R = solved(w, t)[0]
            if prev and w in prev: turn = max(turn, *[(math.degrees(2 * math.acos(min(1, abs(float(np.dot(R[k], prev[w][k])))))), t) for k in R])
            prev = prev or {}; prev[w] = R
    print(MV.LABEL, f"{MV.DUR} s, {n + 1} frames checked at 60 fps")
    worst = {}
    for t, w, what, g in bad: worst.setdefault((w, what), []).append((g, t))
    for k, v in worst.items(): print("  BAD", *k, "worst", max(v)[0], "cm at", max(v)[1], "s,", len(v), "frames")
    if not worst: print("  ok  nothing passes through anything (limbs, boots, ball, the other man, grass)")
    for a, e, s in MV.TOUCHES:
        g = []
        for t in np.arange(a, e + 1e-6, 1 / 60): J = men(t)[0]; g.append((seg(ballpos(t), J["ank" + s], J["toe" + s]) - BOOT - BR) * 100)
        print(f"  {'ok ' if -1.5 <= min(g) and max(g) <= 2 else 'BAD'} touch {s} {a:.2f}-{e:.2f}: gap {min(g):.1f} to {max(g):.1f} cm")
    d = max((b - a) * 1000 for a, b in [v for k, v in ln.items() if k[1:] != ("pelvis", "chest")]); print(f"  {'ok ' if d < 1 else 'BAD'} sizes: no bone changes length ({d:.2f} mm)"); print(f"  {'ok ' if turn[0] < 60 else 'BAD'} fastest bone turn {turn[0]:.0f} degrees in one 60 fps frame at {turn[1]:.2f} s")
    return not worst

# the film's world: he runs along +x, z to his right
def W3(v): return np.array([v[2] - 20.0, v[1], -v[0]])
def film_world(J): return {k: W3(v) for k, v in J.items()}
def frame(shot_i, t, half=False, place="usa"):
    import film55 as F, scenes55  # noqa: F401 (the kits)
    kits = dict(a=dict(shirt=(24, 150, 84), shorts=(250, 250, 250), socks=(24, 150, 84), skin=(196, 150, 118), hair=(40, 28, 20), boots=(250, 220, 60), num="10", back="KNOWITBALL"),
                d=dict(shirt=(226, 72, 52), shorts=(30, 32, 44), socks=(226, 72, 52), skin=(214, 172, 140), hair=(80, 56, 30), boots=(240, 240, 240), num="4", back="DEFENDER"))
    s = MV.SHOTS[shot_i]; e, l, f = F.path(s[3], t); k = 0.5 if half else 1.0; C = F.cam(W3(e), W3(l), f * k, 520 * k, w=int(1920 * k), h=int(1080 * k)); A, D = men(t)
    b0, spin = MV.ball(0), np.zeros(3); n = max(1, int(t * 60)); R = np.eye(3)
    for i in range(n):                                              # the ball turns exactly as far as it rolls
        b1 = MV.ball((i + 1) * t / n); d = W3((b1[0], 0, b1[1])) - W3((b0[0], 0, b0[1])); L = float(np.linalg.norm(d)); b0 = b1
        if L > 1e-6: R = F._rot(np.cross([0, 1, 0], d), L / BR) @ R
    if hasattr(MV, "SPIN"):                                         # SPIN(t) = turns so far, + forward, - backspin: for a ball that slides or flies
        w = MV.SPIN(t) * 2 * math.pi; R = F._rot(np.cross([0, 1, 0], W3((0, 0, 1)) - W3((0, 0, 0))), w)
    a = math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)); ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); spin = ax / max(1e-9, np.linalg.norm(ax)) * a
    return F.shot(place, C, [(film_world(A), kits["a"]), (film_world(D), kits["d"])], balls=[(W3(ballpos(t)), spin)], t=t, goals=(0.0,), ink=k)
def label(im):
    from PIL import ImageDraw, ImageFont
    import film55 as F
    if MV.LABEL: d = ImageDraw.Draw(im); f = ImageFont.truetype(F.FONT + "Poppins-ExtraBold.ttf", im.width // 48); d.text((im.width // 40, im.height // 28), MV.LABEL, font=f, fill=(255, 255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0, 255))
    return im
def film(half):
    p = f"{OUT}/{MV.NAME}{'-half' if half else ''}.mp4"; w, h = (960, 540) if half else (1920, 1080)
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-threads", "1", "-pix_fmt", "yuv420p", p], stdin=subprocess.PIPE)
    for i, (a, b, sp, _) in enumerate(MV.SHOTS):
        for k in range(int(round((b - a) / sp * FPS))): ff.stdin.write(label(frame(i, a + k * sp / FPS, half)).convert("RGB").tobytes())
    ff.stdin.close(); ff.wait(); print(p)
def sheet():
    from PIL import Image
    ts = np.linspace(0, MV.DUR, 12) if "--at" not in sys.argv else [float(v) for v in sys.argv[sys.argv.index("--at") + 1].split(",")]; ims = [label(frame(i, float(t), True)).convert("RGB") for t in ts for i in range(len(MV.SHOTS))]; n = len(MV.SHOTS) * 2
    S = Image.new("RGB", (n * 640, ((len(ims) + n - 1) // n) * 360))
    for i, im in enumerate(ims): S.paste(im.resize((640, 360)), (i % n * 640, i // n * 360))
    S.save(OUT + "/sheet.jpg", quality=86); print(OUT + "/sheet.jpg")
def glb():
    """Through the repo's clip builder (tools/anims3d/build.py bake + write), into .recordings only."""
    import build as B
    baked, meta = B.bake(RIG, {MV.NAME + "_att": (MV.DUR, False, MV.attacker, {}), MV.NAME + "_def": (MV.DUR, False, MV.defender, {})}); p = f"{OUT}/{MV.NAME}.glb"
    print(p, B.write(RIG, RIG.json, baked, meta, p, float(RIG.T[RIG.b["hips"]][1])), "bytes")
if __name__ == "__main__":
    if "--check" in sys.argv: check()
    if "--glb" in sys.argv: glb()
    if "--sheet" in sys.argv: sheet()
    if "--film" in sys.argv: film("--half" in sys.argv)
