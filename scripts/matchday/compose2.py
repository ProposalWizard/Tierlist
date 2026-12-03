#!/usr/bin/env python3
"""
MATCHDAY HIGHLIGHTS EDIT v2 — the v2 goal films + comedy inserts → one 9:16 short.
(v1 is compose.py, unchanged: tonight's fallback.)

  python3 scripts/matchday/compose2.py <goals.json> <times2.json> <edit dir> <out.mp4>

Edit dir: g<i>-main.mp4, g<i>-replay.mp4 (1080x1920 30 fps, from /star-goal-recreate2-dev),
gag-<boss|bench|slip>.mp4. Goals missing a film are skipped (a partial edit still renders).

Picture: title card → per goal: the main take (broadcast → Pro Clubs → goal-line → hero; cuts are in the
film) with a TV score bug whose score turns over on the goal (a short yellow flash on the number: the
one move that means something), the scorer's lower third from the hero shot on, then the slow replay
(REPLAY tag) → after each goal, one gag (boss, bench, slip) while there are gags → the v21b end card.
Words are still once they land (motion-graphics skill: still words, moving world) and sit in the safe
area x 64-940, y 270-1420 (FACT-KIB-019). "Recreated in our game" is always on screen. No badges.
Sound (RUL-KIB-010): each effect has its picture event: the pass, the strike, the net, the crowd from
the goal; the gags' fall/slip thuds (ElevenLabs, recorded-object prompts) and the boss's line (a generic
ElevenLabs preset voice via Higgsfield, pitched up; never a real person's voice). Nothing on cuts or cards.
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
ANTON = os.path.join(HERE, "assets", "Anton.ttf")
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ENDCARD = os.path.join(HERE, "assets", "endcard.png")
END_VO = os.path.join(ROOT, "docs/marketing/videos/v21b-united-wilcox/vo/end.mp3")
V2 = os.path.join(HERE, "assets", "v2")
SFX = os.path.join(ROOT, "public/sfx")
W, H, FPS, SR = 1080, 1920, 30, 48000
SAFE_X0, SAFE_X1, SAFE_Y0, SAFE_Y1 = 64, 940, 270, 1420
GAG_ORDER = ["boss", "bench", "slip"]
GAG_EVENTS = {"bench": {"creak": 0.85, "land": 1.22}, "slip": {"slip": 0.95}, "boss": {"line": 0.55}}

goals_path, times_path, clips, out = sys.argv[1:5]
M = json.load(open(goals_path))
T = json.load(open(times_path))
tmp = tempfile.mkdtemp(prefix="matchday2-")


def font(size):
    return ImageFont.truetype(ANTON, size)


def emoji(ch, px):
    try:
        f = ImageFont.truetype(EMOJI, 109)
        im = Image.new("RGBA", (136, 128), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((0, 0), ch, font=f, embedded_color=True)
        im = im.crop(im.getbbox())
        return im.resize((int(px * im.width / im.height), px), Image.LANCZOS)
    except Exception:
        return None


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def tw(d, s, f):
    b = d.textbbox((0, 0), s, font=f)
    return b[2] - b[0]


def fit(d, s, size, maxw, minsize=30):
    f = font(size)
    while tw(d, s, f) > maxw and f.size > minsize:
        f = font(f.size - 3)
    return f


def bait(d, im):
    f = font(62)
    s = "RATE OUR RECREATION /10"
    e = emoji("\U0001F447", 60)
    w = tw(d, s, f) + (72 if e else 0)
    x = max(SAFE_X0, (W - w) // 2)
    d.text((x, 282), s, font=f, fill="white", stroke_width=6, stroke_fill="black")
    if e:
        im.alpha_composite(e, (x + w - e.width, 292))


def tag(d, y=474):
    f = font(32)
    s = "RECREATED IN OUR GAME"
    w = tw(d, s, f) + 28
    d.rounded_rectangle((SAFE_X0, y, SAFE_X0 + w, y + 46), radius=6, fill=(250, 204, 21, 255))
    d.text((SAFE_X0 + 14, y + 4), s, font=f, fill=(12, 14, 18))


def prev_score(g):
    s = dict(g["score"]); s[g["side"]] -= 1
    return s


def bug(d, g, state, minute, replay=False):
    """A TV score bug: one dark bar, each side's kit colour as a tab, the score in a light box, the clock.
    state: 'before' | 'flash' | 'after'."""
    home, away = M["home"], M["away"]
    sc = prev_score(g) if state == "before" else g["score"]
    f, fs = font(44), font(46)
    x, y, h = SAFE_X0, 380, 72
    hw, aw = tw(d, home["abbr"], f), tw(d, away["abbr"], f)
    score = f"{sc['home']} - {sc['away']}"
    sw = tw(d, score, fs) + 36
    tab = 12
    total = tab + 18 + hw + 18 + sw + 18 + aw + 18 + tab
    d.rounded_rectangle((x, y, x + total, y + h), radius=10, fill=(14, 17, 24, 240))
    def tabfill(tx, kit):
        d.rectangle((tx, y + 8, tx + tab - 4, y + h - 8), fill=hexrgb(kit["shirt"]) + (255,))
        if kit.get("pattern"):
            d.rectangle((tx, y + h // 2 - 6, tx + tab - 4, y + h // 2 + 6), fill=hexrgb(kit["pattern"]["colour"]) + (255,))
    tabfill(x + 6, home["kit"])
    cx = x + tab + 18
    d.text((cx, y + 8), home["abbr"], font=f, fill="white"); cx += hw + 18
    box = (250, 204, 21, 255) if state == "flash" else (245, 245, 245, 255)
    d.rectangle((cx, y, cx + sw, y + h), fill=box)
    d.text((cx + 18, y + 6), score, font=fs, fill=(12, 14, 18)); cx += sw + 18
    d.text((cx, y + 8), away["abbr"], font=f, fill="white"); cx += aw + 18
    tabfill(cx, away["kit"])
    mx = x + total + 8
    mw = tw(d, minute, f) + 32
    d.rounded_rectangle((mx, y, mx + mw, y + h), radius=10, fill=(22, 163, 74, 255))
    d.text((mx + 16, y + 8), minute, font=f, fill="white")
    if replay:
        s = "REPLAY"; rw = tw(d, s, f) + 32
        rx = min(SAFE_X1 - rw, mx + mw + 8)
        d.rounded_rectangle((rx, y, rx + rw, y + h), radius=10, fill=(220, 38, 38, 255))
        d.text((rx + 16, y + 8), s, font=f, fill="white")


def lower_third(d, g):
    """The scorer, held still at the foot of the safe area."""
    name = g["scorerName"].upper()
    f = fit(d, name, 96, SAFE_X1 - SAFE_X0 - 40, 54)
    how = {"header": "HEADER", "left foot": "LEFT FOOT", "right foot": "RIGHT FOOT"}.get(g["bodyPart"], g["bodyPart"].upper())
    sit = g["situation"]
    bits = [g["minute"].replace("'", "’"), "PENALTY" if sit == "penalty" else "FREE KICK" if sit == "free kick" else "OWN GOAL" if sit == "own goal" else how]
    if g.get("assister") and sit not in ("penalty", "own goal"):
        bits.append("ASSIST " + g["assister"].split(" ")[-1].upper())
    sub = "  ·  ".join(bits)
    f2 = fit(d, sub, 40, SAFE_X1 - SAFE_X0 - 40, 26)
    kit = M["home"]["kit"] if g["side"] == "home" else M["away"]["kit"]
    y1 = SAFE_Y1 - 10
    y0 = y1 - (f.size + f2.size + 64)
    d.rounded_rectangle((SAFE_X0, y0, SAFE_X1, y1), radius=12, fill=(14, 17, 24, 225))
    d.rectangle((SAFE_X0, y0 + 10, SAFE_X0 + 10, y1 - 10), fill=hexrgb(kit["shirt"]) + (255,))
    d.text((SAFE_X0 + 30, y0 + 12), name, font=f, fill="white")
    d.text((SAFE_X0 + 30, y0 + f.size + 34), sub, font=f2, fill=(250, 204, 21))


def caption(d, im, s, y, size=74, color="white", em=None):
    f = fit(d, s, size, SAFE_X1 - SAFE_X0 - (90 if em else 0), 36)
    e = emoji(em, int(f.size * 0.95)) if em else None
    w = tw(d, s, f) + ((e.width + 16) if e else 0)
    x = max(SAFE_X0, (W - w) // 2)
    d.text((x, y), s, font=f, fill=color, stroke_width=6, stroke_fill="black")
    if e:
        im.alpha_composite(e, (x + w - e.width, y + int(f.size * 0.18)))


def overlay(name, fn):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fn(ImageDraw.Draw(im), im)
    p = os.path.join(tmp, name)
    im.save(p)
    return p


def run(cmd):
    r = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    if r.returncode:
        raise SystemExit(r.stderr.decode()[-2000:])


def burn(clip, layers, outp):
    """layers: [(png, t0, t1)] laid over the clip (t1 None = to the end)."""
    ins, fc, last = ["-i", clip], ["[0:v]scale=1080:1920:flags=lanczos,setsar=1[s0]"], "s0"
    for k, (png, a, b) in enumerate(layers):
        ins += ["-i", png]
        en = f"gte(t,{a:.3f})" + (f"*lt(t,{b:.3f})" if b is not None else "")
        fc.append(f"[{last}][{k + 1}:v]overlay=0:0:enable='{en}'[v{k}]")
        last = f"v{k}"
    fc.append(f"[{last}]format=yuv420p[vo]")
    run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(fc), "-map", "[vo]", "-r", str(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-an", outp])


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], check=True, stdout=subprocess.PIPE).stdout
    return np.frombuffer(raw, np.float32)


KICK, KICK_SOFT, NET, CROWD = (load(os.path.join(SFX, n)) for n in ("kick-hard.mp3", "kick-soft.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3"))
GSND = {k: load(os.path.join(V2, f)) for k, f in (("thud", "thud-grass.mp3"), ("slip", "slip-grass.mp3"), ("creak", "bench-creak.mp3"), ("boss", "boss-high.mp3")) if os.path.exists(os.path.join(V2, f))}
VO = load(END_VO) if os.path.exists(END_VO) else np.zeros(1, np.float32)
# the stadium bed: a distant crowd murmur from the stands (ElevenLabs sound-generation, no cheers or chants),
# its steady middle only, levelled to -36 dB RMS before the -16 LUFS lift (it lands near -26 dB), so every event sits well above it
_mur = os.path.join(V2, "murmur-raw.mp3")
MURMUR = load(_mur)[int(1.0 * SR):int(10.6 * SR)] if os.path.exists(_mur) else np.zeros(SR, np.float32)
if MURMUR.any():
    MURMUR = MURMUR * (10 ** (-36 / 20) / max(1e-6, float(np.sqrt(np.mean(MURMUR ** 2)))))


def bed(n, level=1.0):
    """n samples of the murmur, joined end to start with 0.4 s crossfades (no seam to hear)."""
    if not MURMUR.any():
        return np.zeros(n, np.float32)
    xf = int(0.4 * SR); out = MURMUR.copy()
    ramp = np.linspace(0, 1, xf, dtype=np.float32)
    while len(out) < n:
        out = np.concatenate([out[:-xf], out[-xf:] * (1 - ramp) + MURMUR[:xf] * ramp, MURMUR[xf:]])
    return (out[:n] * level).astype(np.float32)


def put(buf, x, at, gain, rate=1.0, fade_in=0.0):
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate)
        x = np.interp(idx, np.arange(len(x)), x).astype(np.float32)
    if fade_in > 0:
        n = min(len(x), int(fade_in * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n)
    i = int(at * SR)
    if i < 0:
        x = x[-i:]; i = 0
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n] * gain


def dur_of(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], check=True, stdout=subprocess.PIPE).stdout)


segs = []

# ── title card: the first goal's broadcast frame, darkened ──
first = next((os.path.join(clips, f"g{i}-main.mp4") for i in range(len(M["goals"])) if os.path.exists(os.path.join(clips, f"g{i}-main.mp4"))), None)
if first is None:
    raise SystemExit("no goal films in " + clips)
bgp = os.path.join(tmp, "title-bg.png")
run(["ffmpeg", "-y", "-v", "error", "-ss", "0.4", "-i", first, "-frames:v", "1", bgp])
bg = Image.open(bgp).convert("RGBA").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
bg = Image.alpha_composite(bg, Image.new("RGBA", (W, H), (0, 0, 0, 140)))
d = ImageDraw.Draw(bg)
bait(d, bg)
for k, s in enumerate([M["home"]["name"].upper(), "V", M["away"]["name"].upper()]):
    f = fit(d, s, 118 if s != "V" else 76, SAFE_X1 - SAFE_X0)
    y = 600 + k * 150 - (30 if k == 2 else 0)
    d.text(((W - tw(d, s, f)) // 2, y), s, font=f, fill="white", stroke_width=5, stroke_fill="black")
f = font(62); s = "RECREATED IN OUR GAME"; w = tw(d, s, f) + 50
d.rounded_rectangle(((W - w) // 2, 1010, (W + w) // 2, 1102), radius=10, fill=(250, 204, 21, 255))
d.text(((W - w) // 2 + 25, 1018), s, font=f, fill=(12, 14, 18))
hs = sum(1 for g in M["goals"] if g["side"] == "home"); as_ = sum(1 for g in M["goals"] if g["side"] == "away")
s = (f"FULL TIME  {M['home']['abbr']} {hs}-{as_} {M['away']['abbr']}" if "FULL_TIME" in M.get("status", "") else f"{M['home']['abbr']} {hs}-{as_} {M['away']['abbr']}")
f = font(56); d.text(((W - tw(d, s, f)) // 2, 1150), s, font=f, fill="white", stroke_width=4, stroke_fill="black")
tp = os.path.join(tmp, "title.png"); bg.convert("RGB").save(tp)
TITLE_D = 1.0
tv = os.path.join(tmp, "s000-title.mp4")
run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", tp, "-t", str(TITLE_D), "-r", str(FPS), "-vf", "scale=1080:1920,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", tv])
ta = bed(int(TITLE_D * SR)); ta[: int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR)); segs.append((tv, ta))

# ── goals, each followed by a gag while there are gags ──
gags = [g for g in GAG_ORDER if os.path.exists(os.path.join(clips, f"gag-{g}.mp4"))]
filmed = [i for i in range(len(M["goals"])) if os.path.exists(os.path.join(clips, f"g{i}-main.mp4"))]
for n_i, g_i in enumerate(filmed):
    g, t = M["goals"][g_i], T[g_i]
    minute = g["minute"].replace("'", "’").replace("’+", "+")
    tm, tr = t["main"], t["replay"]
    # main take
    clip = os.path.join(clips, f"g{g_i}-main.mp4")
    common = overlay(f"g{g_i}-c.png", lambda d, im: (bait(d, im), tag(d)))
    b0 = overlay(f"g{g_i}-b0.png", lambda d, im: bug(d, g, "before", minute))
    b1 = overlay(f"g{g_i}-b1.png", lambda d, im: bug(d, g, "flash", minute))
    b2 = overlay(f"g{g_i}-b2.png", lambda d, im: bug(d, g, "after", minute))
    lt = overlay(f"g{g_i}-lt.png", lambda d, im: lower_third(d, g))
    gt = tm["goal"] + 0.1
    sv = os.path.join(tmp, f"s{n_i + 1:02d}0-main.mp4")
    burn(clip, [(common, 0, None), (b0, 0, gt), (b1, gt, gt + 0.6), (b2, gt + 0.6, None), (lt, tm["hero"], None)], sv)
    a = bed(int(dur_of(sv) * SR) + SR)
    if tm.get("assist") is not None and tm["assist"] >= 0:
        put(a, KICK_SOFT, tm["assist"], 0.55)
    put(a, KICK, tm["contact"], 0.85)
    put(a, NET, tm["goal"] + 0.02, 0.75)
    # the roar rises AFTER the ball is over the line (RUL-KIB-010), not before
    put(a, CROWD, tm["goal"] + 0.12, 0.6, fade_in=0.35)
    segs.append((sv, a))
    # replay
    clip = os.path.join(clips, f"g{g_i}-replay.mp4")
    if os.path.exists(clip):
        rb = overlay(f"g{g_i}-rb.png", lambda d, im: (bait(d, im), tag(d), bug(d, g, "after", minute, replay=True)))
        sv = os.path.join(tmp, f"s{n_i + 1:02d}1-replay.mp4")
        burn(clip, [(rb, 0, None)], sv)
        a = bed(int(dur_of(sv) * SR) + SR)
        # the crowd carries on low from the goal before; the strike and net slowed down
        put(a, CROWD[int(2.0 * SR):], 0.0, 0.16)
        put(a, KICK, tr["contact"], 0.7, rate=0.6)
        put(a, NET, tr["goal"], 0.6, rate=0.6)
        segs.append((sv, a))
    # a gag after this goal
    if n_i < len(gags):
        gg = gags[n_i]
        clip = os.path.join(clips, f"gag-{gg}.mp4")
        ev = GAG_EVENTS[gg]
        if gg == "boss":
            l0 = overlay("gag-boss-0.png", lambda d, im: (bait(d, im), tag(d), caption(d, im, "THE GAFFER AFTERWARDS:", 1090, 58, (250, 204, 21)), caption(d, im, "POCH", 1165, 50)))  # below his face
            l1 = overlay("gag-boss-1.png", lambda d, im: caption(d, im, "“WE ARE NOT NICE.”", 1250, 84))
            layers = [(l0, 0, None), (l1, ev["line"], None)]
        elif gg == "bench":
            l0 = overlay("gag-bench-0.png", lambda d, im: (bait(d, im), tag(d), caption(d, im, "MEANWHILE, ON THE BENCH...", 560, 64, (250, 204, 21))))
            l1 = overlay("gag-bench-1.png", lambda d, im: caption(d, im, "DALOT.", 1240, 96, em="\U0001F926"))
            layers = [(l0, 0, None), (l1, ev["land"] + 0.15, None)]
        else:
            l0 = overlay("gag-slip-0.png", lambda d, im: (bait(d, im), tag(d), caption(d, im, "NOBODY TOUCHED HIM", 560, 70, (250, 204, 21), em="\U0001F480")))
            layers = [(l0, 0, None)]
        sv = os.path.join(tmp, f"s{n_i + 1:02d}2-gag.mp4")
        burn(clip, layers, sv)
        a = bed(int(dur_of(sv) * SR) + SR, 0.7)
        if gg == "boss" and "boss" in GSND:
            put(a, GSND["boss"], ev["line"], 1.4)
        if gg == "bench":
            if "creak" in GSND: put(a, GSND["creak"], ev["creak"], 0.5)
            if "thud" in GSND: put(a, GSND["thud"], ev["land"] - 0.05, 0.9)
        if gg == "slip" and "slip" in GSND:
            put(a, GSND["slip"], ev["slip"] - 0.05, 0.9)
        segs.append((sv, a))

# ── end card ──
END_D = 2.8
ev_ = os.path.join(tmp, "s999-end.mp4")
run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", ENDCARD, "-t", str(END_D), "-r", str(FPS), "-vf", "scale=1080:1920,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", ev_])
ea = np.zeros(int(END_D * SR), np.float32); put(ea, VO, 0.35, 1.0)
segs.append((ev_, ea))

# ── join: pictures by concat, the sound laid on the same clock (each piece's real frame count) ──
lst = os.path.join(tmp, "list.txt")
with open(lst, "w") as fh:
    for p, _ in segs:
        fh.write(f"file '{p}'\n")
video = os.path.join(tmp, "video.mp4")
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video])
parts = []
for p, a in segs:
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", p], check=True, stdout=subprocess.PIPE).stdout.decode().strip())
    want = int(round(n / FPS * SR))
    a = a[:want] if len(a) >= want else np.concatenate([a, np.zeros(want - len(a), np.float32)])
    # 15 ms fades at every join: no clicks where a sound is cut by the picture cut
    k = min(len(a) // 2, int(0.015 * SR))
    if k > 0:
        a = a.copy(); a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    parts.append(a)
mix = np.concatenate(parts)
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
wav = os.path.join(tmp, "mix.wav")
with wave.open(wav, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
# loudness: about -16 LUFS, true peak under -1 dB (two-pass loudnorm)
# a soft limiter on the kick and net peaks first, so the lift to -16 is not held back by the true-peak limit
wavL = os.path.join(tmp, "mix-lim.wav")
run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", "alimiter=limit=0.35:attack=2:release=60:level=false", wavL])
wav = wavL
_m = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
_j = json.loads(_m[_m.rindex("{"):_m.rindex("}") + 1])
wav2 = os.path.join(tmp, "mix-16.wav")
run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={_j['input_i']}:measured_TP={_j['input_tp']}:measured_LRA={_j['input_lra']}:measured_thresh={_j['input_thresh']}:offset={_j['target_offset']}:linear=true", "-ar", str(SR), wav2])
wav = wav2
run(["ffmpeg", "-y", "-v", "error", "-i", video, "-i", wav, "-c:v", "libx264", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out])
print(f"{out}: {dur_of(out):.1f}s, {len(filmed)} goals, {min(len(filmed), len(gags))} gags")
