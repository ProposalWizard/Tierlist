"""v33 quick news short: Saudi group exploring a Man United bid (7 Dec 2026). 1080x1920, AI voice (Axell), our
United photos as backgrounds, one big graphic per line, Tifo captions with the spoken word in green.
python3 build.py  ->  .recordings/news-utd/knowitball-utd-saudi.mp4"""
import json, subprocess, numpy as np, soundfile as sf, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = "/home/user/Tierlist/.recordings/news-utd"; PH = "/home/user/Tierlist/.recordings/v31/photos/"; FT = "/home/user/Tierlist/.recordings/fonts/"
W, H, FPS, SR, GAP = 1080, 1920, 30, 48000, 0.28
GREEN, YEL, RED, WHITE, DARK = (61, 220, 132), (255, 214, 0), (225, 30, 45), (255, 255, 255), (12, 14, 16)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
LINES = json.load(open(R + "/vo/lines.json"))
# ---- voice: decode, trim to the speech, place back to back
segs, words, t = [], [], 0.25
for k, text in LINES:
    a = json.load(open(f"{R}/vo/{k}.json")); ch, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{R}/vo/{k}.mp3", "-ar", str(SR), "-ac", "1", f"{R}/vo/{k}.wav"], check=True)
    x, _ = sf.read(f"{R}/vo/{k}.wav"); t1 = en[-1] + 0.08; x = x[: int(t1 * SR)]
    full = "".join(ch); i = 0
    for w in text.split():
        j = full.index(w[0], i); words.append((k, w, t + st[j])); i = j + len(w)
    segs.append((k, t, x)); t += len(x) / SR + (0.45 if k == "l6" else GAP)
TOTAL = t + 0.5
START = {k: s for k, s, _ in segs}; END = {k: s + len(x) / SR for k, s, x in segs}
voice = np.zeros(int(TOTAL * SR))
for k, s, x in segs: i = int(s * SR); voice[i:i + len(x)] += x
# ---- scenes: background photo + one graphic per line
BG = {"l1": "c08.jpg", "l2": "c06.jpg", "l3": "c13.jpg", "l4": "c11.jpg", "l5": "c10.jpg", "l6": "c16.jpg", "l7": "c14.jpg"}
_bg = {}
def bgimg(k):
    if k not in _bg:
        im = Image.open(PH + BG[k]).convert("RGB"); s = H / im.height; im = im.resize((int(im.width * s), H), Image.LANCZOS)
        x0 = (im.width - W) // 2; _bg[k] = im.crop((x0 - 60 if x0 > 60 else 0, 0, x0 + W + 60 if x0 > 60 else W, H))
    return _bg[k]
def frame_bg(k, tt):
    im = bgimg(k); z = 1.0 + 0.06 * tt / max(1, END[k] - START[k] + GAP)
    w, h = int(W * 1.0 / z), int(H / z); cx, cy = im.width // 2, H // 2
    f = im.crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2)).resize((W, H), Image.BILINEAR).convert("RGBA")
    g = Image.new("L", (1, H)); g.putdata([int(60 + 150 * (abs(y - H * 0.45) / (H * 0.55)) ** 1.2) for y in range(H)]); g = g.resize((W, H))
    f.alpha_composite(Image.composite(Image.new("RGBA", (W, H), (0, 0, 0, 255)), Image.new("RGBA", (W, H), (0, 0, 0, 0)), g)); return f
def box(d, xy, text, f, fg=DARK, bg=WHITE, anchor="mm", pad=(28, 16)):
    b = d.textbbox(xy, text, font=f, anchor=anchor); d.rectangle([b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]], fill=bg); d.text(xy, text, font=f, fill=fg, anchor=anchor); return b
def pop(tt, d=0.25): x = min(1, max(0, tt / d)); return 1 - (1 - x) ** 3
def graphic(k, tt, im):
    L = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(L); cy = 760
    if k == "l1":
        d.rectangle([140, cy - 190, 940, cy + 190], fill=(0, 108, 53)); d.text((540, cy - 40), "SAUDI", font=P(170), fill=WHITE, anchor="mm"); d.text((540, cy + 110), "TAKEOVER?", font=P(96), fill=WHITE, anchor="mm")
    elif k == "l2":
        box(d, (540, cy - 150), "MIKE KEEGAN REPORTS", P(50, "Bold"), WHITE, (30, 30, 34))
        box(d, (540, cy), "PRIVATE INVESTORS", P(74), DARK, YEL); box(d, (540, cy + 130), "+ FUNDS", P(74), DARK, YEL)
    elif k == "l3":
        b = box(d, (540, cy - 120), "NOT PIF", P(120), WHITE, RED); d.text((540, cy + 10), "(Newcastle's owners)", font=P(44, "Bold"), fill=WHITE, anchor="mm")
        if tt > 2.4: box(d, (540, cy + 150), "WHOLE CLUB OR A STAKE?", P(58), DARK, WHITE)
    elif k == "l4":
        d.rectangle([160, cy - 150, 920, cy + 150], fill=(138, 21, 56)); d.text((540, cy - 40), "QATAR", font=P(150), fill=WHITE, anchor="mm"); d.text((540, cy + 90), "STILL WATCHING", font=P(58), fill=WHITE, anchor="mm")
    elif k == "l5":
        d.text((540 + 8, cy - 20 + 8), "95 MIN", font=P(230), fill=(0, 0, 0), anchor="mm"); d.text((540, cy - 20), "95 MIN", font=P(230), fill=YEL, anchor="mm")
        box(d, (540, cy + 170), "KICK-OFF DELAYED", P(64), DARK, WHITE)
    elif k == "l6":
        d.text((540 + 8, cy - 60 + 8), "19th", font=P(260), fill=(0, 0, 0), anchor="mm"); d.text((540, cy - 60), "19th", font=P(260), fill=RED, anchor="mm")
        if tt > 1.4: box(d, (540, cy + 130), "GLAZERS: 2 STAY · 4 WANT OUT", P(50), DARK, WHITE)
    elif k == "l7":
        d.rectangle([140, cy - 170, 940, cy + 170], fill=(0, 108, 53)); d.text((540, cy - 50), "SAUDI OWNERS", font=P(96), fill=WHITE, anchor="mm"); d.text((540, cy + 80), "YES OR NO?", font=P(110), fill=YEL, anchor="mm")
    s = 0.85 + 0.15 * pop(tt); a = pop(tt, 0.18)
    if s < 0.999:
        L2 = L.resize((int(W * s), int(H * s)), Image.BILINEAR); L = Image.new("RGBA", (W, H)); L.alpha_composite(L2, ((W - L2.width) // 2, int(cy - cy * s)))
    if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(L)
def caption(im, T):
    cur = [w for w in words if w[2] <= T + 0.02]
    if not cur: return
    k = cur[-1][0]
    if T > END[k] + 0.25: return
    lw = [w for w in words if w[0] == k]; d = ImageDraw.Draw(im); f = P(62)
    # blocks of up to ~4-6 words, 2 lines max
    blocks, b = [], []
    for w in lw:
        b.append(w)
        if len(b) >= 6 or w[1][-1] in ".?,": blocks.append(b); b = []
    if b: blocks.append(b)
    blk = [bb for bb in blocks if bb[0][2] <= T + 0.02][-1]
    rows, row, x = [], [], 0; sp = d.textlength(" ", font=f)
    for w in blk:
        tw = d.textlength(w[1], font=f)
        if row and x + tw > 880: rows.append(row); row, x = [], 0
        row.append(w); x += tw + sp
    rows.append(row); y = 1300
    for r in rows:
        tw = sum(d.textlength(w[1], font=f) for w in r) + sp * (len(r) - 1); x = (W - tw) / 2
        d.rectangle([x - 22, y - 10, x + tw + 22, y + 82], fill=WHITE)
        for w in r:
            on = w[2] <= T + 0.02 and (w == r[-1] and w == blk[-1] or True)
            nxt = [ww for ww in lw if ww[2] > w[2]]
            hot = w[2] <= T < (nxt[0][2] if nxt else END[k])
            d.text((x, y), w[1], font=f, fill=GREEN if hot else DARK); x += d.textlength(w[1], font=f) + sp
        y += 102
def chrome(im, T):
    d = ImageDraw.Draw(im); box(d, (190, 330), "BREAKING", P(48), WHITE, RED, pad=(24, 12)); box(d, (W - 230, 330), "KNOWITBALL", P(44), DARK, GREEN, pad=(24, 12))
    d.text((540, 1810), "Source: Mike Keegan · photos: Getty Images", font=P(26, "Bold"), fill=(210, 210, 210), anchor="mm")
def render(fi):
    T = fi / FPS; k = [kk for kk, s, _ in segs if s - 0.12 <= T][-1] if T >= segs[0][1] - 0.12 else "l1"
    tt = T - START[k] + 0.12; im = frame_bg(k, max(0, tt)); graphic(k, tt, im); caption(im, T); chrome(im, T)
    if T < 0.12: pass
    return im.convert("RGB").tobytes()
if __name__ == "__main__":
    out = R + "/knowitball-utd-saudi.mp4"; N = int(TOTAL * FPS)
    sf.write(R + "/voice.wav", voice, SR)
    # music: the explainer bed, looped/cut to length, ducked under the voice
    bed, _ = sf.read("/home/user/Tierlist/.recordings/v31v7sfx/bed_B.wav"); bed = bed.mean(1) if bed.ndim > 1 else bed
    bed = np.tile(bed, 2)[: len(voice)]; env = np.convolve(np.abs(voice), np.ones(4800) / 4800, "same"); duck = np.where(env > 0.01, 10 ** (-17 / 20), 10 ** (-9 / 20))
    duck = np.convolve(duck, np.ones(9600) / 9600, "same"); f = int(1.5 * SR); bed[-f:] *= np.linspace(1, 0, f)
    mix = voice / np.abs(voice).max() * 0.7 + bed / np.abs(bed).max() * 0.7 * duck
    sf.write(R + "/mix.wav", mix, SR)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", R + "/mix.wav",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5", "-c:a", "aac", "-b:a", "192k",
                            "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
    for fi in range(N): enc.stdin.write(render(fi))
    enc.stdin.close(); enc.wait(); print(out, round(TOTAL, 2), "s")
