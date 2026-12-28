"""The picture that stands in for a real player's photo in the March and June films: the game's own grey silhouette, with his surname when we know it.

    python3 faceless.py <out folder>     writes one square picture per card of the March tier list, and plain.png for June

Names: only from the site's own data (the file names and the words on the shirts), or from the note the first film's script kept (Hojlund, Maguire, Sancho).
Four cards have no name in the data, so they stay without one: we never guess who somebody is from his face."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
R = "/home/user/Tierlist/"
CARDS = {"7df98310": "Pogba", "e4cc319b": "Hojlund", "31b1aa6f": "Di Maria", "400f0217": "", "6db6bd22": "Fernandes", "98fa7857": "", "671774a6": "Sancho", "35661978": "Mbeumo", "9c4acd98": "",
         "b691910a": "Maguire", "57f01542": "Mount", "9dab8645": "", "6bb2fb9b": "Antony", "741a7c65": "Lukaku", "cd6c3fa7": "Yoro"}


def card(name, n=448, plate=True):
    im = Image.new("RGB", (n, n)); d = ImageDraw.Draw(im)
    for y in range(n): k = y / n; d.line([(0, y), (n, y)], fill=(int(62 - 22 * k), int(72 - 24 * k), int(90 - 28 * k)))
    s = Image.open(R + "public/84eaf89921b5683f425ebabcb7983508-Photoroom.png").convert("RGBA"); s = s.crop(s.getbbox()); h = int(n * (.80 if name else .92)); s = s.resize((int(s.width * h / s.height), h), Image.LANCZOS)
    a = s.getchannel("A"); im.paste(Image.new("RGB", s.size, (140, 152, 172)), ((n - s.width) // 2, n - h - (int(n * .16) if name else 0)), a)
    if name:
        d.rectangle([0, int(n * .74), n, n], fill=(11, 15, 20)); z = 92
        while ImageFont.truetype(R + ".recordings/fonts/Poppins-Bold.ttf", z).getlength(name) > n - 34: z -= 2
        d.text((n / 2, n * .87), name, font=ImageFont.truetype(R + ".recordings/fonts/Poppins-Bold.ttf", z), fill=(255, 255, 255), anchor="mm")
    return im


if __name__ == "__main__":
    o = sys.argv[1]; os.makedirs(o, exist_ok=True)
    for k, v in CARDS.items(): card(v).save(f"{o}/{k}.png")
    card("").save(f"{o}/plain.png"); w = Image.new("RGB", (5 * 230, 3 * 230))
    for i, (k, v) in enumerate(CARDS.items()): w.paste(card(v).resize((224, 224), Image.LANCZOS), (i % 5 * 230, i // 5 * 230))
    w.save(o + "/all.jpg")
