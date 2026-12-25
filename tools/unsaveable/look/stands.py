"""A stadium behind the goal, far out of focus: thousands of soft light discs. numpy only."""
import numpy as np, colorsys
def stands(W=1720, H=1500, seed=5, mood="night", horizon=0.30):
    """Returns linear light, H x W x 3, bottom of the picture = pitch level. horizon = the share taken by the wall and boards."""
    r = np.random.default_rng(seed); img = np.zeros((H, W, 3), np.float32); yy = np.linspace(1, 0, H)[:, None]; xx = np.linspace(-1, 1, W)[None]
    pal = {"night": dict(sky=(0.004, 0.010, 0.028), top=(0.0012, 0.003, 0.010), seat=(0.012, 0.026, 0.062), crowd=[(1.0, .86, .70), (.72, .84, 1.0), (1, 1, 1), (.35, .55, 1.0), (1, .55, .35)], lamp=(.86, .94, 1.0), lift=1.0),
           "gold": dict(sky=(0.95, 0.42, 0.13), top=(0.10, 0.12, 0.26), seat=(0.10, 0.050, 0.032), crowd=[(1.0, .75, .5), (1, .6, .35), (1, .9, .8), (.55, .45, .6), (1, .4, .25)], lamp=(1.0, .82, .55), lift=1.7),
           "day": dict(sky=(0.42, 0.66, 0.95), top=(0.10, 0.30, 0.72), seat=(0.10, 0.16, 0.26), crowd=[(1, .95, .9), (.8, .88, 1), (1, .3, .25), (.25, .45, .95), (1, .85, .4)], lamp=(1, 1, 1), lift=1.8)}[mood]
    roof = 0.74 + 0.10 * xx ** 2                             # a bowl: the roof line rises to the sides
    t = np.clip((yy - 0.62) / 0.38, 0, 1); sky = np.array(pal["sky"])[None, None] * (1 - t[..., None]) + np.array(pal["top"])[None, None] * t[..., None]
    inside = np.clip((roof - yy) / 0.02, 0, 1)[..., None]
    shade = (0.35 + 0.9 * np.clip((yy - 0.05) / 0.6, 0, 1))[..., None]
    img += sky * (1 - inside) + np.array(pal["seat"])[None, None] * shade * inside
    def disc(cx, cy, rad, col, soft=0.10, ring=0.25):
        x0, x1, y0, y1 = int(max(0, cx - rad - 2)), int(min(W, cx + rad + 3)), int(max(0, cy - rad - 2)), int(min(H, cy + rad + 3))
        if x1 <= x0 or y1 <= y0: return
        Y, X = np.mgrid[y0:y1, x0:x1]; d = np.hypot(X - cx, Y - cy) / rad
        a = np.clip((1 - d) / soft, 0, 1) * (1 - ring + ring * np.clip(d, 0, 1) ** 4); img[y0:y1, x0:x1] += a[..., None] * np.array(col, np.float32)
    # the crowd: small dim discs, thick, in tiers
    n = 5200
    for i in range(n):
        x = r.uniform(-1, 1); y = r.uniform(0.115, 0.72 + 0.09 * x * x)
        tier = abs((y * 1.0 + 0.03 * x * x) % 0.19 - 0.005)
        if tier < 0.018: continue
        c = np.array(pal["crowd"][r.integers(len(pal["crowd"]))]); k = r.gamma(1.1, 0.021) * pal["lift"]
        disc((x + 1) / 2 * W, (1 - y) * H, r.uniform(11, 19), c * k)
    for i in range(70):                                     # phones and lamps in the stand
        x = r.uniform(-1, 1); y = r.uniform(0.2, 0.70); disc((x + 1) / 2 * W, (1 - y) * H, r.uniform(12, 20), np.array(pal["lamp"]) * r.uniform(.2, .75))
    # the strip of lamps under the roof
    if mood != "day":
        for x in np.linspace(-1.02, 1.02, 34): y = 0.735 + 0.10 * x * x; disc((x + 1) / 2 * W, (1 - y) * H, 17, np.array(pal["lamp"]) * r.uniform(1.0, 1.9))
    if mood == "night":                                      # two floodlights, five by four
        for sx in (-1, 1):
            for a in range(5):
                for b in range(4): disc((sx * 0.70 + 1) / 2 * W + (a - 2) * 40 + b * 5 * sx, (1 - 0.915) * H + (b - 1.5) * 38, 23, np.array(pal["lamp"]) * 7.0, ring=.1)
    # the boards round the pitch: long soft bars of light
    y0, y1 = 0.018, 0.078; band = np.clip((yy - y0) / 0.012, 0, 1) * np.clip((y1 - yy) / 0.012, 0, 1)
    cols = {"night": [(.03, .20, .95), (.05, .42, 1.0), (.03, .20, .95), (.03, .16, .85), (.05, .42, 1.0), (.03, .20, .95)], "gold": [(.9, .95, 1), (.9, .25, .1), (.1, .3, .8), (.95, .7, .1), (.9, .95, 1)], "day": [(.95, .97, 1), (.05, .3, .9), (.95, .97, 1), (.9, .1, .12), (.95, .97, 1)]}[mood]
    k = np.linspace(0, len(cols) * 1.0, W); w = np.zeros((W, 3), np.float32); e = np.linspace(0, W, len(cols) + 1)
    for i, c in enumerate(cols): m = np.clip((np.arange(W) - e[i]) / 26, 0, 1) * np.clip((e[i + 1] - np.arange(W)) / 26, 0, 1); w += m[:, None] * np.array(c, np.float32)
    img = img * (1 - 0.9 * band[..., None]) + band[..., None] * w[None] * {"night": .20, "gold": .5, "day": .8}[mood]
    img *= (1 - 0.75 * np.clip((0.016 - yy) / 0.01, 0, 1))[..., None]
    # glow round the bright parts
    small = img[::6, ::6]; g = np.zeros_like(small); hot = np.clip(small - .15, 0, 9)
    def blur(a, s):
        k = np.arange(-int(3 * s), int(3 * s) + 1); k = np.exp(-(k / s) ** 2 / 2); k /= k.sum(); p = len(k) // 2
        for ax in (0, 1):
            q = np.pad(a, [(p, p) if i == ax else (0, 0) for i in range(3)], mode="edge"); a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), ax, q)
        return a
    for s, w_ in ((6, .22), (18, .16), (40, .13)): g += w_ * blur(hot, s)
    yi = np.linspace(0, small.shape[0] - 1.001, H); xi = np.linspace(0, small.shape[1] - 1.001, W); y0_, x0_ = yi.astype(int), xi.astype(int); fy, fx = (yi - y0_)[:, None, None], (xi - x0_)[None, :, None]
    G = (g[y0_][:, x0_] * (1 - fx) + g[y0_][:, x0_ + 1] * fx) * (1 - fy) + (g[y0_ + 1][:, x0_] * (1 - fx) + g[y0_ + 1][:, x0_ + 1] * fx) * fy
    return img + G
if __name__ == "__main__":
    import sys
    from PIL import Image
    out = []
    for m in ("night", "gold", "day"): a = stands(mood=m); out.append(np.clip(a / (1 + a * .4), 0, 1) ** (1 / 2.2))
    Image.fromarray((np.hstack(out)[::3, ::3] * 255).astype(np.uint8)).save(sys.argv[1])
