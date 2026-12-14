# v56 "Why Does Everyone Fall For The Mbappé Chop?": saturation gate (14 Dec 2026)

Gate: `.claude/skills/video-concepting/SKILL.md` section 0. Upload: Tue 15 Dec.

**Verdict: GAP inside a hot topic. Go, with two changes before upload (section 5).**
Nobody has made a long video that explains the Mbappé chop. 0 long videos on the exact idea, in any month. The trigger
(Arsenal 2-4 Real Madrid, 9 Dec) is 5 days old and still pulling 26 new long videos a month. The closest format twin
("Why Defenders Always Fall for Messi's Fake") did 54x its subscribers.

## 0. How this was pulled (MEASURED)

- Apify `streamers/youtube-scraper` through `../_shared/yt_niche.py`, 32 searches (`niche-queries.json`), 20 results
  each. 31 of 32 ran. The 32nd (the exact title) hit Apify's monthly cap ($55, now $57.31 used), so I ran it with
  `yt-dlp ytsearch20`: 20 results, **all Shorts or clips under 90 s, 0 long videos.**
- 507 unique videos, **390 kept** (90 s or longer, no game/eFootball/FIFA). Data: `.recordings/thumbs/v56-mbappe-chop/niche/niche.json`
  (the thumbnail lab reads it). Groups: `groups.json`, keys `sat_*` (mine) next to the lab's own keys.
- Contact sheets, looked at by me, every thumbnail: `sheet_top_vpd.jpg`, `sheet_outliers.jpg`, `sheet_mbappe_explain.jpg`,
  `sheet_exact_chop.jpg` (all in `.recordings/thumbs/v56-mbappe-chop/niche/`).
- Transcripts (yt-dlp subtitles, cookies): `.recordings/transcripts/<id>.en.vtt`.
- Search shows about 20 results a query and moves between runs. The numbers rank; they are not census counts.

## 1. The competition (MEASURED)

| Group | Videos | In the last 30 days | Median views | Median views a day | Last 30 days: median views / a day |
|---|---|---|---|---|---|
| **Exact idea**: a long video with "chop" in the title | 15 (14 channels) | **0** | 139K | 54 | none |
| Of those, about Mbappé | **0** | 0 | | | |
| Exact title search ("why does everyone fall for the mbappe chop") | 0 long (20 Shorts/clips) | | | | |
| Mbappé explainers ("why/how/skill/stop/chop" + Mbappé) | 48 | 10 | 2.6K | 24 | 5.9K / 2,190 |
| The Konsa night (any long Mbappé video) | 87 | **26** | 14K | 58 | 13K / 3,969 |
| "One move / fall for / can't stop" titles | 33 | 4 | 34K | 56 | 44K / 4,525 |

Plain reading:
1. **The "chop" shelf is old and empty of Mbappé.** All 15 chop videos are Ronaldo-chop tutorials and compilations,
   the newest 3.8 years old. The top one is a music video (Joe Weller, 18M).
2. **The Konsa night is crowded, but with highlights, cams and reactions,** not explanations. The 26 recent ones are
   highlights (Arsenal 1.7M, 442oons 370K), player cams (AKXCOMPS 174K), pundit shows (The Rest Is Football 136K,
   CBS 147K) and reactions (Guap Motion 68K).
3. **One competitor already sells our twist:** Guap Motion, "Kylian Mbappe Has Just TURNED To RONALDO In The UCL..."
   (68K, 16K a day, 4 days old). It is a reaction stream (16 min, "Brother, I'm speechless"), not about the move.
   The Ronaldo link is out there, so it must stay the payoff, not the title.

## 2. What banged (MEASURED)

**Top 3 for us** (same shape: one move or one habit, explained):

| # | Video | Channel (subs) | Views | Age | Views a day | Views ÷ subs |
|---|---|---|---|---|---|---|
| 1 | [Why Defenders Always Fall for Messi's Fake](https://www.youtube.com/watch?v=2VubxGJAvy4) | Football Forge (3.6K) | 193K | 479 d | 404 | **54x** |
| 2 | [How a Winger Who Only Used One Foot Destroyed Everyone](https://www.youtube.com/watch?v=dcAGmPUfmQ8) (Robben) | Jayse (13K) | 1.27M | 1,260 d | 1,010 | **97x** |
| 3 | [Why Does Cunha Fall When He Shoots? (It's On Purpose)](https://www.youtube.com/watch?v=clzG5u1xcMA) (ours) | KNOWITBALL (4.8K) | 226K | 6 d | 35,388 | **47x** |

Also on the page: [Every Football Player's Signature Move Explained](https://www.youtube.com/watch?v=1rSeqFoQM18)
(Football Larper, 16K subs: 105K in 12 days, 8,883 a day, 6.6x); [The Day Kylian Mbappé Made An Entire Country
Shiver](https://www.youtube.com/watch?v=pSDzZXdJqo4) (Number 9, 120K subs: 4.4M, 37x); [How Mbappe Embarrassed
Arsenal](https://www.youtube.com/watch?v=v84Fu06YcwY) (The Rest Is Football: 136K in 3 days, 45,923 a day).
Beyond football (views ÷ subs): "What Makes Curry's Shot So Good?" 269x, "Kyrie Irving Teaching Fundamentals" 213x,
"Every Type of Football Shot Explained In 8 Minutes" 128x, "COLDEST Crossovers in NBA" 43x.

Our title has the exact shape of #1: "Why [everyone / defenders] [always] fall for [star]'s [move]". That shape is proven.

## 3. Thumbnail patterns that banged (SEEN, counted by me on `sheet_top_vpd.jpg` and `sheet_outliers.jpg`, 60 thumbs)

1. **Real photo or match frame:** 53 of 60. Drawings only win as "every X explained" icon grids (3 of the top 6
   outliers by views ÷ subs: the shot grids and Curry's angle lines). Not our title.
2. **The defender on the floor, real frame:** IbraAlliance's Konsa still (142K, 33K a day) is just Konsa on the grass
   and Mbappé running on. The moment itself sells. Messi "Deadly Feint" (54x) is also the defender beaten, mid-move.
3. **Face + a 3-5 word claim, face on one side, words on the other:** Robben "NOBODY COULD STOP HIS ONE MOVE" (97x);
   Saka "HE IS F*CKED" (30x); our Cunha "THE CUNHA SLIP EXPLAINED" (47x). Words are a claim, not the title again.
4. **One giant word:** IMPOSSIBLE (72x, 37M; on both sheets), UNSHAKEABLE (24x), LE FLOP (37x), INSANE. 5 of 60.
5. **A circle or arrow on the feet:** "CAN'T BEAT YOUR DEFENDER?" (green circle on the foot, 34x); "UNSHAKEABLE"
   (red arrow to the ball). Circles or arrows: 4 of 60, 2 of them on the feet. Good fit for "what his feet actually do".
6. **What did NOT bang here:** tactic boards with dots, logos-and-score cards (only big channels' highlights use them),
   black screens.

**For the thumbnail lab (do not repeat the title):** test (a) the real Konsa-on-the-grass frame, Mbappé running away,
2-3 words ("STILL FALLS", "EVERY TIME"); (b) Robben-style: big Mbappé face right, "NOBODY CAN STOP THIS" / "ONE TOUCH"
left; (c) the feet: a circle on the standing foot + one word ("TRAP"). Rotate Football Forge, Jayse, IbraAlliance,
Guap Motion and The Rest Is Football as the real competitors on the search page; those are the videos ours will sit next to.

## 4. Hooks, from the transcripts (MEASURED: read by me)

| Video | First 30 s | Length / structure |
|---|---|---|
| Football Forge, Messi's fake | "Defenders know exactly what's coming. The shoulder drop, the fake... They've watched it a thousand times... been told 'Don't fall for it.' And yet... it's already too late. The defender knows it's just a fake, but their body doesn't care." | 5:55. Paradox → the body reacts before the brain → commitment → "it was mastery". AI voice, no named examples in the hook. |
| Football Larper, signature moves | "Cruyff. June 1974, the World Cup in Germany... Jan Olsson is right behind him... Cruyff drags the ball behind his standing leg... Olsson almost falls over." | 12:01. One named moment per move: name, date, place, defender, what the feet do. |
| Number 9, Mbappé v Argentina | "Have you ever seen your team go against a player who absolutely put the fear of God in you?" then the date. | 12:53. A question to the viewer, then the story. |
| Guap Motion (the twist-taker) | "Brother, I'm speechless..." | 16:29. Live reaction. |
| Jayse, Robben | blocked (YouTube bot check, twice). | 15:39. |

**Our first 30 s v the winners:** ours (L01-L05) opens on the move in 3D, then names Konsa and Gvardiol, then asks
the title question at 0:16. That matches Larper (a named moment fast) and asks the title in the first 20 s (3d rule).
What the best twin has that we do not: **the paradox.** Forge's hook works because the defender KNOWS it is coming and
still falls. Ours says "he did it to Konsa... he did it to Gvardiol" but never says they knew.

## 5. What to change before upload (REASONED from 1-4)

1. **Hook (one line, high value):** add the paradox to L03/L04. Suggested L04: "Every defender has seen this clip.
   They know it's coming. So why do they still end up on the floor?" It keeps the title question and adds the
   "they knew" twist that made Forge 54x. Keep it under 20 s total.
2. **Title: keep** "Why Does Everyone Fall For The Mbappé Chop?". It is Forge's proven shape, the exact search is empty
   of long videos, and the trigger is 5 days old. Do NOT put Ronaldo in the title (Guap Motion has that angle).
   A/B challenger: "Why Can't Defenders Stop Mbappé's Chop?" (the "can't stop" shape is 4 of the 33 "one move"
   titles in the last 30 days, all on Güler or Messi, none on Mbappé).
3. **Thumbnail:** real frame over drawing; the defender on the grass or a circle on the feet; 2-4 words that are a
   claim, not the title (section 3).
4. **Timing:** the Konsa-night videos are 3-4 days old and averaging 4K-410K views a day; interest in a trigger fades within days (Cunha's slip lived on Browse the week it happened). Tuesday 15 Dec is day 6. Do not slip it.

Cost of this gate: see the v55 file (one shared Apify bill, about $2.70 for both videos and the iceberg).
