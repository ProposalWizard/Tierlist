"""Puts finished pictures into the game: python finish.py <folder of scenes> <folder of grounds> [place …]
Copies them to public/mb/art/<place>/ and writes lib/mb/strips.ts: the colour at the foot of each layer, so what lies under it
carries straight on (and, in a room, the dark its walls go up into). Every place must be there before strips.ts is complete."""
import io, os, shutil, sys, re; from PIL import Image; import numpy as np
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../..")); A = f"{R}/public/mb/art"; sc, gr = sys.argv[1:3]
names = re.findall(r'S\("(\w+)", (\d)', open(f"{R}/lib/mb/scenes.ts").read()); only = sys.argv[3:]
for n in [n for n, _ in names] + ["clouds"]:
    if only and n not in only: continue
    for d in (sc, gr):
        for f in sorted(os.listdir(f"{d}/{n}")) if os.path.isdir(f"{d}/{n}") else []: os.makedirs(f"{A}/{n}", exist_ok=True); shutil.copy(f"{d}/{n}/{f}", f"{A}/{n}/{f}")
# under the open sky a tall thing may reach the top of its picture: there it melts into the air instead of being cut off straight
for n, room in names:
    if room == "1" or (only and n not in only): continue
    for l in ("far", "mid", "near"):
        for e in ("", "-s"):
            p = f"{A}/{n}/{l}{e}.webp"
            if not os.path.exists(p): continue
            im = np.asarray(Image.open(p).convert("RGBA")).copy(); h = im.shape[0]; k = int(h * 0.02)
            if im[k, :, 3].max() < 6: continue
            m = int(h * (0.22 if l == "near" else 0.16)); t = np.clip((np.arange(m) - 2) / (m - 2), 0, 1); im[:m, :, 3] = im[:m, :, 3] * (t * t * (3 - 2 * t))[:, None]; Image.fromarray(im).save(p, quality=82, alpha_quality=88, method=5, exact=True)
# the cracks and joints of the ground: deep, never black
for n, _ in names:
    if only and n not in only: continue
    p = f"{A}/{n}/soil.webp"
    if os.path.exists(p): im = np.asarray(Image.open(p).convert("RGB")).astype(float); l = im.mean(-1, keepdims=True); t = np.clip(l / 74, 0, 1); t = t * t * (3 - 2 * t); Image.fromarray((im * t + (im * 0.55 + im.mean((0, 1)) * 0.27) * (1 - t)).clip(0, 255).round().astype("uint8")).save(p, quality=84, method=5)
# the foot of each layer melts into one colour, the colour that carries on below it: no line where the picture ends
for n, _ in names:
    if only and n not in only: continue
    for l in ("far", "mid", "near"):
        for e in ("", "-s"):
            p = f"{A}/{n}/{l}{e}.webp"
            if not os.path.exists(p): continue
            im = np.asarray(Image.open(p).convert("RGBA")).astype(float); h = im.shape[0]; m = int(h * 0.14); q = im[-m:]; w = q[-max(3, m // 5):, :, 3:] + 1e-3; c = (q[-max(3, m // 5):, :, :3] * w).sum((0, 1)) / w.sum((0, 1)); t = (np.arange(m) / (m - 1))[:, None, None]; t = t * t * (3 - 2 * t); q[..., :3] = q[..., :3] * (1 - t) + c * t; Image.fromarray(im.round().astype("uint8")).save(p, quality=82, alpha_quality=88, method=5, exact=True)
def foot(p, top=False):
    if not os.path.exists(p): return None
    im = np.asarray(Image.open(p).convert("RGBA")).astype(float); q = im[:4] if top else im[-6:-1]; w = q[..., 3:] + 1e-3; c = (q[..., :3] * w).sum((0, 1)) / w.sum((0, 1)); return "#%02x%02x%02x" % tuple(int(round(v)) for v in c)
out = ["/** The colour at the top of each place's wall and at the foot of its three layers: written by tools/mb/art/finish.py. */", "export const STRIPS: Record<string, [string, string, string, string]> = {"]; miss = []
for n, _ in names:
    c = [foot(f"{A}/{n}/far-s.webp", True)] + [foot(f"{A}/{n}/{l}-s.webp") for l in ("far", "mid", "near")]
    if None in c: miss.append(n)
    else: out.append(f'  {n}: {str(c).replace(chr(39), chr(34))},')
open(f"{R}/lib/mb/strips.ts", "w").write("\n".join(out + ["};", ""])); print("missing:", " ".join(miss) or "none")
