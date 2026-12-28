"""The story's photographs, cut and packed into public/star/story/photos.webp; prints PHOTO_BOX for storyMesh.ts.
   node scripts/story-mode/setbench/album.mjs --list=scripts/story-mode/setbench/lists/photos.mjs --size=600x900 --out=/tmp/ph
   python3 scripts/story-mode/setbench/photos.py /tmp/ph"""
import json, re, subprocess, sys
from pathlib import Path
from PIL import Image
here = Path(__file__).resolve().parent
cuts = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"const m=await import('file://{here}/lists/photos.mjs');console.log(JSON.stringify(m.default.map(o=>[o.name,o.cut])))"]))
WIDE = {"hero": 324, "landlord": 180, "len": 180, "wash": 256, "school": 250}  # pixels: what each is drawn at, or a little more
sheet, x, y, row, box = Image.new("RGB", (512, 1024), "#888"), 0, 0, 0, {}
for name, (cx, cy, cw, ch) in sorted(cuts, key=lambda c: c[0] != "wash"):
    im = Image.open(f"{sys.argv[1]}-{name}-600x900.png").convert("RGB"); W, H = im.size
    im = im.crop((round(cx * W), round(cy * H), round((cx + cw) * W), round((cy + ch) * H)))
    w = WIDE[name]; h = round(im.height * w / im.width); im = im.resize((w, h), Image.LANCZOS)
    if x + w > 512: x, y, row = 0, y + row, 0
    sheet.paste(im, (x, y)); box[name] = [x, y, w, h]; x += w; row = max(row, h)
out = here.parents[2] / "public/star/story/photos.webp"; out.parent.mkdir(parents=True, exist_ok=True)
sheet.crop((0, 0, 512, y + row)).save(out, quality=84)
f = here.parents[2] / "lib/star/cutscene/storyMesh.ts"; s = f.read_text()
f.write_text(re.sub(r"(export const PHOTO_BOX: [^=]*= )\{.*?\};", lambda m: m.group(1) + "{ " + ", ".join(f"{k}: {v}" for k, v in box.items()) + " };", s, count=1))
print(box, out.stat().st_size // 1024, "KB")
