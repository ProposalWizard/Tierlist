"""Style tests, step 3: one comparison sheet per screen. His frame(s) on top, our A / B / C below.
python3 sheets.py <out-dir> <ref-structure-img-dir> <ref-decode-img-dir>"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
out, ref1, ref2 = sys.argv[1:4]
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../../.recordings/fonts/")
f1, f2 = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44), ImageFont.truetype(F + "Poppins-SemiBold.ttf", 30)
W, TW, TH, G = 2960, 960, 540, 20
SCREENS = {"board": ("THE ISLAND BOARD", [ref2 + "/pp_000024.jpg", ref1 + "/attack.jpg"]), "wheel": ("THE WHEEL", [ref1 + "/wheel.jpg"]), "card": ("THE MATCH CARD", [ref1 + "/card.jpg"])}
OPTS = [("A", "close to his look"), ("B", "our 3D island"), ("C", "night broadcast")]
for key, (title, refs) in SCREENS.items():
    H = 90 + 60 + TH + 70 + 60 + TH + 30
    im = Image.new("RGB", (W, H), (12, 14, 20)); d = ImageDraw.Draw(im)
    d.text((G, 18), title, font=f1, fill=(52, 208, 88))
    x0 = (W - len(refs) * TW - (len(refs) - 1) * G) // 2; y = 150
    d.text((x0, 104), "HIS FRAME" + ("S" if len(refs) > 1 else ""), font=f2, fill=(200, 204, 212))
    for i, r in enumerate(refs): im.paste(Image.open(r).convert("RGB").resize((TW, TH), Image.LANCZOS), (x0 + i * (TW + G), y))
    y2 = y + TH + 70 + 50
    for i, (o, note) in enumerate(OPTS):
        x = G + i * (TW + G)
        d.rectangle([x, y2 - 50, x + 46, y2 - 8], fill=(236, 192, 74)); d.text((x + 23, y2 - 29), o, font=f2, fill=(12, 14, 20), anchor="mm")
        d.text((x + 60, y2 - 29), note, font=f2, fill=(245, 245, 240), anchor="lm")
        im.paste(Image.open(f"{out}/{key}-{o}.png").convert("RGB").resize((TW, TH), Image.LANCZOS), (x, y2))
    im.save(f"{out}/compare-{key}.jpg", quality=92); print("wrote", f"{out}/compare-{key}.jpg")
