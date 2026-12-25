#!/usr/bin/env python3
"""v81 covers: one plain picture for each short, 1080 x 1920, the same layout every time (skill short-cover).
  python3 build/covers.py            all three (draws the men first if they are not there yet)
  python3 build/covers.py s1         one
  python3 build/covers.py --men      draw the men again (after a change to SHOTS), then all three
Never a frame of the video (Harry's rule). The men are the game's own 3D men, posed for the cover: cover_scene.mjs.
The day number comes from config.json, like the videos. Title and picture stay inside y 285-1635."""
import base64, io, json, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
import look as L, voice

OUT = L.RECS + "v81-devlog-shorts/covers/"; PARTS = OUT + "parts/"; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(PARTS, exist_ok=True)
GROUND, TAG, SMALL, INK = (10, 12, 16), (52, 208, 88), (150, 156, 166), (10, 12, 16)   # plain_cover.py's own colours (the cover Harry picked)
TITLE = {"s1": ("BLOCKED BY", "MY TEAM-MATE"), "s2": ("CENTRE-BACK", "WON THIS?"), "s3": ("WHERE'S", "THE GRASS?")}
NAME = {"s1": "Blocked By My Team-mate", "s2": "Centre-back Won This", "s3": "Wheres The Grass"}
SIZE, BOTTOM = 128, 1566   # biggest title size; where the front edge of the ground sits
TOP = {"s1": 664, "s2": 692, "s3": 664}   # where the picture starts (s2: clear air between the boot and the title)

W, HH = 1500, 1500; CAM = {"fov": 26, "pos": [0, 1.25, 6.4], "look": [0, 1.05, 0]}
MEN = {
    "s1": {"ground": {"kind": "grass", "r": 1.02, "side": "#1b5a18"}, "man": {"who": "mate-1", "head": "h1", "clip": "celebrate_statue", "at": .5, "face": [0, 4, 1], "skin": "#8d5a3a", "hair": "#1a1412", "kit": {"shirt": "#1f4fd1", "trim": "#f5b91e", "shorts": "#f5b91e", "socks": "#1f4fd1"}}, "ball": {"pos": [0, .2, .78], "r": .2, "rot": [.5, .4, .2]}},
    # a taller view than the other two: the whole boot has to fit over his head
    "s2": {"cam": {"fov": 32, "pos": [0, 1.25, 6.4], "look": [0, 1.3, 0]}, "ground": {"kind": "stage", "r": 1.02, "side": "#3a0c10"}, "man": {"who": "cb-1", "head": "h2", "clip": "idle", "at": .1, "face": [0, 0, 1], "lift": {"in": -.05, "up": .5}, "skin": "#d9a277", "hair": "#4a2c1c", "kit": {"shirt": "#7fbfe9", "trim": "#1a2350", "shorts": "#1a2350", "socks": "#7fbfe9"}}, "prize": {"src": "BOOT", "h": .8, "dy": -.02}},
    "s3": {"ground": {"kind": "ice", "r": 1.02, "side": "#8fb0c4"}, "man": {"who": "gk-1", "head": "h6", "clip": "chest_control", "at": .42, "face": [0, 14, 1], "skin": "#eac0a0", "hair": "#a8512a", "gloves": "#f4f6f8", "kit": {"shirt": "#f0ac12", "trim": "#16181d", "shorts": "#16181d", "socks": "#f0ac12"}}},
}


def boot():
    """the game's own golden boot, with the three stripes on its side painted out (they look like a sports brand's mark)"""
    im = np.array(Image.open(L.ROOT + "public/star/trophies/golden-boot.webp").convert("RGBA")); m = np.zeros(im.shape[:2], np.uint8)
    for q in (((205, 119), (252, 111), (232, 138), (186, 146)), ((184, 151), (232, 143), (214, 170), (165, 177)), ((160, 184), (209, 175), (187, 203), (136, 207))): cv2.fillPoly(m, [np.array(q, np.int32)], 255, cv2.LINE_AA)
    m = cv2.dilate(m, np.ones((7, 7), np.uint8)); rgb = cv2.inpaint(im[..., :3], m, 5, cv2.INPAINT_TELEA).astype(np.float32); k = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None] / 255.0
    rgb += np.random.default_rng(3).normal(0, 13, im.shape[:2])[..., None] * k; im[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    f = io.BytesIO(); Image.fromarray(im).save(f, "PNG"); return "data:image/png;base64," + base64.b64encode(f.getvalue()).decode()


def draw_men(which):
    jobs = []
    for s in which:
        j = {"name": s, "w": W, "h": HH, "exposure": .95, "cam": CAM, **json.loads(json.dumps(MEN[s]))}   # a shot can bring its own cam
        if "prize" in j: j["prize"]["src"] = boot()
        jobs.append(j)
    f = PARTS + "shots.json"; json.dump(jobs, open(f, "w")); subprocess.run(["node", HERE + "/cover_men.mjs", f, PARTS], check=True); os.remove(f)


def ring(fr, cx, cy, rx, ry, th=17):
    """the red ring of the videos, without its white edge (Harry: no thick white outlines on covers)"""
    a = np.radians(-118 + np.arange(150) * (378 / 149)); g = 1 + .035 * np.sin(a * 1.5 + .6) + .02 * np.linspace(0, 1, 150)
    L._poly(fr, np.stack([cx + rx * g * np.cos(a), cy + ry * g * np.sin(a)], 1), L.RED, th)


def cover(s):
    im = Image.new("RGB", (L.W, L.H), GROUND); d = ImageDraw.Draw(im); mid = L.W // 2
    f = L.F("ExtraBold", 60); t = f"DAY {voice.day_of(s)}"; b = d.textbbox((0, 0), t, font=f); w, h = b[2] - b[0] + 60, 92
    d.rectangle([mid - w // 2, 292, mid + w // 2, 292 + h], fill=TAG); d.text((mid - (b[2] - b[0]) // 2 - b[0], 292 + (h - (b[3] - b[1])) // 2 - b[1]), t, font=f, fill=INK)
    size = min(next(z for z in range(SIZE, 60, -2) if L.F("ExtraBold", z).getlength(x) <= 950) for two in TITLE.values() for x in two); f = L.F("ExtraBold", size)
    for i, x in enumerate(TITLE[s]):
        b = d.textbbox((0, 0), x, font=f); d.text((mid - (b[2] - b[0]) // 2 - b[0], 424 + i * int(size * .95) - d.textbbox((0, 0), "H", font=f)[1]), x, font=f, fill=L.WHITE)
    man = Image.open(PARTS + s + ".png").convert("RGBA"); at = json.load(open(PARTS + s + ".json")); x0, y0, x1, y1 = man.getbbox()
    if y0 < 3 or y1 > man.height - 3 or x0 < 3 or x1 > man.width - 3: raise SystemExit(f"{s}: the picture is cut off at an edge, give its cam more room")
    k = min((BOTTOM - TOP[s]) / (y1 - y0), 1000 / (x1 - x0)); ox, oy = mid - at["feet"][0] * k, BOTTOM - y1 * k
    def put(im, a): a = a.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS); im.paste(a, (round(ox + x0 * k), round(oy + y0 * k)), a)
    put(im, man); P = lambda q: (ox + q[0] * k, oy + q[1] * k)
    fr = np.array(im); head, hips, feet = P(at["head"]), P(at["hips"]), P(at["feet"]); tall = feet[1] - head[1]
    if s == "s3": ring(fr, feet[0], feet[1] + tall * .02, tall * .47, tall * .15)
    elif s == "s2": ring(fr, feet[0] + tall * .02, head[1] + tall * .315, tall * .36, tall * .53)
    else: ring(fr, (head[0] + hips[0]) / 2, head[1] + tall * .3, tall * .33, tall * .47)
    im = Image.fromarray(fr); over = PARTS + s + "-over.png"
    if os.path.exists(over): put(im, Image.open(over).convert("RGBA"))   # the ring goes behind the trophy
    d = ImageDraw.Draw(im); f = L.F("ExtraBold", 34); d.text((mid - d.textlength("KNOWITBALL", font=f) / 2, 1588), "KNOWITBALL", font=f, fill=SMALL)
    out = f"{OUT}v81-{s} - {NAME[s]} - cover.jpg"; im.save(out, quality=95, subsampling=0); print(out, "| title", size, "px | man", round(tall * 1.13), "px tall"); return out


if __name__ == "__main__":
    a = sys.argv[1:]; which = [x for x in a if x in TITLE] or list(TITLE); need = [s for s in which if "--men" in a or not os.path.exists(PARTS + s + ".png")]
    if need: draw_men(need)
    for s in which: cover(s)
