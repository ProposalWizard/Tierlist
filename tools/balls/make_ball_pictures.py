"""THE BIG PICTURES OF THE FOUR STAR PASS MATCH BALLS (list item O37, 25 Dec 2026).

The "where do you strike it" screen and the first-person dribble show a big picture of the ball: public/star/ball.webp
(560 x 560, a real leather ball, our own word on it). This makes the same picture for each ball you can win, so the
ball you strike is the ball you see in the match:

  scuffed, golden   the leather of the plain ball itself, in other colours (its light, seams and stitching stay)
  star, european    the plain ball's round shape, light and black edge, with eight stars stitched on instead of the
                    dark panels, the same stars as the 3D ball (lib/star/three3d/realBall.ts STAR_AT)

    python3 tools/balls/make_ball_pictures.py [only,these]      -> public/star/balls/<design>-ball.webp
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public/star/ball.webp"
OUT = ROOT / "public/star/balls"
OUT.mkdir(parents=True, exist_ok=True)
N = 560
plain = Image.open(SRC).convert("RGBA")
A = np.asarray(plain).astype(np.float64) / 255
rgb, alpha = A[..., :3], A[..., 3:]
lum = rgb @ np.array([0.299, 0.587, 0.114])

yy, xx = np.mgrid[0:N, 0:N]
# the leather sits inside a black ring: its middle and radius, measured off the picture
CX, CY, R = 279.5, 279.5, 266.0
u, v = (xx - CX) / R, (CY - yy) / R
rr = np.hypot(u, v)
inside = np.clip((1 - rr) * R + 0.5, 0, 1)            # 1 on the ball, soft at its edge
z = np.sqrt(np.clip(1 - rr ** 2, 0, 1))


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def noise(freq, seed, octaves=3):
    """Smooth random patches, 0..1."""
    rng = np.random.default_rng(seed)
    out, amp, tot = np.zeros((N, N)), 1.0, 0.0
    for o in range(octaves):
        f = max(2, int(freq * 2 ** o))
        g = Image.fromarray((rng.random((f + 3, f + 3)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)
        out += np.asarray(g).astype(np.float64) / 255 * amp
        tot += amp
        amp *= 0.5
    return out / tot


def save(name, colour):
    """Colour on the ball, the black ring outside it, the plain picture's own see-through edge."""
    ring = np.zeros(3) + 0.02
    img = colour * inside[..., None] + ring * (1 - inside[..., None])
    out = np.concatenate([np.clip(img, 0, 1), alpha], axis=2)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT / f"{name}-ball.webp", quality=90, method=6)
    print(name, (OUT / f"{name}-ball.webp").stat().st_size // 1024, "KB")


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


# how dark panel and seam the plain ball is, pixel by pixel (0 white leather, 1 black)
dark = 1 - smooth(lum, 0.16, 0.62)
leather = np.clip(lum / 0.9, 0, 1.12)                    # the white leather's own light and shade


def soft(a, px):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(px))).astype(np.float64) / 255


def scuffed():
    """An old ball: yellowed leather, brown worked into the seams, the black worn off along the panels' edges."""
    white = np.array([0.885, 0.835, 0.725]) * leather[..., None]
    black = np.array([0.20, 0.185, 0.18]) + (lum[..., None] - 0.1) * 0.55
    c = mix(white, black, dark)
    near = soft(dark, 10)                                    # near a seam or a panel's edge
    fine, wide = noise(34, 21, 2), noise(4, 7, 2)
    # dirt: deepest along the seams and low on the ball, thin everywhere else
    mud = np.clip(0.75 * smooth(near, 0.02, 0.35) * smooth(fine, 0.25, 0.7) + 0.42 * smooth(wide, 0.42, 0.8) * smooth(fine, 0.2, 0.75) + 0.22 * smooth(-v, -0.2, 0.9), 0, 1)
    c = mix(c, c * np.array([0.70, 0.585, 0.42]), mud * (1 - dark) * 0.85)
    # the black gone at the edges of its panels, and in a few rubbed places
    bare = smooth(1 - near, 0.10, 0.55) * smooth(fine, 0.34, 0.62) + 0.55 * smooth(noise(11, 40, 2), 0.60, 0.74) * smooth(fine, 0.36, 0.6)
    c = mix(c, np.array([0.60, 0.555, 0.50]) * np.clip(0.80 + 0.5 * lum[..., None], 0, 1.1), np.clip(bare, 0, 1) * dark * 0.72)
    s = Image.new("L", (N * 2, N * 2), 0)
    d = ImageDraw.Draw(s)
    rng = np.random.default_rng(11)
    for _ in range(46):
        a, q, ln = rng.uniform(0, 6.28), 500 * np.sqrt(rng.random()), rng.uniform(20, 110)
        x, y, t = N + np.cos(a) * q, N + np.sin(a) * q, rng.uniform(0, 3.14)
        for k in range(int(rng.integers(1, 4))):              # a graze is a few lines side by side
            o = k * 5
            d.line([x - np.sin(t) * o, y + np.cos(t) * o, x + np.cos(t) * ln - np.sin(t) * o, y + np.sin(t) * ln + np.cos(t) * o], fill=int(rng.uniform(50, 150)), width=1)
    s = np.asarray(s.resize((N, N), Image.LANCZOS)).astype(np.float64) / 255
    c = mix(c, np.array([0.42, 0.36, 0.28]) + 0 * c, s * (1 - dark) * 0.8)
    c = mix(c, np.array([0.66, 0.62, 0.57]) + 0 * c, s * dark * 0.8)
    save("scuffed", c)


def golden():
    """Polished gold: what a shiny ball mirrors (a bright sky, a dark line of stands, a warm floor) in two golds."""
    ry, rx = 2 * z * v, 2 * z * u                             # where each point's mirror looks
    sky = smooth(ry, -0.02, 0.85)
    stands = np.exp(-((ry + 0.10 + 0.10 * rx) / 0.17) ** 2) * smooth(z, 0.12, 0.6)
    env = 0.66 + 0.42 * sky + 0.10 * smooth(-ry, 0.2, 0.9) - 0.30 * stands
    env *= 1 - 0.34 * smooth(rr, 0.80, 1.0)
    hi = np.array([1.0, 0.80, 0.34]) * env[..., None] * np.clip(0.50 + 0.52 * leather[..., None], 0, 1.05)
    lo = np.array([0.74, 0.46, 0.085]) * env[..., None] * (0.82 + 1.5 * np.clip(lum[..., None] - 0.05, 0, 0.35))
    c = mix(hi, lo, dark)
    seam = np.clip(dark - soft(dark, 7) * 1.25, 0, 1) * 1.3   # thin dark lines only, not the panels
    c = mix(c, np.array([0.36, 0.20, 0.03]) + 0 * c, np.clip(seam, 0, 0.85))
    spec = np.clip(-0.44 * u + 0.60 * v + 0.67 * z, 0, 1)
    c = c + (np.array([1.0, 0.97, 0.84]) * (0.75 * spec ** 60 + 0.20 * spec ** 10)[..., None])
    rim = np.clip((rr - 0.86) / 0.14, 0, 1) ** 2 * np.clip(0.4 + 0.7 * (u - v), 0, 1)
    c = c + np.array([1.0, 0.80, 0.40]) * rim[..., None] * 0.34
    save("golden", c)


# ── the star balls ──
def star_at(x, y, inner=0.46):
    """The same star as lib/star/ballDesign.ts starAt: above 0 inside."""
    step = np.pi / 5
    a = np.abs(np.mod(np.arctan2(x, y) + step, 2 * step) - step)
    r = np.hypot(x, y)
    qx, qy = r * np.cos(a), r * np.sin(a)
    px, py = inner * np.cos(step) - 1, inner * np.sin(step)
    return (px * qy - py * (qx - 1)) / np.hypot(px, py)


def star_frames():
    out = []
    for sy in (1, -1):
        for k in range(4):
            lon, lat = np.pi / 4 + k * np.pi / 2, sy * 0.6155
            n = np.array([np.cos(lat) * np.cos(lon), np.sin(lat), np.cos(lat) * np.sin(lon)])
            up = np.array([-n[1] * n[0], 1 - n[1] ** 2, -n[1] * n[2]]) * sy
            up /= np.linalg.norm(up)
            out.append((n, up, np.cross(n, up)))
    return out


def turned():
    """Each pixel's point on the ball, with the ball turned so one star faces you, a little low and right of the middle."""
    d = np.stack([u, v, z], axis=-1)
    n0, up0, side0 = star_frames()[0]
    # the frame that puts star 0 at `face`, leaning
    face = np.array([0.17, -0.12, 0.0]); face[2] = np.sqrt(1 - face[0] ** 2 - face[1] ** 2)
    t = np.radians(-14)
    upw = np.array([np.sin(t), np.cos(t), 0]); upw -= face * (upw @ face); upw /= np.linalg.norm(upw)
    sidew = np.cross(face, upw)
    M = np.outer(n0, face) + np.outer(up0, upw) + np.outer(side0, sidew)
    return d @ M.T


def starry(name, ball, star, line, word):
    p = turned()
    best = np.full((N, N), -2.0)
    e = np.full((N, N), -1.0)
    for n, up, side in star_frames():
        s = p @ n
        q = s > best
        with np.errstate(divide="ignore", invalid="ignore"):
            f = np.where(s > 0.2, star_at((p @ side) / s / 0.5, (p @ up) / s / 0.5), -1.0)
        e = np.where(q, f, e)
        best = np.where(q, s, best)
    # seams: a line where two stars' pieces meet (half way between them)
    ss = np.sort(np.stack([p @ n for n, _, _ in star_frames()], axis=-1), axis=-1)
    gap = ss[..., -1] - ss[..., -2]
    # leather: a fine grain
    grain = (noise(170, 3, 1) - 0.5) * 0.045 + (noise(60, 4, 2) - 0.5) * 0.022
    light = np.clip(0.70 + 0.34 * (-0.40 * u + 0.60 * v + 0.62 * z), 0, 1.06)
    light *= 1 - 0.38 * smooth(rr, 0.72, 1.0)
    c = np.ones((N, N, 3)) * np.array(ball)
    inn, edge = smooth(e, -0.012, 0.012), smooth(e, -0.075, -0.055)
    c = mix(c, np.array(line) + 0 * c, edge * 0.9)
    c = mix(c, np.array(star) + 0 * c, inn)
    c = c * light[..., None] + grain[..., None]
    # the stitched groove round each star and along the seams: a dark line, a lit lip under it
    groove = np.exp(-((e + 0.034) / 0.011) ** 2)
    c *= 1 - 0.45 * groove[..., None]
    c *= 1 - 0.55 * np.exp(-(gap / 0.0085) ** 2)[..., None]
    lip = np.exp(-((gap - 0.021) / 0.010) ** 2)
    c += 0.05 * lip[..., None]
    spec = np.clip(-0.42 * u + 0.60 * v + 0.68 * z, 0, 1)
    c += (0.15 * spec ** 26 + 0.05 * spec ** 7)[..., None]
    c *= np.clip(0.35 + (1 - rr) * 12, 0, 1)[..., None] * 0.18 + 0.82
    img = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8))
    # our word, where the plain ball has it
    font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", 23)
    lay = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    tw = d.textlength("KNOWITBALL", font=font)
    d.text((word[0] - tw / 2, word[1]), "KNOWITBALL", font=font, fill=tuple(int(x * 255) for x in word[2]) + (235,))
    lay = lay.rotate(word[3], center=(word[0], word[1]), resample=Image.BICUBIC)
    img.paste(lay, (0, 0), lay)
    save(name, np.asarray(img).astype(np.float64) / 255)


if __name__ == "__main__":
    want = sys.argv[1].split(",") if len(sys.argv) > 1 else ["scuffed", "star", "european", "golden"]
    if "scuffed" in want: scuffed()
    if "golden" in want: golden()
    if "star" in want: starry("star", (0.965, 0.97, 0.975), (0.06, 0.105, 0.26), (0.62, 0.66, 0.75), (338, 112, (0.05, 0.07, 0.14), 6))
    if "european" in want: starry("european", (0.115, 0.20, 0.47), (0.975, 0.98, 0.99), (0.44, 0.52, 0.74), (338, 112, (0.93, 0.95, 1.0), 6))
