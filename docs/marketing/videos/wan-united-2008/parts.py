#!/usr/bin/env python3
"""Where are they now? Man United, 2008 Champions League final XI (posts 2 Jan 2027).
House format = v70 kitswap.py (imported: shields, Layer, blend), plus a job label under each badge.
No AI, no paid calls.  python3 build.py [--check | --cover]"""
import json, os, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage
from scipy.interpolate import PchipInterpolator

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(HERE + "/../../../..")
sys.path[:0] = [HERE + "/../v70-united-2021-where-now", HERE + "/../../statics", HERE + "/../v45-msn-where-now"]
from kitswap import boots_shield, Layer, blend, ease_out, fit_font, with_shadow, make_music, kit2, FONT, GOLD  # noqa: E402

REC = ROOT + "/.recordings/wan-united-2008"
W, H, FPS = 1080, 1920, 30
K, TOP = 1.1, 416                       # photo px -> canvas px, canvas row of the photo's top edge
ORDER_BACK = ["Hargreaves", "VanDerSar", "Vidic", "Ferdinand", "Brown", "Ronaldo"]
FRONT = ["Tevez", "Rooney", "Scholes", "Carrick", "Evra"]

# in swap order (left to right). face = x,y,w in photo px; badge/label = centres in photo px; gold = payoff
P = [
 ("Hargreaves", (345,165,95),  (392,335),  "TV PUNDIT|(TNT SPORTS)"),
 ("Tevez",      (350,522,100), (352,752),  "GOT MESSI FOR HIS|FAREWELL GAME"),
 ("VanDerSar",  (602,62,90),   (645,300),  "56, STILL PLAYING|LEGENDS GAMES"),
 ("Rooney",     (682,600,100), (712,792),  "KING OF|THE JUNGLE"),
 ("Vidic",      (855,105,90),  (897,312),  "PROPERTY|BUSINESS"),
 ("Scholes",    (1000,612,98), (1060,792), "PODCASTING|ABOUT UNITED"),
 ("Ferdinand",  (1160,90,92),  (1190,312), "YOUTUBER|IN DUBAI"),
 ("Carrick",    (1383,578,100),(1432,793), "SACKED AS UNITED|BOSS IN NOV"),
 ("Brown",      (1485,135,92), (1500,345), "PUNDIT, BACKING|POCH"),
 ("Evra",       (1828,645,92), (1862,793), "WANTS UNITED|RELEGATED"),
 ("Ronaldo",    (1682,122,105),(1968,470), "STILL PLAYING|AT 41"),
]
GAP, FIRST, LAST_EXTRA, HOLD = 0.94, 0.70, 0.55, 2.7


def canvas_photo():
    """The team photo on a 1920-tall canvas: crowd carried on above it, grass below (real pixels, mirrored)."""
    ph = Image.open(REC + "/src/team.jpg").convert("RGB")
    ph = ph.resize((round(ph.width * K), round(ph.height * K)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 50, 2))
    CW, PH = ph.size
    a = np.asarray(ph, np.float32)

    def tiled(patch, h):
        row = np.concatenate([patch, patch[:, ::-1]], 1)
        row = np.tile(row, (1, CW // row.shape[1] + 1, 1))[:, :CW]
        col = np.concatenate([row, row[::-1]], 0)
        return np.tile(col, (h // col.shape[0] + 1, 1, 1))[:h]

    top = tiled(a[0:int(150 * K), int(1930 * K):], TOP + 60)[::-1]
    top = cv2.GaussianBlur(np.ascontiguousarray(top), (0, 0), 9)
    top *= np.linspace(0.3, 0.9, TOP + 60)[:, None, None]
    bh = H - TOP - PH
    bot = tiled(a[int(1170 * K):, int(2110 * K):], bh + 60)
    bot = cv2.GaussianBlur(np.ascontiguousarray(bot), (0, 0), 2.0) * np.linspace(1.0, 0.6, bh + 60)[:, None, None]
    out = np.zeros((H, CW, 3), np.float32)
    out[:TOP + 60] = top
    out[TOP + PH - 60:] = bot[:H - (TOP + PH - 60)]
    people = np.zeros((PH, CW), np.float32)
    for n in ORDER_BACK + FRONT:
        people = np.maximum(people, mask_photo(n, (CW, PH)))
    al = np.ones((PH, CW), np.float32)
    al[:60] = np.linspace(0, 1, 60)[:, None]
    al[-40:] = np.linspace(1, 0, 40)[:, None]
    al = np.maximum(al, people)[:, :, None]
    out[TOP:TOP + PH] = out[TOP:TOP + PH] * (1 - al) + a * al
    return out, CW, PH


def mask_photo(n, size):
    m = np.asarray(Image.open(f"{REC}/masks/{n}.png").convert("L")) > 127
    # SAM leaves holes on faces and shirts: fill from the whole-team cut-out, close round this man only
    fg = np.asarray(Image.open(REC + "/masks/_fg.png").convert("L")) > 127
    near = ndimage.binary_dilation(ndimage.binary_closing(m, iterations=18), iterations=5)
    others = np.zeros_like(m)
    for o in ORDER_BACK + FRONT:
        if o != n:
            others |= np.asarray(Image.open(f"{REC}/masks/{o}.png").convert("L")) > 127
    m = m | (fg & near & ~others)
    m = ndimage.binary_closing(m, iterations=7)
    m = ndimage.binary_fill_holes(m)
    m = ndimage.binary_dilation(m, iterations=2)          # no red rim round a grey man
    lab, k = ndimage.label(m)
    if k > 1:
        m = lab == 1 + np.argmax(ndimage.sum(m, lab, range(1, k + 1)))
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize(size, Image.BILINEAR)
                      .filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255


def label_img(text, gold):
    size = 44 if gold else 33
    f = ImageFont.truetype(FONT, size)
    lines = text.split("|")
    d = ImageDraw.Draw(Image.new("L", (1, 1)))
    tw = max(d.textlength(t, font=f) for t in lines)
    lh = int(size * 1.18)
    w, h = int(tw + 30), lh * len(lines) + 16
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 16, fill=GOLD + (255,) if gold else (10, 11, 16, 225),
                        outline=(20, 12, 0, 255) if gold else (255, 255, 255, 200), width=3)
    for j, t in enumerate(lines):
        d.text((w / 2, 8 + lh * j + lh / 2), t, font=f, anchor="mm", fill=(16, 10, 0, 255) if gold else (255, 255, 255, 255))
    return im


def text_card(lines, sizes, y, maxw=860, cx=502):
    """Outlined title lines; cx keeps it inside x 64..940."""
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    for j, (t, s) in enumerate(zip(lines, sizes)):
        f = fit_font(d, t, s, maxw)
        fill = (255, 255, 255, 255) if j < len(lines) - 1 else GOLD + (255,)
        d.text((cx + 3, y + 6), t, font=f, fill=(0, 0, 0, 200), anchor="ma", stroke_width=7, stroke_fill=(0, 0, 0, 200))
        d.text((cx, y), t, font=f, fill=fill, anchor="ma", stroke_width=6, stroke_fill=(10, 10, 14, 255))
        y += int(f.size * 1.08)
    return im


def cover():
    ph = Image.open(REC + "/src/team.jpg").convert("RGB")
    bg = ph.resize((round(ph.width * H / ph.height), H)).crop((1100, 0, 2180, H)).filter(ImageFilter.GaussianBlur(28))
    bg = Image.eval(bg, lambda v: v * 2 // 5).convert("RGBA")
    crop = ph.crop((120, 0, 2110, 1266))                       # all eleven whole
    crop = crop.resize((W, round(crop.height * W / crop.width)), Image.LANCZOS)
    bg.paste(crop, (0, 690))
    bg.alpha_composite(text_card(["MAN UNITED 2008", ""], [104, 40], 280, cx=502))
    bg.alpha_composite(text_card(["WHERE ARE", "THEY NOW?"], [110, 118], 405, cx=502))
    kit2.brand_big(bg, cx=W // 2, y=1800, icon=70, size=40)
    bg.convert("RGB").save(REC + "/cover.jpg", quality=93)


def main():
    if "--cover" in sys.argv:
        return cover()
    base, CW, PH = canvas_photo()

    def full(m):                                               # photo-sized mask -> canvas
        c = np.zeros((H, CW), np.float32)
        c[TOP:TOP + PH] = m
        return c
    masks = {n: full(mask_photo(n, (CW, PH))) for n in ORDER_BACK + FRONT}
    front = np.max([masks[n] for n in FRONT], 0)
    # back-row overlaps: the arm on top belongs to its owner
    masks["Hargreaves"] *= 1 - masks["VanDerSar"]
    masks["Vidic"] *= 1 - masks["VanDerSar"]
    masks["Brown"] *= 1 - masks["Ronaldo"]

    players = []
    t = FIRST
    for i, (n, face, spot, job) in enumerate(P):
        fx, fy, fw = face
        p = {"name": n, "fc": ((fx + fw / 2) * K, TOP + (fy + fw / 2) * K)}
        p["t"] = t + (LAST_EXTRA if n == "Ronaldo" else 0)
        t += GAP
        m = masks[n] * ((1 - front) if n in ORDER_BACK else 1)
        ys, xs = np.where(m > 0.02)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        wh = np.dstack([np.full((y1 - y0, x1 - x0, 3), 255.0), m[y0:y1, x0:x1] * 255]).astype(np.uint8)
        p["flash"] = Layer(Image.fromarray(wh, "RGBA"), x0, y0)
        bx, by = spot[0] * K, TOP + spot[1] * K
        lab = label_img(job, n == "Ronaldo")
        if n == "Ronaldo":
            cut = Image.open(REC + "/cutouts/ronaldo.png").convert("RGBA")
            cfx, cfy, cfw = 722, 190, 340                      # face box in the cut-out
            s = fw * K / cfw * 1.06
            cut = cut.resize((round(cut.width * s), round(cut.height * s)), Image.LANCZOS)
            ox = int(round(p["fc"][0] - (cfx + cfw / 2) * s))
            oy = int(round(p["fc"][1] - (cfy + cfw / 2) * s))
            arr = np.asarray(cut, np.float32).copy()
            ramp = np.clip((arr.shape[0] - np.arange(arr.shape[0])) / 30, 0, 1)[:, None]
            arr[:, :, 3] *= ramp
            arr[:, :, 3] *= 1 - front[oy:oy + arr.shape[0], ox:ox + arr.shape[1]]
            p["layer"] = Layer(Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA"), ox, oy)
            # his 2008 upper body is filled from the background so no red shows round the new shirt
            hole = ndimage.binary_dilation(masks[n] > 0.15, iterations=7)
            hole[TOP + int(640 * K):] = False
            hole[:, :int(1652 * K)] = False                   # never near Brown's face
            others = np.max([masks[o] for o in ORDER_BACK + FRONT if o != n], 0)
            hole &= others < 0.4
            u8 = base.clip(0, 255).astype(np.uint8)
            fill = cv2.inpaint(u8, (hole * 255).astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32)
            fill = np.where(hole[:, :, None], cv2.GaussianBlur(fill, (0, 0), 4), fill)
            ys, xs = np.where(hole)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            p["under"] = Layer(Image.fromarray(np.dstack([fill[y0:y1, x0:x1], hole[y0:y1, x0:x1] * 255]).astype(np.uint8), "RGBA"), x0, y0)
            badge = Image.open(ROOT + "/.recordings/where-now-badges/alnassr.png").convert("RGBA")
            bsize = 112
        else:
            ys, xs = np.where(m > 0.02)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            g = base[y0:y1, x0:x1] @ np.array([0.299, 0.587, 0.114], np.float32) * 0.78 + 60
            p["layer"] = Layer(Image.fromarray(np.dstack([g, g, g, m[y0:y1, x0:x1] * 255]).clip(0, 255).astype(np.uint8), "RGBA"), x0, y0)
            badge = boots_shield(600)
            bsize = 80 if n in FRONT else 104          # front row: words stay above y 1420
        badge = badge.crop(badge.getbbox())
        badge = badge.resize((round(badge.width * bsize / max(badge.size)), round(badge.height * bsize / max(badge.size))), Image.LANCZOS)
        badge = with_shadow(badge)
        group = Image.new("RGBA", (max(badge.width, lab.width), badge.height + lab.height - 8))
        group.alpha_composite(badge, ((group.width - badge.width) // 2, 0))
        group.alpha_composite(lab, ((group.width - lab.width) // 2, badge.height - 8))
        p["badge"] = Layer(group, bx - group.width / 2, by - badge.height / 2)
        p["bc"] = (bx, by)
        print(n, "job label bottom y", round(by - badge.height / 2 + group.height))
        players.append(p)

    t_last = players[-1]["t"]
    q_at = t_last + 1.15
    dur = q_at + HOLD - 1.0

    # camera: each man's face near screen x 500 as he changes
    xs, last = [], W / 2
    for p in players:
        last = max(last, min(CW - W / 2, p["fc"][0] + 40))
        xs.append(last)
    cam = PchipInterpolator([0] + [p["t"] for p in players] + [dur], [W / 2] + xs + [CW - W / 2])

    hook = text_card(["MAN UNITED 2008", "WHERE ARE THEY NOW?"], [66, 68], 272)
    end = text_card(["WHO HAD THE", "BEST CAREER?"], [70, 84], 266)
    logo = Image.new("RGBA", (W, H))
    kit2.brand_big(logo, cx=W // 2, y=1850, icon=54, size=32)
    L_hook, L_end, L_logo = Layer(hook, 0, 0), Layer(end, 0, 0), Layer(logo, 0, 0)
    order = sorted(players, key=lambda p: p["name"] not in ORDER_BACK)

    def frame(tt, overlays=True):
        x0 = max(0, min(CW - W, int(round(float(cam(min(tt, dur))) - W / 2))))
        out = base[:, x0:x0 + W].copy()
        for p in order:                                        # bodies, back row first
            fi = (tt - p["t"]) * FPS
            if fi < 0:
                continue
            if fi < 2:
                blend(out, p["flash"], x0, flat_white=True, alpha=0.92)
                continue
            if "under" in p:
                blend(out, p["under"], x0)
            u = (fi - 2) / 7
            fcx, fcy = p["fc"]
            blend(out, p["layer"], x0, white=0.55 * (1 - ease_out(u)), scale=1 + 0.08 * (1 - ease_out((fi - 2) / 6)), cx=fcx, cy=fcy)
        for p in players:                                      # badges and jobs on top of everyone
            fi = (tt - p["t"]) * FPS
            if fi >= 3:
                u = (fi - 3) / 6
                bs = 0.5 + 0.62 * u / 0.5 if u < 0.5 else 1.12 - 0.12 * ease_out((u - 0.5) / 0.5)
                bx, by = p["bc"]
                blend(out, p["badge"], x0, alpha=min(1.0, (fi - 3) / 2 + 0.3), scale=bs, cx=bx, cy=by)
        if overlays:
            qa = max(0.0, min(1.0, (tt - q_at) / 0.25))
            if qa < 1:
                blend(out, L_hook, 0, alpha=1 - qa)
            if qa > 0:
                blend(out, L_end, 0, alpha=qa)
            blend(out, L_logo, 0)
        return np.clip(out, 0, 255).astype(np.uint8)

    if "--check" in sys.argv:
        os.makedirs(REC + "/check", exist_ok=True)
        tiles = [Image.fromarray(frame(p["t"] + 0.6)).resize((360, 640)) for p in players] + [Image.fromarray(frame(dur - 0.1)).resize((360, 640))]
        sh = Image.new("RGB", (360 * 6, 640 * 2))
        for j, f in enumerate(tiles):
            sh.paste(f, (j % 6 * 360, j // 6 * 640))
        sh.save(REC + "/check/swaps.jpg", quality=90)
        for p in players:
            print(p["name"], round(p["t"], 2), "face screen x", round(p["fc"][0] - max(0, min(CW - W, float(cam(p["t"])) - W / 2))))
        return

    out = REC + "/wan-united-2008.mp4"
    wav = REC + "/music.wav"
    make_music(wav, accents=[round(p["t"], 3) for p in players], bpm=160, dur=dur, start=FIRST % (60 / 160))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
           "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fi in range(int(round(dur * FPS))):
        pr.stdin.write(frame(fi / FPS).tobytes())
    pr.stdin.close()
    assert pr.wait() == 0
    os.remove(wav)
    n = int(np.ceil(dur))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-vf", f"fps=1,scale=360:640,tile=5x{-(-n // 5)}",
                    "-frames:v", "1", REC + "/sheet.jpg"], check=True)
    print("wrote", out, f"{dur:.2f}s")


if __name__ == "__main__":
    main()
