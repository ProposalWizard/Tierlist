---
name: short-cover
description: The COVER picture for a Knowitball short (TikTok, Reels, Facebook, YouTube Shorts) - the still people see in the grid before they tap. Load WHENEVER someone says "cover", "cover photo", "need a cover for the short", "Facebook cover", "story image to promote the video", or a short is finished and has no cover. Read praise-log.md first. NOT a 16:9 YouTube thumbnail (thumbnail lab, another skill) and NOT a feed static (football-statics).
---

# Short covers

**Why (Harry, 7 Dec 2026):** *"I also need a cover photo if you can give me one for the cunha slip, this will probably be a template so do it well"*.

**Read first:** `praise-log.md` (here). Then the cover section of the explainer skill: `.claude/skills/knowitball-explainer/SKILL.md` §9.

## The original (the cover Harry picked)
The PLAIN explainer cover for the Cunha slip (Harry, 7 Dec: *"Nah im thinking something more clear visually, plain background very plain 'The cunha slip' 'explained'"*, then *"far right good"*).
Script: `docs/marketing/videos/_shared/plain_cover.py <out.jpg> "<LINE 1>" "<LINE 2>" [dark|green|white] [hero.png]`.

Other reference builds:
- Explainer with a mystery player: `_shared/explainer_cover.py`.
- A short with a long version: `v50-dele/build/short_cover.py`, `short_cover_prime.py`.
- Last to win: the cover is made by the template (`docs/marketing/last-to-win/`), the same for every competition.
- Raphinha short: `v32-raphinha-explainer/cover_short.py`.

## The method, step by step
1. **Pick the type.** Explainer = plain cover. A series (last to win, races) = that series' own cover, exactly the same layout every time. A one-off short = a made graphic for its subject (e.g. an Arsenal v Spurs graphic for an Arsenal v Spurs video).
2. **Title first.** 2-6 words, big, white, Poppins ExtraBold. One accent box (green EXPLAINED, or the series pill).
3. **The hero.** A real cut-out, whole face, no thick white sticker outline. The main names in the middle (Harry, 9 Dec: *"Make messi and ronny for center peice"*).
4. **Place everything low enough.** Title and faces inside y 285-1635 on 1080x1920, so the 4:5 grid crop and the Facebook crop still show them.
5. **Simple.** One idea, a plain or blurred background, no busy pitch unless it is the series look.
6. **Check** at grid size (about 200 px wide) and in a 4:5 crop.
7. **File it.** Attach the cover to a "COVER" comment on the video in Frame.io (`frameio_kib.py`). No separate "not used" folder.

## Hard rules (each from Harry)
1. **Never a screenshot of the video.** Harry, 7 Dec: *"nah that's basically a screenshot, you can do better"*; 9 Dec: *"nah not just screenshots - create a thumbnail like we usuall ydo"*.
2. **Plain and clear.** Harry, 6 Dec: *"simplify it alot"*; 7 Dec: *"plain background very plain"*.
3. **No cut-off faces, no thick white outlines.** Harry, 9 Dec: *"I don't like the thick white outlines and their faces are cut off"*.
4. **Low enough for Facebook, no ugly bottom blur.** Harry, 6 Dec: *"for next time every thing needs to be lower and the blur at the bottom sucks"* (after Facebook zoomed the cover).
5. **A series keeps one cover look.** Harry, 11 Dec: *"Make the last one in wins the PL graphic exactly the same for the cover as the UCL one"*.
6. **Made for the video, not borrowed.** Harry, 6 Dec: *"nah create a new cover that is amde for it like an arsenal vs spurs graphic"*.
7. **Full-screen when asked, with the right people.** Harry, 10 Dec (MSN short): *"Full screen"*, *"have messi meymar suarez"*.
8. **The cover lives in the video's comments.** Harry, 14 Dec: *"the cover for each video should be in that videos comments"*.

9. **A result video's cover never shows the result or a moment from it.** Harry, 20 Dec (074 ring match): *"basically showing a random moment, customise it like a thumbnail it doesnt have to show the contents"*. Make a thumbnail: the matchup, the format hinted, one hook line.

## Before sending
- Looked at full size, at grid size and in a 4:5 crop. Every face whole.
- Cover image stays in `.recordings/` when it carries a press photo; never in git.
