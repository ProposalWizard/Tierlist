#!/usr/bin/env python3
"""Render one where-are-they-now video and its cover from <folder>/video.json + <folder>/players.json.

  python3 render.py docs/marketing/videos/v66-ajax-where-now

Writes .recordings/<video>/<video>.mp4, cover.jpg, sheet.jpg (1 frame a second) and maskcheck.jpg.
Badges in video.json are names in .recordings/where-now-badges/ (e.g. "barcelona"), or "retired" / "free".
"""
import json, os, subprocess, sys

ROOT = "/home/user/Tierlist"
HERE = os.path.dirname(os.path.abspath(__file__))


def headroom(photo, spec, out, clear=0.33):
    """The hook covers the top ~560 px of 1920. If the highest head would sit under it, add a soft
    strip above the photo (its own top rows, stretched and blurred) and move every coordinate down."""
    from PIL import Image, ImageFilter
    im = Image.open(photo).convert("RGB")
    c0, c1 = spec.get("crop", [0, im.height])
    top = min(p["box"][1] for p in spec["players"]) - c0          # head top (box starts just above the face)
    hp = c1 - c0
    if top >= clear * hp:
        return photo
    pad = int((clear * hp - top) / (1 - clear)) + 1
    strip = im.crop((0, c0, im.width, c0 + max(8, hp // 12))).resize((im.width, pad), Image.BILINEAR)
    strip = strip.filter(ImageFilter.GaussianBlur(25))
    new = Image.new("RGB", (im.width, im.height + pad))
    new.paste(im, (0, pad)); new.paste(strip, (0, c0))
    for p in spec["players"]:
        p["chest"][1] += pad; p["box"][1] += pad; p["box"][3] += pad
        if "poly" in p:
            p["poly"] = [[x, y + pad] for x, y in p["poly"]]
    spec["crop"] = [c0, c1 + pad]
    path = os.path.join(out, "photo.padded.jpg")
    new.save(path, quality=95)
    print(f"added {pad}px headroom above the team")
    return path


def main():
    folder = os.path.abspath(sys.argv[1])
    name = os.path.basename(folder)
    v = json.load(open(os.path.join(folder, "video.json")))
    spec = json.load(open(os.path.join(folder, "players.json")))
    for p in spec["players"]:                       # badge names -> files
        b = p["badge"]
        if b not in ("retired", "free") and not b.endswith(".png"):
            p["badge"] = f"{ROOT}/.recordings/where-now-badges/{b}.png"
        assert p["badge"] in ("retired", "free") or os.path.exists(p["badge"]), p
    out = os.path.join(ROOT, ".recordings", name)
    os.makedirs(out, exist_ok=True)
    resolved = os.path.join(out, "players.resolved.json")
    json.dump(spec, open(resolved, "w"), indent=1)
    photo = os.path.join(ROOT, v["photo"])
    photo = headroom(photo, spec, out)
    json.dump(spec, open(resolved, "w"), indent=1)
    subprocess.run([sys.executable, os.path.join(HERE, "where_now.py"), "--photo", photo, "--players", resolved,
                    "--out", os.path.join(out, name + ".mp4"), "--hook", v["hook"], "--sub", v.get("sub", "WHERE ARE THEY NOW?"),
                    "--question", v.get("question", "WHO HAD THE BEST CAREER?"),
                    "--sheet", os.path.join(out, "sheet.jpg")], check=True)
    cov = [sys.executable, os.path.join(HERE, "cover.py"), "--photo", os.path.join(ROOT, v["photo"]),   # the cover uses the clean photo (no headroom strip)
           "--out", os.path.join(out, "cover.jpg"),
           "--line1", v["cover_line1"]]
    if v.get("cover_crop"):
        cov += ["--crop", v["cover_crop"]]
    subprocess.run(cov, check=True)


if __name__ == "__main__":
    main()
