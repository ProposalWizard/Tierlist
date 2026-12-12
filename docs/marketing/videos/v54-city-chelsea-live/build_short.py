#!/usr/bin/env python3
"""v54 facecam highlights short: Man City 3-3 Chelsea (12 Dec 2026). 1080x1920, 30 fps.

NO REAL FOOTAGE (Harry, 12 Dec 2026: "the facecam build CANT USE REAL FOOTAGE, WE CAN NEVER USE REAL
FOOTAGE - USE THE 3D MODEL AND MAKE IT FILL VERTICALLY - Also the intro should be the palmer standing on
the keeper footage + some match stats"). The match panel is ONLY our own 3D (play3d.py moments), rendered
at the panel's own portrait size (1080x1248), plus our own stat cards. No broadcast clip, still or audio.

HOW TO RUN
  python3 docs/marketing/videos/v54-city-chelsea-live/build_short.py
  Reads Harry's recording .recordings/v54-face-short/video.mp4, the takes picked in short-face-cuts.json
  (beat, start, end: the last full take of each sentence) and whisper word times in words.json.
  Output: .recordings/v54-live/short/v54_facecam_short.mp4 (+ _sheet.jpg, a 12-frame contact sheet).
  All media stays in .recordings/ (git-ignored).

Layout: face 0-672 | green divider | 3D panel 672-1920 (score bug 700-762, stat cards ~800-1160,
captions 1510-1640, nothing important below 1640: platform buttons).
"""
import argparse, json, math, os, re, subprocess, sys
import multiprocessing as mp
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../../.."))
sys.path.insert(0, HERE)
import play3d as P3

REC = os.path.join(ROOT, ".recordings")
OUT = os.path.join(REC, "v54-live", "short")
FACE_SRC = os.path.join(REC, "v54-face-short", "video.mp4")
WORDS = os.path.join(REC, "v54-face-short", "words.json")
CUTS = os.path.join(HERE, "short-face-cuts.json")
FONT = os.path.join(REC, "fonts", "Poppins-ExtraBold.ttf")
FONT_B = os.path.join(REC, "fonts", "Poppins-Bold.ttf")
FPS = 30
W, H, FACE_H = 1080, 1920, 672
PH = H - FACE_H                # 3D panel height (1248): the 3D is rendered at exactly this size
CAP_Y0, CAP_Y1 = 1510 - FACE_H, 1640 - FACE_H   # caption band, panel coords
GAP = 0.15                     # silence between takes
FACE_CROP = (1000, 622, 160, 26)   # w, h, x, y in the 1280x720 source (face well framed, read off frames)
CY = 0.40                      # 3D look-point height in the panel: keeps the action above the captions
GREEN = (0, 230, 118)
MCI, CHE = (108, 171, 221), (40, 90, 220)

FIX = {"chabi": "Xabi", "coldwell": "Colwill", "coldwell's": "Colwill's", "indiye": "Ndiaye",
       "rodgers": "Rogers", "bar": "VAR"}
FIX_BEAT = {"claim": {"week": "weak", "sport": "spot"}}


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("FAILED: " + " ".join(cmd) + "\n" + r.stderr[-3000:])
    return r.stdout


def dur(path):
    return float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).strip())


def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


# ---------- the face: Harry's picked takes, joined ----------
def build_face(cuts, out):
    fc, n = [], len(cuts)
    cw, chh, cx, cy = FACE_CROP
    for i, c in enumerate(cuts):
        a, b = c["start"], c["end"] + GAP
        fc.append(f"[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS,fps={FPS},crop={cw}:{chh}:{cx}:{cy},"
                  f"scale={W}:{FACE_H},setsar=1[v{i}]")
        fc.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,aresample=48000,"
                  f"afade=t=in:d=0.03,afade=t=out:st={b - a - GAP - 0.02:.3f}:d={GAP:.3f}[a{i}]")
    fc.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a0]")
    fc.append("[a0]highpass=f=80,acompressor=threshold=-22dB:ratio=2:attack=12:release=220:makeup=1,"
              "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    sh(["ffmpeg", "-v", "error", "-y", "-i", FACE_SRC, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out])


# ---------- captions from whisper words ----------
def caption_words(cuts, words, starts):
    """-> [(beat index, out time, DISPLAY WORD)], mis-hearings fixed, '3' '-3' joined to '3-3', '68' '%' to '68%'."""
    out = []
    for bi, c in enumerate(cuts):
        ws = [w for w in words if c["start"] - 0.05 <= w["s"] < c["end"]]
        toks = []
        for w in ws:
            s = w["w"].strip()
            if toks and (re.fullmatch(r"-\d+[.,]?", s) or s in ("%", "%,")) and re.match(r"\d", toks[-1][1]):
                toks[-1] = (toks[-1][0], toks[-1][1] + s); continue
            core = re.sub(r"[^\w']", "", s).lower()
            rep = FIX_BEAT.get(c["beat"], {}).get(core) or FIX.get(core)
            if rep:
                s = s.lower().replace(core, rep) if core in s.lower() else rep
            toks.append((w["s"], s))
        for t, s in toks:
            out.append((bi, starts[bi] + max(0.0, t - c["start"]), s.upper()))
    return out


def caption_chunks(cw):
    chunks, buf = [], []
    for bi, t, s in cw:
        if buf and (buf[0][0] != bi or len(buf) == 3 or buf[-1][2].endswith((",", "."))):
            chunks.append(buf); buf = []
        buf.append((bi, t, s))
    if buf: chunks.append(buf)
    return chunks


# ---------- 3D: our own moments, framed for the portrait panel ----------
class Mo(P3.Moment):
    """play3d's Moment with two extras for the short (play3d itself is unchanged):
    a camera can be a dict {eye, look, fov, cy}, and every camera's look-point sits at CY of the panel height."""
    def cam(s, name, t, W_, H_):
        if isinstance(name, tuple):
            _, a, b, u = name; ca, cb = s.cam(a, t, W_, H_), s.cam(b, t, W_, H_)
            u = max(0.0, min(1.0, u))
            e = ca.eye + (cb.eye - ca.eye) * u; e[1] += math.sin(math.pi * u) * 0.08 * float(((cb.eye - ca.eye) ** 2).sum() ** 0.5)
            c = P3.C(e, ca.look + (cb.look - ca.look) * u, fov=ca.fov + (cb.fov - ca.fov) * u, W=W_, H=H_)
            c.cy = ca.cy + (cb.cy - ca.cy) * u; return c
        if isinstance(name, dict):
            c = P3.C(name["eye"], name["look"], fov=name.get("fov", 40), W=W_, H=H_); c.cy = name.get("cy", CY) * H_; return c
        c = super().cam(name, t, W_, H_); c.cy = CY * H_; return c


def load_spec(mid):
    return json.load(open(os.path.join(HERE, "moments", f"{mid}.json")))


def goal_t(spec):
    return spec["ball"][-1]["t1"]


def clip_plan(mid, L, goal_u, labels=True):
    """Frames for L seconds of moment mid, the goal landing goal_u seconds in. Before the moment starts: a held
    first frame (live camera). After the plan ends: the last frame held."""
    spec = load_spec(mid); pl = P3.shots(spec, W, PH)
    gt = goal_t(spec); gi = next(i for i, p in enumerate(pl) if P3.is_live(p) and p[0] >= gt - 1e-6)
    n = int(round(L * FPS)); a = gi - int(round(goal_u * FPS)); live_cam = spec.get("live_cam", "tv")
    out = []
    for k in range(a, a + n):
        if k < 0:
            p = (0.0, live_cam, True, None, None)
        else:
            p = pl[min(k, len(pl) - 1)]
            if P3.is_live(p) and labels: p = (p[0], p[1], True, None, None)
        out.append(("3d", mid, p))
    return out, a


def still_plan(mid, t, L, cam_a, cam_b, ana=None):
    n = int(round(L * FPS)); out = []
    for k in range(n):
        u = k / max(1, n - 1); u = u * u * (3 - 2 * u)
        p = (t, ("blend", cam_a, cam_b, u), False, None, None) + ((dict(ana, age=k / FPS + 3),) if ana else ())
        out.append(("3d", mid, p))
    return out


# The intro: Palmer parked on Donnarumma (m1, the ball in the air), slow motion, a slow dolly in.
INTRO_A = {"eye": [40.5, 5.5, -2.5], "look": [50.9, 0.9, -0.5], "fov": 42, "cy": 0.56}
INTRO_B = {"eye": [42.8, 4.0, -1.9], "look": [51.0, 0.9, -0.6], "fov": 40, "cy": 0.56}
INTRO_ANA = {"draw": [{"ring": "Palmer", "at": 0}, {"ring": "Donnarumma", "color": "red", "at": 0}]}
# our own name tags for the intro (play3d's tags overlap when two men stand this close): name, text, colour, side
INTRO_TAGS = [("Palmer", "PALMER", (255, 214, 60), -1), ("Donnarumma", "DONNARUMMA", (233, 40, 60), 1)]


def intro_plan(L):
    n = int(round(L * FPS)); out = []
    for k in range(n):
        u = k / max(1, n - 1); e = u * u * (3 - 2 * u)
        t = 0.75 + 0.6 * u    # the free kick floats in, very slowly (the keeper dives at 1.75: stay before it)
        out.append(("3d", "m1", (t, ("blend", INTRO_A, INTRO_B, e), False, None, None, dict(INTRO_ANA, age=3 + k / FPS)), INTRO_TAGS))
    return out


# ---------- overlays (panel coords) ----------
def rounded_text(d, xy, s, f, fill, box, pad=(28, 14), r=18):
    x, y = xy; tw = d.textlength(s, font=f)
    d.rounded_rectangle([x - tw / 2 - pad[0], y - pad[1], x + tw / 2 + pad[0], y + f.size + pad[1]], r, fill=box)
    d.text((x, y + f.size / 2 + 4), s, font=f, fill=fill, anchor="mm")


def stat_card(d, card, k):
    """card = (big, small, big2 or None). k = 0..1 pop-in."""
    big, small, big2 = card
    s = 0.85 + 0.15 * k; al = int(235 * k)
    fb, fs = font(int(112 * s)), font(int(42 * s), True)
    rows = [(big, fb, (255, 255, 255))] + ([(big2, font(int(112 * s)), GREEN)] if big2 else []) + [(small, fs, (255, 255, 255))]
    def tw(r): return d.textlength(r[0], font=r[1])
    while max(tw(r) for r in rows[:-1]) > W - 140:
        rows = [(t, font(int(f.size * 0.9)) if f is not fs else f, c) for t, f, c in rows]
    hgt = sum(int(f.size * 1.08) for _, f, _ in rows) + 40
    y0 = 110; bw = max(tw(r) for r in rows) + 100
    d.rounded_rectangle([W / 2 - bw / 2, y0, W / 2 + bw / 2, y0 + hgt], 28, fill=(10, 12, 16, al))
    y = y0 + 22
    for t, f, c in rows:
        d.text((W / 2, y + f.size * 0.54), t, font=f, fill=c + (int(255 * k),), anchor="mm"); y += int(f.size * 1.08)


def end_card(d):
    d.rectangle([0, 0, W, PH], fill=(10, 12, 16, 255))
    for i, (s, f, c) in enumerate([("FULL BREAKDOWN", font(118), (255, 255, 255)), ("ON THE CHANNEL", font(118), GREEN)]):
        d.text((W / 2, 300 + i * 150), s, font=f, fill=c, anchor="mm")
    rounded_text(d, (W / 2, 560), "MCI 3-3 CHE  ·  12 DEC 2026", font(44, True), (255, 255, 255), (40, 44, 54, 255))


def overlay(st):
    im = Image.new("RGBA", (W, PH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if st.get("end"): end_card(d)
    d.rectangle([0, 0, W, 5], fill=GREEN + (255,))
    if st.get("bug"):
        h, a, minute = st["bug"]; f = font(40); x, y = 24, 700 - FACE_H
        parts = [("MCI", MCI), (f" {h}-{a} ", (255, 255, 255)), ("CHE", CHE)]
        ws = [d.textlength(p, font=f) for p, _ in parts]
        d.rounded_rectangle([x, y, x + sum(ws) + 36, y + 62], 12, fill=(12, 14, 20, 235)); cx = x + 18
        for (p, c), wd in zip(parts, ws): d.text((cx, y + 6), p, font=f, fill=c); cx += wd
        if minute:
            mx = x + sum(ws) + 48; mw = d.textlength(minute, font=f)
            d.rounded_rectangle([mx, y, mx + mw + 28, y + 62], 12, fill=GREEN + (240,)); d.text((mx + 14, y + 6), minute, font=f, fill=(10, 10, 10))
    if not st.get("end"):
        cf = font(24, True); txt = "3D ILLUSTRATION"
        d.rounded_rectangle([W - 40 - d.textlength(txt, font=cf), 28, W - 16, 70], 10, fill=(10, 12, 16, 170))
        d.text((W - 28 - d.textlength(txt, font=cf), 34), txt, font=cf, fill=(255, 255, 255, 230))
    if st.get("card"):
        stat_card(d, st["card"], st.get("k", 1.0))
    if st.get("var"):
        s, col = ("VAR CHECK", (150, 60, 220)) if st["var"] == 1 else ("GOAL STANDS", (0, 170, 90))
        f = font(96); tw = d.textlength(s, font=f)
        d.rounded_rectangle([(W - tw) / 2 - 40, 150, (W + tw) / 2 + 40, 300], 22, fill=col + (240,))
        d.text((W / 2, 225), s, font=f, fill=(255, 255, 255), anchor="mm")
    if st.get("cap"):
        words, cur = st["cap"]; f = font(70); sp = d.textlength(" ", font=f)
        ws = [d.textlength(w, font=f) for w in words]; total = sum(ws) + sp * (len(words) - 1)
        if total > W - 120:
            f = font(int(70 * (W - 120) / total)); sp = d.textlength(" ", font=f)
            ws = [d.textlength(w, font=f) for w in words]; total = sum(ws) + sp * (len(words) - 1)
        x = (W - total) / 2; yc = (CAP_Y0 + CAP_Y1) / 2
        d.rounded_rectangle([x - 28, yc - 58, x + total + 28, yc + 58], 18, fill=(10, 10, 12, 225))
        for i, (w, wd) in enumerate(zip(words, ws)):
            d.text((x, yc), w, font=f, fill=GREEN if i == cur else (255, 255, 255), anchor="lm"); x += wd + sp
    return im


def draw_tags(im, mo, p, tags):
    cam = mo.cam(p[1], p[0], W, PH); d = ImageDraw.Draw(im); f = font(44)
    for name, text, col, side in tags:
        x, z, _, _ = P3.interp_path(mo.actors[name]["path"], p[0]); hx, hy, hz = cam.p([x, 2.05, z])
        if hz < 0.3: continue
        tw = d.textlength(text, font=f); bx = hx + side * (tw / 2 + 70); bx = max(tw / 2 + 30, min(W - tw / 2 - 30, bx)); by = hy - 10
        d.line([(hx + side * 20, hy), (bx - side * (tw / 2 + 10), by + 27)], fill=col, width=5)
        d.rounded_rectangle([bx - tw / 2 - 18, by - 8, bx + tw / 2 + 18, by + 62], 12, fill=col)
        d.text((bx, by + 27), text, font=f, fill=(16, 16, 24) if sum(col) > 450 else (255, 255, 255), anchor="mm")


# ---------- render ----------
def render_part(args):
    frames, states, a, b, part = args
    m = P3.load_match(); mos = {}
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{PH}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                           "-pix_fmt", "yuv420p", part], stdin=subprocess.PIPE)
    cache = {}
    for i in range(a, b):
        fr = frames[i]; st = states[i]
        if fr is None: base = Image.new("RGB", (W, PH), (10, 12, 16))
        else:
            mid, p = fr[1], fr[2]
            mo = mos.get(mid) or mos.setdefault(mid, Mo(load_spec(mid), m))
            base = P3.plan_frame(mo, p, W, PH)
            if len(fr) > 3: draw_tags(base, mo, p, fr[3])
        key = json.dumps(st, sort_keys=True)
        if key not in cache:
            if len(cache) > 400: cache.clear()
            cache[key] = overlay(st)
        base = base.convert("RGBA"); base.alpha_composite(cache[key])
        ff.stdin.write(base.convert("RGB").tobytes())
    ff.stdin.close(); ff.wait()
    return part


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(OUT, "v54_facecam_short.mp4"))
    ap.add_argument("--jobs", type=int, default=4)
    ap.add_argument("--only", help="render only frames from a:b seconds (quick look), e.g. 0:14")
    args = ap.parse_args()
    work = os.path.join(OUT, "work"); os.makedirs(work, exist_ok=True)
    cuts = json.load(open(CUTS)); words = json.load(open(WORDS))
    B = {c["beat"]: i for i, c in enumerate(cuts)}
    Ls = [c["end"] - c["start"] + GAP for c in cuts]
    starts = [sum(Ls[:i]) for i in range(len(cuts))]
    TAIL = 0.6
    total = sum(Ls) + TAIL; N = int(round(total * FPS))
    cw = caption_words(cuts, words, starts)

    def wt(beat, word, nth=0):   # out time of a spoken word in a beat (first match)
        hits = [t for bi, t, s in cw if bi == B[beat] and s.strip(".,%").startswith(word.upper())]
        return hits[nth] if len(hits) > nth else None

    def fi(t): return int(round(t * FPS))
    frames = [None] * N
    states = [dict() for _ in range(N)]

    def put(t0, plan):
        for k, p in enumerate(plan):
            if 0 <= fi(t0) + k < N: frames[fi(t0) + k] = p

    def span(beat, extra=0.0):
        b = B[beat]; return starts[b], Ls[b] + extra

    # intro + claim: Palmer on the keeper, slow motion, with the match stats
    t0 = starts[B["intro"]]; L = Ls[B["intro"]] + Ls[B["claim"]]
    put(t0, intro_plan(L))
    goals = []   # (out time, (h, a))
    # colwill: m1 through to the goal
    t0, L = span("colwill"); pl, a = clip_plan("m1", L, 5.6); put(t0, pl); goals.append((t0 + 5.6, (0, 1)))
    # haaland: m3 (has a pause-and-look hold); the goal as he says "scores"
    t0, L = span("haaland"); gu = (wt("haaland", "SCORES") or t0 + 10) - t0
    pl, a = clip_plan("m3", L, gu); put(t0, pl); goals.append((t0 + gu, (1, 1)))
    # ndiaye: m4
    t0, L = span("ndiaye"); gu = (wt("ndiaye", "NDIAYE") or t0 + 2.5) - t0 + 0.2
    pl, a = clip_plan("m4", L, gu); put(t0, pl); goals.append((t0 + gu, (2, 1)))
    # drought: a wide still, slow crane
    t0, L = span("drought"); spec4 = load_spec("m4")
    put(t0, still_plan("m4", spec4["dur"], L, "top", "tv"))
    # rogers then palmer (VAR)
    t0, L = span("rogers_palmer"); tp = (wt("rogers_palmer", "PALMER") or t0 + 4.5) - t0 - 0.4
    pl, a = clip_plan("m5", tp, min(2.4, tp - 1.0)); put(t0, pl); goals.append((t0 + min(2.4, tp - 1.0), (2, 2)))
    L6 = L - tp; g6 = 1.4
    pl, a = clip_plan("m6", L6, g6)
    gfi = int(round((g6 + 0.4) * FPS))   # VAR: freeze the picture just after the ball goes in
    pl = pl[:gfi] + [pl[gfi]] * (len(pl) - gfi)
    put(t0 + tp, pl)
    v1 = t0 + tp + g6 + 0.4; v2 = min(v1 + 1.6, t0 + L - 0.9)
    var_ev = [(v1, v2, 1), (v2, t0 + L, 2)]; goals.append((v2, (2, 3)))
    # own goal: m7
    t0, L = span("own_goal"); gu = (wt("own_goal", "NET") or t0 + 5) - t0
    pl, a = clip_plan("m7", L, gu); put(t0, pl); goals.append((t0 + gu, (3, 3)))
    # weak spot: wide still of the last goal
    t0, L = span("weak_spot"); spec7 = load_spec("m7")
    put(t0, still_plan("m7", spec7["dur"], L, "tv", "top"))
    # cta: end card (no 3D)
    t_cta = starts[B["cta"]]

    # minute per beat for the bug
    minute = {"colwill": "20'", "haaland": "52'", "ndiaye": "62'", "drought": None, "rogers_palmer": "74'", "own_goal": "84'", "weak_spot": "FT"}
    t78 = starts[B["rogers_palmer"]] + tp
    # stat cards (big, small, big2), from out time a to b
    ib = starts[B["intro"]]; cb = starts[B["claim"]]
    t33 = wt("intro", "3-3") or ib + 4.7
    t_today = wt("claim", "TODAY") or cb + 5.5
    t_3c = cb + (t_today - cb) / 2
    cards = [(ib, t33 - 0.1, ("68%", "CITY POSSESSION", None)),
             (t33 - 0.1, cb, ("16 v 7", "SHOTS: CITY v CHELSEA", None)),
             (cb, t_3c, ("3 ON TARGET", "CHELSEA, ALL NIGHT", "3 GOALS")),
             (t_3c, t_today, ("0 SAVES", "DONNARUMMA", None))]
    t54 = wt("drought", "54") or starts[B["drought"]] + 1.4
    cards.append((t54 - 0.1, starts[B["drought"]] + Ls[B["drought"]], ("54 MINUTES.", "CHELSEA, FROM 20' TO 74'", "NO SHOT ON TARGET.")))
    t3s = wt("weak_spot", "CHELSEA") or starts[B["weak_spot"]] + 2.4
    cards.append((t3s - 0.1, t_cta, ("3 SHOTS.", "CHELSEA, ON TARGET, ALL NIGHT", "3 GOALS.")))

    chunks = caption_chunks(cw)
    for i in range(N):
        t = i / FPS; st = states[i]
        b = max(k for k in range(len(cuts)) if starts[k] <= t + 1e-6)
        beat = cuts[b]["beat"]
        if t >= t_cta: st["end"] = True
        if beat in minute:
            sc = (0, 0)
            for gt_, s_ in goals:
                if gt_ <= t + 1e-6: sc = s_
            mn = minute[beat]
            if beat == "rogers_palmer" and t >= t78: mn = "78'"
            st["bug"] = (sc[0], sc[1], mn)
        for a_, z_, k_ in var_ev:
            if a_ <= t < z_: st["var"] = k_
        for a_, z_, c_ in cards:
            if a_ <= t < z_:
                st["card"] = c_; st["k"] = round(min(1.0, (t - a_) / 0.2), 2)
        cur = None
        for ch in chunks:
            if ch[0][1] <= t + 1e-6: cur = ch
        if cur and t < cur[-1][1] + 0.9:
            k = max(j for j, w in enumerate(cur) if w[1] <= t + 1e-6)
            st["cap"] = ([w[2] for w in cur], k)

    a_f, b_f = 0, N
    if args.only:
        x, y = (float(v) for v in args.only.split(":")); a_f, b_f = fi(x), min(N, fi(y))
    # face first (cheap), then the panel in parallel
    face = os.path.join(work, "face.mp4")
    if not os.path.exists(face) or os.path.getmtime(face) < os.path.getmtime(CUTS): build_face(cuts, face)
    n = b_f - a_f; jobs = args.jobs; np_ = jobs * 6; chunk = (n + np_ - 1) // np_   # many small parts: close-up frames are slow
    parts_args = [(frames, states, a_f + j * chunk, min(b_f, a_f + (j + 1) * chunk), os.path.join(work, f"panel.p{j:02d}.mp4"))
                  for j in range(np_) if j * chunk < n]
    with mp.Pool(jobs) as pool: parts = pool.map(render_part, parts_args, chunksize=1)
    lst = os.path.join(work, "panel.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    panel = os.path.join(work, "panel.mp4")
    sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", panel])
    for p in parts: os.remove(p)
    ss, tt = a_f / FPS, n / FPS
    fc = (f"[0:v]trim={ss:.3f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={TAIL + 1:.2f},setsar=1[f];"
          f"[1:v]setsar=1[p];[f][p]vstack,format=yuv420p[v];[0:a]atrim={ss:.3f},asetpts=PTS-STARTPTS,apad[a]")
    sh(["ffmpeg", "-v", "error", "-y", "-i", face, "-i", panel, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
        "-t", f"{tt:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", args.out])
    os.remove(panel)

    # contact sheet: 12 evenly spaced frames
    sheet = args.out.replace(".mp4", "_sheet.jpg"); n12 = 12; fr = []
    for i in range(n12):
        t = tt * (i + 0.5) / n12; pth = os.path.join(work, f"sheet_{i}.jpg")
        sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", args.out, "-frames:v", "1", "-vf", "scale=360:640", pth]); fr.append((t + ss, pth))
    sim = Image.new("RGB", (360 * 6, 680 * 2), (0, 0, 0)); d = ImageDraw.Draw(sim)
    for i, (t, pth) in enumerate(fr):
        x, y = (i % 6) * 360, (i // 6) * 680
        sim.paste(Image.open(pth), (x, y + 40)); d.text((x + 8, y + 4), f"{t:.1f}s", font=font(28), fill=(255, 255, 0)); os.remove(pth)
    sim.save(sheet, quality=88)
    print(json.dumps({"out": args.out, "seconds": round(dur(args.out), 2), "sheet": sheet,
                      "beats": {c["beat"]: round(s, 2) for c, s in zip(cuts, starts)}, "goals": [(round(g, 2), s) for g, s in goals]}))


if __name__ == "__main__":
    main()
