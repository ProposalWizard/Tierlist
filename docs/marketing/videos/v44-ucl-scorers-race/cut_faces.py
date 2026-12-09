# Wikimedia Commons photos -> head-and-shoulders cut-outs framed like our SoFIFA portraits, background removed with rembg.
# Run from .recordings/v44/faces (photos and cut-outs stay out of git):  python3 cut_faces.py wiki/*.jpg
# Framing: find the head from the cut-out's outline (its top, and its width a little below the top), then a square
# about 2.3 head-widths wide with the head top 12% down, like the SoFIFA 120 px portraits.
import sys, os, json, numpy as np
from PIL import Image
from rembg import remove, new_session
S = new_session("u2net_human_seg")
ADJ = json.load(open("cut_adjust.json")) if os.path.exists("cut_adjust.json") else {}   # per-player nudges, checked by eye
for src in sys.argv[1:]:
    k = os.path.splitext(os.path.basename(src))[0]
    im = Image.open(src).convert("RGB")
    cut = remove(im, session=S); adj = ADJ.get(k, {})
    if "seed" in adj:   # keep only the part of the cut-out joined to his face (drops a person behind him)
        import scipy.ndimage as nd
        al = np.array(cut.getchannel("A")); lab, _ = nd.label(al > 40); keep = lab == lab[adj["seed"][1], adj["seed"][0]]
        keep = nd.binary_dilation(keep, iterations=2); cut.putalpha(Image.fromarray((al * keep).astype(np.uint8)))
    A = np.array(cut.getchannel("A")) > 128
    rows = np.where(A.any(1))[0]; top = rows[0]
    spans = [(np.where(r)[0][0], np.where(r)[0][-1]) if r.any() else None for r in A]
    hgt = rows[-1] - top
    probe = [spans[y] for y in range(top + int(0.04 * hgt), min(len(spans), top + int(0.12 * hgt))) if spans[y]]
    hw0 = np.median([b - a for a, b in probe]); cx = np.median([(a + b) / 2 for a, b in probe])
    # the head: rows until the outline gets much wider than near the top (the shoulders)
    hw = hw0
    for y in range(top + int(0.04 * hgt), len(spans)):
        if spans[y] and spans[y][1] - spans[y][0] > 1.5 * hw0: break
        if spans[y]: hw = max(hw, spans[y][1] - spans[y][0])
    side = int(hw * adj.get("zoom", 2.3)); cx += adj.get("dx", 0) * hw
    if "box" in adj: cx, top, side = adj["box"]
    x0 = int(cx - side / 2); y0 = int(top - adj.get("top", 0.12) * side)
    canvas = Image.new("RGBA", (im.width + 2 * side, im.height + 2 * side)); canvas.paste(cut, (side, side))
    out = canvas.crop((x0 + side, y0 + side, x0 + 2 * side, y0 + 2 * side)).resize((360, 360), Image.LANCZOS)
    a = np.array(out.getchannel("A")).astype(np.float32); yy = np.arange(360)[:, None]
    a *= np.clip((358 - yy) / 8, 0, 1); out.putalpha(Image.fromarray(a.astype(np.uint8)))
    out.save(f"cut/{k}.png"); print(k, "head width", int(hw), "side", side)
