#!/usr/bin/env python3
"""
The accessory photo study's measuring code (docs/plans/ACCESSORY_FIT.md, "Photo study").
The SAME code reads the real photos and our own renders (tools/accessory-study/render-ours.mjs).

    python -I tools/accessory-study/measure.py MODELS_DIR CATEGORY OUT.jsonl IMAGE_DIR [IMAGE_DIR ...]
        (an IMAGE_DIR named .../m or .../f labels the photos men or women; anything else is "ours")
    python -I tools/accessory-study/measure.py MODELS_DIR CATEGORY OUT.jsonl IMAGE_DIR --sheet SHEET.jpg
        also draws a contact sheet: every kept photo with its landmarks and measures (scratchpad only)

Models (open source; MODELS_DIR, see README): mediapipe Face Landmarker (face_landmarker.task) and the
selfie multiclass segmenter (selfie_multiclass.tflite, for hair), and CLIPSeg (CIDAS/clipseg-rd64-refined, from
Hugging Face, through transformers) for the item itself.

THE HEAD FRAME. Every measure is in head units:
  up     the line from the chin (landmark 152) to the top of the face (10), in the picture
  FH     face height: nasion (168) to chin (152). Heights are in FH.
  FW     face width: 234 to 454 (the face's sides at the ears). Widths are in FW (front views only).
  brow   the mean of the brows' top arch (105, 334), at the midline
  vertex the skull's top, estimated from the face: nasion + 0.93 FH along up (Farkas' head heights: vertex-nasion
         is about 0.91 FH for men and 0.96 FH for women). The same estimate is used on our renders.
  yaw    from the face mesh's transformation matrix (0 front; 90 side)

Each line of OUT.jsonl: the file, its label, the pose, and the category's measures (null when it can't be read).
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = 60_000_000

PROMPTS = {
    "cap": ["a baseball cap"],
    "beanie": ["a knitted beanie hat"],
    "glasses": ["glasses"],
    "headphones": ["headphones"],
    "helmet": ["a helmet"],
}
VERTEX_K = 0.93


class Models:
    def __init__(self, mdir):
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
        self.mp = mp
        self.face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=os.path.join(mdir, "face_landmarker.task")),
            num_faces=4, output_facial_transformation_matrixes=True, min_face_detection_confidence=0.4))
        self.pose = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=os.path.join(mdir, "pose_landmarker.task")), num_poses=3))
        self.seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
            base_options=BaseOptions(model_asset_path=os.path.join(mdir, "selfie_multiclass.tflite")),
            output_category_mask=True))
        from transformers import CLIPSegForImageSegmentation, CLIPSegProcessor
        import torch
        torch.set_num_threads(int(os.environ.get("STUDY_THREADS", "2")))
        self.torch = torch
        self.cp = CLIPSegProcessor.from_pretrained("CIDAS/clipseg-rd64-refined")
        self.cm = CLIPSegForImageSegmentation.from_pretrained("CIDAS/clipseg-rd64-refined").eval()

    def landmarks(self, rgb):
        """The biggest face's 478 points (picture px) and its pose matrix. The face finder inside the landmarker is
        made for near faces (selfies): when it finds none, the body's pose finds the head and the landmarker is run
        again on a crop round it."""
        got = self._landmarks(rgb)
        if got is not None:
            return got
        img = self.mp.Image(image_format=self.mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
        pr = self.pose.detect(img)
        h, w = rgb.shape[:2]
        best = None
        for lm in pr.pose_landmarks or []:
            P = np.array([[p.x * w, p.y * h] for p in lm[:11]])
            size = max(np.linalg.norm(P[7] - P[8]), 2.5 * np.linalg.norm(P[2] - P[5]), 8)
            c = P[0] - np.array([0, 0.25 * size])
            side = 3.2 * size
            x0, y0 = int(max(0, c[0] - side / 2)), int(max(0, c[1] - side / 2))
            x1, y1 = int(min(w, c[0] + side / 2)), int(min(h, c[1] + side / 2))
            if x1 - x0 < 24 or y1 - y0 < 24:
                continue
            crop = Image.fromarray(rgb[y0:y1, x0:x1])
            k = 640 / max(crop.size)
            crop = np.asarray(crop.resize((max(1, int(crop.width * k)), max(1, int(crop.height * k))), Image.BICUBIC))
            g = self._landmarks(crop)
            if g is None:
                continue
            L = g[0] / k + np.array([x0, y0])
            sz = np.linalg.norm(L[10] - L[152])
            if best is None or sz > best[0]:
                best = (sz, L, g[1])
        return None if best is None else (best[1], best[2])

    def _landmarks(self, rgb):
        img = self.mp.Image(image_format=self.mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
        r = self.face.detect(img)
        if not r.face_landmarks:
            return None
        h, w = rgb.shape[:2]
        best = None
        for i, lm in enumerate(r.face_landmarks):
            pts = np.array([[p.x * w, p.y * h] for p in lm])
            size = np.linalg.norm(pts[10] - pts[152])
            if best is None or size > best[0]:
                best = (size, pts, np.array(r.facial_transformation_matrixes[i]) if r.facial_transformation_matrixes else None)
        return best[1], best[2]

    def hair(self, rgb):
        img = self.mp.Image(image_format=self.mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
        m = self.seg.segment(img).category_mask.numpy_view()
        m = m.reshape(m.shape[0], m.shape[1])
        return m.copy()  # 0 bg, 1 hair, 2 body skin, 3 face skin, 4 clothes, 5 others

    def item(self, crop, prompts):
        torch = self.torch
        im = Image.fromarray(crop)
        inp = self.cp(text=prompts, images=[im] * len(prompts), padding=True, return_tensors="pt")
        with torch.no_grad():
            out = self.cm(**inp).logits
        p = torch.sigmoid(out).numpy()
        if p.ndim == 2:
            p = p[None]
        p = p.max(0)
        return np.array(Image.fromarray((p * 255).astype(np.uint8)).resize(im.size, Image.BILINEAR)) / 255.0


def pose(mat):
    if mat is None:
        return 0.0, 0.0, 0.0
    R = mat[:3, :3] / np.linalg.norm(mat[:3, 0])
    yaw = math.degrees(math.atan2(R[0, 2], R[2, 2]))
    pitch = math.degrees(math.asin(max(-1, min(1, -R[1, 2]))))
    roll = math.degrees(math.atan2(R[1, 0], R[1, 1]))
    return yaw, pitch, roll


def frame(L):
    up = L[10] - L[152]
    up = up / np.linalg.norm(up)
    up = np.array([up[0], up[1]])
    right = np.array([-up[1], up[0]])  # (picture right when the face is upright: up = (0,-1) → right = (1, 0))
    FH = np.linalg.norm(L[168] - L[152])
    FW = np.linalg.norm(L[234] - L[454])
    brow = (L[105] + L[334]) / 2
    o = brow.copy()
    o = o + right * np.dot(((L[168] + L[9]) / 2) - o, right)  # on the midline
    return o, up, right, FH, FW


def to_face(P, o, up, right, FH):
    """picture points (N, 2) → face frame (x right, y up), in FH."""
    d = P - o
    return np.stack([d @ right, d @ up], -1) / FH


def measure_crown(cat, L, mat, mask, hair, o, up, right, FH, FW):
    """Cap / beanie measures. mask: item probability over the picture."""
    yaw, pitch, roll = pose(mat)
    ys, xs = np.nonzero(mask > 0.45)
    if len(xs) < 200:
        return None, "no item found"
    P = to_face(np.stack([xs, ys], -1).astype(float), o, up, right, FH)
    out = {}
    vertex_y = np.dot(L[168] - o, up) / FH + VERTEX_K
    top_face = np.dot(L[10] - o, up) / FH
    out["topOfFace"] = top_face
    # the item must sit over the head: points over the face's width, above the eyes
    eye_y = np.dot(((L[468] + L[473]) / 2) - o, up) / FH
    half = FW / FH / 2
    over = P[(np.abs(P[:, 0]) < half * 1.6) & (P[:, 1] > eye_y - 0.05)]
    if len(over) < 150 or over[:, 1].max() < top_face * 0.6:
        return None, "item not on the head"
    # its edge at the midline (front views and three-quarter: the lowest item point over the midline strip)
    mid = over[np.abs(over[:, 0]) < 0.08]
    out["edgeAboveBrow"] = float(np.percentile(mid[:, 1], 2)) if len(mid) > 20 else None
    # how much of the forehead it covers: brow (0) to the face's top (10)
    if out["edgeAboveBrow"] is not None and top_face > 0.05:
        out["foreheadCover"] = float(np.clip((top_face - out["edgeAboveBrow"]) / top_face, 0, 1))
    # its top over the skull's top
    out["topAboveVertex"] = float(np.percentile(over[:, 1], 99.5) - vertex_y)
    out["heightOverBrow"] = float(np.percentile(over[:, 1], 99.5))
    out["vertexEst"] = float(vertex_y)
    if abs(yaw) < 20:
        # its width (the widest row above the edge's height + 0.1; the peak in front is not wider than the crown)
        rows = {}
        for x, y in over:
            k = int(round(y * 40))
            rows.setdefault(k, []).append(x)
        wid = [np.percentile(v, 99) - np.percentile(v, 1) for k, v in rows.items() if len(v) > 10 and k / 40 > (out["edgeAboveBrow"] or 0) + 0.1]
        if wid:
            out["widthToFace"] = float(np.max(wid) * FH / FW)
        # the edge at the sides of the face: over the ears? (its lowest point beyond the face's side, as a share of
        # the ear: the ear runs from the brow line (0) to the nose's bottom (landmark 2))
        sub_y = np.dot(L[2] - o, up) / FH
        sides = []
        for sgn in (-1, 1):
            s = over[(sgn * over[:, 0] > half * 0.85) & (sgn * over[:, 0] < half * 1.15)]
            if len(s) > 20:
                low = float(np.percentile(s[:, 1], 2))
                sides.append(float(np.clip(-low / -sub_y, 0, 1)) if sub_y < 0 else None)
        if sides and None not in sides:
            out["earCover"] = float(np.mean(sides))
    if cat == "cap" and 30 < abs(yaw) < 80:
        # the peak: the item's points in front of the forehead, along the way the face looks (picture right when yaw
        # turns the face to picture right)
        fwd = 1.0 if (L[1][0] - (L[234][0] + L[454][0]) / 2) * right[0] + (L[1][1] - (L[234][1] + L[454][1]) / 2) * right[1] > 0 else -1.0
        fore = to_face(np.array([L[10]]).astype(float), o, up, right, FH)[0]
        s = abs(math.sin(math.radians(yaw)))
        Q = over.copy()
        Q[:, 0] = (Q[:, 0] - fore[0]) * fwd / s
        front = Q[Q[:, 0] > 0.05]
        if len(front) > 30:
            out["peakLength"] = float(np.percentile(front[:, 0], 99))
            # its angle: the underside's line (the lowest point at each step forward), down is +
            steps = {}
            for x, y in front:
                k = int(x * 30)
                steps[k] = min(steps.get(k, 9), y)
            ks = sorted(steps)
            if len(ks) >= 4:
                xx = np.array([(k + 0.5) / 30 for k in ks]); yy = np.array([steps[k] for k in ks])
                a = np.polyfit(xx, yy, 1)[0]
                out["peakDown"] = float(-math.degrees(math.atan(a)))
                out["peakRootAboveBrow"] = float(yy[0])
    # women's hair: what shows below the item's edge, beyond the face's sides, under the jaw line (long hair out)
    if hair is not None:
        hy, hx = np.nonzero(hair == 1)
        if len(hx):
            H = to_face(np.stack([hx, hy], -1).astype(float), o, up, right, FH)
            chin_y = np.dot(L[152] - o, up) / FH
            out["hairBelowChin"] = float(np.mean(H[:, 1] < chin_y) if len(H) else 0)
            out["hairLong"] = bool(np.sum((H[:, 1] < chin_y) & (np.abs(H[:, 0]) < half * 2.2)) > 0.03 * len(H) and len(H) > 200)
    return out, None


def measure_glasses(L, mat, mask, o, up, right, FH, FW):
    yaw, _, _ = pose(mat)
    ys, xs = np.nonzero(mask > 0.45)
    if len(xs) < 80:
        return None, "no item found"
    P = to_face(np.stack([xs, ys], -1).astype(float), o, up, right, FH)
    eye_y = np.dot(((L[468] + L[473]) / 2) - o, up) / FH
    half = FW / FH / 2
    P = P[(np.abs(P[:, 0]) < half * 1.3) & (P[:, 1] > eye_y - 0.35) & (P[:, 1] < eye_y + 0.35)]
    if len(P) < 60:
        return None, "item not on the face"
    out = {"eyeY": float(eye_y)}
    top, bot = np.percentile(P[:, 1], 98), np.percentile(P[:, 1], 2)
    out["lensMidToEye"] = float((top + bot) / 2 - eye_y)
    out["lensTopToBrow"] = float(top)  # brow is 0
    out["lensHeight"] = float(top - bot)
    mid = P[np.abs(P[:, 0]) < 0.05]
    if len(mid) > 5:
        out["bridgeToEye"] = float(np.percentile(mid[:, 1], 50) - eye_y)
    if abs(yaw) < 20:
        out["widthToFace"] = float((np.percentile(P[:, 0], 99.5) - np.percentile(P[:, 0], 0.5)) * FH / FW)
    return out, None


def measure_headphones(L, mat, mask, o, up, right, FH, FW):
    ys, xs = np.nonzero(mask > 0.45)
    if len(xs) < 150:
        return None, "no item found"
    P = to_face(np.stack([xs, ys], -1).astype(float), o, up, right, FH)
    half = FW / FH / 2
    chin_y = np.dot(L[152] - o, up) / FH
    vertex_y = np.dot(L[168] - o, up) / FH + VERTEX_K
    P = P[np.abs(P[:, 0]) < half * 2.2]
    if len(P) < 100:
        return None, "item not near the head"
    out = {"topY": float(np.percentile(P[:, 1], 99.5)), "chinY": float(chin_y), "vertexEst": float(vertex_y)}
    on_head = out["topY"] > 0.3
    out["onHead"] = bool(on_head)
    out["aroundNeck"] = bool(out["topY"] < chin_y + 0.25)
    sides = P[np.abs(P[:, 0]) > half * 0.8]
    if len(sides) > 30:
        out["cupMidY"] = float(np.median(sides[:, 1]))
        out["cupOut"] = float((np.percentile(np.abs(sides[:, 0]), 95)) * FH / FW - 0.5)
    if on_head:
        out["bandAboveVertex"] = float(out["topY"] - vertex_y)
    return out, None


def measure_helmet(L, mat, mask, o, up, right, FH, FW):
    yaw, _, _ = pose(mat)
    ys, xs = np.nonzero(mask > 0.45)
    if len(xs) < 300:
        return None, "no item found"
    P = to_face(np.stack([xs, ys], -1).astype(float), o, up, right, FH)
    half = FW / FH / 2
    P = P[np.abs(P[:, 0]) < half * 2.5]
    vertex_y = np.dot(L[168] - o, up) / FH + VERTEX_K
    out = {"topAboveVertex": float(np.percentile(P[:, 1], 99.5) - vertex_y)}
    if abs(yaw) < 20:
        rows = {}
        for x, y in P:
            rows.setdefault(int(round(y * 40)), []).append(x)
        wid = [np.percentile(v, 99) - np.percentile(v, 1) for v in rows.values() if len(v) > 10]
        if wid:
            out["widthToFace"] = float(np.max(wid) * FH / FW)
    mid = P[np.abs(P[:, 0]) < 0.08]
    if len(mid) > 10:
        above = mid[mid[:, 1] > -0.1]
        if len(above):
            out["openingTopAboveBrow"] = float(np.percentile(above[:, 1], 2))
    return out, None


def label_of(d):
    b = os.path.basename(os.path.normpath(d))
    return {"m": "men", "f": "women"}.get(b, "ours")


def main():
    args = sys.argv[1:]
    sheet = None
    if "--sheet" in args:
        k = args.index("--sheet"); sheet = args[k + 1]; args = args[:k] + args[k + 2:]
    mdir, cat, outp, dirs = args[0], args[1], args[2], args[3:]
    M = Models(mdir)
    done = {}
    if os.path.exists(outp) and os.environ.get("STUDY_RESUME") and not sheet:
        for ln in open(outp):
            r = json.loads(ln); done[r["file"]] = r
    out = open(outp, "w")
    for r in done.values():
        out.write(json.dumps(r) + "\n")
    tiles = []
    for d in dirs:
        lab = label_of(d)
        for fn in sorted(os.listdir(d)):
            if not fn.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                continue
            path = os.path.join(d, fn)
            if path in done and not sheet:
                continue
            rec = {"file": path, "label": lab}
            try:
                im = Image.open(path)
                im.draft("RGB", (1400, 1400))
                im = im.convert("RGB")
                im.thumbnail((1200, 1200))
                rgb = np.asarray(im)
            except Exception as e:
                rec["drop"] = f"unreadable: {e}"[:80]; out.write(json.dumps(rec) + "\n"); continue
            got = M.landmarks(rgb)
            if got is None:
                rec["drop"] = "no face"; out.write(json.dumps(rec) + "\n"); continue
            L, mat = got
            o, up, right, FH, FW = frame(L)
            if FH < 40:
                rec["drop"] = "face too small"; out.write(json.dumps(rec) + "\n"); continue
            yaw, pitch, roll = pose(mat)
            rec.update(yaw=yaw, pitch=pitch, roll=roll, FHpx=float(FH), frame=[float(o[0]), float(o[1]), float(up[0]), float(up[1]), float(FH), float(FW)])
            # a crop round the head (3.4 FH tall, the face in its lower half) for the item model
            c = (L[168] + L[152]) / 2
            S = FH * (3.6 if cat in ("headphones", "helmet") else 3.4)
            cx, cy = c[0], c[1] - FH * 0.75
            x0, y0 = int(max(0, cx - S / 2)), int(max(0, cy - S / 2))
            x1, y1 = int(min(rgb.shape[1], cx + S / 2)), int(min(rgb.shape[0], cy + S / 2 + (FH * 0.6 if cat == "headphones" else 0)))
            crop = rgb[y0:y1, x0:x1]
            if crop.shape[0] < 40 or crop.shape[1] < 40:
                rec["drop"] = "crop"; out.write(json.dumps(rec) + "\n"); continue
            pm = M.item(crop, PROMPTS[cat])
            mask = np.zeros(rgb.shape[:2]); mask[y0:y1, x0:x1] = pm
            hair = M.hair(rgb) if cat in ("cap", "beanie") else None
            if cat in ("cap", "beanie"):
                m, why = measure_crown(cat, L, mat, mask, hair, o, up, right, FH, FW)
            elif cat == "glasses":
                m, why = measure_glasses(L, mat, mask, o, up, right, FH, FW)
            elif cat == "headphones":
                m, why = measure_headphones(L, mat, mask, o, up, right, FH, FW)
            else:
                m, why = measure_helmet(L, mat, mask, o, up, right, FH, FW)
            if m is None:
                rec["drop"] = why
            else:
                rec["m"] = m
            out.write(json.dumps(rec) + "\n"); out.flush()
            if sheet and m is not None:
                tiles.append(draw_tile(rgb, L, mask, o, up, right, FH, m, rec, x0, y0, x1, y1))
    out.close()
    if sheet and tiles:
        n = len(tiles); cols = 8; T = 220
        S = Image.new("RGB", (cols * T, ((n + cols - 1) // cols) * T), (16, 20, 24))
        for i, t in enumerate(tiles):
            S.paste(t, ((i % cols) * T, (i // cols) * T))
        S.save(sheet, quality=82)


def draw_tile(rgb, L, mask, o, up, right, FH, m, rec, x0, y0, x1, y1, T=220):
    im = Image.fromarray(rgb).convert("RGB")
    ov = np.asarray(im).astype(float)
    sel = mask > 0.45
    ov[sel] = ov[sel] * 0.55 + np.array([255, 60, 200]) * 0.45
    im = Image.fromarray(ov.astype(np.uint8))
    d = ImageDraw.Draw(im)
    r = max(2, int(FH / 40))
    for k, col in ((468, "cyan"), (473, "cyan"), (105, "yellow"), (334, "yellow"), (152, "lime"), (10, "orange"), (234, "white"), (454, "white"), (168, "red")):
        x, y = L[k]; d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    def P(fx, fy):
        q = o + right * fx * FH + up * fy * FH
        return float(q[0]), float(q[1])
    d.line([P(-0.6, 0), P(0.6, 0)], fill="yellow", width=max(1, r // 2))  # brow line
    if "vertexEst" in m:
        d.line([P(-0.5, m["vertexEst"]), P(0.5, m["vertexEst"])], fill="orange", width=max(1, r // 2))
    if m.get("edgeAboveBrow") is not None:
        d.line([P(-0.3, m["edgeAboveBrow"]), P(0.3, m["edgeAboveBrow"])], fill="cyan", width=max(1, r // 2))
    t = im.crop((x0, y0, x1, y1))
    t.thumbnail((T, T))
    tile = Image.new("RGB", (T, T), (16, 20, 24)); tile.paste(t, ((T - t.width) // 2, 0))
    d2 = ImageDraw.Draw(tile)
    txt = f"{rec['label'][0]} y{rec['yaw']:+.0f} " + " ".join(f"{k[:5]}{v:+.2f}" for k, v in m.items() if isinstance(v, float) and k in ("edgeAboveBrow", "topAboveVertex", "widthToFace", "peakLength", "peakDown", "lensMidToEye", "topY"))
    d2.rectangle([0, T - 26, T, T], fill=(0, 0, 0))
    d2.text((3, T - 25), txt[:44], fill="white"); d2.text((3, T - 13), (os.path.basename(rec["file"])[:10] + " " + txt[44:])[:44], fill="white")
    return tile


if __name__ == "__main__":
    main()
