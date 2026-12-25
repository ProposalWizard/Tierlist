#!/usr/bin/env python3
"""Thumbnail rounds of 25 Dec 2026, second batch (thumbnail-lab skill): v78 AI v AI football, v79 Man United job,
v80 AI football advert, v66 series trailer, v64 AI skill move.

    python3 thumb_rounds_1225b.py [v78 v79 v80 v66 v64] [option ids]   renders .recordings/thumbs/<slug>/lab/<id>.jpg

Art is real: our robots (viewer.src.html copy), our 3D footballers (v80 starter engine, our own poses, neither AI's
advert), our game's frames, our 3D skill-move test, Harry's cut-outs, the AI logos. No AI-made pictures, nothing paid.
Work stills: .recordings/thumbs/<slug>/work/ (shots.mjs / shot.mjs there remake them)."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import thumb_rounds_1225 as A  # noqa: E402
from thumb_rounds_1225 import (W, H, BLACK, GREEN, YELLOW, RED, WHITE, CLAUDE, GPT, T, R, flat, grad, glow, night,  # noqa: E402
                               load, put, paste, txt, arrow, ring, harry)

W78, W80 = T + "v78-ai-trains-football/work/", T + "v80-ai-football-ad/work/"
W66, W64 = T + "v66-series-ep0-trailer/work/", T + "v64-ai-skill-move/work/"


def cover(path, box=None, size=(W, H), cx=.5, cy=.5, zoom=1.0, sat=1.0, bright=1.0, mirror=False):
    im = Image.open(path).convert("RGB")
    if box:
        im = im.crop(box)
    if mirror:
        im = ImageOps.mirror(im)
    k = max(size[0] / im.width, size[1] / im.height) * zoom
    im = im.resize((int(im.width * k) + 1, int(im.height * k) + 1), Image.LANCZOS)
    x = int(min(max(0, im.width * cx - size[0] / 2), im.width - size[0]))
    y = int(min(max(0, im.height * cy - size[1] / 2), im.height - size[1]))
    im = im.crop((x, y, x + size[0], y + size[1]))
    if sat != 1:
        im = ImageEnhance.Color(im).enhance(sat)
    if bright != 1:
        im = ImageEnhance.Brightness(im).enhance(bright)
    return im.convert("RGBA")


def down(im, n):
    """Push a picture down n pixels so words clear the heads; the gap is filled with its own top, mirrored."""
    out = im.copy()
    q = im.crop((0, 0, W // 5, 36))  # sky or crowd from the left corner only, so no head is ever repeated
    band = Image.new("RGBA", (W, 36))
    for k in range(5):
        band.paste(ImageOps.mirror(q) if k % 2 else q, (k * (W // 5), 0))
    for k, y in enumerate(range(n - 36, -36, -36)):
        out.paste(ImageOps.flip(band) if k % 2 == 0 else band, (0, y))
    soft = out.crop((0, 0, W, n + 20)).filter(ImageFilter.GaussianBlur(7))     # out of focus, so the fill never shows as a pattern
    out.paste(soft.crop((0, 0, W, n)), (0, 0))
    out.paste(im.crop((0, 0, W, H - n)), (0, n))
    return out


def split(left, right, slant=60, line=12, colour=WHITE):
    """Two full-frame pictures side by side with a leaning divider."""
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(640 + slant, 0), (W, 0), (W, H), (640 - slant, H)], fill=255)
    im = Image.composite(right, left, m)
    ImageDraw.Draw(im).line([(640 + slant, -5), (640 - slant, H + 5)], fill=colour, width=line)
    return im


def shade(im, side="top", h=300, a=190):
    """Darkens one edge so words read."""
    n = W if side in ("left", "right") else H
    ramp = Image.new("L", (1, h))
    for i in range(h):
        ramp.putpixel((0, i), int(a * (1 - i / h)))
    if side == "top":
        m = ramp.resize((W, h)); at = (0, 0)
    elif side == "bottom":
        m = ramp.transpose(Image.FLIP_TOP_BOTTOM).resize((W, h)); at = (0, H - h)
    else:
        m = ramp.rotate(90, expand=True).resize((h, H)); at = (0, 0)
        if side == "right":
            m = ImageOps.mirror(m); at = (W - h, 0)
    L = Image.new("RGBA", m.size, (0, 0, 0, 0)); L.putalpha(m)
    im.alpha_composite(L, at)
    return im


def logo(im, name, cx, cy, size, tile=True):
    """The AI's own mark in white on its own colour (Claude orange, ChatGPT teal)."""
    col = CLAUDE if name == "claude" else GPT
    c = Image.open(T + "_logos/" + name + ".png").convert("RGBA")
    white = Image.new("RGBA", c.size, (255, 255, 255, 0)); white.putalpha(c.getchannel("A"))
    if tile:
        r = size * .78
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(L).rounded_rectangle([cx - r + 8, cy - r + 12, cx + r + 8, cy + r + 12], int(r * .35), fill=(0, 0, 0, 120))
        im.alpha_composite(L.filter(ImageFilter.GaussianBlur(9)))
        ImageDraw.Draw(im).rounded_rectangle([cx - r, cy - r, cx + r, cy + r], int(r * .35), fill=col, outline=WHITE, width=max(4, int(size * .05)))
    paste(im, white.resize((int(size), int(size)), Image.LANCZOS), int(cx - size / 2), int(cy - size / 2))


def two_logos(im, cx, cy, size, gap=None, vs=True):
    gap = gap or size * 2.3
    logo(im, "claude", cx - gap / 2, cy, size); logo(im, "openai", cx + gap / 2, cy, size)
    if vs:
        txt(im, "VS", cx, cy - size * .36, size=int(size * .6), anchor="tc")


def placeholder(im, box, label, sub="PLACEHOLDER"):
    d = ImageDraw.Draw(im)
    x, y, w, h = box
    d.rectangle([x, y, x + w, y + h], fill=(58, 62, 74, 255))
    for i in range(x, x + w, 34):
        d.line([(i, y), (min(i + 18, x + w), y)], fill=WHITE, width=8); d.line([(i, y + h), (min(i + 18, x + w), y + h)], fill=WHITE, width=8)
    for i in range(y, y + h, 34):
        d.line([(x, i), (x, min(i + 18, y + h))], fill=WHITE, width=8); d.line([(x + w, i), (x + w, min(i + 18, y + h))], fill=WHITE, width=8)
    txt(im, sub, x + w / 2, y + h / 2 - 62, size=44, anchor="tc", color=YELLOW, w=w - 30)
    txt(im, label, x + w / 2, y + h / 2 + 6, size=44, anchor="tc", w=w - 30)


def cunha(im, top, box, size=118):
    """The layout of thumb_C.jpg: two-line title top left, green box under it."""
    txt(im, top, 52, 86, size=size, stroke=0, w=690)
    txt(im, box, 52, 388, size=68, box=GREEN, color=BLACK, w=640, drop=False)


def cut(name, folder=W78):
    return load(folder + name + ".png")


def make(O):
    def opt(i, rnd, idea, words):
        def wrap(f):
            O.append((i, rnd, idea, words, f)); return f
        return wrap
    return opt


# ================================================================ v78 AI v AI football
def v78():
    O = []; opt = make(O)

    def base():
        im = flat(BLACK); glow(im, 640, 420, 520, "#1c2a48", 230); return im

    def faceoff(bg=None, h=560, b=705, angry=True):
        im = bg or cover(W78 + "s_shape.png", zoom=1.5, bright=.55).filter(ImageFilter.GaussianBlur(6))
        s = "_angry" if angry else ""
        put(im, cut("c_claude" + s), h, 300, b); put(im, cut("c_gpt" + s), h, 980, b)
        return im

    @opt("a01", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), a Claude robot where Cunha stands", "50,000 GAMES / LATER")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230); put(im, cut("c_claude_kick"), 640, 960, 690); cunha(im, "50,000|GAMES", "LATER"); return im

    @opt("a02", "R2 copies", "Copy of GothamChess GPT-6 v Claude (4.8M): two colour halves, big logos, the face in the middle", "WHO WINS?")
    def _():
        im = split(flat(CLAUDE), flat(GPT), slant=0, line=0)
        logo(im, "claude", 215, 390, 330, tile=False); logo(im, "openai", 1065, 390, 330, tile=False)
        put(im, harry("ooh"), 530, 640); txt(im, "WHO WINS?", 640, 24, size=130, anchor="tc", stroke=12); return im

    @opt("a03", "R2 copies", "Copy of Bears Gaming Den AI vs AI (1.6M): a game picture, two name tags, three words on top", "AI vs AI")
    def _():
        im = down(cover(W78 + "s_face.png", zoom=1.0), 90)
        txt(im, "AI vs AI", 640, 20, size=150, color=YELLOW, anchor="tc", stroke=12)
        txt(im, "CLAUDE", 70, 262, size=54, box=CLAUDE, w=420); txt(im, "CHATGPT", 965, 262, size=54, box=GPT, w=420); return im

    @opt("a04", "R2 copies", "Copy of AI Warehouse AI Learns to Play Soccer (9.1M): pitch from above, clean, a game counter", "GAME 1")
    def _():
        im = cover(W78 + "s_g1_top.png", zoom=1.18, cy=.52, sat=1.15)
        txt(im, "GAME 1", 50, 530, size=140, box="#101216", color=WHITE); return im

    @opt("a05", "R3 ideas", "Two big robots face to face, the ball between, logos on the shirts", "50,000 GAMES LATER")
    def _():
        im = faceoff(); put(im, cut("c_ball"), 150, 640, 700)
        txt(im, "50,000 GAMES LATER", 640, 28, size=96, anchor="tc", stroke=10); return im

    @opt("a06", "R3 ideas", "The same face to face with Harry between them", "WHO WINS?")
    def _():
        im = cover(W78 + "s_shape.png", zoom=1.5, bright=.5).filter(ImageFilter.GaussianBlur(7))
        put(im, cut("c_claude_angry"), 520, 200, 710); put(im, cut("c_gpt_angry"), 520, 1080, 710)
        put(im, harry("excited"), 500, 640); txt(im, "WHO WINS?", 640, 20, size=130, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("a07", "R3 ideas", "Game 1 against game 50,000, two big robots a side: lost and looking away, then both going for the ball (posed)", "GAME 1 / GAME 50,000")
    def _():
        l = Image.new("RGBA", (W, H)); r = Image.new("RGBA", (W, H))
        l.paste(cover(W78 + "s_lost.png", size=(720, H), sat=.6, bright=.82), (0, 0))
        r.paste(cover(W78 + "s_duel.png", size=(720, H), sat=1.18), (560, 0))
        im = split(l, r, slant=40)
        txt(im, "GAME 1", 30, 24, size=92, box="#101216")
        txt(im, "GAME 50,000", 1250, 24, size=88, box=YELLOW, color=BLACK, anchor="tr"); return im

    @opt("a08", "R3 ideas", "The goal: Claude's man celebrating, ChatGPT's two beaten, both logos", "THEY LEARNED THIS")
    def _():
        im = cover(W78 + "s_goal.png", zoom=1.12, cx=.52, cy=.6, sat=1.1)
        txt(im, "THEY LEARNED THIS", 40, 610, size=84, stroke=10, w=900); two_logos(im, 1030, 110, 100, gap=250); return im

    @opt("a09", "R3 ideas", "No words: two huge heads nose to nose", "(no words)")
    def _():
        im = split(flat("#3a1a10"), flat("#06332a"), slant=60)
        glow(im, 320, 360, 330, CLAUDE, 200); glow(im, 960, 360, 330, GPT, 200)
        put(im, cut("c_claude_angry"), 1020, 340, 1060); put(im, cut("c_gpt_angry"), 1020, 940, 1060)
        put(im, cut("c_ball"), 210, 640, 700); return im

    @opt("a10", "R3 ideas", "Logos huge, small robots under them: who is playing is read first", "3 v 3")
    def _():
        im = cover(W78 + "s_shape.png", zoom=1.3, bright=.55)
        logo(im, "claude", 270, 210, 230); logo(im, "openai", 1010, 210, 230)
        put(im, cut("c_claude_kick"), 340, 280, 715); put(im, cut("c_gpt_run"), 340, 1000, 715)
        txt(im, "3 v 3", 640, 160, size=150, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("a11", "R3 ideas", "The heap: all six on the ball (posed), a counter", "GAME 1")
    def _():
        im = cover(W78 + "s_heap.png", zoom=1.25, cy=.55, sat=1.1)
        txt(im, "GAME 1", 50, 540, size=130, box="#101216"); return im

    @opt("a12", "R3 ideas", "Big number first, Harry pointing at it with his face", "50,000 / GAMES")
    def _():
        im = base(); txt(im, "50,000", 50, 90, size=210, color=YELLOW, stroke=10, w=800); txt(im, "GAMES", 56, 330, size=130, stroke=8)
        put(im, harry("ok_hands"), 520, 1030); put(im, cut("c_claude"), 250, 150, 712); put(im, cut("c_gpt"), 250, 400, 712); return im

    @opt("a13", "Control", "Control: no robots at all, Harry and the two logos", "THEY PLAYED")
    def _():
        im = base(); put(im, harry("grin"), 540, 640); logo(im, "claude", 200, 370, 220); logo(im, "openai", 1080, 370, 220)
        txt(im, "THEY PLAYED", 640, 24, size=110, anchor="tc", stroke=10); return im

    @opt("a14", "R3 words", "The face to face with a question the video answers", "BEST OF 5")
    def _():
        im = faceoff(cover(W78 + "s_face.png", zoom=1.6, bright=.45).filter(ImageFilter.GaussianBlur(10)), h=540, b=715)
        put(im, cut("c_ball"), 180, 640, 690); txt(im, "BEST OF 5", 640, 30, size=130, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("a15", "R4 close-up", "Big eyes close up, orange against teal, crowding the ball", "WHO WINS?")
    def _():
        im = down(cover(W78 + "s_close.png", zoom=1.2, cy=.42, sat=1.12), 90)
        txt(im, "WHO WINS?", 640, 14, size=116, color=YELLOW, anchor="tc", stroke=13); return im

    @opt("a16", "R4 close-up", "Robots falling over each other on the ball (posed)", "STILL LEARNING")
    def _():
        im = down(cover(W78 + "s_fall.png", zoom=1.18, cy=.45, sat=1.12), 100)
        txt(im, "STILL LEARNING", 640, 14, size=108, color=YELLOW, anchor="tc", stroke=12); return im
    return O


# ================================================================ v79 Man United job
ROWS = [(17, "FULHAM", 13), (18, "PALACE", 12), (19, "IPSWICH", 12), (20, "MAN UTD", 11)]   # concept.md, 25 Dec


def table(im, x, y, w, rh=104, line=True, cover_names=False):
    d = ImageDraw.Draw(im)
    for k, (pos, name, pts) in enumerate(ROWS):
        yy = y + k * rh
        hot = pos == 20
        d.rounded_rectangle([x, yy, x + w, yy + rh - 10], 12, fill="#d2141c" if hot else "#f2f2f4")
        col = WHITE if hot else "#14161c"
        txt(im, str(pos), x + 24, yy + 16, size=int(rh * .55), color=col, stroke=0, drop=False)
        txt(im, name, x + 140, yy + 16, size=int(rh * .55), color=col, stroke=0, drop=False, w=w - 320)
        txt(im, str(pts), x + w - 24, yy + 16, size=int(rh * .55), color=col, stroke=0, anchor="tr", drop=False)
    if line:
        yy = y + rh - 5
        d.line([(x - 16, yy), (x + w + 16, yy)], fill=YELLOW, width=12)


def v79():
    O = []; opt = make(O)

    def red():
        im = grad("#8d0a12", "#1a0306"); glow(im, 1000, 300, 430, "#ff3038", 160); return im

    def dark():
        im = flat(BLACK); glow(im, 930, 380, 450, "#3a0d12", 240); return im

    @opt("b01", "R0 concept", "The concept's own brief: 20TH left, logos middle, Harry right", "20TH")
    def _():
        im = red(); txt(im, "20TH", 40, 190, size=230, stroke=12, w=520); logo(im, "claude", 685, 240, 130); logo(im, "openai", 685, 490, 130)
        put(im, harry("worry"), 660, 1045); return im

    @opt("b02", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), Harry in Cunha's place", "BOTTOM AT / CHRISTMAS")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230); put(im, harry("ooh"), 640, 960); cunha(im, "BOTTOM|AT XMAS", "SAVE THEM"); return im

    @opt("b03", "R2 copies", "Copy of the Rio Presents / Big 6ix table shot (129K to 878K): the real bottom four, big", "2 POINTS")
    def _():
        im = dark(); table(im, 40, 250, 700, 108); txt(im, "2 POINTS SHORT", 40, 70, size=96, color=YELLOW, stroke=10, w=740)
        put(im, harry("worry"), 560, 1060); return im

    @opt("b04", "R2 copies", "Copy of Calzio POINT OF NO RETURN (740K): big claim, position tag, both AIs where the badge was", "GOING DOWN?")
    def _():
        im = grad("#0f6b72", "#08363c"); logo(im, "claude", 215, 250, 220); logo(im, "openai", 215, 540, 220)
        txt(im, "GOING|DOWN?", 450, 130, size=200, stroke=12, w=800)
        txt(im, "20TH", 470, 570, size=80, box="#111111"); arrow(im, (790, 575), (790, 675), "#ff2b33", 30); return im

    @opt("b05", "R2 copies", "Copy of Front-Page Football IT'S OVER (297K): giant words, red on black", "20TH. HELP.")
    def _():
        im = flat("#120406"); glow(im, 960, 360, 460, "#c4121c", 170)
        txt(im, "20TH.", 50, 90, size=250, stroke=10, w=760); txt(im, "HELP.", 50, 400, size=220, color="#ff2b33", stroke=10, w=760)
        put(im, harry("worry"), 640, 1010); logo(im, "claude", 800, 620, 100); logo(im, "openai", 960, 620, 100); return im

    @opt("b06", "R2 copies", "Copy of GothamChess GPT v Claude: two colour halves, Harry in the middle", "WHO SAVES THEM?")
    def _():
        im = split(flat(CLAUDE), flat(GPT), slant=0, line=0)
        logo(im, "claude", 215, 420, 320, tile=False); logo(im, "openai", 1065, 420, 320, tile=False)
        put(im, harry("ooh"), 500, 640); txt(im, "20TH", 640, 10, size=170, anchor="tc", stroke=14); return im

    @opt("b07", "R3 ideas", "Two finish lines: one table row goes up, one down. Nobody's result is claimed", "UP OR DOWN?")
    def _():
        im = dark()
        arrow(im, (210, 560), (210, 190), CLAUDE, 70); arrow(im, (1070, 190), (1070, 560), GPT, 70)
        logo(im, "claude", 390, 400, 170); logo(im, "openai", 890, 400, 170)
        txt(im, "UP OR DOWN?", 640, 24, size=120, anchor="tc", stroke=10)
        put(im, harry("ooh"), 470, 640); return im

    @opt("b08", "R3 ideas", "The job offer: both AIs hired", "YOU'RE HIRED")
    def _():
        im = red(); txt(im, "YOU'RE|HIRED", 50, 50, size=190, stroke=12, w=860)
        logo(im, "claude", 210, 570, 170); logo(im, "openai", 520, 570, 170)
        put(im, harry("grin"), 640, 1020); return im

    @opt("b15", "R4 finish", "YOU'RE HIRED with the real bottom row under it: the job, and whose", "YOU'RE HIRED / 20 MAN UTD 11")
    def _():
        im = red(); put(im, harry("grin"), 660, 1065)
        txt(im, "YOU'RE|HIRED", 44, 26, size=178, stroke=12, w=800)
        logo(im, "claude", 160, 462, 110); logo(im, "openai", 360, 462, 110)
        d = ImageDraw.Draw(im)
        d.rounded_rectangle([30, 565, 930, 700], 20, fill="#f4f4f6", outline="#101216", width=6)
        d.rounded_rectangle([44, 579, 194, 686], 12, fill="#d2141c")
        txt(im, "20", 119, 588, size=82, anchor="tc", stroke=0, drop=False)
        txt(im, "MAN UTD", 232, 586, size=86, color="#14161c", stroke=0, drop=False, w=520)
        txt(im, "11", 896, 586, size=86, color="#14161c", stroke=0, anchor="tr", drop=False); return im

    @opt("b09", "R3 words", "The video's own number: the season played 10,000 times", "10,000 SEASONS")
    def _():
        im = dark(); put(im, harry("worry"), 520, 640)
        logo(im, "claude", 200, 480, 230); logo(im, "openai", 1080, 480, 230)
        txt(im, "10,000 SEASONS", 640, 22, size=120, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("b10", "R3 ideas", "The bottom row alone, huge, yellow ring", "20TH MAN UTD 11")
    def _():
        im = red(); d = ImageDraw.Draw(im)
        d.rounded_rectangle([40, 440, 1240, 640], 22, fill="#f4f4f6")
        txt(im, "20", 76, 478, size=120, color="#d2141c", stroke=0, drop=False); txt(im, "MAN UTD", 300, 478, size=120, color="#14161c", stroke=0, drop=False, w=660)
        txt(im, "11", 1200, 478, size=120, color="#14161c", stroke=0, anchor="tr", drop=False)
        logo(im, "claude", 240, 220, 210); logo(im, "openai", 640, 220, 210); put(im, harry("worry"), 400, 1040, 425); return im

    @opt("b11", "R3 ideas", "Three runs of one season: Claude, ChatGPT, nobody", "WHO KEEPS THEM UP?")
    def _():
        im = flat(BLACK); glow(im, 640, 420, 600, "#2a0e14", 240)
        txt(im, "20TH. THEN?", 640, 40, size=140, color=YELLOW, anchor="tc", stroke=10)
        logo(im, "claude", 250, 440, 220); logo(im, "openai", 640, 440, 220)
        d = ImageDraw.Draw(im); d.rounded_rectangle([858, 269, 1202, 611], 60, fill="#4a4e58", outline=WHITE, width=12)
        txt(im, "NO|ONE", 1030, 330, size=100, anchor="tc", stroke=0)
        return im

    @opt("b12", "Control", "Control: no Harry, table and logos only", "2 POINTS SHORT")
    def _():
        im = dark(); table(im, 90, 230, 850, 112); txt(im, "SAVE THEM", 90, 50, size=130, stroke=10, w=850)
        logo(im, "claude", 1110, 260, 170); logo(im, "openai", 1110, 540, 170); return im

    @opt("b13", "R3 words", "The Opta number from 20 Dec, dated on the picture", "41% GO DOWN")
    def _():
        im = dark(); txt(im, "41%", 50, 80, size=300, color="#ff2b33", stroke=10, w=760)
        txt(im, "RELEGATION|RISK", 60, 420, size=90, stroke=8, w=740); txt(im, "Opta, 20 Dec", 60, 650, size=38, stroke=4)
        put(im, harry("ooh"), 640, 1010); logo(im, "claude", 690, 120, 90); logo(im, "openai", 690, 280, 90); return im

    @opt("b14", "R3 ideas", "Harry huge and worried, one number, two logos: the simplest version", "20TH")
    def _():
        im = red(); put(im, harry("worry"), 800, 920, 800); txt(im, "20TH", 40, 60, size=270, color=YELLOW, stroke=14, w=640)
        logo(im, "claude", 170, 540, 180); logo(im, "openai", 450, 540, 180); return im
    return O


# ================================================================ v80 AI football advert
def v80():
    O = []; opt = make(O)

    def s(n, **kw):
        return cover(W80 + n + ".png", **kw)

    def tags(im, y=30, size=60):
        logo(im, "claude", 110, y + 70, 100); logo(im, "openai", 1170, y + 70, 100)

    PX = {"strike": .66, "hero": .5, "bike": .53, "boot": .63}

    def duo(a, b, ca=None, cb=None, zoom=1.12, cy=.5):
        """Each half is centred on its own player."""
        ca = ca or PX[a.split("_")[0]]; cb = cb or PX[b.split("_")[0]]
        im = Image.new("RGBA", (W, H)); r = Image.new("RGBA", (W, H))
        im.paste(s(a, size=(720, H), zoom=zoom, cx=ca, cy=cy), (0, 0))
        r.paste(s(b, size=(720, H), zoom=zoom, cx=cb, cy=cy), (560, 0))
        return split(im, r)

    @opt("c01", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), our 3D striker in Cunha's place", "WHICH ADVERT / WINS?")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230)
        right = s("strike_c", size=(760, H), zoom=1.12, cx=.66, cy=.5)
        m = Image.new("L", right.size, 255); d = ImageDraw.Draw(m)
        for i in range(160):
            d.line([(i, 0), (i, 720)], fill=int(255 * i / 160))
        im.paste(right.crop((0, 0, 640, 720)), (640, 0), m.crop((0, 0, 640, 720))); cunha(im, "WHICH AD|WINS?", "AI MADE IT"); return im

    @opt("c02", "R2 copies", "Copy of Prompt Potato GPT v Claude (1.1M): same moment twice, a name bar on each", "ChatGPT / Claude")
    def _():
        im = duo("strike_c", "strike_g", cy=.4, zoom=1.1)
        txt(im, "Claude", 40, 590, size=88, box=CLAUDE); txt(im, "ChatGPT", 1240, 590, size=88, box=GPT, anchor="tr"); return im

    @opt("c03", "R2 copies", "Copy of AI Edge NOT EVEN CLOSE: words on top, a face in the middle, a logo each side", "YOU PICK")
    def _():
        im = down(duo("hero_c", "hero_g", cy=.55, zoom=1.12), 135); put(im, harry("ooh"), 430, 640)
        logo(im, "claude", 130, 560, 150); logo(im, "openai", 1150, 560, 150)
        txt(im, "YOU PICK", 640, 20, size=140, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("c04", "R2 copies", "Copy of GothamChess: two colour halves, big logos, Harry", "WHICH AD?")
    def _():
        im = split(flat(CLAUDE), flat(GPT), slant=0, line=0)
        logo(im, "claude", 215, 390, 330, tile=False); logo(im, "openai", 1065, 390, 330, tile=False)
        put(im, harry("excited"), 540, 640); txt(im, "WHICH AD?", 640, 24, size=130, anchor="tc", stroke=12); return im

    @opt("c05", "R2 copies", "Copy of Pleasant Green AD v ACTUAL: two arrows, two labels", "AD A / AD B")
    def _():
        im = duo("hero_c", "hero_g", cy=.55, zoom=1.15)
        txt(im, "AD A", 50, 545, size=140, stroke=12); txt(im, "AD B", 1230, 545, size=140, stroke=12, anchor="tr"); return im

    @opt("c06", "R3 ideas", "Two bicycle kicks, same pose, orange against teal", "SAME BOOT BRAND")
    def _():
        im = duo("bike_c", "bike_g", cy=.36, zoom=1.7)
        txt(im, "PICK ONE", 640, 560, size=140, color=YELLOW, anchor="tc", stroke=12); tags(im); return im

    @opt("c07", "R3 ideas", "Face to face on the pitch, the boots brand on the boards", "AD WAR")
    def _():
        im = down(s("face", zoom=1.12, cy=.6), 135)
        txt(im, "AD WAR", 640, 24, size=170, color=YELLOW, anchor="tc", stroke=13)
        logo(im, "openai", 140, 130, 120); logo(im, "claude", 1140, 130, 120); return im

    @opt("c08", "R3 ideas", "The boot close up, both colours, the made-up brand name", "HALFTURN")
    def _():
        im = duo("boot_c", "boot_g", cy=.68, zoom=1.3)
        txt(im, "HALFTURN", 640, 30, size=150, anchor="tc", stroke=13); logo(im, "claude", 110, 280, 110); logo(im, "openai", 1170, 280, 110); return im

    @opt("c09", "R3 ideas", "Bicycle kick, one hero picture, two logos voting", "NO CAMERA")
    def _():
        im = s("bike_c", zoom=1.75, cx=.5, cy=.36, sat=1.1)
        txt(im, "NO CAMERA.", 50, 560, size=130, stroke=12); two_logos(im, 1010, 110, 100, gap=270); return im

    @opt("c10", "R3 ideas", "Two adverts as two screens with a play button: the choice is the picture", "A or B?")
    def _():
        im = flat(BLACK); glow(im, 640, 360, 560, "#1c2a48", 230)
        for x, n, col in ((40, "strike_c", CLAUDE), (660, "strike_g", GPT)):
            tile = s(n, size=(580, 420), zoom=1.25, cx=.52, cy=.6)
            paste(im, tile, x, 240); d = ImageDraw.Draw(im); d.rectangle([x, 240, x + 580, 660], outline=col, width=16)
            cx, cy = x + 120, 560
            d.ellipse([cx - 62, cy - 62, cx + 62, cy + 62], fill=(0, 0, 0, 180), outline=WHITE, width=8)
            d.polygon([(cx - 20, cy - 34), (cx - 20, cy + 34), (cx + 38, cy)], fill=WHITE)
        txt(im, "A or B?", 640, 30, size=160, color=YELLOW, anchor="tc", stroke=10); return im

    @opt("c11", "R3 ideas", "Harry holding the choice between the two players", "WHO COOKED?")
    def _():
        im = down(duo("hero_c", "hero_g", cy=.55, zoom=1.12), 135); put(im, harry("ok_hands"), 430, 640)
        txt(im, "WHO COOKED?", 640, 22, size=120, anchor="tc", stroke=12); return im

    @opt("c12", "Control", "Control: no players and no face, the brand name and two logos", "AI AD BATTLE")
    def _():
        im = flat("#0f1220"); txt(im, "HALFTURN", 640, 80, size=190, anchor="tc", stroke=0)
        two_logos(im, 640, 470, 220, gap=620); return im

    @opt("c13", "R3 ideas", "Waiting for the real adverts: two marked boxes for one frame from each", "WHICH ONE?")
    def _():
        im = flat(BLACK); placeholder(im, (30, 190, 595, 500), "FRAME FROM|CLAUDE'S AD"); placeholder(im, (655, 190, 595, 500), "FRAME FROM|CHATGPT'S AD")
        logo(im, "claude", 90, 190, 90); logo(im, "openai", 1190, 190, 90)
        txt(im, "WHICH ONE?", 640, 24, size=120, color=YELLOW, anchor="tc", stroke=10); return im
    return O


# ================================================================ v66 series trailer
def v66():
    O = []; opt = make(O)

    def move(n="f4.6", **kw):   # our 3D test move, from behind the player; the "TEST MOVE" label is cropped off
        kw.setdefault("sat", 1.08)
        return cover(W64 + n + ".png", box=(0, 95, 1920, 1080), **kw)

    def game(n="G1_f0120"):     # our real game: the free-kick view
        return cover(W66 + n + ".jpg", box=(0, 560, 1448, 1375))

    def behind():               # our real game's behind-the-goal replay (patch notes 0.119)
        return cover(R + "../patch-notes/pages/0.119/am-before-goal-gallery-4x.jpg", box=(30, 316, 752, 716))

    @opt("d01", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), our 3D player in Cunha's place", "ZERO CODING / SKILLS")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230)
        right = down(move("f4.6", zoom=1.0, cx=.4), 130).crop((200, 0, 900, 720))
        m = Image.new("L", right.size, 255); d = ImageDraw.Draw(m)
        for i in range(180):
            d.line([(i, 0), (i, 720)], fill=int(255 * i / 180))
        im.paste(right, (580, 0), m); cunha(im, "ZERO|CODING", "EPISODE 0"); return im

    @opt("d02", "R2 copies", "Copy of the Claude-built-my-game shots: the game full frame, Harry right, three words", "I CAN'T CODE")
    def _():
        im = down(move("f4.6", cx=.0, zoom=1.0), 130); shade(im, "top", 330, 190); put(im, harry("ooh"), 540, 1060)
        txt(im, "I CAN'T|CODE", 40, 30, size=140, stroke=12, w=700); return im

    @opt("d03", "R2 copies", "Copy of Alexdinho NEW AI for my own FIFA: AI mark left, face middle, the game right", "I CAN'T CODE")
    def _():
        im = down(move("f6.2", cx=.6, zoom=1.0, bright=.95), 150)
        logo(im, "claude", 180, 420, 210); put(im, harry("grin"), 600, 560)
        txt(im, "I CAN'T CODE", 640, 16, size=124, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("d04", "R2 copies", "Copy of DAY 1 / DAY 12 (Clydiie, 306K): the old flat view and the 3D player", "BEFORE / NOW")
    def _():
        im = split(game("G0_f0042"), move("f4.6", cx=.42), slant=50)
        txt(im, "2D", 40, 30, size=130, box="#101216"); txt(im, "3D", 1240, 30, size=130, box=YELLOW, color=BLACK, anchor="tr"); return im

    @opt("d05", "R2 copies", "Copy of HOLY SHOT title bar: a white bar on top, the game below", "MY OWN GAME")
    def _():
        im = Image.new("RGBA", (W, H)); im = down(move("f6.2", cx=.55, zoom=1.0), 140)
        d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 180], fill=WHITE)
        txt(im, "ZERO CODE", 640, 22, size=130, color=BLACK, anchor="tc", stroke=0, drop=False); return im

    @opt("d06", "R3 ideas", "Our game from behind the player, no face, nothing else", "I CAN'T CODE")
    def _():
        im = move("f4.6", cx=.75, zoom=1.35); shade(im, "right", 620, 200)
        txt(im, "I CAN'T|CODE", 1230, 90, size=150, stroke=12, anchor="tr", w=620); return im

    @opt("d07", "R3 ideas", "Harry huge, the game behind him", "I CAN'T CODE")
    def _():
        im = down(move("f3.8", cx=.0, zoom=1.0, bright=.8), 90); put(im, harry("worry"), 800, 920, 820)
        txt(im, "I CAN'T CODE", 40, 20, size=104, color=YELLOW, stroke=11, w=700); return im

    @opt("d08", "R3 ideas", "Our free kick as the real game shows it, Harry in the corner", "I MADE THIS?")
    def _():
        im = game("G1_f0120"); shade(im, "bottom", 260, 160); put(im, harry("ooh"), 440, 1090)
        txt(im, "I MADE THIS?", 40, 590, size=104, stroke=11, w=860); return im

    @opt("d09", "R3 ideas", "The behind-the-goal replay from our game", "BUILT BY TALKING")
    def _():
        im = behind(); shade(im, "bottom", 320, 210)
        txt(im, "BUILT BY|TALKING", 40, 440, size=118, stroke=11, w=800); logo(im, "claude", 1140, 590, 130); return im

    @opt("d10", "R3 ideas", "Claude's mark and Harry: who writes the code", "IT CODES. / I PLAY.")
    def _():
        im = split(down(move("f4.6", cx=.68, zoom=1.0), 135), flat(CLAUDE), slant=70); shade(im, "top", 200, 150)
        logo(im, "claude", 800, 200, 200, tile=False); put(im, harry("grin"), 600, 1060)
        txt(im, "IT CODES.", 36, 18, size=104, stroke=11, w=620); txt(im, "I PLAY.", 36, 590, size=104, color=YELLOW, stroke=11, w=620); return im

    @opt("d11", "R3 ideas", "Our player, an arrow and YOU: this is the thing you will play", "EPISODE 0")
    def _():
        im = down(move("f4.6", cx=.4, zoom=1.0), 140); shade(im, "top", 200, 180)
        txt(im, "EPISODE 0", 640, 24, size=150, anchor="tc", stroke=13)
        arrow(im, (850, 440), (640, 500), YELLOW, 30, 30); txt(im, "ME", 880, 380, size=110, color=YELLOW, stroke=11); return im

    def july(box, w=W):         # the real game of 24 July 2026, run again: the keeper dives by stretching into an oval
        a = Image.open(W66 + "july_keeper.jpg").convert("RGB").crop(box).resize((w, 720), Image.LANCZOS)
        im = flat(BLACK); im.paste(a, (0, 0)); return im

    def today(**kw):            # today's game, its own goalkeeper mode: the same dive, filmed at eight times the sharpness
        return cover(W66 + "now_keeper.jpg", box=(50, 905, 1330, 1625), **kw)

    @opt("d21", "R4 real July", "The same man five months apart: July's keeper diving, and today's. Both are real frames of the game", "JULY / NOW")
    def _():
        im = split(july((640, 60, 1340, 780), 700), today(sat=1.1, bright=1.06), slant=50); shade(im, "top", 230, 150)
        txt(im, "JULY", 34, 20, size=150, stroke=12); txt(im, "NOW", 1246, 20, size=150, color=YELLOW, anchor="tr", stroke=12); return im

    @opt("d22", "R4 real July", "July's keeper on his own, with one arrow and the joke", "OUR KEEPER")
    def _():
        im = july((130, 215, 1430, 946)); shade(im, "bottom", 260, 190)
        txt(im, "OUR KEEPER", 40, 566, size=130, stroke=12, w=900); arrow(im, (700, 560), (800, 440), YELLOW, 26, 30); return im

    @opt("d12", "Control", "Control: no game picture, Harry and words on black", "ZERO CODE")
    def _():
        im = flat(BLACK); put(im, harry("excited"), 660, 950); txt(im, "ZERO|CODE", 60, 150, size=210, stroke=0, w=640); return im

    @opt("d13", "R3 ideas", "Game on the left, Harry in his own panel on the right, the AI mark between", "I CAN'T CODE")
    def _():
        im = down(move("f6.2", cx=.55, zoom=1.0), 150)
        panel = flat("#10121a"); glow(panel, 1010, 420, 380, "#2b3a66", 220)
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(800, 0), (W, 0), (W, H), (720, H)], fill=255)
        im = Image.composite(panel, im, m); ImageDraw.Draw(im).line([(800, -5), (720, H + 5)], fill=YELLOW, width=12)
        put(im, harry("ooh"), 500, 1010); logo(im, "claude", 1010, 130, 130)
        txt(im, "I CAN'T CODE", 30, 20, size=92, stroke=10, w=700); return im
    return O


# ================================================================ v64 AI skill move
def v64():
    O = []; opt = make(O)

    def move(n, **kw):
        kw.setdefault("sat", 1.1)
        return cover(W64 + n + ".png", box=(0, 95, 1920, 1080), **kw)

    def path(im, pts, colour=YELLOW, w=16):
        """The ball's path, dotted, with an arrow head at the end (the TEST move's, to be redrawn for the real one)."""
        for a, b in zip(pts, pts[1:-1]):
            for i in range(6):
                x, y = a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6
                ImageDraw.Draw(im).ellipse([x - w / 1.6, y - w / 1.6, x + w / 1.6, y + w / 1.6], fill=colour, outline=BLACK, width=3)
        arrow(im, pts[-2], pts[-1], colour, w + 6)

    def ph(im, box):
        placeholder(im, box, "MIKEY'S|FACE")

    @opt("e01", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), our 3D player in Cunha's place", "THE UNTOLD / MOVE")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230)
        right = down(move("f5.4", zoom=1.0, cx=.55), 120).crop((260, 0, 960, 720))
        m = Image.new("L", right.size, 255); d = ImageDraw.Draw(m)
        for i in range(180):
            d.line([(i, 0), (i, 720)], fill=int(255 * i / 180))
        im.paste(right, (580, 0), m); cunha(im, "HE HAS|NO IDEA", "NEW MOVE"); return im

    @opt("e02", "R2 copies", "Copy of Kieran Brown's AI moves (1.2M): move mid-action, ball path, the AI's answer as a card", "AI's NEW MOVE")
    def _():
        im = down(move("f6.2", cx=.5, zoom=1.0), 140)
        d = ImageDraw.Draw(im); d.rounded_rectangle([20, 24, 450, 240], 26, fill=WHITE)
        logo(im, "claude", 80, 80, 56); txt(im, "AI's new|move", 138, 42, size=44, color="#444444", stroke=0, drop=False, w=300)
        txt(im, "THE ???", 235, 148, size=76, color=BLACK, anchor="tc", stroke=0, drop=False)
        path(im, [(560, 700), (430, 705), (300, 670), (220, 590), (200, 470)]); return im

    @opt("e03", "R2 copies", "Copy of RONALDO v ME split: the move on the left, the man it beats on the right", "MOVE / DEFENDER")
    def _():
        l = Image.new("RGBA", (W, H)); l.paste(move("f5.4", size=(720, H), cx=.42, zoom=1.15), (0, 0))
        r = Image.new("RGBA", (W, H)); r.paste(move("f6.2", size=(720, H), cx=.76, zoom=1.1), (560, 0))
        im = down(split(l, r, slant=40), 150)
        txt(im, "AI MOVE", 40, 30, size=96, box="#111111", color=YELLOW); txt(im, "NO CLUE", 1240, 30, size=96, box=RED, anchor="tr"); return im

    @opt("e04", "R3 untold", "Mikey's face big on the right (placeholder), the move on the left, ball path", "HE DOESN'T KNOW")
    def _():
        im = down(move("f6.2", cx=.55, zoom=1.0), 150); shade(im, "top", 180, 170); ph(im, (880, 180, 380, 520))
        txt(im, "HE DOESN'T KNOW", 640, 16, size=108, anchor="tc", stroke=12)
        path(im, [(520, 700), (400, 705), (280, 670), (180, 590), (140, 480)]); return im

    @opt("e05", "R3 untold", "Harry's finger-to-nose secret face with the move: he knows, the other man does not", "DON'T TELL HIM")
    def _():
        im = down(move("f5.4", cx=.0, zoom=1.0), 150); shade(im, "top", 180, 170); put(im, harry("ok_hands"), 500, 1080)
        txt(im, "DON'T TELL HIM", 640, 16, size=108, anchor="tc", stroke=12); return im

    @opt("e06", "R3 untold", "The defender ringed in the real 3D frame, three words", "HE DOESN'T KNOW")
    def _():
        im = down(move("f6.2", cx=.55, zoom=1.0), 150); shade(im, "top", 180, 170)
        ring(im, 887, 300, 165, YELLOW, 16); txt(im, "HE DOESN'T KNOW", 640, 16, size=108, color=YELLOW, anchor="tc", stroke=12); return im

    @opt("e07", "R3 words", "The move mid-step, the AI's mark, two words", "AI INVENTED")
    def _():
        im = down(move("f5.4", cx=.45, zoom=1.0), 130); shade(im, "right", 500, 190)
        logo(im, "claude", 160, 170, 180); txt(im, "NEW|MOVE", 1240, 420, size=140, anchor="tr", stroke=12)
        path(im, [(470, 700), (330, 700), (200, 640), (150, 510)]); return im

    @opt("e08", "R3 untold", "Today with no real faces: our man from behind, the question over the defender", "WHAT WAS THAT?")
    def _():
        im = down(move("f7.0", cx=.55, zoom=1.0), 150); shade(im, "top", 180, 180)
        txt(im, "WHAT WAS THAT?", 640, 16, size=104, anchor="tc", stroke=12); return im

    @opt("e09", "R3 untold", "Faces only: Harry grinning left, Mikey (placeholder) right, the move between", "HE HAS NO IDEA")
    def _():
        im = down(move("f3.8", cx=.45, zoom=1.0), 150); shade(im, "top", 180, 170)
        put(im, harry("grin"), 430, 165); ph(im, (930, 220, 320, 470))
        txt(im, "HE HAS NO IDEA", 640, 16, size=108, anchor="tc", stroke=12); return im

    @opt("e10", "R2 copies", "Copy of b2studios AI invents (4.1M): the 3D figure mid-move, nothing else", "(no words)")
    def _():
        im = down(move("f6.2", cx=.45, zoom=1.0, sat=1.2), 70); path(im, [(520, 660), (370, 690), (230, 640), (140, 520), (120, 390)]); return im

    @opt("e11", "R3 words", "The secret as a stamp over the defender's end", "SECRET MOVE")
    def _():
        im = down(move("f5.4", cx=.45, zoom=1.0), 150); shade(im, "top", 180, 180)
        txt(im, "SECRET MOVE", 640, 14, size=112, color=YELLOW, anchor="tc", stroke=13); logo(im, "claude", 1140, 590, 130); return im

    @opt("e12", "Control", "Control: no game art, Harry, Mikey's box and words", "HE DOESN'T KNOW")
    def _():
        im = flat(BLACK); put(im, harry("ooh"), 500, 270); ph(im, (760, 180, 480, 520))
        txt(im, "HE DOESN'T KNOW", 640, 26, size=108, color=YELLOW, anchor="tc", stroke=8); return im

    @opt("e13", "R3 photo plan", "The layout for the filmed day: a real photo of the move filling the left, Mikey's face right", "HE DOESN'T KNOW")
    def _():
        im = flat(BLACK); placeholder(im, (30, 170, 780, 520), "HARRY|MID MOVE", "PLACEHOLDER PHOTO"); ph(im, (840, 170, 410, 520))
        path(im, [(760, 660), (620, 690), (500, 680), (420, 640), (390, 560)])
        txt(im, "HE DOESN'T KNOW", 640, 30, size=108, anchor="tc", stroke=10); return im
    return O


SETS = {"v78": (v78, "v78-ai-trains-football"), "v79": (v79, "v79-ai-saves-man-united"), "v80": (v80, "v80-ai-football-ad"),
        "v66": (v66, "v66-series-ep0-trailer"), "v64": (v64, "v64-ai-skill-move")}


def main():
    want = [a for a in sys.argv[1:] if a in SETS] or list(SETS)
    only = {a for a in sys.argv[1:] if a not in SETS}
    for key in want:
        fn, slug = SETS[key]
        out = T + slug + "/lab"; os.makedirs(out, exist_ok=True)
        for i, rnd, idea, words, f in fn():
            if only and i not in only:
                continue
            f().convert("RGB").save(f"{out}/{i}.jpg", quality=90)
        print(slug, "done", flush=True)
        sheet(slug)


def sheet(slug):
    """One sheet, every option at 320 px wide (phone feed size)."""
    d = T + slug + "/lab"
    ids = sorted(f for f in os.listdir(d) if f.endswith(".jpg"))
    S = Image.new("RGB", (4 * 332 + 12, ((len(ids) + 3) // 4) * 214 + 12), (15, 15, 15)); dr = ImageDraw.Draw(S)
    for k, f in enumerate(ids):
        x, y = 12 + (k % 4) * 332, 12 + (k // 4) * 214
        S.paste(Image.open(f"{d}/{f}").resize((320, 180), Image.LANCZOS), (x, y)); dr.text((x, y + 184), f[:-4], fill=(255, 255, 255))
    S.save(T + slug + "/sheet_320.jpg", quality=90)


if __name__ == "__main__":
    main()
