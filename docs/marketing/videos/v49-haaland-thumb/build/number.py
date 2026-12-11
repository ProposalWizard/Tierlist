# The shirt number: a white 9 with a thin navy edge, on a clear 512 px square. python3 number.py out.png
import sys
from PIL import Image, ImageDraw, ImageFont
im = Image.new("RGBA", (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", 460)
d.text((256, 262), "9", font=f, anchor="mm", fill=(250, 250, 250, 255), stroke_width=10, stroke_fill=(28, 44, 80, 255))
im.save(sys.argv[1])
