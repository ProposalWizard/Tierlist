# v44: one face per spell, every face framed by ONE rule (Harry, 9 Dec: "make sure the faces aren't cut off",
# "why is ronaldos face so zoomed in"): the whole head inside the circle, head centred, head about 75% of the circle height.
# Run from .recordings/v44 (photos stay out of git):  python3 <this> era_spec.json   -> faces/era/out/{name}.png (360 px)
# Each spec row: key, from (season the photo starts), src (path under .recordings), date, source; optional
#   box [x0,y0,x1,y1] (fractions) to pre-crop before the cut, seed [fx,fy] (fraction inside the crop) to keep one person,
#   head [cx,top,width] (fractions of the crop) to override the head finder when it is fooled (arms up, hair, a cap).
import sys, os, json, numpy as np
from PIL import Image
from rembg import remove, new_session
import scipy.ndimage as nd
REC = "/home/user/Tierlist/.recordings/"
SPEC = json.load(open(sys.argv[1])); ONLY = set(sys.argv[2:])
SES = new_session("u2net_human_seg"); _S2 = []
def SES2():
    if not _S2: _S2.append(new_session("birefnet-general"))
    return _S2[0]
os.makedirs("faces/era/out", exist_ok=True)
HEAD_FRAC = 0.75
for r in SPEC:
    name = r["name"]
    if ONLY and name not in ONLY: continue
    im = Image.open(REC + r["src"])
    if "box" in r:
        x0, y0, x1, y1 = r["box"]; im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
    if im.width < 500:                                   # small sources: upscale before the cut so the edge is clean
        s = 500 / im.width; im = im.resize((500, int(im.height * s)), Image.LANCZOS)
    if im.mode == "RGBA" and im.getchannel("A").getextrema()[0] < 200 and not r.get("recut"):
        cut = im                                         # already a cut-out (SoFIFA portraits)
    else:
        cut = remove(im.convert("RGB"), session=SES2() if r.get("model") == "birefnet" else SES)
        if (np.array(cut.getchannel("A")) > 128).mean() < 0.05:   # the person model missed him (tight crops): the general model
            cut = remove(im.convert("RGB"), session=SES2()); print(name, "used birefnet-general")
    al = np.array(cut.getchannel("A"))
    if "seed" in r:                                      # keep only the person joined to his face
        lab, _ = nd.label(al > 40); sx, sy = int(r["seed"][0] * cut.width), int(r["seed"][1] * cut.height)
        keep = nd.binary_dilation(lab == lab[sy, sx], iterations=2); al = (al * keep).astype(np.uint8); cut.putalpha(Image.fromarray(al))
    A = al > 128
    if not A.any(): print(name, "NO PERSON FOUND"); continue
    if "head" in r:
        cx, top, hw = r["head"][0] * cut.width, r["head"][1] * cut.height, r["head"][2] * cut.width
    else:
        rows = np.where(A.any(1))[0]; top = rows[0]
        spans = [(np.where(q)[0][0], np.where(q)[0][-1]) if q.any() else None for q in A]
        # width profile down from the crown: the head is the first bulge, the neck the narrowest row after it
        w = np.array([(s[1] - s[0]) if s else 0 for s in spans], float)
        ws = nd.uniform_filter1d(w, 9)
        hw = 0; neck = None; ymax = top
        for y in range(top + 2, len(ws)):
            if ws[y] > hw: hw = ws[y]; ymax = y
            if y > ymax and ws[y] < 0.86 * hw and y - top > 0.7 * hw: neck = y; break
        if neck is not None:                              # walk on to the narrowest row of the neck
            while neck + 1 < len(ws) and ws[neck + 1] <= ws[neck] and ws[neck + 1] > 0: neck += 1
        xs = [(spans[y][0] + spans[y][1]) / 2 for y in range(top + 2, min(len(spans), int(top + 0.9 * hw))) if spans[y]]
        cx = float(np.median(xs))
        hh_neck = (neck - top) if neck else 1.35 * hw
        if hw < 12: print(name, "HEAD NOT FOUND"); continue
    hh = r.get("hh", min(1.5, max(1.2, (hh_neck if "head" not in r else 1.35 * hw) / hw))) * hw   # crown to chin
    side = hh / HEAD_FRAC
    x0 = cx - side / 2; y0 = top + hh / 2 - side / 2
    pad = int(side) + 4
    canvas = Image.new("RGBA", (cut.width + 2 * pad, cut.height + 2 * pad)); canvas.paste(cut, (pad, pad))
    out = canvas.crop((int(x0 + pad), int(y0 + pad), int(x0 + pad + side), int(y0 + pad + side))).resize((360, 360), Image.LANCZOS)
    out.save(f"faces/era/out/{name}.png"); print(name, "head width", int(hw), "side", int(side), "src px/out px", round(side / 360, 2))
