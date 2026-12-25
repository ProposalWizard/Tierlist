"""Contact sheet: python contact.py out.png id id ...  Each game's square, wide, and the square at 110 px as on the home page."""
import os, sys
from PIL import Image
h = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/home/thumbs"); ids = sys.argv[2:]; R = 460; s = Image.new("RGB", (R + 818 + 150 + 40, (R + 12) * len(ids) + 12), (24, 24, 28))
for i, n in enumerate(ids):
    y = 12 + i * (R + 12); a = Image.open(f"{h}/{n}.webp").convert("RGB"); s.paste(a.resize((R, R), 1), (12, y)); s.paste(Image.open(f"{h}/{n}-wide.webp").convert("RGB").resize((818, R), 1), (R + 22, y)); s.paste(a.resize((110, 110), 1), (R + 818 + 40, y + 20))
s.save(sys.argv[1])
