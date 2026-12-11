# join test stills into one sheet: python3 sheet.py out.jpg height a.jpg b.jpg ...
import sys
from PIL import Image
out, h = sys.argv[1], int(sys.argv[2])
ims = [Image.open(f) for f in sys.argv[3:]]
ims = [i.resize((int(i.width * h / i.height), h), Image.LANCZOS) for i in ims]
o = Image.new("RGB", (sum(i.width for i in ims), h)); x = 0
for i in ims: o.paste(i, (x, 0)); x += i.width
o.save(out, quality=88)
