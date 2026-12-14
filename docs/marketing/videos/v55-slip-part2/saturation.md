# v55 "Why Is Bellingham Always On The Floor?": saturation gate (14 Dec 2026)

Gate: `.claude/skills/video-concepting/SKILL.md` section 0. Upload: Wed 16 Dec. Follow-up to v31 (226K, 47x subs, 6.2% click rate).

**Verdict: CROWDED NEXT DOOR, BUT WE HAVE AN EDGE. Go, with one change to the first 30 seconds (section 5).**
- **Gap:** 0 long videos explain why Bellingham is always on the floor. 0 football videos explain falling as technique,
  except ours.
- **Edge:** (1) it follows a 226K video; (2) the angle (falling is part of being good) is the opposite of what the
  feed says.
- **Risk:** 15 days ago Bellingham was sent off for diving against Alavés. Every Bellingham "floor" video in the last
  30 days is about that dive (7 of 7). Our title will be read as "he dives". The script never mentions it.

## 0. How this was pulled (MEASURED)

- 30 searches (`niche-queries.json`). 12 ran on Apify (`../_shared/yt_niche.py`, 20 results each) before Apify's
  monthly cap stopped it ($55 cap, $57.31 used). The other 18 (dive / flop / fall / non-football) ran on `yt-dlp ytsearch40`:
  559 long videos with views and length. Full details (date, subscribers) only for the top 20 by views (16 came back),
  because YouTube's bot check limits detail calls.
- `.recordings/thumbs/v55-slip-part2/niche/niche.json` now holds **293 videos**: 122 from my Apify searches, 155 shared
  from v56's Apify searches (added by the thumbnail-lab agent; key `borrowed`), 16 from the yt-dlp fill (`source:
  yt-dlp-fill`). The flat yt-dlp list (views and length only): `niche/flat_fill.json`.
- Groups: `groups.json`, keys `sat_*` (mine), next to the lab's keys. Sheets I looked at: `sheet_top_vpd.jpg`,
  `sheet_bell_floor.jpg`, `sheet_sat_outliers.jpg`, `sheet_sat_fall_format.jpg`.
- Transcripts: `.recordings/transcripts/<id>.en.vtt`.

## 1. The competition (MEASURED)

| Group | Videos | In the last 30 days | Median views | Last 30 days: median views / a day |
|---|---|---|---|---|
| **Exact idea:** Bellingham + floor / fall / dive / penalty in the title | 14 | 7 | 762 | 34K / 2,243 |
| Of those, explaining his falls as technique | **0** | 0 | | |
| All long Bellingham videos (Apify) | 97 | 29 | 35K | 17K / 2,243 |
| "Why / how ... fall / dive / flop / slip" (any sport) | 13 | 2 (ours and a Cunha clip) | 85K | |
| Dive / flop titles in the yt-dlp list (views only) | 66 dive, 43 flop | dates not pulled | | |

Plain reading:
1. **The 7 recent "floor" videos are all the Alavés red card.** Real Madrid 1-2 Alavés: VAR overturned a late penalty
   and showed Bellingham a second yellow for diving (Pitchside FC transcript; ESPN highlights 909K in 15 days).
   Followed by "Mourinho's penalty comments" (ESPN 85K), "Media slams... shameful penalty dive" (17K), an Indonesian
   reaction (35K).
2. **The dive shelf is big and old:** compilations and comedy (Key & Peele "Fútbol Flop" 22M, Jack Whitehall "The Art
   of Diving" 4.7M, "Worst Dives in Football" 1.5M). Explainers are few and short: Business Insider "Why Soccer
   Players Flop So Much" 498K (3 min), Lindybeige "How to end diving in football" 128K.
3. **Bellingham opinion videos are steady:** Athletic "Why Jude Bellingham is better than you think" 145K, Vizeh
   "The Jude Bellingham Reality Check" 114K, "The Media Has Made You Hate Jude Bellingham For No Reason" 60K
   (yt-dlp list, dates not pulled). None is about his falling.

## 2. What banged (MEASURED)

| # | Video | Channel (subs) | Views | Age | Views a day | Views ÷ subs |
|---|---|---|---|---|---|---|
| 1 | [Why Does Cunha Fall When He Shoots? (It's On Purpose)](https://www.youtube.com/watch?v=clzG5u1xcMA) (ours, part 1) | KNOWITBALL (4.8K) | 226K | 6 d | 35,388 | **47x** |
| 2 | [I found Matheus Cunha's last 27 shots...](https://www.youtube.com/watch?v=BKBPTp1fcq8) | Attem 2 (7.4K) | 296K | 567 d | 521 | **40x** |
| 3 | [LeBron James FLOP Compilation](https://www.youtube.com/watch?v=Tp8TL17XxBs) | Red Blooded Sports (7.3K) | 266K | 833 d | 320 | **37x** |

Also: [Jude Bellingham RED CARD! VAR Controversy](https://www.youtube.com/watch?v=6-XznGHUFc0) (Pitchside FC, 684 subs:
34K in 15 days, 2,243 a day, 50x); [How Jude Bellingham Learned Spanish So Fast (science explained)](https://www.youtube.com/watch?v=5bwcs2h-5hQ)
(Buster, 2.9K subs: 84K in 12 days, 6,780 a day, 29x); [Why Thomas Tuchel Was Right About Jude Bellingham](https://www.youtube.com/watch?v=KHtRyOQYcQQ)
(AsWatch: 414K, 23x); [Okay, We SERIOUSLY Have to Talk About Jude Bellingham](https://www.youtube.com/watch?v=001MkuQnin0)
(GOALATO: 129K in 18 days, 6,952 a day, 6.8x).

## 3. Thumbnail patterns that banged (SEEN, counted by me on `sheet_sat_outliers.jpg` + `sheet_top_vpd.jpg`, 60 thumbs)

1. **A man flat on the floor, full body, one huge word:** LE FLOP (37x), LE FLOP 2 (21x), FLOP #6 (12x). With the
   Pitchside red-card frame and our Cunha slip, a player going down is on 5 of the 30 outliers. That IS our title as a picture.
2. **Face + short lowercase question or claim, face left, words right:** Cunha "can he score?" (40x), "nobody notices
   this." (Bellingham, 19x), "LANGUAGE GENIUS?" (Bellingham, 29x). Words do not repeat the title.
3. **Split face:** AsWatch "EGO | PROBLEMS" (Tuchel/Bellingham, 23x).
4. **The dive-news look:** collage + red circles + referee + "PENALTY OR DIVE?" (Pitchside 50x but tiny channel;
   Indonesian reaction; ESPN cards). Every Alavés video uses it. Ours must NOT look like this, or it reads as news a fortnight late.
5. Real photo or frame: 52 of 60.

**For the thumbnail lab:** test (a) real Bellingham on the grass, full body, one claim word ("AGAIN.", "ON PURPOSE?");
(b) face left with a lowercase question on the right ("is it a dive?" / "he's not diving."); (c) our Cunha layout
("THE BELLINGHAM FALL / EXPLAINED", the 47x winner) as the series look. Rotate Pitchside FC, ESPN FC, GOALATO, AsWatch
and Red Blooded Sports as the real competitors on the search page.

## 4. Hooks, from the transcripts (MEASURED: read by me)

| Video | First 30 s | Length |
|---|---|---|
| Pitchside FC, red card (50x) | "Jude Bellingham has been sent off in one of the most controversial moments of Real Madrid's season... VAR... accused Bellingham of diving... But was it really a simulation, or did the referee make a colossal mistake?" | 2:06 |
| Buster, Spanish (29x) | "How did Jude Bellingham go from speaking no Spanish to... fluent TV interviews...? Most people would assume it simply happened... but that's missing something. So today... the science behind it." | 6:31 |
| GOALATO (6.8x) | "At halftime on Tuesday night, Real Madrid were losing 1-0 at home against PSV..." then exactly what his feet did. | 10:10 |
| Hoop Uncovered, LeBron flop (319x, 76 subs) | Opens on the player's own denial ("we don't work on flopping"), then the clips that contradict it. | 13:50 |

The shared shape: **the first line is the title's subject, and the second line names what most people think, so the
video can say "that's not it".**

**Our first 30 s:** "Last week we showed you why Matheus Cunha falls over every time he shoots. Then you went into the
comments..." Bellingham arrives at about 0:12, and the dive never comes up.
1. A Browse viewer who clicked "Bellingham" hears "Cunha" first. The 3d rule says line 1 confirms the click.
2. The thing every viewer is thinking (the Alavés dive) is never named, so the comments will say it for us, angrily.

## 5. What to change before upload (REASONED from 1-4)

1. **Hook (the one change that matters):** start on Bellingham, name the dive, then turn it. Suggested opening, in
   the Buster shape:
   > "Jude Bellingham is always on the floor. After a shot, a pass, a tackle. Two weeks ago it got him sent off for
   > diving against Alavés. But most of the time he isn't diving at all. Last week we showed you why Cunha falls when
   > he shoots, and you named everyone else who does it..."
   Then the current lines from "Pulisic. Dzeko..." onwards. CHECK the Alavés facts (date, score, second yellow for
   simulation after VAR) against a match report before recording; here they come from video titles and one transcript.
2. **Title: keep** "Why Is Bellingham Always On The Floor?". The exact search has no long video. The dive story makes
   it hotter, not weaker, as long as the hook names it in the first 10 seconds.
3. **Thumbnail:** Bellingham on the floor (real photo, full body) + one claim word; never the referee/red-circle collage.
4. **Optional:** a line in THE PRICE chapter on where falling becomes diving (the referee's view). That is the
   argument the comments will have anyway.

## 6. Cost (both videos and the iceberg, 14 Dec)

Apify: about **$2.70** (46 runs on my searches; the cap then stopped Apify for the month). yt-dlp searches,
details and subtitles: $0. To finish v55's 18 searches on Apify (dates and subscribers for all of them), the
monthly cap must go up; then delete `raw/12.json` to `raw/29.json` (the yt-dlp fills) and re-run, about $1.80. Do not re-run
`yt_niche.py` blindly: it rebuilds `niche.json` from `raw/` and would drop the 155 shared and 16 filled videos.
