"""v43 LONG: "Why Does Haaland Barely Touch the Ball?" (YouTube, 16:9, 1920x1080, 30 fps). The picture.

Every time comes from .recordings/v43/long/timings.json (timings.py), so a new voice re-times the whole picture.
  python3 build.py --still 12.5 40         # full-size stills at those seconds -> scratchpad/v43/still_*.jpg
  python3 build.py --sheet [6]             # a contact sheet, one frame every 6 s -> .recordings/v43/long/contact.jpg
  python3 build.py --check [3]             # safe-zone + overlap check on every 3rd frame (prints every problem)
  python3 build.py --picture [--procs 4]   # the silent picture -> .recordings/v43/long/picture.mp4 (+ events.json for mix.py)
  python3 build.py --picture --cam harry.mp4   # Harry's facecam in the CAM lines (needs split_take.py's lines_src.json)
Frames never touch the disk: each worker pipes its frames into ffmpeg."""
import json, math, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit as K
from kit import *                                                           # noqa
import scenes as SC

ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
SCR = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v43"
TJ = json.load(open(REC + "/timings.json")); LINES = TJ["lines"]; LBY = {r["key"]: r for r in LINES}
TOTAL = TJ["total"]; NF = int(round(TOTAL * FPS))
BEAT = json.load(open(REC + "/beats.json")) if os.path.exists(REC + "/beats.json") else None

# ------------------------------------------------------------------ words
def nw(x): return re.sub(r"[^a-z0-9]", "", x.lower())
def word_at(key, word, nth=0):
    ws = LBY[key]["words"]; k = nw(word); hits = [t for w, t, _ in ws if nw(w).startswith(k)]
    if not hits: print(f"!! {key}: no word '{word}'", file=sys.stderr); return LBY[key]["start"] + 0.3
    return hits[min(nth, len(hits) - 1)]

# ------------------------------------------------------------------ the scene list
def snap(t, lo, hi):
    """Move a cut onto the music's nearest beat when one is close enough (cuts on the beat)."""
    if not BEAT: return t
    per = 60 / BEAT["bpm"]; n = round((t - BEAT["phase"]) / per); b = BEAT["phase"] + n * per
    return b if lo <= b <= hi else t
SCN = []
for r in LINES + [dict(key="END", start=TJ["end_screen"], end=TOTAL, words=[])]:
    s = SC.SCENES[r["key"]]
    if s == "same": continue
    fn, flags = s; t0 = 0.0 if not SCN else snap(r["start"] - 0.12, r["start"] - 0.30, r["start"] + 0.02)
    if r["key"] == "END": t0 = TJ["end_screen"]
    SCN.append(dict(key=r["key"], fn=fn, flags=flags, t0=t0))
for i, s in enumerate(SCN): s["t1"] = SCN[i + 1]["t0"] if i + 1 < len(SCN) else TOTAL
def scene_at(T):
    for i, s in enumerate(SCN):
        if s["t0"] <= T < s["t1"]: return i
    return len(SCN) - 1

class Ctx:
    def __init__(c, s, T):
        c.s = s; c.key = s["key"]; c.T = T; c.u = T - s["t0"]; c.dur = s["t1"] - s["t0"]
        r = LBY.get(c.key); c.line_end = (r["end"] - s["t0"]) if r else c.dur
    def w(c, word, nth=0): return word_at(c.key, word, nth) - c.s["t0"]
    def at(c, key, word, nth=0): return word_at(key, word, nth)

# ------------------------------------------------------------------ chapter bar (? · ? · ? · ANSWER)
CH_NAMES = ["THE MAGNET", "HIDE, THEN POUNCE", "EVERY TOUCH COSTS TIME", "ANSWER"]
CH_OF = {"magnet": 0, "hide": 1, "madrid": 1, "time": 2, "answer": 3, "proof": 3, "end": 3}
CH_T = [min(r["start"] for r in LINES if CH_OF.get(r["chapter"], -1) == n) - 0.6 for n in range(4)]
BAR_ON = CH_T[0]; GLOW_T = LBY["L33"]["start"]
_ICON = None
def top_bar(im, T):
    global _ICON
    d = ImageDraw.Draw(im); f0 = PX(28)
    if T >= TJ["end_screen"]: return
    d.rounded_rectangle([96, 50, 300, 100], radius=25, fill=INK); d.text((116, 56), "KNOWITBALL", font=f0, fill=WHITE); reg("bar:logo", (96, 50, 300, 100))
    if T < BAR_ON or T >= TJ["end_screen"]: return
    k = eout((T - BAR_ON) / 0.6); X0, X1, Y0, Y1 = 330, SAFE[2], 52, 98; n = 4; gw = (X1 - X0 - 3 * 10) / n
    cur = max([i for i in range(4) if T >= CH_T[i]], default=0)
    for i in range(n):
        x = X0 + i * (gw + 10); xe = x + gw
        if x > X0 + (X1 - X0) * k: break
        flip = T - CH_T[i]; named = flip >= 0.0
        on = i == cur; glow_ = i == 3 and GLOW_T - 0.1 <= T < CH_T[3]
        fill = (WHITE if on else (54, 60, 72)) if named else ((70, 74, 86) if not glow_ else (YEL if int(T * 6) % 2 == 0 else (200, 160, 30)))
        sy = 1.0 if not named or flip > 0.3 else abs(math.cos(flip / 0.3 * math.pi))
        yc = (Y0 + Y1) / 2; h2 = (Y1 - Y0) / 2 * sy
        d.rounded_rectangle([x, yc - h2, xe, yc + h2], radius=10, fill=fill, outline=INK, width=3)
        lab = CH_NAMES[i] if (named and (flip > 0.15 or flip < 0)) else ("?" if i < 3 else "ANSWER") if not named else ""
        if i == 3 and not named: lab = "ANSWER"
        if lab and sy > 0.3:
            fs = 24
            while tw(lab, PX(fs)) > gw - 20: fs -= 1
            col = INK if (named and on) or glow_ else WHITE
            d.text((x + gw / 2 - tw(lab, PX(fs)) / 2, yc - fs * 0.62), lab, font=PX(fs), fill=col)
        if named and on:
            pr = min(1, (T - CH_T[i]) / max(1, (CH_T[i + 1] if i < 3 else TJ["end_screen"]) - CH_T[i]))
            d.rectangle([x + 6, Y1 - 9, x + 6 + (gw - 12) * pr, Y1 - 4], fill=GREEN)
    reg("bar", (X0, Y0, X1, Y1))

# ------------------------------------------------------------------ captions (Tifo: white label boxes, the spoken word in green)
CAP_SIZE, CAP_W, CAP_BOTTOM = 46, 1460, 1000
_CB = {}
def cap_blocks(key):
    if key in _CB: return _CB[key]
    f = PX(CAP_SIZE); ws = LBY[key]["words"]; lines, cur = [], []
    for w, t, e in ws:
        if cur and tw(" ".join(x[0] for x in cur + [(w, t, e)]), f) > CAP_W: lines.append(cur); cur = []
        cur.append((w, t, e))
        if w[-1] in ".?!" and len(cur) > 0: lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!": blocks.append(b); b = []
    if b: blocks.append(b)
    merged = []                                     # glue tiny one-word sentences ("Them.") onto the block before when it fits
    for bl in blocks:
        if merged and len(merged[-1]) == 1 and len(bl) == 1 and tw(" ".join(x[0] for x in merged[-1][0] + bl[0]), f) <= CAP_W: merged[-1] = [merged[-1][0] + bl[0]]
        else: merged.append(bl)
    _CB[key] = merged; return merged
def caption(im, T):
    r = next((r for r in LINES if r["start"] - 0.05 <= T <= r["end"] + 0.35), None)
    if r is None: return
    blocks = cap_blocks(r["key"]); bl = None
    for b in blocks:
        if T >= b[0][0][1] - 0.05: bl = b
    if bl is None: return
    f = PX(CAP_SIZE); d = ImageDraw.Draw(im); lh = int(CAP_SIZE * 1.42)
    y = CAP_BOTTOM - len(bl) * lh
    for ln in bl:
        txt = " ".join(w for w, _, _ in ln); wd = tw(txt, f); x = (W - wd) / 2; pad = 18
        d.rectangle([x - pad + 8, y + 8, x + wd + pad + 8, y + lh - 2], fill=(0, 0, 0, 255)); d.rectangle([x - pad, y, x + wd + pad, y + lh - 10], fill=WHITE)
        cx = x
        for w, t, e in ln:
            col = (18, 150, 64) if t <= T < e + 0.12 else INK
            d.text((cx, y + 2), w, font=f, fill=col); cx += tw(w + " ", f)
        reg("cap%d" % y, (x - pad, y, x + wd + pad, y + lh - 10)); y += lh

# ------------------------------------------------------------------ the facecam (placeholder until Harry's footage exists)
CAM = None
if arg("--cam"):
    import facecam_v43 as FC                                     # noqa
    CAM = FC.Cam(arg("--cam"), REC + "/take/lines_src.json")
_WALL = None
def wall():
    global _WALL
    if _WALL is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1 - 0.25 * (((xx - 960) / 1300) ** 2 + ((yy - 420) / 900) ** 2)
        a = np.stack([np.full((H, W), c, np.float32) for c in (84, 88, 96)], 2) * v[..., None]
        L = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); d = ImageDraw.Draw(L)
        body, edge = (150, 156, 168), (70, 74, 84)
        d.polygon([(690, 520), (1230, 520), (1300, 1090), (620, 1090)], fill=body, outline=edge)
        d.rounded_rectangle([905, 440, 1015, 540], radius=30, fill=body)
        for a_, e_, h_ in (((700, 560), (640, 800), (650, 1000)), ((1220, 560), (1280, 800), (1270, 1000))):
            d.line([a_, e_, h_], fill=edge, width=96, joint="curve"); d.line([a_, e_, h_], fill=body, width=84, joint="curve")
        d.ellipse([848, 231, 1072, 483], fill=body, outline=edge, width=6)
        _WALL = L
    return _WALL.copy()
def facecam(T, s, first):
    r = LBY[s["key"]]; u = T - s["t0"]
    if CAM is not None: im = CAM.frame(r["key"], T - r["start"])
    else:
        im = wall(); d = ImageDraw.Draw(im, "RGBA"); f1, f2 = PX(30), PB(30)
        lines_, cur = [], ""
        for wd in ("HARRY ON CAMERA: \"" + r["text"] + "\"").split():
            if tw((cur + " " + wd).strip(), f2) > 1300: lines_.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines_.append(cur); hgt = 30 + len(lines_) * 40
        d.rounded_rectangle([300, 114, 1620, 114 + hgt], radius=14, fill=(0, 0, 0, 170))
        for n, ln in enumerate(lines_): d.text((330, 128 + n * 40), ln, font=f2, fill=YEL if n == 0 else WHITE)
        reg("label:camnote", (300, 114, 1620, 114 + hgt))
    im = SC.zoomed(im, 1.0 + 0.06 * sstep(0, s["t1"] - s["t0"], u), 960, 400)
    reg("head:harry", (848, 231, 1072, 483)) if CAM is None else None
    if first:
        k = eout((u - 0.3) / 0.35) if u > 0.3 else 0
        if k > 0:
            d = ImageDraw.Draw(im); x0 = 96 - (1 - k) * 700; y0 = 770
            d.rectangle([x0, y0, x0 + 470, y0 + 76], fill=WHITE); d.rectangle([x0, y0, x0 + 16, y0 + 76], fill=GREEN)
            d.text((x0 + 36, y0 + 8), "Harry · Knowitball", font=PX(42), fill=INK)
            if k > 0.99: reg("label:lowerthird", (x0, y0, x0 + 470, y0 + 76))
    if s["key"] == "L48":                                         # the subscribe card rides on the comments ask
        tifo(im, "SUBSCRIBE", 380, 560, size=46, bg=RED, fg=WHITE, k=pop(u - 0.4), name="subcard")
        tifo(im, "Who next? Comments", 380, 660, size=34, bg=WHITE, k=pop(u - 0.7), name="whonext")
    return im
FIRST_CAM = next(s["key"] for s in SCN if s["flags"] == "cam")

# ------------------------------------------------------------------ one frame
TILE_ON = (LBY["L08"]["start"], LBY["L23"]["start"] - 0.12)
def base_frame(i, T):
    s = SCN[i]
    if s["flags"] == "cam": return facecam(T, s, s["key"] == FIRST_CAM)
    return s["fn"](Ctx(s, T))
def wipe(A, B, p):
    if p >= 1: return B
    x = -300 + (W + 600) * eout(p); out = A.copy(); m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(-400, 0), (x, 0), (x - 260, H), (-400, H)], fill=255); out.paste(B, (0, 0), m)
    ImageDraw.Draw(out).polygon([(x, 0), (x + 60, 0), (x - 200, H), (x - 260, H)], fill=WHITE); return out
def frame(T):
    BOX.clear(); i = scene_at(T); s = SCN[i]; im = base_frame(i, T)
    u = T - s["t0"]
    if "wipe" in s["flags"] and u < 0.4 and i > 0:
        keep = dict(BOX); A = base_frame(i - 1, T); BOX.clear(); BOX.update(keep); im = wipe(A, im, u / 0.4)
    if "punch" in s["flags"] and u < 0.3:
        im = SC.zoomed(im, 1.0 + 0.07 * (1 - eout(u / 0.3)))
        if u < 0.1: im = Image.blend(im, Image.new("RGBA", (W, H), (255, 255, 255, 255)), 0.45 * (1 - u / 0.1))
    if s["key"] not in ("L08", "L23") and TILE_ON[0] + 0.7 <= T < TILE_ON[1] and s["flags"] != "cam": SC.draw_tile(im, SC.TILE)
    top_bar(im, T)
    if T < TJ["end_screen"]: caption(im, T)
    return im

# ------------------------------------------------------------------ outputs
def render_chunk(a):
    n0, n1, out = a
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for n in range(n0, n1): p.stdin.write(frame(n / FPS).convert("RGB").tobytes())
    p.stdin.close(); p.wait(); return out
def events():
    ev = dict(total=TOTAL, transitions=[], hits=[])
    for s in SCN[1:]:
        kind = "wipe" if "wipe" in s["flags"] else "punch" if "punch" in s["flags"] else "cam" if s["flags"] == "cam" else "cut"
        ev["transitions"].append(dict(t=round(s["t0"], 3), kind=kind, key=s["key"]))
    H_ = ev["hits"]
    H_.append([LBY["L11"]["end"] + 0.05, "hum"])
    for k, w_ in (("L20", "stops"), ("L22", "stood"), ("L08", "passenger"), ("L13", "who"), ("L14", "Fifty"), ("L15", "eighty"), ("L31", "barely"),
                  ("L07", "goal"), ("L04", "lowest"), ("L33", "why"), ("L41", "Five")):
        H_.append([word_at(k, w_), "stamp"])
    H_.append([word_at("L23", "didn"), "unlock"])
    for k, w_ in (("L34", "Drogba"), ("L35", "Messi"), ("L36", "Van"), ("L37", "Thomas")): H_.append([word_at(k, w_), "reveal"])
    T0 = word_at("L44", "Here's")
    for i in range(24): H_.append([T0 + i * 0.13 + 0.2, "count"])
    H_.append([word_at("L30", "header") + 0.25, "goal"]); H_.append([word_at("L47", "One") + 0.9, "slam"])
    H_.append([word_at("L50", "hiding") + 0.05, "slam"])
    for k in ("L01", "L24"): H_.append([word_at(k, "touches") if k == "L01" else word_at(k, "Ten"), "count"])
    json.dump(ev, open(REC + "/events.json", "w"), indent=0); return ev

if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True)
    if "--still" in ARGS:
        for t in [float(x) for x in ARGS[ARGS.index("--still") + 1:] if re.match(r"^[\d.]+$", x)]:
            p = f"{SCR}/still_{t:06.2f}.jpg"; frame(t).convert("RGB").save(p, quality=90); print(p, SCN[scene_at(t)]["key"])
    if "--sheet" in ARGS:
        step = float(arg("--sheet", "6")) if re.match(r"^[\d.]+$", arg("--sheet", "6") or "") else 6.0
        ts = [float(x) for x in np.arange(0.5, TOTAL, step)]; cols = 6; tw_, th_ = 384, 216; rows = math.ceil(len(ts) / cols)
        with Pool(4) as pool: ims = pool.map(frame, ts)
        S = Image.new("RGB", (cols * tw_, rows * (th_ + 26)), (20, 20, 24)); d = ImageDraw.Draw(S)
        for n, (t, im) in enumerate(zip(ts, ims)):
            x, y = (n % cols) * tw_, (n // cols) * (th_ + 26); S.paste(im.convert("RGB").resize((tw_, th_), Image.BILINEAR), (x, y + 26))
            d.text((x + 6, y + 2), f"{int(t // 60)}:{t % 60:04.1f}  {SCN[scene_at(t)]['key']}", font=PB(18), fill=WHITE)
        S.save(REC + "/contact.jpg", quality=85); print(REC + "/contact.jpg", len(ts), "frames")
    if "--check" in ARGS:
        step = int(arg("--check", "3")) if re.match(r"^\d+$", arg("--check", "3") or "") else 3; bad = {}
        def chk(n):
            frame(n / FPS); return n, K.overlaps()
        with Pool(4) as pool:
            for n, o in pool.imap(chk, range(0, NF, step), chunksize=8):
                for pr in o: bad.setdefault((SCN[scene_at(n / FPS)]["key"],) + pr, []).append(n / FPS)
        for k, v in sorted(bad.items(), key=lambda kv: kv[1][0]): print(f"{k[0]} {k[1]} x {k[2]}: {len(v)} frames, {v[0]:.1f}-{v[-1]:.1f} s")
        print(f"checked {len(range(0, NF, step))} frames; {len(bad)} problems")
    if "--picture" in ARGS:
        events(); procs = int(arg("--procs", "4")); n0 = int(float(arg("--from", "0")) * FPS)
        cuts = np.linspace(n0, NF, procs * 3 + 1).astype(int)
        parts = [(int(a), int(b), f"{REC}/part{k:02d}.mp4") for k, (a, b) in enumerate(zip(cuts, cuts[1:]))]
        with Pool(procs) as pool: outs = pool.map(render_chunk, parts)
        lst = REC + "/parts.txt"; open(lst, "w").write("".join(f"file '{o}'\n" for o in outs))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", REC + "/picture.mp4"], check=True)
        for o in outs: os.remove(o)
        os.remove(lst); print(REC + "/picture.mp4", f"{NF} frames, {TOTAL:.1f} s")
