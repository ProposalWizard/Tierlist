---
id: RUL-KIB-012
type: ruling
client: kib
tags: [rule, client-kib]
status: live
date: 2026-12-08
source: "docs/marketing/brand/socials.py:1-3"
summary: The Knowitball logo is locked to option D (the ball-in-net icon in a rounded square + the cream KNOWITBALL wordmark) for every static, thumbnail, watermark and social profile; always draw it with kit2.brand_big, never a copy.
---
Harry, 8 Dec 2026, shown four colours (gold to orange, gold, champagne, cream): "I like D ... lock them for all statics/thumbnails/watermarks going forward".
- One source: `docs/marketing/statics/kit2.py` `brand_big` with `WORD_GOLD = False`. The gold version stays in the code, off.
- The icon square shows the WHOLE icon, with the advertising boards and the grass (`ICON_CROP = (0, 0, 512, 512)`). Harry, 8 Dec 2026: "I was talking about the advertising boards in the logo".
- Social files (profile picture, YouTube banner, X header, logo PNGs): `docs/marketing/brand/socials.py` writes them to `.recordings/brand-kit/`.
- Social headers (YouTube 2560x1440, X 1500x500): the goal frame from the old banner on a mown pitch, wordmark only. `docs/marketing/brand/banner_pitch.py`. Harry, 8 Dec 2026: "keep the banner the pitch style with the goal, improve the texture of the pitch".
- Never redraw the logo by hand in a new script; import `brand_big`.
