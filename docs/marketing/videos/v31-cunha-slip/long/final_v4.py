"""v31 LONG v4 (Harry 7 Dec: "smoothen all the transitions and blurs, make sure the music is better, and add sound design").

What changes against v3 (same edit, same timing, same voice):
  1. Motion blur on everything that moves fast: every scene wipe, every face wipe, the photo cards in/out, the chapter
     cards and the opening stamps are rendered as 6 sub-frames averaged (a 300-degree shutter), so nothing jumps.
  2. Smoother pops: the stamps ease in (back-out curve) instead of a straight 0 -> 1.15 ramp.
  3. Clean blurs: the blurred backdrop behind a shrunk scene is blurred at quarter size (was eighth size, which showed
     blocks), and the one hard cut mid-video (scene 21) is a soft dissolve.
  4. Sound: a new music bed (ElevenLabs), ducked by Harry's actual voice (it lifts in his pauses), plus a sound for every
     wipe, photo card, chapter card, stamp, the strike, the celebration and the reveal (mix_v4 below).

  python3 final_v4.py  ->  .recordings/v31long/knowitball-v31-long-v4.mp4  (+ v4/events.json, v4/mix.wav)"""
import sys, os, json, math, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
R = "/home/user/Tierlist/.recordings/v31long"
sys.argv = ["x", "--final", "--cam", R + "/raw/long_1134.mp4", "--takes", "takes_1134.json", "--voice", R + "/raw/long_1134_clean.wav"]
os.chdir(HERE)
import numpy as np
from PIL import Image, ImageFilter
import build_long as b, core_long as K, scenes_long as SC
from multiprocessing import Pool

W, H, FPS = b.W, b.H, b.FPS
V4 = R + "/v4"; os.makedirs(V4, exist_ok=True)

# ---- 2. eased pops (stamps): overshoot to ~1.1 and settle, all on a curve
def pop(u):
    if u <= 0: return 0.0
    if u >= 0.32: return 1.0
    x = u / 0.32; c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
K.pop = pop

# ---- event log: every stamp's first frame (for the sound)
EV = []
_stamp = K.stamp
def stamp(im, t, u, *a, **k):
    if 0 <= u < 1.0 / FPS + 1e-6: EV.append(("stamp", t, k.get("name") or t, u))
    return _stamp(im, t, u, *a, **k)
K.stamp = stamp; SC.stamp = stamp; b.stamp = stamp

# ---- 3a. smooth backdrop blur
def xform(im, s, cx, cy):
    bg = im.convert("RGB").resize((W // 4, H // 4), Image.BILINEAR).filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BICUBIC)
    bg = Image.blend(bg, Image.new("RGB", (W, H), (6, 10, 18)), 0.45).convert("RGBA")
    sm = im.resize((int(W * s), int(H * s)), Image.BICUBIC); x0, y0 = cx - W * s / 2, cy - H * s / 2
    bg.alpha_composite(sm, (int(round(x0)), int(round(y0))))
    from PIL import ImageDraw
    d = ImageDraw.Draw(bg); d.rectangle([x0 - 3, y0 - 3, x0 + W * s + 3, y0 + H * s + 3], outline=K.WHITE, width=5)
    for k_, (a, c, e, f) in list(b.BOX.items()): b.BOX[k_] = (x0 + a * s, y0 + c * s, x0 + e * s, y0 + f * s)
    return bg
b.xform = xform

# ---- 3b. the hard cut at 21 becomes a dissolve with a little zoom
_trans = b.transition
def transition(kind, A, Bm, p):
    if kind == "dissolve":
        q = K.sstep(0, 1, p); Bz = Bm
        z = 1.04 - 0.04 * q; Bz = Bm.resize((int(W * z), int(H * z)), Image.BICUBIC).crop((int(W * (z - 1) / 2), int(H * (z - 1) / 2), int(W * (z - 1) / 2) + W, int(H * (z - 1) / 2) + H))
        return Image.blend(A.convert("RGBA"), Bz.convert("RGBA"), q)
    return _trans(kind, A, Bm, p)
b.transition = transition; SC.TRANSFN = transition
b.TRANS[21] = "dissolve"

# ---- 1. where motion blur goes: windows of fast movement
TR, TOTAL = b.TR, b.TOTAL
WIN = []
for n, i in enumerate(b.SHOWN[1:], 1):
    WIN.append((b.SB[i] - TR / 2 - 0.04, b.SB[i] + TR / 2 + 0.04, "wipe:" + b.TRANS.get(i, "whip"), b.SB[i]))
for f in b.FACE:
    a, e = f["win"]; WIN.append((a - 0.03, a + b.WIPE + 0.03, "face_in:" + f["wipe"], a)); WIN.append((e - b.WIPE - 0.03, e + 0.03, "face_out:" + f.get("wout", "flip"), e - b.WIPE / 2))
for s_ in b.STILLS:
    a, e = s_["win"]; WIN.append((a - 0.03, a + 0.3, "card_in", a)); WIN.append((e - 0.3, e + 0.03, "card_out", e - 0.25))
for p in b.CARDS:
    if p in b.SB:
        t0 = b.SB[p] + TR / 2; WIN.append((t0 - 0.03, t0 + 0.3, "chapter", t0)); WIN.append((t0 + b.CARD_SPAN - 0.2, t0 + b.CARD_SPAN + 0.05, "chapter_out", t0 + b.CARD_SPAN - 0.1))
s0 = b.SB[b.SHOWN[0]]; WIN.append((0, min(b.SE[b.SHOWN[0]], 9.0), "opening", 0.0))     # the 3D strike: stamps fly, the camera moves
WIN.sort()
def blurry(T): return any(a <= T <= e for a, e, _, _ in WIN)

NS, SHUT = 6, 0.85          # sub-frames, shutter as a share of the frame time
def render_frame(fi):
    T = fi / FPS; EV.clear()
    if blurry(T):
        acc = None
        for k in range(NS):
            t = T + ((k + 0.5) / NS - 0.5) * SHUT / FPS
            a = np.asarray(b.frame(min(max(0.0, t), TOTAL - 1e-3)), np.float32)
            acc = a if acc is None else acc + a
        out = (acc / NS + 0.5).clip(0, 255).astype(np.uint8).tobytes()
    else:
        out = b.frame(T).tobytes()
    ev = [(T - u, kind, t, name) for kind, t, name, u in EV]
    return out, ev

def render(out):
    N = int(round(TOTAL * FPS))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE); events = {}
    with Pool(4) as pool:
        for n, (by, ev) in enumerate(pool.imap(render_frame, range(N), chunksize=4)):
            p.stdin.write(by)
            for t, kind, txt, name in ev:
                if name not in events or t < events[name][0]: events[name] = (round(t, 3), txt)
            if n % 300 == 0: print(f"   frame {n}/{N}", flush=True)
    p.stdin.close(); p.wait()
    return events

if __name__ == "__main__":
    ranges = [(b.TLN.src(f["win"][0]) - 0.3, b.TLN.src(f["win"][1]) + 0.3) for f in b.FACE]
    b.CAM.extract(ranges); b.CAM.lut(); b.CAM.masks_for([r for r, f in zip(ranges, b.FACE) if f["mode"] not in ("full", "split")])
    if "--still" in sys.argv[0:0] or os.environ.get("V4_STILLS"):
        for t in map(float, os.environ["V4_STILLS"].split(",")):
            by, _ = render_frame(int(round(t * FPS))); Image.frombytes("RGB", (W, H), by).save(f"{V4}/still_{t:06.2f}.jpg", quality=90)
        sys.exit()
    stamps = render(V4 + "/picture.mp4")
    cues = dict(total=TOTAL, win=[(a, e, k, t) for a, e, k, t in WIN], stamps=stamps, reveal=b.T_REVEAL,
                chapters=[b.SB[p] + TR / 2 for p in b.CARDS if p in b.SB], stills=[s_["win"] for s_ in b.STILLS])
    json.dump(cues, open(V4 + "/events.json", "w"), indent=1); print("events", len(stamps), "stamps,", len(WIN), "windows")
