# Following up a viral video: what the evidence says (11 Dec 2026)

Question: how do creators follow up a hit? Case: "The Cunha slip, explained" (41 s 9:16, did well on Facebook Reels, comments ask for more; a 3-5 min YouTube version exists).
Labels: **MEASURED** = real data. **EXPERT** = a known person or platform says so, no data shown. **REASONING** = my own call.

## 1. What happens after a hit (the biggest dataset I found)
- 563 YouTube breakouts (3x+ a channel's normal views) on 152 channels, 2025-26. Breakout median 5.79x normal. **The next upload: 1.34x normal**, which is only 20.8% of the hit's views. 60% of next uploads beat normal. 23% reached 3x+. After an ordinary video, only 6.3% reach 3x+. So a hit lifts the next video, but most of the spike is gone at once. MEASURED (long-form only, not Shorts; shows a link, not a cause). [OverseerOS](https://www.overseeros.com/blog/what-happens-after-youtube-video-goes-viral)
- Speed: uploads 0-7 days after the hit got 1.20x. Uploads 8-30 days after got 1.42x. "No evidence that rushing improved" views. MEASURED, same source.
- Same topic: in a second set (390 breakouts, 213 channels), 37 follow-ups that clearly carried on the hit's topic got **2.19x normal**, against 1.03x for the rest. Small group, not proof. MEASURED. Their advice: do not repeat the video; ask what viewer question it revealed, and answer that. EXPERT. [OverseerOS](https://www.overseeros.com/blog/repeat-viral-youtube-success)
- YouTube judges each video on its own, not as a channel average. A weak video does not sink the next one; there is "no penalty box". EXPERT (Todd Beaupré, YouTube growth lead, via [Search Engine Journal](https://www.searchenginejournal.com/youtube-algorithm-myths-debunked-insights-from-the-growth-team/510091/)).

## 2. What known creators and platforms say
- Paddy Galloway (MrBeast's strategist): "run it until they stop you". When a format still works for your audience, double down; do not drop it because others copy it. EXPERT. [Colin and Samir](https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway)
- Jenny Hoyos (Shorts): set the viewer's expectation early; her structure is set up a conflict, resolve it, set up a new one. That last step is a natural bridge to a follow-up. EXPERT (interview summaries). [vidIQ](https://vidiq.com/blog/post/how-jenny-hoyos-gets-10m-views-per-youtube-short/)
- MrBeast's leaked guide: the first minute is where most people leave, so the hook matters most. It says nothing on follow-ups. EXPERT. [Tubefilter](https://www.tubefilter.com/2024/09/17/mrbeast-internal-production-guide-leaked-key-points/)
- TikTok: you can reply to any comment with a video. The comment shows as a sticker on the video, and the reply also posts as a new video on your page. TikTok says this "answers questions" and builds the link with your audience. EXPERT (platform, no numbers). [TikTok newsroom](https://newsroom.tiktok.com/en-gb/product-tutorial-reply-to-comments-with-video)
- YouTube Shorts can carry a "related video" link to any video on the channel, shown under the handle. EXPERT (platform). [YouTube Help](https://support.google.com/youtube/answer/14075157)
- Facebook ranks original content first and cuts reach for duplicate videos. So a re-cut of the same Cunha video would be held back. EXPERT (platform). [Meta](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/)
- How long a short keeps earning: Facebook Reels about 65 days, TikTok and Shorts about 35 days, with most Shorts views in the first 24-48 h. MEASURED but weak (no method given; the page contradicts itself). [Measure Studio](https://www.measure.studio/blog/tiktok-vs-reels-vs-shorts)

## 3. Football explainer channels
- I found no public before-and-after numbers for a football explainer sequel (Tifo, HITC Sevens, Statman Dave). Treat this gap as real. Search found nothing usable.
- Our own Tifo decode (repo, 8 Dec, Apify): news-peg club drama has a median of 399k views; history/trivia has 75k. One repeated Shorts game ("Who's on my head?") has a 948k median against 339k for other Shorts. A format repeated with fresh content wins for them. MEASURED. `docs/marketing/research/tifo-decode.md`

## 4. How follow-ups fail
- Same video, new words: "Part 2" with the same jokes slightly reworded, without knowing why part 1 worked. EXPERT, weak source. [Hard Drive](https://hard-drive.net/?p=31569)
- The promised part 2 that never comes: viewers search for it, fail, and give up ("ghost results"). EXPERT (same report).
- Episode numbers in titles: new viewers skip "Ep. 2" and look for the first one. Each later episode earned less. EXPERT (one creator's experience, no numbers). [vidIQ](https://vidiq.com/blog/post/stop-using-episode-numbers-gaming-content)
- Judging the follow-up against the hit: a normal next video gets about 20% of the hit's views (section 1). That is not a flop. REASONING from MEASURED.

## What Knowitball should do for the Cunha follow-up
1. **Within 7 days, without rushing the craft.** Videos posted 8-30 days after a hit did no worse than 0-7 days (1.42x against 1.20x), and Facebook Reels keep earning for weeks. Exception: if Cunha slips again in a match, make it that day (news peg, as `BANK.md` already says). Evidence: OverseerOS, Measure Studio, Tifo decode.
2. **Answer the top comment's question. Do not re-cut the video.** Pick the most-asked question in the comments (e.g. "why don't other players slip?" or "can he fix it?") and build a new 40 s explainer in the same locked style. Same topic gave 2.19x against 1.03x, and Facebook cuts reach for duplicates. Evidence: OverseerOS, Meta.
3. **Facebook first, then the TikTok comment-reply version.** Post on Facebook, where the audience already reacted. On TikTok, post it as a "reply to comment" with the comment sticker showing, so the question is the hook. Keep the A/B on two hooks. Evidence: TikTok newsroom; our own result. REASONING on the order.
4. **The hook is the new question, not "Part 2".** Open with the comment or the question in the first 2 s, then add one line of context so a new viewer is not lost ("Last week we showed why Cunha slips..."). No episode number in the title or the cover. Evidence: Hoyos, vidIQ, Beaupré (each video is judged alone).
5. **Link both ways.** Pin a comment on each video that points to the other. On YouTube Shorts, set "related video" to the 3-5 min Cunha video. Put all explainers in one "Explained" playlist. Evidence: YouTube Help; vidIQ (playlist over numbers).
6. **Judge it against our normal, not against the hit.** Count it as a win at 1.3x our usual views (the measured median). If it beats 2x, make "Explained" a weekly slot (Galloway: run it until they stop you). Evidence: OverseerOS, Galloway.

Gaps: no football sequel numbers found; the follow-up studies are YouTube long-form, not Reels. Our own next 3 explainers are the real test.
