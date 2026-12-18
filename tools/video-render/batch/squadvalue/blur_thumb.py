# Standard Squad value thumbnail: the cover with the 22 value boxes blurred (Mikey, 19 Dec 2026: "always do it like the previous one where the numbers are blurred").
# python3 blur_thumb.py <cover.png> <out.jpg>
import sys
from PIL import Image,ImageFilter
im=Image.open(sys.argv[1]).convert('RGB')
for i in range(11):
    yc=560+96*i
    for x0,x1 in((150,312),(768,932)):
        box=(x0,yc-34,x1,yc+34);im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(14)),box)
im.save(sys.argv[2],quality=92)
