# v42 gap research: other players and other story forms (14 Dec 2026)

Why: v42 "What If You Were Born as Cristiano Ronaldo?" failed the saturation gate (`thumbnail-research.md`). Harry, 14 Dec: *"if we can find a gap in this market then sure - maybe a different way of telling a story rather than born as - or doing a different player - but unless we did it perfectly that's 7/8 of the same exact video we are fighting."*
Method: `.claude/skills/video-concepting/SKILL.md` section 0.

## The answer first

1. **"Born as" is dead for every football player, not only Ronaldo.** 80 football "born as" videos across 26 players. Median 89 views. Best 5.5K. Only 8 over 1,000. 73 of 80 are under 30 days old. (Measured.)
2. **A player with no "born as" copies is not a gap.** Those players (Rooney, Vinícius, Henry, Saka) also have far less life-story demand than Ronaldo. The copies get almost no views for any player, so the wrapper is the problem. (Measured, reasoned.)
3. **The gap is "I replayed Ronaldo's career" in OUR OWN game.** The replay form is proven: S2G's Ronaldo replay has 1.9M views in 30 days. Nobody else can replay a career in Knowitball. Verdict: **EDGE**.
4. **Park the "born as" title.** Keep the v42 script as a source of facts and drawings for option A.

## Sources and cost

| What | Number |
|---|---|
| Searches from Apify (`streamers/youtube-scraper`) | 9 (players 1-5: the first 9 queries) |
| Searches from the free YouTube search page (`signal.py` search) | 77 (41 players + 21 forms + 15 forms2; 3 more came back empty) |
| Apify spend | **$2.71** (account went from $54.61 to $57.31 this month) |
| Apify now | **Blocked**: "Monthly usage hard limit exceeded" ($55 cap). Resets 17 Dec 2026 |

- I checked that the two sources agree. On the free search, "what if you were born as cristiano ronaldo" gave 18 "born as" videos and Messi gave 19. Apify gave 19 and 20. (Measured.)
- The free search has no subscriber counts. Its dates are rough ("2 mo ago"). Views a day for videos older than a month are estimates.
- Queries: `gap/players/`, `gap/forms/`, `gap/forms2/` (`niche-queries.json` in each). Raw data: `.recordings/thumbs/v42-gap-players|v42-gap-forms|v42-gap-forms2/niche/raw/`. The players table: `.recordings/thumbs/v42-gap-players/niche/players_table.json`. All under `.recordings/`, never in git.

## 1. Gap search A: other players

For each player, 2 searches: "what if you were born as <name>" and "<name> life story". Long videos only (2 min or more).
- **Born as** = videos with the player's name and "born as / your life as / if you were / you are born" in the title, found by either search.
- **Demand** = the median views a day of the top 5 life-story videos. A life-story video has story, life, journey, rise, fall, biography, documentary, became, history or a similar word in the title. Trailers, goals, skills, interviews and reacts are left out.
- **Score** = demand ÷ (1 + number of "born as" videos).

| # | Player | "Born as" videos | Of those, last 30 days | "Born as" median views | Best "born as" | Life story: top-5 median views | Demand (views a day) | Score | Biggest life-story video |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Wayne Rooney | 0 | 0 | - | - | 625K | 2.5K | 2,499 | [Rooney: United Career, Management & Boxing](https://www.youtube.com/watch?v=_5p4LAemduE) 3.1M |
| 2 | Jude Bellingham | 2 | 1 | 146 | 220 | 988K | 4.9K | 1,617 | [Jude Bellingham / The Full Story](https://www.youtube.com/watch?v=pjbB95lAho8) 2.6M |
| 3 | Vinícius Jr | 0 | 0 | - | - | 568K | 1.5K | 1,546 | [The Incredible Story of Vinicius Junior](https://www.youtube.com/watch?v=iow9zpuQcZg) 4.0M |
| 4 | Lamine Yamal | 4 | 4 | 466 | 1.0K | 341K | 5.9K | 1,190 | [How a Poor Boy From Barcelona Became…](https://www.youtube.com/watch?v=26MTMJ7JXCA) 938K |
| 5 | Bukayo Saka | 0 | 0 | - | - | 277K | 1.0K | 977 | [Saka Gunners Lifestyle](https://www.youtube.com/watch?v=nBkHp5Gn2QA) 1.1M |
| 6 | David Beckham | 1 | 1 | 172 | 172 | 512K | 1.6K | 778 | [World Cup Villain to National Hero](https://www.youtube.com/watch?v=5gr4JmyIaEM) 1.7M |
| - | *Cristiano Ronaldo (v42 baseline)* | *19* | *19* | *46* | *5.5K* | *2.7M* | *13.3K* | *665* | [His entire life](https://www.youtube.com/watch?v=Yz-SndmWYxc) 30.4M |
| 7 | Harry Kane | 2 | 2 | 432 | 862 | 119K | 2.0K | 651 | [A Day in the Crazy German Life](https://www.youtube.com/watch?v=mtiKYqA04v4) 475K |
| 8 | Mario Balotelli | 0 | 0 | - | - | 288K | 555 | 555 | [Rise and Fall of Mario Balotelli](https://www.youtube.com/watch?v=gSlgMsLoyfQ) 1.0M |
| 9 | Adriano | 0 | 0 | - | - | 951K | 522 | 522 | [The Fall of Adriano](https://www.youtube.com/watch?v=JWZltCcIOU0) 4.2M |
| 10 | José Mourinho | 0 | 0 | - | - | 128K | 350 | 350 | [Mourinho Documentary 2012](https://www.youtube.com/watch?v=kW0OqRYZ2x0) 1.1M |
| 11 | Erling Haaland | 4 | 3 | 78 | 325 | 3.7M | 1.7K | 331 | [Day in the Life: Haaland](https://www.youtube.com/watch?v=XK9WVRErnBQ) 15.0M |
| 12 | Ronaldinho | 5 | 4 | 380 | 1.0K | 375K | 2.0K | 328 | [From Football Star to Criminal](https://www.youtube.com/watch?v=k_z0sqRxyX8) 4.3M |
| 13 | Pep Guardiola | 0 | 0 | - | - | 150K | 320 | 320 | [Tactical Evolution of Pep](https://www.youtube.com/watch?v=-g03xcSrPtw) 1.3M |
| 14 | Neymar | 7 | 6 | 26 | 1.0K | 1.6M | 2.2K | 275 | [The Rise and Fall of Neymar Jr](https://www.youtube.com/watch?v=hNLf2gx6b1A) 5.4M |
| 15 | Diego Maradona | 4 | 3 | 202 | 284 | 1.5M | 1.4K | 271 | [Live Is Life 1989](https://www.youtube.com/watch?v=RU2J4057cZw) 6.0M |
| 16 | Pelé | 4 | 4 | 376 | 769 | 839K | 1.3K | 270 | [Pelé vs Maradona Transformation](https://www.youtube.com/watch?v=Q4vac8Jry5c) 2.9M |
| 17 | Thierry Henry | 0 | 0 | - | - | 350K | 268 | 268 | [Henry: Legend (documentary)](https://www.youtube.com/watch?v=tGzI38BF-FI) 5.5M |
| 18 | Sir Alex Ferguson | 0 | 0 | - | - | 524K | 239 | 239 | [Ferguson: The Untold Stories](https://www.youtube.com/watch?v=VqkcJgyTLQs) 2.2M |
| 19 | Lionel Messi | 20 | 20 | 54 | 4.3K | 6.4M | 5.0K | 237 | [The Full Story of Lionel Messi](https://www.youtube.com/watch?v=harRTnotR5w) 29.3M |
| 20 | Steven Gerrard | 0 | 0 | - | - | 142K | 166 | 166 | [Steven Gerrard: The Story](https://www.youtube.com/watch?v=IDN0_AntXfc) 1.4M |
| 21 | Kylian Mbappé | 7 | 5 | 17 | 131 | 726K | 1.3K | 163 | [Coldest Mbappé Moments](https://www.youtube.com/watch?v=Ca-O9wsea9Y) 1.1M |
| 22 | Mohamed Salah | 1 | 1 | 78 | 78 | 116K | 272 | 136 | [The Egyptian boy EP.01](https://www.youtube.com/watch?v=MZmkVSIx1lY) 664K |
| 23 | Cole Palmer | 0 | 0 | - | - | 128K | 92 | 92 | [The Cole Palmer Project](https://www.youtube.com/watch?v=n5mgx9QLuV0) 173K |
| 24 | Paul Pogba | 0 | 0 | - | - | 66K | 90 | 90 | [Paul Pogba: The Story](https://www.youtube.com/watch?v=USv8W2dRDMI) 439K |
| 25 | Zlatan Ibrahimović | 0 | 0 | - | - | 137K | 78 | 78 | [The Story of Zlatan](https://www.youtube.com/watch?v=JkQvqZydFdE) 837K |

**The top 5 "gaps" on paper:** Rooney, Bellingham, Vinícius, Yamal, Saka. **They are not real gaps:**
- Their life-story demand is 1K to 6K views a day. Ronaldo's is 13.3K. (Measured.)
- The "born as" copies of every player die, whether there are 0 or 20 of them. Yamal's 4 copies have a median of 466 views. Kane's 2 have 432. (Measured.)
- A gap needs few videos with BIG views (`SKILL.md` §2). Here there are few videos with tiny views. That is a **DEAD ZONE**.
- The AI channels make a new player every few days. Messi went from about 0 to 20 copies inside 30 days. A new player would fill up within weeks. (Reasoned from the dates.)

**Not checked:** autocomplete for each player, and comments.

## 2. Gap search B: other story forms for the Ronaldo story

The same counts, one search per form, plus non-football versions of the form. "Same-form videos" = titles that really use the form (I read every title).

| Form | Same-form videos found | Best football video | Recent proof (last ~90 days) | Non-football versions | Verdict |
|---|---|---|---|---|---|
| **"I replayed X's career"** (a career game) | 10+ for Ronaldo alone; S2G owns it | [S2G: Replayed Ronaldo](https://www.youtube.com/watch?v=Ie1wP4KUpng) **1.9M in 30 d (64K/day)**; [EdgarAS](https://www.youtube.com/watch?v=JdZa_y20bGM) 2.8M | S2G Messi 2.1M/91 d, Neymar 3.7M/152 d, Rodrygo 4.1M, Rashford 3.8M | "100 years life simulator" 2.4M; "0 to 100 but worst decisions" 110K/61 d | **CROWDED, high demand. EDGE for us: our own game** |
| Full life story, animated (FDOR) | 10+, many copies | [FDOR Ronaldo](https://www.youtube.com/watch?v=VNaj4yhqtQg) 50.5M; [FDOR Neymar](https://www.youtube.com/watch?v=hNLf2gx6b1A) 5.4M in 61 d | "Full Story in 10 Minutes" copy: 32 views | - | SATURATED (FDOR owns it) |
| "What if Ronaldo was born in / played for <country>" | ~10 | [Kundi: Played for France](https://www.youtube.com/watch?v=Jd8QrNaIhPk) 592K; [Brazil](https://www.youtube.com/watch?v=6aNxuGNZwX8) 543K | [7 STATS: "but Brazilian"](https://www.youtube.com/watch?v=g46LfiD2S9o) 85K in 21 d; [Alt Legends: "Born in England?"](https://www.youtube.com/watch?v=aU6imm5p6wM) 8.5K in 13 d | "What if Hitler never invaded Russia" 1.5M | **EDGE** (young, not flooded) |
| "What if Ronaldo never left X" (alt history) | 12 | [Jechlan: Never Left Madrid](https://www.youtube.com/watch?v=iSNrAE_up3w) 2.0M | IFBall copy 6.7K/21 d | "What If They Never Met?" 46.6M | CROWDED (Madrid/United only; "never left Madeira" = 0 videos) |
| "How the world reacted to Ronaldo before…" | 1 of this exact kind | [Nost FC](https://www.youtube.com/watch?v=qv1YvUAIu3Y) **2.1M in 30 d (71K/day)** | the same video | - | Not our skill set (pundit clips); noted |
| "Ronaldo at every age / every year" | 7 | [Transformation 1985-2025](https://www.youtube.com/watch?v=nt4SbEyfbus) 3.9M (3 min slideshow) | [1 RECORD at every age](https://www.youtube.com/watch?v=VS8AovvwxF4) 348K | "What happens to your body 0-100" 572K/61 d | CROWDED with low-effort slideshows |
| Ranking every Ronaldo season/version | 12 | [More Lyes tier list](https://www.youtube.com/watch?v=FtK-RLq15wE) 164K | [Trivela: Every Version](https://www.youtube.com/watch?v=OFG23cmKtTc) 69K in 12 d | "Ranking every version of" (Minecraft) 11M | Low ceiling for Ronaldo |
| Second person ladder "your life at every level of football" | 10 | [Real Life POV](https://www.youtube.com/watch?v=3EHHO80GPgE) 348K/91 d | POV Twist 340K/122 d | NFL versions 59K/30 d | CROWDED, the faceless-POV crowd |
| "Moments that almost ended Ronaldo" | 2 (both tiny) | [Heart surgery…](https://www.youtube.com/watch?v=xWnCLFEX_qw) 204 views | - | R9 "Match That Nearly Killed Ronaldo Nazario" 1.6M | SWING: a gap, but no proof anyone wants it |
| Ronaldo's life in 100 decisions / rating every decision | 0 exact | [Raymar: "The decision that changed Ronaldo's life"](https://www.youtube.com/watch?v=bCNu8afvuBM) 1.3M (8 yrs old) | nothing recent | "100 years life simulator" 2.4M, "I made 100 dumb choices" 592K | SWING: no football proof |
| "You are 12, you get on the plane" (2nd person, no "born as") | 0 | - | - | "Your Life as Cristiano Ronaldo at Every Level" 4.3K | DEAD ZONE (the same AI crowd's form) |
| Brother / father angle | 3 | [On His Father's Alcoholism](https://www.youtube.com/watch?v=btPDoOhRI8Q) 5.7M (2015 film clip) | - | - | Hook material, not a form |

## 3. What BANGED: the top 12 outliers

Contact sheet (looked at, every thumbnail): `.recordings/thumbs/v42-gap/niche/sheet_top12.jpg`.

| # | Video | Views | Age | Views a day | Length | Thumbnail (what I saw) |
|---|---|---|---|---|---|---|
| 1 | [S2G: I Replayed the Entire Career of Cristiano Ronaldo](https://www.youtube.com/watch?v=Ie1wP4KUpng) | 1.9M | ~30 d | 64K | 36 min | 3 Ronaldos (young Sporting, mid, old) on a flag, year badges 2026 / 2034 / 2031 with club crests, World Cup |
| 2 | [Nost FC: How The World Reacted to Ronaldo Before His First Ballon d'Or](https://www.youtube.com/watch?v=qv1YvUAIu3Y) | 2.1M | ~30 d | 71K | 16 min | real pundits (Keane, Henry) either side of a framed young United Ronaldo, quote "HOW GOOD IS CRISTIANO?" |
| 3 | [FDOR: The Rise and Fall of Neymar Jr](https://www.youtube.com/watch?v=hNLf2gx6b1A) | 5.4M | ~61 d | 89K | 45 min | cartoon Neymar, 4 panels by club era, "NEYMAR JR FULL STORY" |
| 4 | [FDOR: The Full Story of Cristiano Ronaldo](https://www.youtube.com/watch?v=VNaj4yhqtQg) | 50.5M | ~2 yr | 69K | 90 min | cartoon Ronaldo from behind, arms up, number 7, no words |
| 5 | [S2G: I Replayed the Career of Neymar Jr](https://www.youtube.com/watch?v=EsU3BaSj7CY) | 3.7M | ~5 mo | 24K | 25 min | same S2G template: 3 ages + year badges |
| 6 | [S2G: I Replayed the Career of Lionel Messi](https://www.youtube.com/watch?v=xCJnyG6RS6I) | 2.1M | ~3 mo | 23K | 34 min | same S2G template |
| 7 | [MoreCrunch: 1 Goal With EVERY Ronaldo Card](https://www.youtube.com/watch?v=zBx3bonAWCY) | 2.9M | ~3 mo | 32K | 18 min | FC card left, the goal in the middle, shocked creator face right |
| 8 | [EverythingFootball: Pelé, Birth of a Legend recap](https://www.youtube.com/watch?v=k9mAuY4pFjg) | 1.9M | ~6 mo | 10K | 20 min | film poster: "PELÉ" over a bicycle kick |
| 9 | [Kundi: If Cristiano Ronaldo Played For Brazil](https://www.youtube.com/watch?v=6aNxuGNZwX8) | 543K | ~3 mo | 6K | 9 min | drawn Ronaldo in a Brazil shirt with the World Cup, arrow, "TOO OVERPOWERED." |
| 10 | [Real Life POV: Your Life as Every Football Player Rank](https://www.youtube.com/watch?v=3EHHO80GPgE) | 348K | ~3 mo | 4K | 16 min | stick-figure "YOU" dribbling, World Cup final score bug |
| 11 | [Trivela TV: Ranking EVERY Version of Ronaldo](https://www.youtube.com/watch?v=OFG23cmKtTc) | 69K | 12 d | 6K | 12 min | tier list GOAT / MID / TRASH of season photos, real Ronaldo biting a medal |
| 12 | [7 STATS: Cristiano Ronaldo, but Brazilian](https://www.youtube.com/watch?v=g46LfiD2S9o) | 85K | 21 d | 4K | 32 min | a copy of Kundi's style: drawn Ronaldo, Brazil kit, 2 trophies, "UNSTOPPABLE IN YELLOW." |

Patterns (counted on the sheet):
1. **Time is the picture.** 4 of 12 show the same man at 2-3 ages with year labels (S2G x3, FDOR Neymar by era). This is the same "young | now" idea as the born-as split, done with real faces and years.
2. **Real faces win the top slots.** 7 of 12 use real photos (or photo cut-outs). The drawn ones that win are FDOR (a whole brand) and the Kundi copies.
3. **Words: 0-4.** 7 of 12 have a year, a name or 2-3 words.
4. **The game-replay winners are long:** 25-36 min. Everything else is 9-20 min, except FDOR (45-90).

### Transcripts

- **Got 1 of 12:** FDOR "The Full Story of Cristiano Ronaldo" (`.recordings/thumbs/v42-gap/subs/VNaj4yhqtQg.txt`). **Finding: it has no narrator.** Its 90 minutes are an animated film with sound effects and match commentary only. The first 30 s are noises ("Ow."). The biggest Ronaldo life story on YouTube is a silent cartoon film, not a told story. (Seen in the transcript.)
- **Blocked for the other 11:** after the first video, yt-dlp got "Sign in to confirm you're not a bot", even with the cookies. Other player clients returned no captions. A direct fetch of the watch page was refused by this session's permissions, so I stopped there. The Apify transcript actor is blocked by the $55 monthly cap.
- **Not checked:** the first 30 s hook and structure of S2G, Nost FC, Kundi. To get them: Apify after 17 Dec (about $0.01 a video), or Harry pastes the transcripts (YouTube "Show transcript").

## 4. Recommendations

### A. EDGE (recommended): "I Replayed Cristiano Ronaldo's Life in the Football Game We Built"

- **Evidence:** the replay form is the strongest Ronaldo form right now. [S2G](https://www.youtube.com/watch?v=Ie1wP4KUpng) has 1.9M in 30 days (64K a day). S2G does 2-4M on almost any player (Rodrygo 4.1M, Rashford 3.8M). 10+ Ronaldo replays exist, but every one is in EA FC career mode.
- **Our edge:** nobody else has our game. In ours, the career is a LIFE: the shop, house, garden, sponsors, transfers, Ballon d'Or night. S2G cannot show the 12-year-old's flight, the heart operation or the first car. We can. It also sells the game.
- **Title:** "I Gave Ronaldo's Life to the Football Game We Built" (or "I Replayed Ronaldo's Life in Our Own Football Game").
- **Thumbnail:** our game's player at 3 ages, left to right (Madeira kid → Sporting 17 → United 18), year badges 1997 / 2002 / 2003. A real Ronaldo face on the right. 2-3 words: "CAN HE DO IT?". This follows S2G's proven layout, but every picture is something only we have.
- **Reuse of v42:** about 60% of the script's facts and order (Madeira, the move at 12, the heart operation at 15, Sporting, United at 18). Each becomes a decision point in the game ("does he get on the plane?"). The drawn scenes work as flashback cutaways between game clips. Harry's voice and facecam stay. New work: game capture of a career set up as Ronaldo, and the script rewritten around play.
- **Risk:** S2G owns the title shape. We are not cloning EA FC. Our game must look good enough at 1080p for 20+ minutes.

### B. EDGE: "What If Ronaldo Was Born in England?"

- **Evidence:** the "played for / born in <country>" form is young and pays. Kundi: France 592K, Brazil 543K. 7 STATS "but Brazilian": 85K in 21 days. Only 1 "born in England" video exists ([Alt Legends](https://www.youtube.com/watch?v=aU6imm5p6wM), 8.5K in 13 days). About 10 videos in the form in total, against 41 for the exact v42 title.
- **Fit:** our game's career is England only (CLAUDE.md, transfers section). "Ronaldo born in England" can be PLAYED in our game: the English ladder, the FA Cup from the bottom. A + B can be one video.
- **Title:** "What If Ronaldo Was Born in England?" **Thumbnail:** Ronaldo in an England shirt on the left, the World Cup, 2 words: "FINALLY ENGLAND."
- **Reuse:** low, about 25% (character, the drive and work-ethic beats, the heart operation). Madeira and Sporting go.

### C. PARK v42 "born as"

- 41 identical videos in 30 days, median 100 views. Across all 26 players, 80 born-as videos, median 89 views, best 5.5K. Doing it "perfectly" still competes in a place where the best result is 5.5K.
- Keep `script-v2.md` and the drawings as the fact base and art for A.

**No other player is recommended.** The best one on paper (Bellingham: 988K top-5 life-story median) still has a third of Ronaldo's demand. If Harry wants a second player later, the replay form (A) works for any player. Pick one S2G has not done (not checked: the full S2G list).

## Seen / measured / not checked

| Item | Status |
|---|---|
| Players table, story-form table | MEASURED (9 Apify + 77 free searches, 14 Dec) |
| Top-12 thumbnails | SEEN (contact sheet) |
| FDOR has no narrator | SEEN (transcript) |
| Hooks of S2G / Nost FC / Kundi | NOT CHECKED (blocked) |
| Subscriber counts for free-search videos | NOT CHECKED (the search page does not give them) |
| Autocomplete demand for "ronaldo born in england", "replayed ronaldo" | NOT CHECKED |
| Whether our game can play a Ronaldo-from-12 career on screen | NOT CHECKED (needs a playtest; recommend one if A is picked) |
