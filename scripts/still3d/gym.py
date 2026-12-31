"""The gym's loading picture with a sign for any club ("GYM"): public/star/still3d/gym.webp. Run: python3 scripts/still3d/gym.py"""
from PIL import Image, ImageDraw, ImageFont
im = Image.open("public/star/loading/gym.webp").convert("RGB")
K, X, Y = 4, 216, 328  # the patch is worked on four times bigger
W, H = 324, 164
big = im.crop((X, Y, X + W, Y + H)).resize((W * K, H * K), Image.LANCZOS)
s = W * K / 1000
d = ImageDraw.Draw(big)
d.polygon([(x * s, y * s) for x, y in [(243, 157), (739, 97), (739, 238), (243, 277)]], fill=(46, 41, 36))
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(84 * s))
t = Image.new("L", (int(496 * s), int(130 * s)), 0)
ImageDraw.Draw(t).text((t.width / 2, t.height / 2), "G Y M", font=f, fill=255, anchor="mm")
lean = 0.1
t2 = t.transform((t.width, int(t.height + lean * t.width)), Image.AFFINE, (1, 0, 0, lean, 1, -lean * t.width), Image.BICUBIC)
big.paste((244, 240, 230), (int(243 * s), int(127 * s)), t2)
im.paste(big.resize((W, H), Image.LANCZOS), (X, Y))
im.save("public/star/still3d/gym.webp", quality=86, method=6)
