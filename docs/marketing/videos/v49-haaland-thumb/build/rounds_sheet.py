# Contact sheet of the rounds: one row per round, face close-up + thumbnail, with a label.
# python3 rounds_sheet.py out.jpg  (reads .recordings/v49-haaland-thumb/r/)
import sys, os
from PIL import Image, ImageDraw, ImageFont
R = "/home/user/Tierlist/.recordings/v49-haaland-thumb/r"
ROWS = [("f1", "Face 1: body shapes, eyes, hair and bun, kit, stadium (too bright)"),
        ("f2", "Face 2: chin, jaw, brow sculpt; higher hairline; floods down"),
        ("f3", "Face 3: heavy lids, cheeks; bigger build; f/0.9 blur"),
        ("f4", "Face 4: denser hair; calmer left side; no collar trim"),
        ("f5", "Face 5: bun higher, lids lower, darker iris"),
        ("f6", "Face 6: soft hairline; closer camera; the game behind"),
        ("f7", "Light 1: warm key, strong cool rim; thicker arms and neck"),
        ("f8", "Light 2: key on the face only, body fill, chin down, hair darker"),
        ("f9", "Face 7: bun moved up onto the crown so it shows from the front")]
H = 220; f = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", 22)
rows = []
for tag, txt in ROWS:
    ims = [Image.open(os.path.join(R, f"{tag}_{v}.jpg")) for v in ("face", "thumb") if os.path.exists(os.path.join(R, f"{tag}_{v}.jpg"))]
    ims = [i.resize((int(i.width * H / i.height), H), Image.LANCZOS) for i in ims]
    w = sum(i.width for i in ims) + 420
    row = Image.new("RGB", (w, H), (18, 20, 26)); x = 0
    for i in ims: row.paste(i, (x, 0)); x += i.width
    d = ImageDraw.Draw(row); y = 20
    words = txt.split(); line = ""
    for wd in words:
        if d.textlength(line + " " + wd, font=f) > 390: d.text((x + 15, y), line.strip(), font=f, fill=(235, 235, 235)); y += 30; line = ""
        line += " " + wd
    d.text((x + 15, y), line.strip(), font=f, fill=(235, 235, 235))
    rows.append(row)
W = max(r.width for r in rows); out = Image.new("RGB", (W, H * len(rows)), (18, 20, 26))
for k, r in enumerate(rows): out.paste(r, (0, k * H))
out.save(sys.argv[1], quality=85); print(out.size)
