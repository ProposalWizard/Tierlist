"""The CLEAR teleprompter for the Haaland long v2 (Harry, 9 Dec 2026: "a teleprompter that's super clear").
One sentence on screen at a time, big and centred. The word being said lights up, timed to the guide voice
(v2 timings.json), so Harry can read at the guide's pace. The next sentence waits underneath, faint.
TO CAMERA lines are yellow with a cue. The chapter and a progress bar are at the top. A 3-2-1 lead-in comes first.
The guide voice is on the soundtrack (quiet) so he can follow it in one ear.

  python3 teleprompter3.py [mirror] [nosound]
  -> .recordings/v43/long/001 - The Haaland Paradox - Long - v2 - teleprompter CLEAR.mp4"""
import os, re, sys, json, subprocess
from PIL import Image, ImageDraw, ImageFont

ARGS = sys.argv[1:]; MIRROR = "mirror" in ARGS; SOUND = "nosound" not in ARGS
REC = "/home/user/Tierlist/.recordings/v43/long"
T = json.load(open(REC + "/v2/timings.json"))
OUT = REC + "/001 - The Haaland Paradox - Long - v2 - teleprompter CLEAR" + (" mirror" if MIRROR else "") + ".mp4"
W, H, FPS = 1920, 1080, 30
LEAD = 3.0                                   # 3-2-1 before the first word
F = "/home/user/Tierlist/.recordings/fonts/"
BIG = ImageFont.truetype(F + "Poppins-Bold.ttf", 92)
NEXT = ImageFont.truetype(F + "Poppins-Bold.ttf", 46)
SMALL = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 36)
COUNT = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 420)
BG, DIM, WHITE, LIT, YEL, GREEN, GREY = (8, 8, 10), (120, 120, 128), (250, 250, 250), (61, 220, 132), (255, 214, 0), (61, 220, 132), (70, 70, 78)
CHAP = {"open": "THE OPEN", "magnet": "PART 1 · THE MAGNET", "hide": "PART 2 · HIDE", "time": "PART 3 · ONE TOUCH",
        "answer": "PART 4 · THE ANSWER", "outro": "THE OUTRO"}
CAMCUE = {"L09": "TO CAMERA · a real question, eyebrows up", "L34": "TO CAMERA · point down to the comments"}
# Harry, 9 Dec: "is there any shots where I need to pause and do some sort of action / really get it right - add that to the teleprompter"
DIRECT = {
 "L05": "Flat and a bit deflated: this is the 'bad night'",
 "L07": "Slow down. Ask 'which one is the real Haaland?' like you want the answer",
 "L08": "Lift: you're setting up the mystery. Small beat after 'same way' (the lockbox shuts)",
 "L11": "Slow. After 'already moved', STOP for 1.5 s while the defenders bend",
 "L12": "Lean in: 'look at the gap'",
 "L13": "Say Cherki 'SHER-kee'",
 "L16": "Energy up: land 'he disappears'",
 "L17": "Quieter, lean in: 'Watch his eyes'",
 "L19": "Ask the viewer. After 'Pick one', STOP for 2 s and let the 3-2-1 run. Don't fill it",
 "L20": "Short and punchy: 'Neither.' beat 'He stops.'",
 "L25": "Crisp and quick: 'So he hits it first time'",
 "L26": "Small beat, then land 'One touch.'",
 "L29": "A bit fed up on 'everyone says he went missing'",
 "L30": "Slow and quiet: 'So here's what's in the box.' Then a short beat (the key opens)",
 "L31": "Build the list, each name a step up. Raumdeuter = 'ROWM-doy-ter'",
 "L33": "Warm callback. Land 'what every one of them was for'",
}
HOLD = {"L08": 0.7, "L11": 1.5, "L19": 2.1, "L20": 0.8, "L30": 0.6}
BLUE = (90, 170, 255)
TEXTW = 1640
_m = ImageDraw.Draw(Image.new("L", (1, 1)))

def wrap(words, font, w):
    lines, cur = [], []
    for i, wd in enumerate(words):
        t = " ".join(x for _, x in cur + [(i, wd)])
        if cur and _m.textlength(t, font=font) > w: lines.append(cur); cur = []
        cur.append((i, wd))
    if cur: lines.append(cur)
    return lines

# pages = sentences, each with its own word timings (shifted by LEAD)
pages = []
for ln in T["lines"]:
    cur = []
    for wd, s, e in ln["words"]:
        cur.append((wd, s + LEAD, e + LEAD))
        if re.search(r"[.?!]['\"]?$", wd): pages.append(dict(words=cur, cam=ln["cam"], key=ln["key"], chap=ln["chapter"])); cur = []
    if cur: pages.append(dict(words=cur, cam=ln["cam"], key=ln["key"], chap=ln["chapter"]))
seen = set()
for i, p in enumerate(pages):
    p["first"] = p["key"] not in seen; seen.add(p["key"])
    p["last"] = i + 1 == len(pages) or pages[i + 1]["key"] != p["key"]
for i, p in enumerate(pages):
    p["start"] = p["words"][0][1] - 0.35
    p["end"] = pages[i + 1]["words"][0][1] - 0.35 if i + 1 < len(pages) else p["words"][-1][2] + 2.0
TOTAL = pages[-1]["end"] + 1.0
NF = int(TOTAL * FPS)

def draw_page(i, lit, pause=None):
    p = pages[i]; im = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(im)
    # top: chapter + progress bar
    d.text((140, 60), CHAP.get(p["chap"], p["chap"].upper()), font=SMALL, fill=GREEN)
    d.text((W - 140, 60), f"{i + 1} / {len(pages)}", font=SMALL, fill=DIM, anchor="ra")
    d.rounded_rectangle((140, 118, W - 140, 128), 5, fill=GREY)
    d.rounded_rectangle((140, 118, 140 + int((W - 280) * (i + 1) / len(pages)), 128), 5, fill=GREEN)
    base = YEL if p["cam"] else WHITE
    y0 = 300
    if p["cam"]:
        d.rounded_rectangle((140, 190, 140 + _m.textlength(CAMCUE.get(p["key"], "TO CAMERA"), font=SMALL) + 40, 250), 12, fill=YEL)
        d.text((160, 196), CAMCUE.get(p["key"], "TO CAMERA"), font=SMALL, fill=BG)
    dtxt = DIRECT.get(p["key"]) if p["first"] or (p["last"] and p["key"] in HOLD) else None
    if dtxt:
        yy = 268 if p["cam"] else 190
        for k, dl in enumerate(wrap(("DO THIS: " + dtxt).split(), SMALL, TEXTW - 60)):
            t = " ".join(w for _, w in dl); x1 = 140 + _m.textlength(t, font=SMALL) + 40
            d.rounded_rectangle((140, yy + k * 58, x1, yy + k * 58 + 52), 12, fill=BLUE); d.text((160, yy + 5 + k * 58), t, font=SMALL, fill=BG)
    if pause is not None:
        d.rounded_rectangle((W // 2 - 330, 760, W // 2 + 330, 860), 24, fill=(200, 40, 40))
        d.text((W // 2, 810), f"PAUSE  {pause:.1f}s", font=ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 64), fill=WHITE, anchor="mm")
    rows = wrap([w for w, _, _ in p["words"]], BIG, TEXTW)
    lh = 124; y = max(y0 + (60 if dtxt else 0), 520 - len(rows) * lh // 2 - 60)
    for row in rows:
        x = (W - _m.textlength(" ".join(w for _, w in row), font=BIG)) / 2
        for j, wd in row:
            ahead = (175, 175, 182) if not p["cam"] else (210, 180, 40)
            col = LIT if j == lit else base if j < lit else ahead
            d.text((x, y), wd, font=BIG, fill=col)
            if j == lit:
                d.rounded_rectangle((x, y + 112, x + _m.textlength(wd, font=BIG), y + 120), 4, fill=LIT)
            x += _m.textlength(wd + " ", font=BIG)
        y += lh
    # next sentence, faint
    if i + 1 < len(pages):
        nx = pages[i + 1]; txt = " ".join(w for w, _, _ in nx["words"])
        nrows = wrap(txt.split(), NEXT, TEXTW)[:2]
        ny = 900
        d.line((140, ny - 30, W - 140, ny - 30), fill=GREY, width=2)
        d.text((140, ny - 22 - 40), "NEXT" + ("  ·  TO CAMERA" if nx["cam"] else ""), font=ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 26), fill=YEL if nx["cam"] else DIM)
        for k, r in enumerate(nrows):
            s = " ".join(w for _, w in r) + (" …" if k == 1 and len(wrap(txt.split(), NEXT, TEXTW)) > 2 else "")
            d.text((W // 2, ny + 4 + k * 62), s, font=NEXT, fill=DIM, anchor="ma")
    return im

def lead_frame(t):
    im = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(im)
    n = 3 - int(t)
    d.text((W // 2, 120), "GET READY · THE HAALAND PARADOX", font=SMALL, fill=GREEN, anchor="ma")
    d.text((W // 2, H // 2 + 40), str(max(1, n)), font=COUNT, fill=WHITE, anchor="mm")
    return im

cache = {}
cmd = ["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
if SOUND:
    cmd += ["-itsoffset", str(LEAD), "-i", REC + "/v2/voice.wav", "-filter:a", "volume=0.35", "-c:a", "aac", "-b:a", "128k", "-shortest"]
cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS), OUT]
if SOUND: cmd.insert(cmd.index("-shortest"), "-map"); cmd.insert(cmd.index("-shortest"), "0:v"); cmd.insert(cmd.index("-shortest"), "-map"); cmd.insert(cmd.index("-shortest"), "1:a")
pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
pi = 0
for f in range(NF):
    t = f / FPS
    if t < LEAD: im = lead_frame(t)
    else:
        while pi + 1 < len(pages) and t >= pages[pi + 1]["start"]: pi += 1
        p = pages[pi]; lit = -1
        for j, (_, s, e) in enumerate(p["words"]):
            if t >= s: lit = j
        if t > p["words"][-1][2] + 0.25: lit = len(p["words"])     # sentence done: all white
        pz = None
        if p["last"] and p["key"] in HOLD and t > p["words"][-1][2] + 0.1:
            pz = round(max(0.0, p["end"] - t) * 10) / 10
        key = (pi, lit, pz)
        if key not in cache:
            if len(cache) > 8: cache.clear()
            img = draw_page(pi, lit, pz)
            cache[key] = (img.transpose(Image.FLIP_LEFT_RIGHT) if MIRROR else img).tobytes()
        pr.stdin.write(cache[key]); continue
    pr.stdin.write((im.transpose(Image.FLIP_LEFT_RIGHT) if MIRROR else im).tobytes())
pr.stdin.close(); pr.wait()
print(OUT, f"{TOTAL:.1f}s", len(pages), "sentences")
