# tile images into labelled contact sheets: sheet.py out_prefix cols per_sheet img...
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, per = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = sys.argv[4:]
f = ImageFont.truetype('/home/user/Tierlist/.recordings/fonts/Montserrat-Bold.ttf', 18)
for s in range(0, len(ims), per):
    chunk = ims[s:s + per]; a = Image.open(chunk[0]); w, h = 270, int(270 * a.height / a.width)
    rows = (len(chunk) + cols - 1) // cols
    sh = Image.new('RGB', (cols * (w + 4), rows * (h + 26)), (20, 20, 20)); d = ImageDraw.Draw(sh)
    for i, p in enumerate(chunk):
        x, y = (i % cols) * (w + 4), (i // cols) * (h + 26)
        sh.paste(Image.open(p).convert('RGB').resize((w, h)), (x, y + 24)); d.text((x + 4, y + 2), p.split('/')[-1][:28], font=f, fill=(255, 220, 60))
    sh.save('%s_%d.jpg' % (out, s // per), quality=85)
