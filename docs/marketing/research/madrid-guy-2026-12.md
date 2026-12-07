# The Madrid Guy (Facebook): table-post format study, 7 Dec 2026

Source: Apify `apify/facebook-pages-scraper` and `apify/facebook-posts-scraper`, run 7 Dec 2026. Page: https://www.facebook.com/TheMadridGuyofficial/
Saw it: the numbers (scraped) and 5 of the 12 downloaded images (looked at by eye). Reasoned: the "why it works" parts.
Downloaded images (his, NOT for the repo): `/home/user/Tierlist/.recordings/madrid-guy/` (12 files, git-ignored).

## 1. Page and rhythm

| Item | Value |
|---|---|
| Followers | 4,590 (page text: "9,550 talking about this") |
| Page blurb | "Fast, accurate football news, transfers, match updates, and stats." |
| Posts pulled | 60, from 22 Aug to 7 Dec 2026 (the scraper skipped 20 Sep to 22 Nov, so that gap is the scraper's, not his) |
| Posts per day, last 2 weeks | 1 to 3 most days, 5 on a big weekend (29 Nov) |
| Share of the 60 that are tables/results | 44 of 60 (73%) |
| Photo vs video, table posts | 20 photos, 24 videos |
| Video length (table videos) | mostly 5 seconds; the two big ones 14 s and 19 s |

Posting hours, UTC (UK is the same in winter), posts since 23 Nov: 02:00 to 05:59 = 12 posts; 10:00 to 13:59 = 4; 15:00 to 19:59 = 8.
Plain reading: he posts mainly in the small hours (02:00 to 05:00 UK), the morning after games. A smaller group goes up 17:00 to 19:00, which fits finished afternoon games.
**Gap I could not measure:** how soon after the final whistle. The scraper gives post time only, not kick-off. Two clues: 28 Nov 17:02 and 17:12 and 29 Nov 17:12 posts land about 2 hours after a typical 15:00 kick-off, and the 6 Dec 18:42 table came after Sunday games. Treat "same evening, or by about 03:00 the same night" as his pattern, not "minutes after".

## 2. The table posts against the rest

Engagement = likes + comments + shares. Mean is pulled up by two viral posts, so the median is the fairer number.

| Group | Posts | Mean | Median | Best |
|---|---|---|---|---|
| All posts | 60 | 1,142 | 178 | 33,290 |
| Table / results posts | 44 | 1,402 | 189 | 33,290 |
| Everything else (lineups, predictions, news) | 16 | 428 | 43 | 2,203 |
| Table photos | 20 | 1,164 | 331 | 9,583 |
| Table videos (5 s clips) | 24 | 1,600 | 183 | 33,290 |
| Since 23 Nov only: table posts | 14 | 1,572 | 442 | 9,583 |
| Since 23 Nov only: other posts | 11 | 392 | 43 | 1,886 |

So a table post gets about 3.3x the mean and 4.4x the median of his other posts (3.7x and 10x since 23 Nov). The newest wave (Premier League table with the glossy graphic, 30 Nov to 6 Dec) gets 2,000 to 3,300 each, 3 to 7 times his median.
Video views (where given): the 14 s "Arsenal fans are crying" reel 43,235 views; five 5-second table clips 91,000 to 125,000 views each (but only 150 to 290 engagements each); the 19 s Madrid-fans-crying reel 1,522,615 views and 30,779 likes. Short table clips get huge views but thin reactions. Photos get the reactions.

## 3. What the table posts look like (looked at 5 images)

| Post | Look |
|---|---|
| PL after Matchday 14, 6 Dec (3,295) | Portrait 4:5. Dark purple background. Big "PREMIER LEAGUE STANDINGS" title, gold "STANDINGS", the trophy top right, league logo top left, small "TMG" mark. All 20 clubs, one per row: position, crest, name, MP W D L GF GA GD PTS. Top 4 blue position tabs, bottom 3 red. Points column bold and bright. Footer "Premier League 2026-27". |
| PL table, 3 Dec (3,191) | Portrait. Purple, side word "TABLE" in big ghost letters. Crests, form-style columns (+/-, GD), green bars for top 4, blue for Europa, red for relegation, with a key at the foot. |
| LaLiga Matchday 13, 23 Nov (9,583) | Tall phone shape 9:16. Red/black stadium background, gold points numbers, green/blue/red position chips for Champions League, Europa, relegation. Caption is only two score lines plus hashtags. |
| LaLiga Top 10, 28 Nov (1,191) | Portrait. Only the top 10 rows, one-line key at foot, "TMG" mark. |
| Reel, 7 Sep (1.5 million views) | 9:16 table with a meme baby and the Real Madrid badge pasted over the table, 19 s, caption "X fans are crying after defeat". |

What is on them: a ranked list, every club crest, points as the loudest number, colour for zones. What is NOT on them: no arrows for movement, no form guide, no player photos. (Note: one has a wrong season label, "2024/25", on a 2026/27 post, so he is not checking carefully. Accuracy is a gap we can beat him on.)

## 4. Top 10 posts by engagement

| # | Engagement | Date | Type | One-line format |
|---|---|---|---|---|
| 1 | 33,290 | 7 Sep | Reel 19 s | Table video with meme overlay, "rival fans are crying" after a shock loss |
| 2 | 9,583 | 23 Nov | Photo | LaLiga table plus "Latest Results", 2 score lines, no prose |
| 3 | 3,295 | 6 Dec | Photo | PL table after Matchday 14, caption names top 3, 4th, a mid-table club, ends with a question |
| 4 | 3,191 | 3 Dec | Photo | PL table, "taking shape, Arsenal on top" |
| 5 | 2,305 | 6 Dec | Photo | PL table, "getting intense" |
| 6 | 2,203 | 16 Sep | Photo | Dramatic 3-2 result card (shared from another page) |
| 7 | 1,886 | 29 Nov | Photo | Match result card, Barcelona 5-1 |
| 8 | 1,721 | 29 Nov | Photo | "My LaLiga prediction for today" before a game |
| 9 | 1,529 | 19 Sep | Reel 14 s | "Arsenal fans are crying" after a defeat, with the table |
| 10 | 1,255 | 28 Nov | Photo | LaLiga table, "Real Madrid back on top" |

Seven of ten are a table. Two of the other three are a result card and a prediction, both about a fixture the same day.

## 5. The 3 things that make them work (my reading)

1. **It is the answer to the question everyone has at that moment: "where are we now?"** One picture, whole league, no clicking. People tag their club's row and argue.
2. **The headline is a story, not a label.** "Arsenal are on top", "Real Madrid back on top", "fans are crying". The caption picks one club and one emotion, so supporters of that club share it.
3. **The picture is polished and consistent.** Same colours, same crest sizes, same top-4/relegation colouring and the same small brand mark every time, so it looks official and is easy to screenshot and repost. Posts that do not use it (lineups, news) get a median of 43.

## 6. Recipe for Knowitball (Premier League and other leagues)

**The picture (one per league per game week)**
- Portrait 4:5 (1080 x 1350) for Facebook and Instagram feed. Make a 9:16 version for stories and reels.
- Title "PREMIER LEAGUE TABLE, AFTER GAME WEEK 15" in our own colours and our own font. Do not copy his purple, trophy or "TMG" style; use the Knowitball look.
- All 20 rows: position, crest, name, played, GD, points. Keep columns few so it reads on a phone (he uses 8; we can use 5).
- Zone colours on the left bar (top 4, Europa, relegation) and a key at the bottom.
- **Our edge, what he does not do:** an up/down arrow with the number of places moved this week (he has none), and a small "form" strip of the last 5 results (W D L dots). A one-row highlight on the biggest mover.
- Footer: "knowitball.co.uk", small. Not a logo bigger than the title.
- Accuracy check before posting, by a person: right game week number, right season label, right points (he got a season label wrong).

**The caption (4 short lines)**
1. Siren emoji + one-line story in capitals: "ARSENAL GO 4 CLEAR AT THE TOP AFTER GAME WEEK 15".
2. Top 3 with points. Then one surprise line (the club that jumped most, or the one in the bottom 3 that should not be).
3. A question that makes people name a club: "Who goes down? Say your team below."
4. Our hook: "Make your own table prediction on knowitball.co.uk". Hashtags: #PremierLeague plus the 2 or 3 biggest clubs in the story.

**Timing**
- Post when the last game of the round ends: Saturday 5pm games = post by about 7:30pm; Sunday late games = post that night; midweek = by 10:30pm. A second, short "latest results" photo (2 to 3 scores) goes up earlier when the first games end, as he does (the 9,583 post).
- Each league goes out once its own round is done: Premier League, Championship, LaLiga, Serie A, Bundesliga, Ligue 1, Champions League after each match night.
- Photo first (it gets the reactions). Add a 5 to 8 second video of the same table with the rows sliding into place; his short clips get huge views, thin reactions.
- One "rival fans are crying/laughing" reel only when a top club loses, with a real reaction clip, not a cheap meme overlay.

**Plan for the first 4 weeks**
- Week 1: Premier League table photo after every game week; measure median engagement.
- Week 2: add LaLiga and Champions League; add arrows and form strip.
- Week 3: add the 5-second slide-in video of the same table; compare views and reactions.
- Week 4: keep the best 2 formats, drop the rest.
- Success mark: median above 440 engagement per table post. That is what his table posts reach since 23 Nov (442 median) with 4,590 followers.

## 7. Limits of this study

- 60 posts only; the scraper missed 20 Sep to 22 Nov.
- Comments are not always given (blank = none shown); shares and likes are.
- Post time to final whistle is not measurable from this data; no kick-off times were pulled.
- Engagement is public counts, not reach. Views were only given for videos.
- One viral reel (33,290) is 29% of all engagement; do not plan around a repeat.
