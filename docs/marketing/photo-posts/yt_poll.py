# YouTube community post: "who wins?" vote, square 1080x1080 (Harry, 12 Dec 2026:
# "for a youtube post I need the caption and image for the like/share/comment for the city game").
# Same look and same vote key as match_statics.py poll (Like = home, Comment = draw, Share = away),
# but square (YouTube's feed shows square best) and led by the two badges, so no player photo is needed.
#   python3 docs/marketing/photo-posts/yt_poll.py docs/marketing/photo-posts/examples/city_chelsea_2026-12-12.json
# Output: .recordings/pl-images/<json name>_ytpoll.jpg (never in git).
import importlib.util, json, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("ms", HERE + "/match_statics.py"); ms = importlib.util.module_from_spec(_s); _s.loader.exec_module(ms)
pp, pr, ANT, INT = ms.pp, ms.pr, ms.ANT, ms.INT
WHITE, DEEP, CYAN, SOFT, MAGENTA = ms.WHITE, ms.DEEP, ms.CYAN, ms.SOFT, ms.MAGENTA
W = H = 1080


def yt_poll(m):
    im = ms.split_bg(tuple(m["home_colour"]), tuple(m["away_colour"])).crop((0, 0, W, H))
    ms.shade_band(im, 560, 1080, 220); ms.mark(im); d = ImageDraw.Draw(im)
    # the two badges, big, with V between
    ms.badge_disc(im, m["home"], 250, 250, 150); ms.badge_disc(im, m["away"], W - 250, 250, 150)
    d = ImageDraw.Draw(im); d.text((W / 2, 255), "V", font=ANT(150), fill=WHITE, anchor="mm")
    pp.paste(im, pp.fit_italic("WHO WINS TODAY?", 112, WHITE, W - 90, shadow=DEEP, sw=4), W / 2, 430, "mt")
    d = ImageDraw.Draw(im)
    ms.pill(d, f"{m['home'].upper()} v {m['away'].upper()}  ·  {m['kickoff_line']}", 600)
    opts = ((pp.emoji_img("👍", 84), m["home"], m["home"].upper(), "LIKE"), (pp.emoji_img("💬", 84), None, "DRAW", "COMMENT"),
            (pp.emoji_img("↪️", 84), m["away"], m["away"].upper(), "SHARE"))
    for i, (em, club, lab, act) in enumerate(opts):
        cx = 190 + i * 350; top = 680
        lay = Image.new("RGBA", (310, 320), (0, 0, 0, 0)); ImageDraw.Draw(lay).rounded_rectangle([0, 0, 309, 319], radius=28, fill=(26, 0, 34, 225), outline=(255, 255, 255, 80), width=2)
        im.alpha_composite(lay, (int(cx - 155), top))
        im.alpha_composite(em, (int(cx - em.width / 2), top + 18))
        dd = ImageDraw.Draw(im); dd.text((cx, top + 132), act, font=INT(30, "ExtraBold"), fill=CYAN, anchor="mm")
        if club: ms.badge_disc(im, club, cx, top + 205, 40)
        else: ImageDraw.Draw(im).text((cx, top + 205), "=", font=ANT(74), fill=WHITE, anchor="mm")
        f = INT(30, "ExtraBold"); dd = ImageDraw.Draw(im)
        while dd.textlength(lab, font=f) > 280: f = INT(f.size - 2, "ExtraBold")
        dd.text((cx, top + 280), lab, font=f, fill=WHITE, anchor="mm")
    ImageDraw.Draw(im).text((W / 2, 1040), "Like, comment or share to vote", font=INT(30, "Bold"), fill=SOFT, anchor="mm")
    return im


if __name__ == "__main__":
    src = sys.argv[1]; m = json.load(open(src)); name = os.path.splitext(os.path.basename(src))[0]
    out = f"{pr.OUT}/{name}_ytpoll.jpg"; yt_poll(m).convert("RGB").save(out, quality=92); print(out)
