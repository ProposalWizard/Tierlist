"""The Dam's far view: a real clear morning sky, and in front of it snow mountains worked out from noise (no photo of them).

   python dam_sky.py PACKS WORK [width]     writes WORK/out/dam_sky.png (and dam_sky.npy, linear light, for the bake)

For every direction a ray walks out over the heights from 1.2 to 14 km and takes the first thing it meets. All the way
round, from -6 to 62 degrees up, squeezed y = x / (1 + x) like the other worlds.
"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from PIL import Image
import sky

PACKS, WORK = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 4096; PACK = "hdri_qwantani_morning_puresky"
G = json.load(open(f"{ROOT}/lib/toss/sets/dam.json")); AZ, EL = (np.radians(G["sun"][k]) for k in ("az", "el")); SUN = np.array([np.sin(AZ) * np.cos(EL), np.sin(EL), -np.cos(AZ) * np.cos(EL)])
R = np.random.default_rng(11); PERM = R.permutation(512); GR = R.uniform(-1, 1, (512, 2)); GR /= np.linalg.norm(GR, axis=1, keepdims=True)
def noise(x, y): # smooth noise, -1..1
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; h = lambda a, b: GR[PERM[(PERM[a & 511] + b) & 511]]; d = lambda a, b: (lambda g: g[..., 0] * (u - a) + g[..., 1] * (v - b))(h(i + a, j + b)); q = lambda t: t * t * t * (t * (t * 6 - 15) + 10); U, V = q(u), q(v)
    return 1.5 * ((d(0, 0) * (1 - U) + d(1, 0) * U) * (1 - V) + (d(0, 1) * (1 - U) + d(1, 1) * U) * V)
def height(x, z, oct=9): # ridges: sharp crests, worn valleys
    x = x + 260 * noise(x / 1700, z / 1700 + 9); z = z + 260 * noise(x / 1700 + 5, z / 1700); a, f, s, w = 1.0, 1 / 3100, 0, 1
    for k in range(oct): n = 1 - np.abs(noise(x * f + 3.1 * k, z * f - 1.7 * k)); n = n * n * w; w = np.clip(n * 1.9, 0, 1); s = s + n * a; a *= .5; f *= 2.03
    return s
D = np.hypot
def ground(x, z, oct=9):
    r = D(x, z); far = np.clip((r - 1000) / 3800, 0, 1); far = far * far * (3 - 2 * far); return -60 + 620 * np.clip((r - 900) / 1600, 0, 1) ** 1.2 * .18 + height(x, z, oct) * (150 + 1150 * far * (1 - .46 * np.clip((x * SUN[0] + z * SUN[2]) / (r * np.cos(EL)), 0, 1) ** 9)) # a gap where the sun comes up

top, bottom = 62.0, -6.0; H = round(W * (top - bottom) / 360); az = np.radians(((np.arange(W) + .5) / W - .5) * 360); el = top - (np.arange(H) + .5) / H * (top - bottom)
A, E = np.meshgrid(np.degrees(az), el); sky.SUN_EL = None; photo = sky.load_hdr(PACKS, PACK); L = photo.sum(-1); v, u = np.unravel_index(np.argmax(L), L.shape); sky.SUN_U = (u + .5) / L.shape[1]; sel = 90 - (v + .5) / L.shape[0] * 180; print("its own sun:", sky.SUN_U, sel)
sky.rows_for = lambda e: np.maximum(np.asarray(e, float), .6)
base = sky.sample(photo, A, E, G["sun"]["az"]); lum = lambda c: (c @ np.array([.2126, .7152, .0722]))[..., None]
m = lum(base); base = base * np.minimum(1, np.percentile(m, 99) * 1.1 / np.maximum(m, 1e-6)) # its own sun out: ours is drawn
base = base / np.median(m); up = np.clip(E / 50, 0, 1)[..., None]; base = lum(base) + (base - lum(base)) * 1.12; base = base * (np.array([1.06, .99, .93]) * (1 - up) ** 3 + np.array([.80, .96, 1.12]) * (1 - (1 - up) ** 3))

dist = np.geomspace(1000, 14500, 900); hx, hz = np.sin(az)[:, None] * dist, -np.cos(az)[:, None] * dist; Y = ground(hx, hz, 7); ang = np.degrees(np.arctan2(Y - 12, dist[None])); cm = np.maximum.accumulate(ang, 1)
col = base.copy(); hit = np.zeros((H, W), bool); DI = np.zeros((H, W))
for i in range(W):
    j = np.searchsorted(cm[i], el, side="left"); ok = j < len(dist); hit[:, i] = ok; k = np.clip(j, 1, len(dist) - 1); a0, a1 = cm[i, k - 1], ang[i, k]; f = np.clip((el - a0) / np.maximum(a1 - a0, 1e-6), 0, 1); DI[:, i] = dist[k - 1] + (dist[k] - dist[k - 1]) * f
rr, cc = np.nonzero(hit); d = DI[rr, cc]; x, z = np.sin(az[cc]) * d, -np.cos(az[cc]) * d; e = 5 + d * .0016; y = ground(x, z); nx, nz = (ground(x - e, z) - ground(x + e, z)) / (2 * e), (ground(x, z - e) - ground(x, z + e)) / (2 * e); n = np.stack([nx, np.ones_like(nx), nz], -1); n /= np.linalg.norm(n, axis=1, keepdims=True)
seen = np.ones(len(d)) # does the sun get there?
for s in np.geomspace(40, 3600, 26): seen = np.minimum(seen, np.clip((y + SUN[1] * s + 14 - ground(x + SUN[0] * s, z + SUN[2] * s, 5)) / (8 + s * .05), 0, 1))
g1 = noise(x / 90, z / 90) + .5 * noise(x / 37, z / 37) + .3 * noise(x / 15, z / 15); steep = 1 - n[:, 1]; snow = np.clip((y - 330 + 150 * g1 * .6 - 1500 * np.clip(steep - .36 + .10 * g1, 0, 1)) / 70, 0, 1); wood = np.clip((250 - y + 90 * g1) / 60, 0, 1) * np.clip((.42 - steep) / .12, 0, 1)
rock = np.array([.115, .112, .118]) * (1 + .35 * g1[:, None]); alb = rock * (1 - wood[:, None]) + np.array([.022, .036, .026]) * (1 + .5 * noise(x / 9, z / 9)[:, None]) * wood[:, None]; alb = alb * (1 - snow[:, None]) + np.array([.80, .84, .90]) * snow[:, None]
nl = np.clip(n @ SUN, 0, 1) * seen; lit = alb * (nl[:, None] * np.array([2.9, 2.35, 1.85]) + (.45 + .35 * n[:, 1:2]) * np.array([.50, .66, .98]))
k = 1 - np.exp(-(d / 9800) ** 1.15 - .30 * np.exp(-np.clip(y + 20, 0, None) / 120)); b = base[np.argmin(np.abs(el - 30))]; q = np.exp(-.5 * (np.arange(-W // 8, W // 8 + 1) / (W / 26)) ** 2); q /= q.sum(); b = np.stack([np.convolve(np.concatenate([b[-W // 8:, c], b[:, c], b[:W // 8 + (1 if W // 8 * 2 < len(q) - 1 else 0), c]]), q, 'valid')[:W] for c in range(3)], -1); hz0 = b[cc]; side = np.clip(np.sin(az[cc]) * SUN[0] - np.cos(az[cc]) * SUN[2], 0, 1)[:, None]; haze = hz0 * (.72 + .2 * side); col[rr, cc] = lit * (1 - k[:, None]) + haze * k[:, None]
col[H - 1 - np.arange(round(H * .05))] = col[H - round(H * .05) - 1]; print("mountains up to", (cm.max(1)).max().round(1), "degrees", cm[:, -1].mean().round(1))
np.save(f"{WORK}/out/dam_sky.npy", col[::2, ::2].astype(np.float32)); y = col / (1 + col); y = np.where(y <= .0031308, y * 12.92, 1.055 * np.maximum(y, 1e-9) ** (1 / 2.4) - .055); Image.fromarray((np.clip(y, 0, 1) * 255).round().astype(np.uint8)).save(f"{WORK}/out/dam_sky.png"); print("sky", W, H)
