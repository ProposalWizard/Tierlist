# SAM person masks: box from the face down to the boots + positive points on face and chest
import json, sys, numpy as np
from PIL import Image
from rembg import new_session, remove
photo, draft, out, keep = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
im = Image.open(photo).convert('RGB'); W, H = im.size
d = {p['name']: p for p in json.load(open(draft))['players']}
sess = new_session('sam')
import os; os.makedirs(out, exist_ok=True)
for key in keep:
    p = d[key]; s = p['size']; cx, cy = p['chest']
    fcy = cy - 1.55 * s
    box = [int(max(0, cx - 1.7 * s)), int(max(0, fcy - 0.9 * s)), int(min(W - 1, cx + 1.7 * s)), int(H - 1)]
    pr = [{"type": "rectangle", "data": box, "label": 1}, {"type": "point", "data": [int(cx), int(fcy)], "label": 1},
          {"type": "point", "data": [int(cx), int(cy)], "label": 1}]
    m = remove(im, session=sess, sam_prompt=pr, only_mask=True).convert('L')
    m.save(f"{out}/{key.strip('#')}.png"); print(key, (np.asarray(m) > 128).mean().round(3))
