#!/usr/bin/env python3
"""
LOOK CHECK: a ruler for 3D people, so a change is measured and not only looked at (RUL-3D-036, Harry, 30 Dec 2026).

  python3 scripts/lookcheck/lookcheck.py before.png after.png out.jpg [--cells 6x3] [--name w5]

Both pictures: the SAME camera, size and light, on a plain background (the people test pages do this). A sheet of
several views is cut into --cells columns x rows and every view is judged by itself (front, 45, side, back).
Makes ONE picture, a row a view: before | after | outline (red = lost, green = gained) | where it changed | worst spot, big.
Prints, a view: how much of the outline still matches; how much thinner or fatter in the worst tenth of his height;
holes you can see through; loose bits not joined to him; how torn the edge is. Marks LOOK where a number is over its limit.
Exit 1 with --strict when any view is marked. It finds where to look; it never says a picture is good: a person looks at it.
Needs: pip install opencv-python-headless (free, Apache 2). Nothing here is in the game.
"""
import argparse, sys
import cv2, numpy as np

# Over these a view is marked. Set on our own pictures (README.md); a head turned on purpose needs --cells of its own.
LIMIT = {"width": 3.0, "holes": 0, "loose": 0, "torn": 0.15}


def shape(im):
    """The man as a solid shape, and the plain background seen THROUGH him (tears, gaps)."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.int16)
    h, w = lab.shape[:2]
    e = max(2, w // 100)
    edge = np.concatenate([lab[:e].reshape(-1, 3), lab[:, :e].reshape(-1, 3), lab[:, -e:].reshape(-1, 3)])
    m = (np.abs(lab - np.median(edge, 0)).max(2) > 9).astype(np.uint8)
    n, lab_, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n < 2:
        return m, np.zeros_like(m), 0
    big = 1 + int(np.argmax(st[1:, 4]))
    speck = max(6, h * w // 60000)
    loose = sum(1 for i in range(1, n) if i != big and st[i, 4] > speck and st[i, 1] > 1)
    man = (lab_ == big).astype(np.uint8)
    full = man.copy()
    cs, _ = cv2.findContours(man, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(full, cs, -1, 1, -1)
    gap = ((full == 1) & (man == 0)).astype(np.uint8)
    return full, gap, loose


def holes(gap):
    """Small gaps only: a tear. (The space between an arm and a body is big, and meant.)"""
    n, _, st, _ = cv2.connectedComponentsWithStats(gap, connectivity=4)
    s = gap.size
    return [tuple(int(v) for v in st[i, :4]) for i in range(1, n) if s / 60000 < st[i, 4] < s / 900]


def torn(m):
    """How much longer the edge is than the same edge smoothed: 0 = clean, 0.15 and up = spikes."""
    k = max(3, m.shape[0] // 60) | 1
    s = (cv2.GaussianBlur(m * 255, (k * 2 + 1, k * 2 + 1), 0) > 127).astype(np.uint8)
    L = lambda a: sum(cv2.arcLength(c, True) for c in cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_TC89_L1)[0])
    return L(m) / max(1.0, L(s)) - 1


def widths(a, b):
    """Change of width in tenths of his height, % (the outline's own rows, so an arm counts)."""
    ys = np.where(a.any(1))[0]
    if len(ys) < 20:
        return [0.0] * 10
    out = []
    for r in np.array_split(np.arange(ys[0], ys[-1] + 1), 10):
        wa, wb = a[r].sum(), b[r].sum()
        out.append(100.0 * (float(wb) - float(wa)) / max(1.0, float(wa)))
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("before"), p.add_argument("after"), p.add_argument("out")
    p.add_argument("--cells", default="1x1"), p.add_argument("--name", default=""), p.add_argument("--strict", action="store_true")
    o = p.parse_args()
    A, B = cv2.imread(o.before), cv2.imread(o.after)
    if A is None or B is None:
        sys.exit("cannot open a picture")
    if A.shape != B.shape:
        sys.exit(f"not the same size: {A.shape[1]}x{A.shape[0]} and {B.shape[1]}x{B.shape[0]} (same camera, please)")
    c, r = (int(v) for v in o.cells.split("x"))
    H, W = A.shape[0] // r, A.shape[1] // c
    rows, bad = [], 0
    T = 330
    fit = lambda im: cv2.copyMakeBorder(cv2.resize(im, (max(1, int(W * T / H)), T), interpolation=cv2.INTER_AREA), 0, 0, 3, 3, cv2.BORDER_CONSTANT, value=(20, 20, 20))
    for i in range(r * c):
        y, x = i // c * H, i % c * W
        a, b = A[y:y + H, x:x + W], B[y:y + H, x:x + W]
        ma, _, _ = shape(a)
        mb, gb, loose = shape(b)
        if not ma.any() and not mb.any():
            continue
        same = 100.0 * (ma & mb).sum() / max(1, (ma | mb).sum())
        ws = widths(ma, mb)
        k = int(np.argmax(np.abs(ws)))
        hs, t = holes(gb), torn(mb)
        why = [n for n, on in (("width", abs(ws[k]) > LIMIT["width"]), ("holes", len(hs) > LIMIT["holes"]), ("loose", loose > LIMIT["loose"]), ("torn", t > LIMIT["torn"])) if on]
        bad += bool(why)
        text = f"{o.name} view {i + 1}: outline {same:.1f}% the same, {'fatter' if ws[k] > 0 else 'thinner'} by {abs(ws[k]):.1f}% at {k * 10}-{k * 10 + 10}% down, {len(hs)} holes, {loose} loose bits, edge {t:.2f}" + (f"  LOOK: {', '.join(why)}" if why else "")
        print(text.strip())
        line = (cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)[..., None] * 0.35 + 120).repeat(3, 2).astype(np.uint8)
        line[(ma == 1) & (mb == 0)] = (40, 40, 235)
        line[(ma == 0) & (mb == 1)] = (60, 200, 60)
        for hx, hy, hw, hh in hs:
            cv2.rectangle(line, (hx - 8, hy - 8), (hx + hw + 8, hy + hh + 8), (0, 220, 255), max(2, H // 200))
        d = cv2.GaussianBlur(cv2.absdiff(a, b).max(2), (0, 0), max(1, H / 200))
        heat = cv2.applyColorMap(np.clip(d.astype(np.float32) * 2.2, 0, 255).astype(np.uint8), cv2.COLORMAP_TURBO)
        # the worst spot: a tear first, then where the outline moved most, then where the picture did
        s = H // 4
        odd = cv2.boxFilter(((ma ^ mb) * 255).astype(np.float32), -1, (s // 2, s // 2)) + d * 0.1
        cy, cx = np.unravel_index(int(np.argmax(odd)), odd.shape)
        if hs:
            cx, cy = hs[0][0] + hs[0][2] // 2, hs[0][1] + hs[0][3] // 2
        x0, y0 = int(np.clip(cx - s // 2, 0, max(0, W - s))), int(np.clip(cy - s // 2, 0, max(0, H - s)))
        big = np.hstack([cv2.resize(q[y0:y0 + s, x0:x0 + s], (T, T), interpolation=cv2.INTER_CUBIC) for q in (a, b)])
        row = np.hstack([fit(a), fit(b), fit(line), fit(heat), big])
        bar = np.full((30, row.shape[1], 3), (30, 30, 150) if why else (45, 45, 45), np.uint8)
        cv2.putText(bar, text.strip(), (8, 21), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (255, 255, 255), 1, cv2.LINE_AA)
        rows.append(np.vstack([bar, row]))
    if not rows:
        sys.exit("nobody found: is the background plain?")
    cv2.imwrite(o.out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(f"{len(rows)} views, {bad} to look at -> {o.out}")
    sys.exit(1 if o.strict and bad else 0)


if __name__ == "__main__":
    main()
