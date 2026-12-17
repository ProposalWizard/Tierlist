#!/usr/bin/env python3
"""Hold our video against its reference, measure by measure. THE GATE.

Harry, 17 Dec 2026: "Why does this happen our breakdown system is clearly not
working if you can get a video that wildly wrong no?" We showed him a remake
judged by stills alone. Stills hide motion, brightness and pace. Before any
remake or reference-based video goes to Harry, run this and read every flag.

Run:
    python3 scripts/screen-video/compare.py <reference> <ours> [--also <ref2>] [--out compare.md]

<reference> / <ours> are videos or their measures.json. A video without fresh
measures is measured first (measure.py). Writes:
    compare.md          every measure side by side, FLAG where ours is more than
                        25% off the reference, a 10-part timeline, the colours
    compare-strip.jpg   matched moments: frames at the same share of each video
                        (5%, 15% ... 95%), reference above ours, each labelled
Exit code 0; with --strict, 1 when anything is flagged.
"""
import argparse
import io
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure  # noqa: E402

OFF = 0.25
# (path, label, floor: smallest absolute gap worth a flag, what "ours higher" means, what "ours lower" means)
ROWS = [
    ("Pace", None),
    ("pace.cuts_per_min", "Cuts per minute", 1.0, "faster cutting", "slower cutting"),
    ("pace.jumps_per_min", "Jumps per minute (cuts + in-place changes)", 1.0, "more happening", "LESS HAPPENS: fewer changes of any kind"),
    ("pace.shot_median_s", "Shot length, median (s)", 0.3, "shots held longer", "shots shorter"),
    ("pace.shot_p75_s", "Shot length, 75th pct (s)", 0.4, "long shots longer", "long shots shorter"),
    ("sameness.look_changes_per_min", "Look changes per minute", 1.0, "the look changes more", "the look changes less: cuts feel slower"),
    ("sameness.same_look_cuts_share", "Same-look cuts (share)", 0.05, "more cuts to the same background", "fewer same-look cuts"),
    ("sameness.look_run_median_s", "Same-look run, median (s)", 0.4, "one look stays up longer", "looks change sooner"),
    ("sameness.share_time_in_runs_of_3plus", "Time in 3+ same-look runs", 0.05, "long stretches of one look", "fewer long same-look stretches"),
    ("Motion", None),
    ("motion.mean_diff", "Motion inside shots, mean", 0.004, "more movement", "LESS MOVEMENT inside shots"),
    ("motion.shot_motion_median", "Motion, median shot", 0.003, "more movement", "LESS MOVEMENT in a typical shot"),
    ("motion.near_static_share", "Near-static looks (share)", 0.05, "MORE STILL PICTURES", "fewer still pictures"),
    ("motion.frozen_shots_share", "Frozen shots (share)", 0.05, "MORE FROZEN SHOTS", "fewer frozen shots"),
    ("Light and colour", None),
    ("light.brightness_median", "Brightness, median", 0.03, "brighter", "DARKER"),
    ("light.brightness_p10", "Brightness, darkest 10%", 0.03, "darkest frames lighter", "darkest frames darker"),
    ("light.dark_share", "Near-black looks (share)", 0.05, "MORE NEAR-BLACK FRAMES", "fewer near-black frames"),
    ("light.value_median", "Brightness, brightest channel (HSV V)", 0.03, "brighter", "DARKER"),
    ("light.chroma_median", "Colour strength (chroma)", 0.02, "stronger colour", "WEAKER COLOUR"),
    ("light.saturation_median", "Saturation (HSV)", 0.03, "more saturated", "less saturated"),
    ("light.contrast_median", "Contrast", 0.02, "more contrast", "flatter"),
    ("Faces and text", None),
    ("faces.face_share", "Face on screen (share of seconds)", 0.05, "more face", "LESS FACE"),
    ("faces.big_face_share", "Big face, 30%+ of height (share)", 0.05, "more big face", "LESS BIG FACE"),
    ("faces.face_area_pct_mean", "Face size, % of frame", 1.0, "bigger face", "SMALLER FACE"),
    ("text.text_area_pct_median", "Text area, % of frame (heuristic)", 0.3, "more text", "less text"),
    ("text.frames_with_text_share", "Frames with text (heuristic)", 0.05, "more text frames", "fewer text frames"),
]


def get(m, path):
    v = m
    for k in path.split("."):
        v = v.get(k) if isinstance(v, dict) else None
    return v


def load(arg, fps):
    if arg.endswith(".json"):
        return json.load(open(arg))
    js, _ = measure.out_paths(arg)
    if os.path.exists(js) and os.path.getmtime(js) >= os.path.getmtime(arg):
        m = json.load(open(js))
        if m.get("version") == measure.VERSION:
            return m
    print(f"measuring {arg} ...", file=sys.stderr)
    m, _, _ = measure.run(arg, fps=fps, quiet=True)
    return m


def name(m):
    v = m["video"]
    return f"{os.path.basename(os.path.dirname(v))}/{os.path.basename(v)}"


def fmt(v):
    if v is None:
        return "-"
    return f"{v:.3f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def compare_rows(ref, ours, also):
    out, flags = [], []
    for row in ROWS:
        if row[1] is None:
            out.append(("section", row[0]))
            continue
        path, label, floor, up, down = row
        a, b = get(ref, path), get(ours, path)
        extra = [get(x, path) for x in also]
        flag, note = False, ""
        if a is not None and b is not None:
            gap = b - a
            rel = gap / a if a else (float("inf") if gap else 0.0)
            if abs(gap) > floor and abs(rel) > OFF:
                flag = True
                note = f"{up if gap > 0 else down} ({'+' if gap > 0 else ''}{rel*100:.0f}%)" if a else (up if gap > 0 else down)
                flags.append((label, note))
            else:
                note = f"within {OFF*100:.0f}%" if a else ""
        out.append(("row", label, a, extra, b, flag, note))
    return out, flags


def timeline(m, parts=10):
    rows = m["per_second"]["rows"]
    if not rows:
        return []
    n = len(rows)
    res = []
    for k in range(parts):
        seg = rows[int(k * n / parts): max(int((k + 1) * n / parts), int(k * n / parts) + 1)]
        secs = len(seg)
        res.append((seg[0][0], float(np.median([r[1] for r in seg])), float(np.mean([r[3] for r in seg])),
                    60.0 * sum(r[4] for r in seg) / max(secs, 1)))
    return res


def mmss(s):
    s = int(round(s))
    return f"{s//60}:{s%60:02d}"


def nearest(m, t):
    rows = m["per_second"]["rows"]
    k = min(range(len(rows)), key=lambda i: abs(rows[i][0] - t)) if rows else None
    return rows[k] if k is not None else None


def grab(video, t, w=320):
    out = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1",
                          "-vf", f"scale={w}:{w*9//16}:force_original_aspect_ratio=decrease,pad={w}:{w*9//16}:(ow-iw)/2:(oh-ih)/2",
                          "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    if out.returncode or not out.stdout:
        return Image.new("RGB", (w, w * 9 // 16), (60, 0, 0))
    return Image.open(io.BytesIO(out.stdout)).convert("RGB")


def strip(ref, ours, path, points=(0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95), w=320):
    th = w * 9 // 16
    lab = 34
    cols = 5
    groups = [points[i:i + cols] for i in range(0, len(points), cols)]
    img = Image.new("RGB", (cols * w, len(groups) * 2 * (th + lab)), (16, 16, 16))
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except OSError:
        f = ImageFont.load_default()
    for g, grp in enumerate(groups):
        for c, p in enumerate(grp):
            for k, (m, who) in enumerate(((ref, "REF"), (ours, "OURS"))):
                dur = m["measured_seconds"]
                t = p * dur
                x, y = c * w, (g * 2 + k) * (th + lab)
                img.paste(grab(m["video"], t, w), (x, y + lab))
                row = nearest(m, t)
                txt = f"{who} {int(p*100)}%  {mmss(t)}"
                txt2 = f"bright {row[1]:.2f}  colour {row[2]:.2f}  motion {row[3]:.3f}" if row else ""
                d.rectangle([x, y, x + w, y + lab], fill=(40, 40, 40) if who == "REF" else (20, 40, 90))
                d.text((x + 6, y + 2), txt, fill=(255, 255, 255), font=f)
                d.text((x + 6, y + 18), txt2, fill=(255, 220, 120), font=f)
    img.save(path, quality=78)
    return path


def to_md(ref, ours, also, rows, flags, strip_name):
    L = [f"# Compare: {name(ours)} against {name(ref)}", "",
         f"Made by `scripts/screen-video/compare.py` (measure.py v{measure.VERSION}). "
         f"FLAG = ours is more than {OFF*100:.0f}% off the reference (and past a small floor).", "",
         f"Reference: `{name(ref)}`, {ref['measured_seconds']/60:.1f} min. Ours: `{name(ours)}`, {ours['measured_seconds']/60:.1f} min."]
    if also:
        L.append("Also shown (not used for flags): " + ", ".join(f"`{name(x)}`" for x in also) + ".")
    verdict = "PASS" if not flags else f"FAIL: {len(flags)} measures more than {OFF*100:.0f}% off"
    L += ["", f"**Gate: {verdict}.** Fix each flag, or write next to it why we differ on purpose.", ""]
    if flags:
        L += ["| Flag | How ours differs |", "|---|---|"] + [f"| {a} | {b} |" for a, b in flags] + [""]
    head = "| Measure | Reference | " + "".join(f"{name(x).split('/')[0]} | " for x in also) + "Ours | | Note |"
    L += ["## Every measure", "", head, "|" + "---|" * (4 + len(also))]
    for r in rows:
        if r[0] == "section":
            L.append(f"| **{r[1]}** |" + " |" * (3 + len(also)))
        else:
            _, label, a, extra, b, flag, note = r
            L.append(f"| {label} | {fmt(a)} | " + "".join(f"{fmt(e)} | " for e in extra) +
                     f"{fmt(b)} | {'FLAG' if flag else 'ok'} | {note} |")
    L += ["", "## Colours", "",
          "Reference: " + " · ".join(f"`{c['hex']}` {100*c['share']:.0f}%" for c in ref["colours"]),
          "", "Ours: " + " · ".join(f"`{c['hex']}` {100*c['share']:.0f}%" for c in ours["colours"]), ""]
    tr, to = timeline(ref), timeline(ours)
    L += ["## Through the video, in tenths", "", "Each tenth of each video: median brightness, mean motion, cuts per minute.", "",
          "| Tenth | Ref from | Ref bright | Ours bright | Ref motion | Ours motion | Ref cuts/min | Ours cuts/min |",
          "|---|---|---|---|---|---|---|---|"]
    for k, (a, b) in enumerate(zip(tr, to)):
        L.append(f"| {k+1} | {mmss(a[0])} / {mmss(b[0])} | {a[1]:.2f} | {b[1]:.2f} | {a[2]:.3f} | {b[2]:.3f} | {a[3]:.0f} | {b[3]:.0f} |")
    L += ["", "## Longest same-look runs", "",
          "Reference: " + "; ".join(f"{mmss(x['from'])}-{mmss(x['to'])} ({x['shots']} shots)" for x in ref["sameness"]["longest_runs"]),
          "", "Ours: " + "; ".join(f"{mmss(x['from'])}-{mmss(x['to'])} ({x['shots']} shots)" for x in ours["sameness"]["longest_runs"]), ""]
    if strip_name:
        L += ["## Matched moments", "", f"![matched moments]({strip_name})", "",
              "Frames at the same share of each video (5%, 15% ... 95%). Reference above, ours below.", ""]
    L += ["## How each is measured", "",
          "- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s apart, or a big sudden jump); changes within 0.3 s are one cut.",
          "- Jumps: cuts plus any sudden change in place against still neighbours (a card swapped on the same background, a caption on).",
          "- Same look: the frame's outer ring (the background) barely changes across a cut (e.g. goal cards on one dark stadium).",
          "- Motion: mean pixel change per 0.1 s inside a shot, cuts and jumps left out. Near-static: under 0.004.",
          "- Brightness: luma 0 to 1. Colour strength: max minus min of R, G, B. Contrast: spread of luma in a frame.",
          f"- Faces: {ours['faces']['detector']}. Frontal faces only.",
          "- Text: a heuristic, edge blobs shaped like text lines.", ""]
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Compare our video against a reference, measure by measure.")
    ap.add_argument("reference")
    ap.add_argument("ours")
    ap.add_argument("--also", action="append", default=[], help="another reference to show beside (no flags)")
    ap.add_argument("--out", help="where to write compare.md (default: compare.md beside ours)")
    ap.add_argument("--no-strip", action="store_true")
    ap.add_argument("--fps", type=float, default=10.0)
    ap.add_argument("--strict", action="store_true", help="exit 1 when anything is flagged")
    a = ap.parse_args()
    ref, ours = load(a.reference, a.fps), load(a.ours, a.fps)
    also = [load(x, a.fps) for x in a.also]
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(ours["video"])), "compare.md")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    strip_name = None
    if not a.no_strip:
        sp = os.path.splitext(out)[0] + "-strip.jpg"
        strip(ref, ours, sp)
        strip_name = os.path.basename(sp)
    rows, flags = compare_rows(ref, ours, also)
    md = to_md(ref, ours, also, rows, flags, strip_name)
    with open(out, "w") as f:
        f.write(md)
    print(md)
    print(f"wrote {out}" + (f" and {strip_name}" if strip_name else ""), file=sys.stderr)
    sys.exit(1 if (a.strict and flags) else 0)


if __name__ == "__main__":
    main()
