#!/usr/bin/env python3
"""
MATCHDAY HIGHLIGHTS EDIT — the filmed goal recreations → one 9:16 short.

  python3 scripts/matchday/compose.py <goals.json> <times.json> <clips dir> <out.mp4>

Clips dir holds g<i>-main.mp4 and g<i>-replay.mp4 (1080x1920, 30 fps, no sound),
made by scripts/film/frames3d.mjs from /star-goal-recreate-dev (deleted 24 Dec 2026; compose2.py is the live one).

Picture: a title card ("HOME v AWAY — recreated in our game"), then each goal:
the Pro Clubs take with a TV score bug (abbreviations, the score turning over as
it goes in, the minute) and the scorer's line, then the slow replay; the v21b
end card. Everything that must be read sits in the safe area x 64-940,
y 270-1420 (FACT-KIB-019); "recreated in our game" is always on screen
(RUL-KIB-002); no club badges, only abbreviations and kit colours.
Sound (RUL-KIB-010): only on real goal moments: the pass, the strike, the net,
the crowd from the moment it goes in. Nothing on cuts or cards. The end card
says "Follow for more." (v21's own voice line).
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
ANTON = os.path.join(HERE, "assets", "Anton.ttf")
INTER = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ENDCARD = os.path.join(HERE, "assets", "endcard.png")
END_VO = os.path.join(ROOT, "docs/marketing/videos/v21b-united-wilcox/vo/end.mp3")
SFX = os.path.join(ROOT, "public/sfx")
W, H, FPS, SR = 1080, 1920, 30, 48000
SAFE_X0, SAFE_X1, SAFE_Y0 = 64, 940, 270

goals_path, times_path, clips, out = sys.argv[1:5]
M = json.load(open(goals_path))
T = json.load(open(times_path))
tmp = tempfile.mkdtemp(prefix="matchday-")


def font(size, path=ANTON):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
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


def text_w(d, s, f):
    b = d.textbbox((0, 0), s, font=f)
    return b[2] - b[0]


def bait(d, im):
    """Top line, inside the safe area: the comment bait."""
    f = font(64)
    s = "RATE OUR RECREATION /10"
    e = emoji("\U0001F447", 62)
    w = text_w(d, s, f) + (74 if e else 0)
    x = (W - w) // 2
    x = max(SAFE_X0, min(x, SAFE_X1 - w))
    d.text((x, 280), s, font=f, fill="white", stroke_width=6, stroke_fill="black")
    if e:
        im.alpha_composite(e, (x + w - e.width, 290))


def chip(d, x, y, w, h, fill, r=8):
    d.rounded_rectangle((x, y, x + w, y + h), radius=r, fill=fill)


def bug(d, g, after, minute):
    """The TV score bug: HOME abbr, score, AWAY abbr, minute. Kit colours as a stripe, never a badge."""
    home, away = M["home"], M["away"]
    sc = g["score"] if after else prev_score(g)
    f = font(46)
    x, y, h = SAFE_X0, 384, 70
    parts = [(home["abbr"], home["kit"]), (f"{sc['home']}–{sc['away']}", None), (away["abbr"], away["kit"])]
    cx = x
    for s, kit in parts:
        w = text_w(d, s, f) + 36
        if kit:
            chip(d, cx, y, w, h, (16, 20, 26, 235), 6)
            d.rectangle((cx, y + h - 9, cx + w, y + h), fill=hexrgb(kit["shirt"]))
            if kit.get("pattern"):
                d.rectangle((cx + w // 3, y + h - 9, cx + 2 * w // 3, y + h), fill=hexrgb(kit["pattern"]["colour"]))
            d.text((cx + 18, y + 6), s, font=f, fill="white")
        else:
            chip(d, cx, y, w, h, (245, 245, 245, 255), 6)
            d.text((cx + 18, y + 6), s, font=f, fill=(12, 14, 18))
        cx += w + 6
    mw = text_w(d, minute, f) + 34
    chip(d, cx, y, mw, h, (22, 163, 74, 255), 6)
    d.text((cx + 17, y + 6), minute, font=f, fill="white")


def prev_score(g):
    s = dict(g["score"])
    s[g["side"]] -= 1
    return s


def label(d, y=470):
    f = font(34)
    s = "RECREATED IN OUR GAME"
    w = text_w(d, s, f) + 30
    chip(d, SAFE_X0, y, w, 50, (250, 204, 21, 255), 6)
    d.text((SAFE_X0 + 15, y + 5), s, font=f, fill=(12, 14, 18))


def lower_third(d, g):
    name = g["scorerName"].upper()
    f = font(88)
    while text_w(d, name, f) > SAFE_X1 - SAFE_X0 and f.size > 50:
        f = font(f.size - 4)
    how = {"header": "Header", "left foot": "Left foot", "right foot": "Right foot"}.get(g["bodyPart"], g["bodyPart"].title())
    sit = g["situation"]
    bits = [g["minute"].replace("'", "’"), "Penalty" if sit == "penalty" else "Free kick" if sit == "free kick" else "Own goal" if sit == "own goal" else how]
    if sit not in ("penalty", "own goal") and g.get("assistType") not in (None, "none"):
        bits.append({"cross": "from a cross", "through ball": "through ball", "corner": "from a corner", "headed pass": "headed pass", "pass": "assisted"}.get(g["assistType"], g["assistType"]))
    bits.append(g["goalMouthTarget"])
    sub = "  ·  ".join(bits).upper()
    f2 = font(42)
    while text_w(d, sub, f2) > SAFE_X1 - SAFE_X0 and f2.size > 28:
        f2 = font(f2.size - 2)
    y = 560
    d.text((SAFE_X0, y), name, font=f, fill="white", stroke_width=6, stroke_fill="black")
    d.text((SAFE_X0, y + f.size + 22), sub, font=f2, fill=(250, 204, 21), stroke_width=4, stroke_fill="black")


def overlay(path, draw_fn):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    draw_fn(d, im)
    im.save(path)
    return path


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def load_sfx(name):
    p = os.path.join(SFX, name) if not os.path.isabs(name) else name
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], check=True, stdout=subprocess.PIPE).stdout
    return np.frombuffer(raw, np.float32)


KICK, KICK_SOFT, NET, CROWD = (load_sfx(n) for n in ("kick-hard.mp3", "kick-soft.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3"))
VO = load_sfx(END_VO) if os.path.exists(END_VO) else np.zeros(1, np.float32)


def put(buf, x, at, gain, rate=1.0):
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate)
        x = np.interp(idx, np.arange(len(x)), x).astype(np.float32)
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n] * gain


def replay_tag(d):
    f = font(44)
    s = "REPLAY"
    w = text_w(d, s, f) + 34
    chip(d, SAFE_X1 - w, 384, w, 70, (220, 38, 38, 255), 6)
    d.text((SAFE_X1 - w + 17, 390), s, font=f, fill="white")



segs = []  # (video path, duration, audio array)

# ── title card: a still of the first goal, darkened, with the match ──
first = os.path.join(clips, "g0-main.mp4")
title_bg = os.path.join(tmp, "title-bg.png")
run(["ffmpeg", "-y", "-v", "error", "-ss", "0.5", "-i", first, "-frames:v", "1", title_bg])
bg = Image.open(title_bg).convert("RGBA").filter(ImageFilter.GaussianBlur(6))
bg = Image.alpha_composite(bg, Image.new("RGBA", (W, H), (0, 0, 0, 150)))
d = ImageDraw.Draw(bg)
bait(d, bg)
fa = font(118)
for k, s in enumerate([M["home"]["name"].upper(), "v", M["away"]["name"].upper()]):
    f = fa if s != "v" else font(80)
    while text_w(d, s, f) > SAFE_X1 - SAFE_X0:
        f = font(f.size - 6)
    y = 600 + k * 150 - (30 if k == 2 else 0)
    d.text(((W - text_w(d, s, f)) // 2, y), s, font=f, fill="white", stroke_width=5, stroke_fill="black")
f = font(62)
s = "RECREATED IN OUR GAME"
w = text_w(d, s, f) + 50
chip(d, (W - w) // 2, 1010, w, 92, (250, 204, 21, 255), 10)
d.text(((W - w) // 2 + 25, 1018), s, font=f, fill=(12, 14, 18))
f = font(56)
s = f"FULL TIME  {M['home']['abbr']} {M['home']['score']}–{M['away']['score']} {M['away']['abbr']}" if "FULL_TIME" in M.get("status", "") else f"{M['home']['abbr']} {sum(1 for g in M['goals'] if g['side']=='home')}–{sum(1 for g in M['goals'] if g['side']=='away')} {M['away']['abbr']}"
d.text(((W - text_w(d, s, f)) // 2, 1150), s, font=f, fill="white", stroke_width=4, stroke_fill="black")
title_png = os.path.join(tmp, "title.png")
bg.convert("RGB").save(title_png)
TITLE_D = 2.2
tv = os.path.join(tmp, "s00-title.mp4")
run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", title_png, "-t", str(TITLE_D), "-r", str(FPS), "-vf", "scale=1080:1920,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", tv])
segs.append((tv, TITLE_D, np.zeros(int(TITLE_D * SR), np.float32)))

# ── each goal ──
for g_i, g in enumerate(M["goals"]):
    t = T[g_i]
    minute = g["minute"].replace("'", "’").replace("’+", "+")
    for take in ("main", "replay"):
        clip = os.path.join(clips, f"g{g_i}-{take}.mp4")
        if not os.path.exists(clip):
            print("missing", clip)
            continue
        tt = t[take]
        before = overlay(os.path.join(tmp, f"g{g_i}-{take}-a.png"), lambda d, im: (bait(d, im), bug(d, g, False, minute), label(d), take == "main" and lower_third(d, g)))
        after = overlay(os.path.join(tmp, f"g{g_i}-{take}-b.png"), lambda d, im: (bait(d, im), bug(d, g, True, minute), label(d), take == "main" and lower_third(d, g), take == "replay" and replay_tag(d)))
        sv = os.path.join(tmp, f"s{g_i + 1:02d}-{take}.mp4")
        swap = tt["goal"] + 0.15 if take == "main" else 0
        run(["ffmpeg", "-y", "-v", "error", "-i", clip, "-i", before, "-i", after, "-filter_complex",
             f"[0:v][1:v]overlay=0:0:enable='lt(t,{swap})'[a];[a][2:v]overlay=0:0:enable='gte(t,{swap})',format=yuv420p[v]",
             "-map", "[v]", "-r", str(FPS), "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-an", sv])
        dur = tt["dur"]
        a = np.zeros(int(dur * SR) + 1, np.float32)
        if take == "main":
            if tt.get("assist") is not None and tt["assist"] >= 0:
                put(a, KICK_SOFT, tt["assist"], 0.5)
            put(a, KICK, tt["contact"], 0.8)
            put(a, NET, tt["goal"] + 0.05, 0.7)
            put(a, CROWD, tt["goal"] + 0.1, 0.55)
        else:
            # the slow replay: the strike and the net slowed down, the crowd only as a low tail
            put(a, KICK, tt["contact"], 0.7, rate=0.7)
            put(a, NET, tt["goal"] + 0.1, 0.6, rate=0.7)
            put(a, CROWD[int(1.5 * SR):], 0.0, 0.18)
        segs.append((sv, dur, a))


# ── end card (v21b's), "Follow for more." ──
END_D = 2.8
ev = os.path.join(tmp, "s99-end.mp4")
run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", ENDCARD, "-t", str(END_D), "-r", str(FPS), "-vf", "scale=1080:1920,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", ev])
ea = np.zeros(int(END_D * SR), np.float32)
put(ea, VO, 0.35, 1.0)
segs.append((ev, END_D, ea))

# ── join: pictures by concat, sound laid on the same clock ──
lst = os.path.join(tmp, "list.txt")
with open(lst, "w") as fh:
    for p, _, _ in segs:
        fh.write(f"file '{p}'\n")
video = os.path.join(tmp, "video.mp4")
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video])
# the real length of each piece (frames) so the sound lines up with the cut
total = []
for p, _, a in segs:
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", p], check=True, stdout=subprocess.PIPE).stdout.decode().strip())
    want = int(round(n / FPS * SR))
    a = a[:want] if len(a) >= want else np.concatenate([a, np.zeros(want - len(a), np.float32)])
    total.append(a)
mix = np.concatenate(total)
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
wav = os.path.join(tmp, "mix.wav")
import wave
with wave.open(wav, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
run(["ffmpeg", "-y", "-v", "error", "-i", video, "-i", wav, "-c:v", "libx264", "-crf", "21", "-maxrate", "8M", "-bufsize", "16M", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out])
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], check=True, stdout=subprocess.PIPE).stdout)
print(f"{out}: {dur:.1f}s, {len(M['goals'])} goals")
