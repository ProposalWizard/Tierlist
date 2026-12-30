#!/usr/bin/env python3
"""Measures the pictures models.mjs made: python3 scripts/lookcheck/models.py <dir> [how many on the worst sheet]
A thing is marked for: the inside of a surface showing (a hole or a face turned round), pinholes you see magenta through,
or bits that touch nothing. Marked = look at it; a pair of boots IS two bits."""
import json, sys, os
import cv2, numpy as np
from lookcheck import holes

d = sys.argv[1]; top = int(sys.argv[2]) if len(sys.argv) > 2 else 12
S, rows = 420, []
for x in json.load(open(f"{d}/list.json")):
    im = cv2.imread(f"{d}/{x['id']}.png")
    pic, chk = im[:S].astype(np.int16), im[S:]
    bg = (pic[..., 0] > 235) & (pic[..., 1] < 20) & (pic[..., 2] > 235)
    red = (chk[..., 2] > 200) & (chk[..., 0] < 60) & (chk[..., 1] < 60)
    ins, hs, loose, spots = [], 0, 0, []
    for k in range(4):
        s = slice(k * S, k * S + S)
        m, r = (~bg[:, s]).astype(np.uint8), red[:, s].astype(np.uint8)
        r = cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))  # (single pixels along an edge are the drawing, not the model)
        ins.append(100.0 * r.sum() / max(1, m.sum()))
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        full = np.zeros_like(m); cv2.drawContours(full, cs, -1, 1, -1)
        h = holes(((full == 1) & (m == 0)).astype(np.uint8)); hs += len(h)
        loose = max(loose, sum(1 for c in cs if cv2.contourArea(c) > 12) - 1)
        if r.sum():
            n, _, st, ce = cv2.connectedComponentsWithStats(r)
            b = 1 + int(np.argmax(st[1:, 4])); spots.append((int(st[b, 4]), k * S + int(ce[b][0]), int(ce[b][1])))
        spots += [(hw * hh, k * S + hx + hw // 2, hy + hh // 2) for hx, hy, hw, hh in h]
    rows.append({**x, "inside": round(max(ins), 2), "pinholes": hs, "loose": loose, "spot": max(spots) if spots else None, "score": max(ins) + hs * 0.5})
rows.sort(key=lambda r: -r["score"])
bad = [r for r in rows if r["inside"] > 0.4 or r["pinholes"] > 1]
for r in rows[:60]:
    if r in bad:
        print(f"{r['id'][:52]:52} inside {r['inside']:5.1f}%  pinholes {r['pinholes']:2}  bits {r['loose']}  {r['tris']} tris  {r['size']}")
print(f"{len(rows)} things, {len(bad)} to look at")
json.dump(rows, open(f"{d}/result.json", "w"))
out = []
for r in bad[:top]:
    im = cv2.imread(f"{d}/{r['id']}.png"); z = 190
    line = np.hstack([cv2.resize(im[:S], (z * 4, z), interpolation=cv2.INTER_AREA), cv2.resize(im[S:], (z * 4, z), interpolation=cv2.INTER_AREA)])
    _, x, y = r["spot"]; h = 45; x0, y0 = int(np.clip(x - h, 0, S * 4 - h * 2)), int(np.clip(y - h, 0, S - h * 2))
    big = [cv2.resize(im[y0 + o:y0 + o + h * 2, x0:x0 + h * 2], (z, z), interpolation=cv2.INTER_CUBIC) for o in (0, S)]
    line = np.hstack([line, *big]); bar = np.full((24, line.shape[1], 3), 40, np.uint8)
    cv2.putText(bar, f"{r['id']}: inside showing {r['inside']}%, pinholes {r['pinholes']}", (6, 17), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    out += [bar, line]
if out: cv2.imwrite(f"{d}/worst.jpg", np.vstack(out), [cv2.IMWRITE_JPEG_QUALITY, 85])
