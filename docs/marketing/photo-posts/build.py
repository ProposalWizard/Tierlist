# Knowitball photo posts: one still 1080x1350 (4:5) for the Facebook / Instagram feed.
# Four templates, like FotMob's page: "stat" (a tweet-style card), "score" (full time), "rating" (a player's
# rating card) and "profile" (age, height, country, value).
#
#   python3 docs/marketing/photo-posts/build.py docs/marketing/photo-posts/examples/stat.json
#   python3 docs/marketing/photo-posts/build.py my-post.json --out somewhere/my-post.png
#
# Every template has a PHOTO SLOT. Give "photo": "<file>" (a photo WE own or made) and it is cover-cropped in.
# Leave it out and the slot gets a designed background: kit-colour gradient + a big club badge watermark.
# Never download player photos from the web, never use agency match photos (copyright).
# The look (colours, gradient, italic lettering, fonts) is copied from docs/marketing/videos/_template-every-game.
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(HERE + "/../../..")
WORK = REPO + "/.recordings/photo-posts"          # badge cache + default output, never in the repo
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
INTER = "/usr/share/fonts/opentype/inter/"
EMOJI_FONT = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
ICON = REPO + "/public/brand/knowitball-icon.png"
BADGE_URL = "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/{}.png"

W, H = 1080, 1350
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74); WHITE = (255, 255, 255)
INK = (15, 20, 25); GREY = (101, 119, 134)

ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
INT = lambda s, w="Bold": ImageFont.truetype(INTER + "Inter-" + w + ".otf", s)


# ---------------------------------------------------------------- shared look
def italic(text, font, fill, shadow=DARK, sw=5, shear=0.18):
    """Cream italic lettering with a dark offset shadow, like the Knowitball banner wordmark."""
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = int(font.size * 1.25) + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    out = lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)
    return out.crop(out.getbbox())


def fit_italic(text, size, fill, max_w, **kw):
    """italic() shrunk until it fits max_w."""
    while True:
        lay = italic(text, ANT(size), fill, **kw)
        if lay.width <= max_w or size < 30: return lay
        size -= 4


def paste(im, lay, x, y, anchor="lt"):
    x = x - lay.width / 2 if anchor[0] == "m" else (x - lay.width if anchor[0] == "r" else x)
    y = y - lay.height / 2 if anchor[1] == "m" else (y - lay.height if anchor[1] == "b" else y)
    im.alpha_composite(lay, (int(x), int(y)))


def shade(c, k):   # k < 1 darker, k > 1 lighter (towards white)
    return tuple(int(v * k) for v in c) if k <= 1 else tuple(int(v + (255 - v) * (k - 1)) for v in c)


def bg_grad(w=W, h=H):
    """The house gradient: green into deep plum, with a plum glow low down."""
    y = np.linspace(0, 1, h)[:, None, None]
    top = np.array([12, 46, 30]); mid = np.array([22, 38, 52]); bot = np.array([58, 18, 60])
    col = np.where(y < 0.45, top + (mid - top) * (y / 0.45), mid + (bot - mid) * ((y - 0.45) / 0.55))
    im = Image.fromarray(np.broadcast_to(col, (h, w, 3)).astype("uint8"))
    glow = Image.new("L", (w, h), 0); ImageDraw.Draw(glow).ellipse([-200, h * 0.55, w + 200, h * 1.25], fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(Image.new("RGB", (w, h), (120, 40, 110)), im, glow).convert("RGBA")


def badge_img(name):
    """A club badge from our own club-logos store, cached under .recordings/photo-posts/badges/."""
    path = f"{WORK}/badges/{name}.png"
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        r = subprocess.run(["curl", "-sf", "-o", path, BADGE_URL.format(name)])
        if r.returncode: sys.exit(f"no badge called '{name}' in our club-logos store")
    b = Image.open(path).convert("RGBA")
    return b.crop(b.getbbox())


def badge_sized(name, size):
    """Badge scaled to fit a size x size box. Our store holds small badges, so a light sharpen after the upscale."""
    b = badge_img(name); k = size / max(b.size)
    b = b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.LANCZOS)
    if k > 1.5: b = b.filter(ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2))
    return b


def badge_disc(name, r, ring):
    """The badge on a cream disc with a kit-colour ring (same as the videos)."""
    lay = Image.new("RGBA", (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.ellipse([6, 8, 2 * r + 6, 2 * r + 8], fill=(0, 0, 0, 90))                      # drop shadow
    d.ellipse([2, 2, 2 * r + 2, 2 * r + 2], fill=CREAM + (255,), outline=tuple(ring) + (255,), width=max(4, r // 12))
    b = badge_sized(name, int(r * 1.3)); lay.alpha_composite(b, (r + 2 - b.width // 2, r + 2 - b.height // 2))
    return lay


def watermark(im, name, cx, cy, size, alpha=0.10, angle=-12):
    """A huge, faint, single-colour badge shape behind everything (soft, so the small source never looks pixelated)."""
    b = badge_sized(name, size).rotate(angle, resample=Image.BICUBIC, expand=True)
    a = b.getchannel("A").point(lambda v: int(v * alpha)).filter(ImageFilter.GaussianBlur(3))
    lay = Image.new("RGBA", b.size, CREAM + (0,)); lay.putalpha(a)
    paste(im, lay, cx, cy, "mm")


def stripes(im, alpha=7, step=70):
    lay = Image.new("RGBA", (W * 2, H * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x in range(0, W * 2, step * 2): d.rectangle([x, 0, x + step - 1, H * 2], fill=(255, 255, 255, alpha))
    lay = lay.rotate(30, resample=Image.BICUBIC).crop((W // 2, H // 2, W // 2 + W, H // 2 + H))
    im.alpha_composite(lay)


def designed_bg(colours, badges, w=W, h=H):
    """The photo slot when there is no photo: kit colour(s) washed into the house gradient + badge watermark(s)."""
    im = bg_grad(w, h)
    x = np.linspace(0, 1, w)[None, :]; y = np.linspace(0, 1, h)[:, None]
    if len(colours) == 1:      # one club: kit colour strongest top-left, fading out down the slot
        m = np.clip(1.0 - (0.75 * y + 0.35 * x), 0, 1) ** 1.3 * 0.85
        tint = Image.new("RGBA", (w, h), shade(colours[0], 0.85) + (255,))
        im = Image.composite(tint, im, Image.fromarray((m * 255).astype("uint8")))
    else:                      # two clubs: split on a diagonal, each fading into the middle
        diag = x + (y - 0.5) * 0.35
        for c, m in ((colours[0], np.clip((0.5 - diag) * 2.6, 0, 1)), (colours[1], np.clip((diag - 0.5) * 2.6, 0, 1))):
            tint = Image.new("RGBA", (w, h), shade(c, 0.8) + (255,))
            im = Image.composite(tint, im, Image.fromarray((m ** 0.8 * 0.8 * 255).astype("uint8")))
    big = Image.new("RGBA", (W, H), (0, 0, 0, 0)); stripes(big)
    im.alpha_composite(big.crop((0, 0, w, h)))
    if len(badges) == 1: watermark(im, badges[0], w * 0.68, h * 0.45, int(min(w, h) * 1.0))
    else:
        watermark(im, badges[0], w * 0.08, h * 0.42, int(h * 0.75), angle=12)
        watermark(im, badges[1], w * 0.92, h * 0.42, int(h * 0.75), angle=-12)
    v = Image.new("L", (w, h), 0); ImageDraw.Draw(v).ellipse([-w * 0.3, -h * 0.25, w * 1.3, h * 1.2], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(140))
    return Image.composite(im, Image.new("RGBA", (w, h), (8, 24, 16, 255)), v)


def photo_slot(post, w, h, colours, badges):
    """The photo, cover-cropped to w x h around photo_focus; or the designed background."""
    if post.get("photo"):
        p = post["photo"] if os.path.isabs(post["photo"]) else os.path.join(post["_dir"], post["photo"])
        im = Image.open(p).convert("RGBA"); fx, fy = post.get("photo_focus", [0.5, 0.35])
        k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x = min(max(0, im.width * fx - w / 2), im.width - w); y = min(max(0, im.height * fy - h / 2), im.height - h)
        return im.crop((int(x), int(y), int(x) + w, int(y) + h))
    return designed_bg(colours, badges, w, h)


def scrim(im, y0, y1, a0=0, a1=230):
    """Dark fade so text stays readable over any photo."""
    g = np.linspace(a0, a1, max(1, y1 - y0))[:, None].repeat(im.width, 1).astype("uint8")
    lay = Image.new("RGBA", (im.width, y1 - y0), (6, 18, 12, 0)); lay.putalpha(Image.fromarray(g))
    im.alpha_composite(lay, (0, y0))


def wordmark(im, x=44, y=40, scale=1.0):
    """Small Knowitball corner mark on every post: the round icon + italic KNOWITBALL."""
    r = int(34 * scale)
    ic = Image.open(ICON).convert("RGBA").resize((2 * r, 2 * r), Image.LANCZOS)
    m = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255); ic.putalpha(m)
    disc = Image.new("RGBA", (2 * r + 6, 2 * r + 6), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse([0, 0, 2 * r + 5, 2 * r + 5], fill=CREAM + (255,)); disc.alpha_composite(ic, (3, 3))
    im.alpha_composite(disc, (x, y))
    t = italic("KNOWITBALL", ANT(int(40 * scale)), CREAM, sw=3)
    paste(im, t, x + 2 * r + 16, y + r + 3, "lm")


# ---------------------------------------------------------------- text with bold words and emoji
EMOJI_RE = re.compile("([\U0001F000-\U0001FAFF☀-➿⬀-⯿][️‍\U0001F3FB-\U0001F3FF\U0001F000-\U0001FAFF]*)")
_EMO = {}
def emoji_img(e, size):
    key = (e, size)
    if key not in _EMO:
        f = ImageFont.truetype(EMOJI_FONT, 109)
        lay = Image.new("RGBA", (160, 160), (0, 0, 0, 0)); ImageDraw.Draw(lay).text((10, 10), e, font=f, embedded_color=True)
        lay = lay.crop(lay.getbbox()); k = size / lay.height
        _EMO[key] = lay.resize((round(lay.width * k), size), Image.LANCZOS)
    return _EMO[key]


def rich_words(text):
    """'**bold**' marks bold words; emoji become pictures. Returns [(word, bold)]."""
    out = []; bold = False
    for word in text.split():          # a word can switch style mid-way ("**55**." keeps the full stop attached)
        segs = []
        for part in re.split(r"(\*\*)", word):
            if part == "**": bold = not bold
            elif part: segs.append((part, bold))
        if segs: out.append(segs)
    return out


def word_w(d, segs, f, fb, esize):
    w = 0
    for seg, bold in segs:
        for piece in EMOJI_RE.split(seg):
            if not piece: continue
            w += emoji_img(piece, esize).width + 4 if EMOJI_RE.fullmatch(piece) else d.textlength(piece, font=fb if bold else f)
    return w


def rich_text(im, text, x, y, max_w, size, colour=INK, bold_colour=INK, line_gap=1.32, regular="Medium", strong="ExtraBold"):
    """Wraps and draws; returns the y below the last line."""
    d = ImageDraw.Draw(im); f, fb = INT(size, regular), INT(size, strong); esize = int(size * 1.05)
    sp = d.textlength(" ", font=f); lines = [[]]; lw = 0
    for segs in rich_words(text):
        ww = word_w(d, segs, f, fb, esize)
        if lines[-1] and lw + sp + ww > max_w: lines.append([]); lw = 0
        lw += (sp if lines[-1] else 0) + ww; lines[-1].append(segs)
    for line in lines:
        cx = x
        for segs in line:
            for seg, b in segs:
                for piece in EMOJI_RE.split(seg):
                    if not piece: continue
                    if EMOJI_RE.fullmatch(piece):
                        e = emoji_img(piece, esize); im.alpha_composite(e, (int(cx), int(y + size * 0.08))); cx += e.width + 4
                    else:
                        d.text((cx, y), piece, font=fb if b else f, fill=bold_colour if b else colour); cx += d.textlength(piece, font=fb if b else f)
            cx += sp
        y += size * line_gap
    return y


def text_height(text, max_w, size, line_gap=1.32):
    probe = Image.new("RGBA", (W, H * 3)); return rich_text(probe, text, 0, 0, max_w, size, line_gap=line_gap)


def card_shadow(im, box, r=36, blur=24, alpha=120):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle([box[0], box[1] + 12, box[2], box[3] + 12], radius=r, fill=(0, 0, 0, alpha))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(blur)))


# ---------------------------------------------------------------- 1. STAT (tweet-style card over the photo slot)
def stat(post):
    colours = [tuple(post.get("colour", [200, 16, 46]))]; badges = [post["badge"]] if post.get("badge") else []
    if len(post.get("badges", [])) == 2:
        badges = post["badges"]; colours = [tuple(c) for c in post["colours"]]
    im = photo_slot(post, W, H, colours, badges) if badges or post.get("photo") else bg_grad()
    if not post.get("photo") and badges:   # no photo: the club badge(s) fill the slot
        if len(badges) == 2:
            paste(im, badge_disc(badges[0], 150, colours[0]), W / 2 - 220, 430, "mm")
            paste(im, badge_disc(badges[1], 150, colours[1]), W / 2 + 220, 430, "mm")
            paste(im, italic("V", ANT(110), GOLD), W / 2, 430, "mm")
        else: paste(im, badge_disc(badges[0], 170, colours[0]), W / 2, 430, "mm")
    pad, cw = 56, W - 2 * 64
    size = post.get("text_size", 50); th = text_height(post["text"], cw - 2 * pad, size)
    ch = int(pad + 84 + 30 + th + pad - size * 0.32)
    x0, y1 = 64, H - 96; y0 = y1 - ch
    scrim(im, y0 - 260, H, 0, 170)
    card_shadow(im, (x0, y0, x0 + cw, y1))
    ImageDraw.Draw(im).rounded_rectangle([x0, y0, x0 + cw, y1], radius=36, fill=WHITE)
    # header: avatar, name, handle (no fake verified tick)
    r = 42; ic = Image.open(ICON).convert("RGBA").resize((2 * r, 2 * r), Image.LANCZOS)
    m = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255); ic.putalpha(m)
    im.alpha_composite(ic, (x0 + pad, y0 + pad))
    d = ImageDraw.Draw(im)
    d.text((x0 + pad + 2 * r + 22, y0 + pad + 4), post.get("name", "Knowitball"), font=INT(36, "ExtraBold"), fill=INK)
    d.text((x0 + pad + 2 * r + 22, y0 + pad + 48), post.get("handle", "@knowitball"), font=INT(28, "Medium"), fill=GREY)
    rich_text(im, post["text"], x0 + pad, y0 + pad + 2 * r + 30, cw - 2 * pad, size)
    if post.get("source"):
        d.text((x0 + cw, y1 + 22), post["source"], font=INT(22, "Medium"), fill=(214, 206, 186), anchor="ra")
    wordmark(im)
    return im


# ---------------------------------------------------------------- 2. SCORE (full time)
def score(post):
    h, a = post["home"], post["away"]
    im = photo_slot(post, W, H, [tuple(h["colour"]), tuple(a["colour"])], [h["badge"], a["badge"]])
    if post.get("photo"): scrim(im, 0, H, 120, 200)
    d = ImageDraw.Draw(im)
    n = max(len(h.get("scorers", [])), len(a.get("scorers", []))); dy = 0 if n else 70   # no scorers: sit lower, centred
    # competition + date
    top = " · ".join(x for x in (post.get("competition", ""), post.get("date", "")) if x).upper()
    if top: d.text((W / 2, 196 + dy), top, font=INT(30, "Bold"), fill=CREAM, anchor="mm")
    # badges + names
    cy = 430 + dy
    for t, cx in ((h, 270), (a, W - 270)):
        paste(im, badge_disc(t["badge"], 132, t["colour"]), cx, cy, "mm")
        paste(im, fit_italic(t["name"].upper(), 56, CREAM, 400), cx, cy + 176, "mm")
    # score
    s = f"{h['score']}  –  {a['score']}"
    paste(im, italic(s, ANT(250), CREAM, sw=8, shear=0.12), W / 2, 830 + dy, "mm")
    # FULL TIME pill
    label = post.get("status", "FULL TIME").upper(); f = INT(34, "ExtraBold"); tw = d.textlength(label, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 34, 1000 + dy, W / 2 + tw / 2 + 34, 1064 + dy], radius=32, fill=GOLD)
    d.text((W / 2, 1032 + dy), label, font=f, fill=DARK, anchor="mm")
    # scorers (optional)
    ball = emoji_img("⚽", 30)
    for t, cx, al in ((h, W / 2 - 60, "r"), (a, W / 2 + 60, "l")):
        y = 1110
        for line in t.get("scorers", [])[:5]:
            fw = INT(30, "SemiBold"); w = d.textlength(line, font=fw)   # the ball sits next to the centre line
            if al == "r": im.alpha_composite(ball, (int(cx - ball.width), y + 2)); d.text((cx - ball.width - 12 - w, y), line, font=fw, fill=CREAM)
            else: im.alpha_composite(ball, (int(cx), y + 2)); d.text((cx + ball.width + 12, y), line, font=fw, fill=CREAM)
            y += 44
    wordmark(im)
    return im


# ---------------------------------------------------------------- 3. RATING (big photo, small ratings card)
def rating_colour(r):   # the usual ratings scale: blue 9+, green 7+, orange 6+, red below
    return (40, 120, 235) if r >= 9 else (24, 158, 84) if r >= 7 else (235, 135, 25) if r >= 6 else (215, 50, 50)


def rating(post):
    c = tuple(post.get("colour", [200, 16, 46]))
    im = photo_slot(post, W, H, [c], [post["badge"]] if post.get("badge") else [])
    if not post.get("photo"):   # no photo: the player's name, huge and faint, fills the slot
        for i, word in enumerate(post["player"].upper().split()[:2]):
            t = italic(word, ANT(300), CREAM, shadow=shade(c, 0.4), sw=0)
            t.putalpha(t.getchannel("A").point(lambda v: v * 0.16)); paste(im, t, 60, 230 + i * 330)
    scrim(im, H - 620, H, 0, 210)
    cw, chh = W - 2 * 56, 300; x0, y0 = 56, H - 56 - chh
    tag = post.get("tag")
    if tag:
        d = ImageDraw.Draw(im); f = INT(28, "ExtraBold"); tw = d.textlength(tag.upper(), font=f)
        d.rounded_rectangle([x0, y0 - 70, x0 + tw + 48, y0 - 16], radius=27, fill=GOLD)
        d.text((x0 + 24, y0 - 43), tag.upper(), font=f, fill=DARK, anchor="lm")
    card_shadow(im, (x0, y0, x0 + cw, y0 + chh))
    d = ImageDraw.Draw(im); d.rounded_rectangle([x0, y0, x0 + cw, y0 + chh], radius=34, fill=WHITE)
    # rating badge on the right
    rv = float(post["rating"]); bw = 190
    d.rounded_rectangle([x0 + cw - 44 - bw, y0 + 44, x0 + cw - 44, y0 + 44 + 150], radius=28, fill=rating_colour(rv))
    d.text((x0 + cw - 44 - bw / 2, y0 + 44 + 75), f"{rv:.1f}", font=INT(88, "Black"), fill=WHITE, anchor="mm")
    d.text((x0 + cw - 44 - bw / 2, y0 + 44 + 150 + 30), "RATING", font=INT(22, "Bold"), fill=GREY, anchor="mm")
    # name, club badge, match line
    tx = x0 + 44; max_w = cw - 44 - bw - 44 - 40
    if post.get("badge"):
        b = badge_sized(post["badge"], 56); im.alpha_composite(b, (tx, y0 + 50 + (56 - b.height) // 2)); nx = tx + 72
    else: nx = tx
    size = 58
    while d.textlength(post["player"], font=INT(size, "Black")) > max_w - (nx - tx) and size > 30: size -= 2
    d.text((nx, y0 + 78), post["player"], font=INT(size, "Black"), fill=INK, anchor="lm")
    if post.get("match"): d.text((tx, y0 + 142), post["match"], font=INT(32, "SemiBold"), fill=GREY)
    # goals and assists as icons
    x, y = tx, y0 + 205; ball, boot = emoji_img("⚽", 52), emoji_img("👟", 52)
    for icon, n, word in ((ball, int(post.get("goals", 0)), "goal"), (boot, int(post.get("assists", 0)), "assist")):
        for _ in range(n): im.alpha_composite(icon, (int(x), y)); x += icon.width + 10
        if n: x += 22
    if not post.get("goals") and not post.get("assists") and post.get("line"):
        d.text((tx, y + 6), post["line"], font=INT(32, "SemiBold"), fill=INK)
    wordmark(im)
    return im


# ---------------------------------------------------------------- 4. PROFILE (age, height, country, value)
def profile(post):
    c = tuple(post.get("colour", [200, 16, 46])); SLOT = 860
    im = Image.new("RGBA", (W, H), DARK + (255,))
    slot = photo_slot(post, W, SLOT, [c], [post["badge"]] if post.get("badge") else [])
    im.alpha_composite(slot)
    if not post.get("photo") and post.get("badge"):   # no photo: the club badge as the hero
        paste(im, badge_disc(post["badge"], 160, c), W / 2, SLOT * 0.46, "mm")
    # bottom panel in the house gradient, with a kit-colour edge
    panel = bg_grad(W, H - SLOT); im.alpha_composite(panel, (0, SLOT))
    scrim(im, SLOT - 220, SLOT, 0, 200)
    ImageDraw.Draw(im).rectangle([0, SLOT - 6, W, SLOT + 4], fill=c)
    name = fit_italic(post["player"].upper(), 104, CREAM, W - 120)
    paste(im, name, W / 2, SLOT - 10, "mb")
    d = ImageDraw.Draw(im)
    if post.get("subtitle"): d.text((W / 2, SLOT + 60), post["subtitle"].upper(), font=INT(32, "Bold"), fill=GOLD, anchor="mm")
    facts = post["facts"][:4]; n = len(facts); gap = 18; bx0 = 56; bw = (W - 2 * bx0 - gap * (n - 1)) / n
    y0, y1 = SLOT + 116, SLOT + 336
    for i, fct in enumerate(facts):
        x = bx0 + i * (bw + gap)
        box = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(box).rounded_rectangle([x, y0, x + bw, y1], radius=26, fill=(255, 255, 255, 22), outline=(255, 255, 255, 60), width=2)
        im.alpha_composite(box); d = ImageDraw.Draw(im)
        d.text((x + bw / 2, y0 + 52), fct["label"].upper(), font=INT(26, "Bold"), fill=GOLD, anchor="mm")
        size = 76
        while d.textlength(str(fct["value"]), font=ANT(size)) > bw - 30 and size > 30: size -= 4
        d.text((x + bw / 2, y0 + 140), str(fct["value"]), font=ANT(size), fill=CREAM, anchor="mm")
        if fct.get("small"): d.text((x + bw / 2, y1 - 30), fct["small"], font=INT(22, "Medium"), fill=(200, 200, 200), anchor="mm")
    d.text((W / 2, H - 50), "knowitball.co.uk", font=INT(26, "SemiBold"), fill=(214, 206, 186), anchor="mm")
    wordmark(im)
    return im


TEMPLATES = {"stat": stat, "score": score, "rating": rating, "profile": profile}

if __name__ == "__main__":
    args = sys.argv[1:]
    if not args or not args[0].endswith(".json"): sys.exit("usage: build.py <post>.json [--out file.png]")
    post = json.load(open(args[0])); post["_dir"] = os.path.dirname(os.path.abspath(args[0]))
    if post.get("template") not in TEMPLATES: sys.exit("template must be one of: " + ", ".join(TEMPLATES))
    out = args[args.index("--out") + 1] if "--out" in args else f"{WORK}/out/{os.path.splitext(os.path.basename(args[0]))[0]}.png"
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    TEMPLATES[post["template"]](post).convert("RGB").save(out, optimize=True)
    print(out)
