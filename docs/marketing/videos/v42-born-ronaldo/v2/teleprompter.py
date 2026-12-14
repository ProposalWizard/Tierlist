"""Teleprompter for the v42 Ronaldo script v2 (script-v2.md), paced by the guide voice (timeline.json), pauses included.
  python3 teleprompter.py <out.mp4> [speed] [mirror]
speed 1.0 = the guide voice's pace (about 160 words a minute plus the written pauses); 0.9 = 10% slower.
Yellow = TO CAMERA lines (look into the lens), red = music drops out (say it softly, slower), grey = hold the pause.
  default out: .recordings/v42/v2/teleprompter-v2.mp4"""
import sys, json, os, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/user/Tierlist/.recordings/v42/v2/teleprompter-v2.mp4'; SPEED = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; MIRROR = len(sys.argv) > 3
W, H, FPS = 1920, 1080, 30
F = "/home/user/Tierlist/.recordings/fonts/"
body = ImageFont.truetype(F + "Poppins-Bold.ttf", 68)
cue = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 40)
head = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44)
WHITE, YEL, GREEN, RED, GREY = (245, 245, 245), (255, 214, 0), (61, 220, 132), (255, 90, 80), (140, 150, 145)
TEXTW = 1500; X0 = (W - TEXTW) // 2
T = json.load(open(os.path.join(HERE, "timeline.json")))
TITLES = {'COLD': 'COLD OPEN', 'I': 'I · THE CHILD NOBODY PLANNED', 'II': 'II · THE LITTLE BEE WHO CRIED', 'III': 'III · ALONE IN LISBON',
          'IV': 'IV · THE NUMBER SEVEN', 'V': 'V · THE VILLAIN WHO WON EVERYTHING', 'VI': 'VI · THE KNEE IN PARIS', 'VII': 'VII · THIRTY-SEVEN',
          'VIII': 'VIII · THE DESERT AND THE LAST GOALS'}
M = ImageDraw.Draw(Image.new("L", (1, 1)))

def wrap_words(words, f, w):
    out, line = [], []
    for wd in words:
        if M.textlength(" ".join([x['w'] for x in line + [wd]]), font=f) <= w: line.append(wd)
        else: out.append(line); line = [wd]
    out.append(line); return out

def wrap(text, f, w):
    return [" ".join(x['w'] for x in r) for r in wrap_words([{'w': t} for t in text.split()], f, w)]

LH, CH, GAP = 96, 62, 54
rows = []   # (y, kind, text, time the row is finished)
y = H; chap = None
for l in T['lines']:
    if l['chap'] != chap:
        chap = l['chap']; rows.append((y, 'head', TITLES[chap], l['start'] - 0.8)); y += CH + 14
    tags = l['tags']
    if 'MUSIC OUT' in tags:
        rows.append((y, 'red', 'MUSIC OUT · say it softly, slower, then hold', l['start'] - 0.3)); y += CH
    if l.get('cam'):
        rows.append((y, 'cue', 'TO CAMERA · look into the lens', l['start'] - 0.3)); y += CH
    if 'MID-ROLL ASK' in tags:
        rows.append((y, 'cue', 'MID-ROLL · to camera, plain, friendly', l['start'] - 0.3)); y += CH
    for r in wrap_words(l['words'], body, TEXTW):
        rows.append((y, 'body', " ".join(x['w'] for x in r), r[-1]['t1'])); y += LH
    if l['pause'] >= 0.8:
        rows.append((y, 'grey', f'⏸ hold {l["pause"]:.1f} s', l['end'] + l['pause'])); y += CH
    y += GAP
rows.append((y + 40, 'head', 'END · hold 2 s, then cut', T['total']))
TOT_H = y + H + 200
canvas = Image.new("RGB", (W, TOT_H), (8, 10, 12)); d = ImageDraw.Draw(canvas)
for ry, k, t, _ in rows:
    f, c = {"body": (body, WHITE), "cue": (cue, YEL), "head": (head, GREEN), "red": (cue, RED), "grey": (cue, GREY)}[k]
    d.text((X0, ry), t, font=f, fill=c)
big = np.asarray(canvas)
READ_Y = int(H * 0.40); LEAD = 4.0
TT, YY = [0.0, LEAD], [rows[0][0] - READ_Y] * 2
for ry, k, txt, tf in rows:
    t = LEAD + tf / SPEED
    if t <= TT[-1]: t = TT[-1] + 0.05
    TT.append(t); YY.append(ry + (LH if k == 'body' else CH) - READ_Y)
TT.append(TT[-1] + 4); YY.append(YY[-1])
dur = TT[-1]
print(f"{len(rows)} rows, {dur / 60:.1f} min at speed {SPEED}")
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
cd = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 260)
for i in range(int(dur * FPS)):
    tt = i / FPS; off = int(np.interp(tt, TT, YY)); off = max(0, min(off, TOT_H - H))
    fr = big[off:off + H].copy()
    fr[:READ_Y - 115] = (fr[:READ_Y - 115] * 0.45).astype(np.uint8)
    fr[READ_Y + 150:] = (fr[READ_Y + 150:] * 0.6).astype(np.uint8)
    fr[READ_Y - 117:READ_Y - 113, 60:200] = GREEN; fr[READ_Y - 117:READ_Y - 113, W - 200:W - 60] = GREEN
    if tt < LEAD:
        im = Image.fromarray(fr); dd = ImageDraw.Draw(im)
        dd.text((W // 2, H // 2), str(3 - int(tt)) if tt < 3 else "GO", font=cd, fill=GREEN, anchor="mm"); fr = np.asarray(im)
    if MIRROR: fr = fr[:, ::-1]
    p.stdin.write(np.ascontiguousarray(fr).tobytes())
p.stdin.close(); p.wait(); print(OUT)
