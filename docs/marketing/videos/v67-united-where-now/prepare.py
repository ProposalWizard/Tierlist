#!/usr/bin/env python3
"""Draft players.json for a where-are-they-now video from its team photo (v63-v66).

  python3 prepare.py <video folder>            e.g. docs/marketing/videos/v66-ajax-where-now

Reads <folder>/video.json (photo path, crop, hook, the squad with each player's badge) and the photo.
Finds the faces (OpenCV), sorts them left to right and writes:
  <folder>/players.draft.json   chest / size / box / row per face, named in the order of
                                video.json "order" (left to right) when it is filled in, else "#1".."#n"
  .recordings/<video>/faces.jpg the photo with every face numbered: look at it, then fill "order"
                                and run again. Fix any wrong box by hand, save as players.json.
No polygon is drawn: build.py then cuts each player out with GrabCut (its v3 mask path).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = "/home/user/Tierlist"


def main():
    folder = os.path.abspath(sys.argv[1])
    name = os.path.basename(folder)
    v = json.load(open(os.path.join(folder, "video.json")))
    photo = os.path.join(ROOT, v["photo"])
    if not os.path.exists(photo):
        sys.exit(f"no photo yet: {photo}")
    import cv2
    im = Image.open(photo).convert("RGB")
    g = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2GRAY)
    cas = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    minf = max(24, im.height // 30)
    faces = cas.detectMultiScale(g, scaleFactor=1.08, minNeighbors=6, minSize=(minf, minf))
    faces = sorted([tuple(int(x) for x in f) for f in faces], key=lambda f: -f[2])[: v.get("n", 11) + 4]
    med = np.median([f[2] for f in faces]) if len(faces) else 0
    faces = [f for f in faces if 0.6 * med <= f[2] <= 1.6 * med]          # drop crowd faces and false hits
    faces = [f for f in faces if f[1] + f[3] / 2 < 0.6 * im.height]      # team photos: faces in the top 60 %
    faces = sorted(faces, key=lambda f: f[0])
    ys = [f[1] for f in faces]
    split = (min(ys) + max(ys)) / 2 if ys else 0
    two_rows = ys and (max(ys) - min(ys)) > 0.6 * med
    order = v.get("order") or []
    squad = {p["name"]: p for p in v["squad"]}
    out = []
    for i, (x, y, w, h) in enumerate(faces):
        cx = x + w / 2
        row = "back" if two_rows and y < split else "front"
        bottom = im.height - 1 if row == "front" else min(im.height - 1, int(y + 5.5 * h))
        nm = order[i] if i < len(order) else f"#{i + 1}"
        p = squad.get(nm, {})
        out.append(dict(name=nm, badge=p.get("badge", "?"), row=row,
                        chest=[int(cx), int(y + h * (1.95 if row == "front" else 1.75))],
                        size=int(w * 1.05),
                        box=[int(cx - 1.7 * w), int(y - 0.35 * h), int(cx + 1.7 * w), bottom]))
    spec = dict(crop=v.get("crop"), players=out, front_order=[p["name"] for p in out if p["row"] == "front"])
    if spec["crop"] is None:
        del spec["crop"]
    json.dump(spec, open(os.path.join(folder, "players.draft.json"), "w"), indent=1)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(ROOT + "/.recordings/fonts/Poppins-ExtraBold.ttf", max(18, int(med * 0.6)))
    for i, p in enumerate(out):
        x0, y0, x1, y1 = p["box"]
        d.rectangle(p["box"], outline=(255, 220, 0), width=3)
        cx, cy, s = p["chest"][0], p["chest"][1], p["size"]
        d.ellipse([cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2], outline=(0, 255, 255), width=3)
        d.text((x0 + 6, y0 + 4), f"{i + 1} {p['name'] if not p['name'].startswith('#') else ''}", font=f,
               fill=(255, 255, 0), stroke_width=3, stroke_fill=(0, 0, 0))
    os.makedirs(os.path.join(ROOT, ".recordings", name), exist_ok=True)
    chk = os.path.join(ROOT, ".recordings", name, "faces.jpg")
    im.save(chk, quality=90)
    print(f"{len(out)} faces (want {v.get('n', 11)}), rows: {'two' if two_rows else 'one'}")
    print("wrote", os.path.join(folder, "players.draft.json"), "and", chk)


if __name__ == "__main__":
    main()
