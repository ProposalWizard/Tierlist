#!/usr/bin/env python3
"""Measure a video: pace, motion, brightness, colour, faces and text.

Why this exists (Harry, 17 Dec 2026): "Why does this happen our breakdown
system is clearly not working if you can get a video that wildly wrong no?"
We judged a remake by a contact sheet of stills, one every 30 s. Stills hide
motion, brightness and pace. This step puts numbers on all three, for ANY
video, so a remake can be held against its reference (compare.py).

Run:
    python3 scripts/screen-video/measure.py <video> [--out DIR] [--fps 10]

Writes, next to the video (or in --out):
    measures.json  +  measures.md        when the file is called video.mp4
    <stem>.measures.json + <stem>.measures.md   for any other name

No frames are written to disk. One ffmpeg decode (1 thread) feeds small
frames to numpy; a 30-minute 720p video takes about 3 to 4 minutes on one core.

What is measured, and how (all brightness/colour values are 0 to 1):
- Cuts: the picture is replaced (colour-histogram change between looks 0.1 s
  apart, or a big sudden pixel jump). Changes within 0.3 s are one cut.
- Jumps: cuts plus any sudden change in place against still neighbours (a card
  swapped on the same background, a caption popping on).
- Shot length: median and spread (25th to 75th percentile) of time between cuts.
- Look sameness: the frame's outer ring (the background) barely changes across
  a cut (e.g. five goal cards on one dark stadium). The cut changes little for the eye.
  "Look changes per minute" counts only the cuts that change the look.
- Motion: mean pixel change between looks 0.1 s apart, inside a shot (cuts left out).
- Near-static: share of looks where under 0.4% of the picture changed.
- Brightness (luma; also the brightest channel, HSV V), colour strength (chroma = max-min of R,G,B), contrast (luma spread).
- Dominant colours: k-means over every frame, 6 colours with their share.
- Faces: OpenCV Haar frontal-face detector, once a second. Frontal faces only;
  a side-on face or a cartoon face is missed. Size = face box as % of the frame.
- Text: a heuristic (edge blobs shaped like lines of text), once a second.
"""
import argparse
import json
import os
import subprocess
import sys
import time

import cv2
import numpy as np

W, H = 480, 270              # decode size (16:9); a portrait video is letterboxed by scale
SMALL = (64, 36)             # for cuts / motion / colour
STATIC_DIFF = 0.004          # mean change under this = near-static look
DARK = 0.25                  # luma under this = near black
CUT_HIST = 0.42              # histogram change for a sure cut
CUT_HIST_SOFT = 0.25         # ... or this, with a big pixel change too
CUT_PIX = 0.10
MERGE_LOOKS = 3              # cuts within 0.3 s of the last one join it
JUMP_CUT = 0.04              # a sudden pixel jump this big, against still neighbours, is a cut
JUMP_MIN = 0.006             # ... this big is a jump (a card or caption changing in place)
SAME_LOOK = 8.0              # background ring change (Lab units, 0-255) under this = same look
VERSION = 2


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                          "-show_entries", "stream=width,height,r_frame_rate:format=duration",
                          "-of", "json", path], capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = j["streams"][0]
    num, den = s["r_frame_rate"].split("/")
    return {"width": int(s["width"]), "height": int(s["height"]),
            "fps": round(float(num) / float(den or 1), 3), "duration": float(j["format"]["duration"])}


def hist(hsv):
    h = cv2.calcHist([hsv], [0, 1, 2], None, [12, 4, 4], [0, 180, 0, 256, 0, 256])
    return (h / max(h.sum(), 1)).flatten()


def hdist(a, b):
    return float(1.0 - np.minimum(a, b).sum())       # 0 same .. 1 nothing shared


def text_share(gray):
    """Share of the frame covered by text-like blobs (heuristic)."""
    grad = cv2.morphologyEx(gray, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
    _, bw = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    bw = cv2.morphologyEx(bw, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1)))
    n, _, stats, _ = cv2.connectedComponentsWithStats(bw, 8)
    area = 0
    for x, y, w, h, a in stats[1:]:
        if 6 <= h <= 40 and w >= 2.0 * h and w < 0.9 * W and a / float(w * h) > 0.45:
            area += w * h
    return area / float(W * H)


def pct(a, q):
    return float(np.percentile(a, q)) if len(a) else 0.0


def r(x, n=3):
    return None if x is None else round(float(x), n)


def measure(path, fps=10.0, start=0.0, length=None, quiet=False):
    info = probe(path)
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    cmd = ["ffmpeg", "-v", "error", "-threads", "1"]
    if start:
        cmd += ["-ss", str(start)]
    if length:
        cmd += ["-t", str(length)]
    cmd += ["-i", path, "-an", "-vf",
            f"fps={fps},scale={W}:{H}:force_original_aspect_ratio=decrease:flags=fast_bilinear,"
            f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=W * H * 3 * 4)
    fsize = W * H * 3
    step = 1.0 / fps
    per_face = max(1, int(round(fps)))       # faces + text once a second

    lum, chroma, sat, con, val, dpix, dhist, thumbs = [], [], [], [], [], [], [], []
    faces = []      # per second: (t, n, largest area share, largest height share, cx, cy)
    texts = []
    pix_samples = []
    prev_g = prev_h = None
    i = 0
    t0 = time.time()
    while True:
        buf = p.stdout.read(fsize)
        if len(buf) < fsize:
            break
        t = start + i * step
        rgb = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        sm = cv2.resize(rgb, SMALL, interpolation=cv2.INTER_AREA)
        smf = sm.astype(np.float32) / 255.0
        y = 0.299 * smf[..., 0] + 0.587 * smf[..., 1] + 0.114 * smf[..., 2]
        mx, mn = smf.max(axis=2), smf.min(axis=2)
        lum.append(float(y.mean()))
        val.append(float(mx.mean()))
        con.append(float(y.std()))
        chroma.append(float((mx - mn).mean()))
        sat.append(float(np.where(mx > 0.04, (mx - mn) / np.maximum(mx, 1e-6), 0).mean()))
        h = hist(cv2.cvtColor(sm, cv2.COLOR_RGB2HSV))
        dpix.append(0.0 if prev_g is None else float(np.abs(y - prev_g).mean()))
        dhist.append(0.0 if prev_h is None else hdist(h, prev_h))
        thumbs.append(cv2.cvtColor(cv2.resize(sm, (16, 9), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2LAB))
        prev_g, prev_h = y, h
        if i % per_face == 0:
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            fs = cascade.detectMultiScale(gray, scaleFactor=1.2, minNeighbors=6, minSize=(22, 22))
            if len(fs):
                x, yy, w, hh = max(fs, key=lambda b: b[2] * b[3])
                faces.append((t, len(fs), w * hh / float(W * H), hh / float(H), (x + w / 2) / W, (yy + hh / 2) / H))
            else:
                faces.append((t, 0, 0.0, 0.0, None, None))
            texts.append(text_share(gray))
            tiny = cv2.resize(rgb, (24, 14), interpolation=cv2.INTER_AREA).reshape(-1, 3)
            pix_samples.append(tiny)
        i += 1
        if not quiet and i % int(fps * 120) == 0:
            print(f"  {t/60:.0f} min measured ({time.time()-t0:.0f} s)", file=sys.stderr)
    p.wait()
    if not lum:
        raise SystemExit(f"no frames decoded from {path}")
    n = len(lum)
    dur = n * step
    end = start + dur

    # cuts and jumps. A hard cut replaces the picture (colour make-up changes, or a big
    # sudden jump). A jump is any sudden change, however small, against still neighbours
    # (a card swapped on the same background, a caption popping on): it shows how often
    # SOMETHING happens, cut or not.
    dp, dh = np.array(dpix), np.array(dhist)
    nb = np.maximum(np.r_[0.0, dp[:-1]], np.r_[dp[1:], 0.0])
    spike = dp >= 3.0 * nb + 0.002
    hard = (dh > CUT_HIST) | ((dh > CUT_HIST_SOFT) & (dp > CUT_PIX)) | ((dp >= JUMP_CUT) & spike)
    jump = hard | ((dp >= JUMP_MIN) & spike)
    hard[0] = jump[0] = False

    def events(mask):
        out, last = [], -99
        for k in np.where(mask)[0]:
            if k - last > MERGE_LOOKS:     # a flash / 2-look transition = one event
                out.append(int(k))
            last = k
        return out
    cut_idx = events(hard)
    jump_idx = events(jump)
    moving = ~jump                         # motion = change that is not a cut or a jump
    moving[0] = False

    bounds = [0] + cut_idx + [n]
    shots = []
    for a_, b_ in zip(bounds[:-1], bounds[1:]):
        mv = dp[a_ + 1:b_][moving[a_ + 1:b_]]
        shots.append({"a": a_, "b": b_, "start": start + a_ * step, "end": start + b_ * step,
                      "len": (b_ - a_) * step, "motion": float(mv.mean()) if len(mv) else 0.0})
    lens = np.array([x["len"] for x in shots])
    cuts = len(cut_idx)
    cut_flags = np.zeros(n, bool)
    cut_flags[cut_idx] = True

    # same look: the background (the frame's outer ring, where a card or a face
    # rarely reaches) barely changes across the cut
    ring = np.zeros((9, 16), bool)
    ring[:2, :] = True
    ring[:8, :2] = True
    ring[:8, 14:] = True

    def ring_diff(i0, i1):
        return float(np.abs(thumbs[i0].astype(np.float32) - thumbs[i1].astype(np.float32))[ring].mean())
    same, ring_d = [], []
    for k in range(len(shots) - 1):
        before = shots[k]["b"] - 1
        after = min(shots[k + 1]["a"] + MERGE_LOOKS, shots[k + 1]["b"] - 1)
        rd = ring_diff(before, after)
        ring_d.append(rd)
        same.append(rd < SAME_LOOK)
    runs, run = [], [shots[0]]
    for k, sm_ in enumerate(same):
        if sm_:
            run.append(shots[k + 1])
        else:
            runs.append(run)
            run = [shots[k + 1]]
    runs.append(run)
    run_secs = np.array([x[-1]["end"] - x[0]["start"] for x in runs])
    run_shots = np.array([len(x) for x in runs])
    long_runs = sorted(runs, key=lambda x: x[-1]["end"] - x[0]["start"], reverse=True)[:5]

    d = dp[moving] if moving.any() else np.zeros(1)
    diff = [float(dp[k]) if moving[k] else None for k in range(n)]
    shot_motion = np.array([x["motion"] for x in shots])
    lum_a, chroma_a, sat_a, con_a, val_a = map(np.array, (lum, chroma, sat, con, val))
    face_frames = [f for f in faces if f[1] > 0]
    big_face = [f for f in face_frames if f[3] >= 0.30]

    # dominant colours
    px = np.concatenate(pix_samples).astype(np.float32)
    rng = np.random.default_rng(0)
    if len(px) > 40000:
        px = px[rng.choice(len(px), 40000, replace=False)]
    lab = cv2.cvtColor(px.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    k = 6
    _, labels, centers = cv2.kmeans(lab, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5),
                                    2, cv2.KMEANS_PP_CENTERS)
    cent_rgb = cv2.cvtColor(centers.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_LAB2RGB).reshape(-1, 3)
    counts = np.bincount(labels.flatten(), minlength=k) / len(labels)
    colours = sorted([{"hex": "#%02x%02x%02x" % tuple(int(v) for v in c), "share": r(s, 3)}
                      for c, s in zip(cent_rgb, counts)], key=lambda x: -x["share"])

    # per-second series (for compare.py strips and timelines)
    per_sec = int(round(fps))
    secs = []
    for s0 in range(0, len(lum), per_sec):
        sl = slice(s0, s0 + per_sec)
        dd = [x for x in diff[sl] if x is not None]
        secs.append([r(start + s0 * step, 1), r(np.mean(lum[sl])), r(np.mean(chroma[sl])),
                     r(np.mean(dd) if dd else 0.0, 4), int(sum(cut_flags[sl]))])
    # per-minute summary
    minutes = []
    for m in range(int(np.ceil(dur / 60))):
        a, b = int(m * 60 * fps), int((m + 1) * 60 * fps)
        dd = [x for x in diff[a:b] if x is not None]
        fm = [f for f in faces if start + m * 60 <= f[0] < start + (m + 1) * 60]
        minutes.append({"minute": m, "cuts": int(sum(cut_flags[a:b])), "brightness": r(np.median(lum[a:b])),
                        "chroma": r(np.median(chroma[a:b])), "motion": r(np.mean(dd) if dd else 0, 4),
                        "static": r(np.mean(np.array(dd) < STATIC_DIFF) if dd else 1),
                        "face": r(np.mean([f[1] > 0 for f in fm]) if fm else 0)})

    mins = dur / 60.0
    m = {
        "tool": "scripts/screen-video/measure.py", "version": VERSION,
        "video": os.path.abspath(path), "source": info, "measured_seconds": r(dur, 1), "sample_fps": fps,
        "pace": {
            "cuts": cuts, "cuts_per_min": r(cuts / mins, 2),
            "jumps": len(jump_idx), "jumps_per_min": r(len(jump_idx) / mins, 2),
            "shot_median_s": r(np.median(lens), 2), "shot_p25_s": r(pct(lens, 25), 2),
            "shot_p75_s": r(pct(lens, 75), 2), "shot_p10_s": r(pct(lens, 10), 2), "shot_p90_s": r(pct(lens, 90), 2),
            "shot_mean_s": r(lens.mean(), 2),
            "share_shots_over_5s": r(np.mean(lens > 5), 3),
        },
        "sameness": {
            "same_look_cuts_share": r(np.mean(same) if same else 0, 3),
            "look_changes_per_min": r((len(runs) - 1) / mins, 2),
            "look_run_median_s": r(np.median(run_secs), 2),
            "look_run_p90_s": r(pct(run_secs, 90), 2),
            "share_time_in_runs_of_3plus": r(run_secs[run_shots >= 3].sum() / dur, 3),
            "longest_runs": [{"from": r(x[0]["start"], 1), "to": r(x[-1]["end"], 1), "shots": len(x)} for x in long_runs],
        },
        "motion": {
            "mean_diff": r(d.mean(), 4), "median_diff": r(np.median(d), 4),
            "shot_motion_median": r(np.median(shot_motion), 4),
            "near_static_share": r(np.mean(d < STATIC_DIFF), 3),
            "frozen_shots_share": r(np.mean(shot_motion < STATIC_DIFF), 3),
        },
        "light": {
            "brightness_median": r(np.median(lum_a)), "brightness_p10": r(pct(lum_a, 10)),
            "brightness_p90": r(pct(lum_a, 90)), "dark_share": r(np.mean(lum_a < DARK)),
            "value_median": r(np.median(val_a)), "value_dark_share": r(np.mean(val_a < DARK)),
            "chroma_median": r(np.median(chroma_a)), "saturation_median": r(np.median(sat_a)),
            "contrast_median": r(np.median(con_a)),
        },
        "colours": colours,
        "faces": {
            "detector": "OpenCV Haar frontal face (haarcascade_frontalface_default), 1 look per second, 480x270",
            "face_share": r(len(face_frames) / max(len(faces), 1)),
            "big_face_share": r(len(big_face) / max(len(faces), 1)),
            "face_area_pct_mean": r(100 * np.mean([f[2] for f in face_frames]) if face_frames else 0, 2),
            "face_height_pct_mean": r(100 * np.mean([f[3] for f in face_frames]) if face_frames else 0, 1),
            "face_centre_mean": [r(np.mean([f[4] for f in face_frames]), 2), r(np.mean([f[5] for f in face_frames]), 2)] if face_frames else None,
        },
        "text": {
            "method": "heuristic: edge blobs shaped like text lines, 1 look per second",
            "text_area_pct_median": r(100 * np.median(texts), 2),
            "frames_with_text_share": r(np.mean(np.array(texts) > 0.01)),
        },
        "minutes": minutes,
        "per_second": {"cols": ["t", "brightness", "chroma", "motion", "cuts"], "rows": secs},
        "faces_per_second": [[r(f[0], 1), r(100 * f[2], 2)] for f in faces],
        "cut_times": [r(x["start"], 1) for x in shots[1:]],
        "cut_ring_diff": [r(x, 1) for x in ring_d],
        "jump_times": [r(start + k * step, 1) for k in jump_idx],
        "elapsed_s": r(time.time() - t0, 1),
    }
    return m


def fmt_t(s):
    s = int(round(s))
    return f"{s//60}:{s%60:02d}"


def to_md(m):
    p, sa, mo, li, fa, tx = m["pace"], m["sameness"], m["motion"], m["light"], m["faces"], m["text"]
    L = [f"# Measures: {os.path.basename(os.path.dirname(m['video']))}/{os.path.basename(m['video'])}", "",
         f"Measured by `{m['tool']}` v{m['version']}: {m['measured_seconds']/60:.1f} min, "
         f"looked at {m['sample_fps']:g} times a second, in {m['elapsed_s']:.0f} s. Values 0 to 1 unless marked.", "",
         "| Measure | Value | What it means |", "|---|---|---|",
         f"| Cuts per minute | {p['cuts_per_min']} | {p['cuts']} cuts |",
         f"| Shot length, median | {p['shot_median_s']} s | middle 50% from {p['shot_p25_s']} to {p['shot_p75_s']} s; 90% under {p['shot_p90_s']} s |",
         f"| Shots over 5 s | {100*p['share_shots_over_5s']:.0f}% | |",
         f"| Jumps per minute | {p['jumps_per_min']} | cuts + sudden changes in place (a card swapped, a caption on) |",
         f"| Look changes per minute | {sa['look_changes_per_min']} | cuts that change the background/colour make-up |",
         f"| Same-look cuts | {100*sa['same_look_cuts_share']:.0f}% | cuts to a shot that looks the same |",
         f"| Same-look run, median / 90th | {sa['look_run_median_s']} / {sa['look_run_p90_s']} s | how long one look stays up |",
         f"| Time in runs of 3+ same-look shots | {100*sa['share_time_in_runs_of_3plus']:.0f}% | |",
         f"| Motion inside shots, mean | {mo['mean_diff']} | pixel change per 0.1 s |",
         f"| Motion, median shot | {mo['shot_motion_median']} | |",
         f"| Near-static looks | {100*mo['near_static_share']:.0f}% | under {STATIC_DIFF} change per 0.1 s |",
         f"| Frozen shots | {100*mo['frozen_shots_share']:.0f}% | shots where nothing moves |",
         f"| Brightness, median | {li['brightness_median']} | 10th to 90th: {li['brightness_p10']} to {li['brightness_p90']} |",
         f"| Near-black looks (under {DARK}) | {100*li['dark_share']:.0f}% | |",
         f"| Brightness, brightest channel (HSV V), median | {li['value_median']} | under {DARK}: {100*li['value_dark_share']:.0f}% |",
         f"| Colour strength (chroma), median | {li['chroma_median']} | saturation (HSV) {li['saturation_median']} |",
         f"| Contrast, median | {li['contrast_median']} | spread of brightness in a frame |",
         f"| Face on screen | {100*fa['face_share']:.0f}% of seconds | big face (30%+ of height): {100*fa['big_face_share']:.0f}% |",
         f"| Face size, mean | {fa['face_area_pct_mean']}% of frame | {fa['face_height_pct_mean']}% of the height |",
         f"| Text area, median | {tx['text_area_pct_median']}% | frames with text: {100*tx['frames_with_text_share']:.0f}% (heuristic) |",
         "", "Dominant colours: " + " · ".join(f"`{c['hex']}` {100*c['share']:.0f}%" for c in m["colours"]), "",
         "Longest same-look runs: " + "; ".join(f"{fmt_t(x['from'])}-{fmt_t(x['to'])} ({x['shots']} shots)" for x in sa["longest_runs"]), "",
         f"Faces: {fa['detector']}. Frontal faces only; side-on and drawn faces are missed.", "",
         "## Minute by minute", "", "| Min | Cuts | Brightness | Chroma | Motion | Static | Face |", "|---|---|---|---|---|---|---|"]
    for x in m["minutes"]:
        L.append(f"| {x['minute']} | {x['cuts']} | {x['brightness']} | {x['chroma']} | {x['motion']} | "
                 f"{100*x['static']:.0f}% | {100*x['face']:.0f}% |")
    return "\n".join(L) + "\n"


def out_paths(video, out=None):
    d = out or os.path.dirname(os.path.abspath(video))
    stem = os.path.splitext(os.path.basename(video))[0]
    base = "measures" if stem == "video" else f"{stem}.measures"
    return os.path.join(d, base + ".json"), os.path.join(d, base + ".md")


def run(video, out=None, fps=10.0, start=0.0, length=None, quiet=False):
    m = measure(video, fps=fps, start=start, length=length, quiet=quiet)
    js, md = out_paths(video, out)
    os.makedirs(os.path.dirname(js), exist_ok=True)
    with open(js, "w") as f:
        json.dump(m, f, separators=(",", ":"))
    with open(md, "w") as f:
        f.write(to_md(m))
    return m, js, md


def main():
    ap = argparse.ArgumentParser(description="Measure pace, motion, light, colour, faces and text of a video.")
    ap.add_argument("video")
    ap.add_argument("--out", help="folder for measures.json/.md (default: the video's folder)")
    ap.add_argument("--fps", type=float, default=10.0, help="looks per second (default 10)")
    ap.add_argument("--start", type=float, default=0.0, help="start at this second")
    ap.add_argument("--length", type=float, help="only measure this many seconds")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    m, js, md = run(a.video, a.out, a.fps, a.start, a.length, a.quiet)
    print(to_md(m).split("## Minute")[0])
    print(f"wrote {js}\nwrote {md}")


if __name__ == "__main__":
    main()
