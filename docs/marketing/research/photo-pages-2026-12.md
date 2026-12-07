# Football photo pages on Facebook: what works, 7 Dec 2026

Pages studied: **FotMob** (https://www.facebook.com/fotmob) and **Football Tracker** (https://www.facebook.com/theamericatodayofficial).
Source: Apify `apify/facebook-pages-scraper` and `apify/facebook-posts-scraper`, run 7 Dec 2026. 200 posts per page.
Raw scrape and pictures (not in git): `/home/user/Tierlist/.recordings/research/photo-pages/`.

**Labels.** MEASURED = counted from the scrape. NOT CHECKED = my reasoning or a fact I did not verify.
**Engagement** = reactions + comments + shares (public counts, not reach). All "typical" numbers are **medians**.

**Which page is "Football Tracker"?** The page at `facebook.com/theamericatodayofficial` is itself named **"Football Tracker"** (MEASURED: page title "Football Tracker", 204,584 followers, logo "FOOTBALL TRACKER" on every picture). So the second and third pages on the list are the same page. I tried five other web addresses (`/footballtracker`, `/FootballTrackerHQ`, `/thefootballtracker`, `/footballtrackerofficial`, `/FootballTracker1`): none exists. A web search and an Apify Facebook page search found no other football page with that name. I chose this one: it posts 11 football photos a day, every one a photo. If Harry meant a different page, send the link and I will add it.

---

## 1. The answer in 5 lines

1. **Team of the Week and the Combined XI (two clubs' best players in one line-up before a big game) are the photo posts to copy first.** At FotMob they get 1.6x and 4.1x the page's typical post; Premier League only: 2.8x and 2.5x (MEASURED).
2. **Post the result card within 30 minutes of the final whistle:** score, scorers, one player's big number. FotMob's result cards get 1.7x typical (MEASURED).
3. **One giant number per picture wins.** Football Tracker's top 10 are mostly one player, one or two huge green numbers ("36 | 24"). Their Golden Boot chart is their best type at 1.8x (MEASURED).
4. **Photos, not videos.** FotMob's videos get 220 typical engagement against 2,186 for its photo posts, 10x less (MEASURED). Football Tracker posts no videos at all.
5. **Every caption ends with a question** ("Who's missing from this team? 👀"), uses 4 to 5 emojis and no hashtags. Posts with a question get 1.25x to 1.3x more (MEASURED).

---

## 2. Daily posting plan for Knowitball

### How many and when

| | FotMob (MEASURED) | Football Tracker (MEASURED) | Knowitball plan (NOT CHECKED: my call) |
|---|---|---|---|
| Followers | 693,678 | 204,584 | small |
| Posts a day | 7 (4 to 10) | 11 (9 to 15) | **4 a day to start, 6 on match days** |
| Gap between posts | about 1 h 45 min | about 2 hours | 2 to 3 hours |
| Posting hours (UK) | 09:00 to 23:59, none from midnight to 9am | all 24 hours, every 1.5 to 2 h | 09:00 to 23:00 |
| Best hours (median engagement) | 10:00 to 14:00 (2,765), then 18:00 to 22:00 (2,167) | 22:00 to 00:00 (845), then 14:00 to 18:00 (447); midnight to 10am weakest (202 to 250) | morning slot plus after-match slot |
| Photo share | 83% (145 multi-photo swipes + 20 single photos) | 100% single photos | 100% photos, 1 to 2 pictures each |

Why only 4 to 6: Football Tracker posts round the clock because its fans are worldwide (mostly Barcelona and Messi fans). FotMob sleeps at night like a UK page should. The Madrid Guy study (`madrid-guy-2026-12.md`) showed a 4,590-follower page doing well on 1 to 3 posts a day. Quality first, then add posts (NOT CHECKED).

### The daily slots (UK time)

| Slot | Time | What goes out |
|---|---|---|
| 1. Morning | 10:00 | Team of the Week (Mon/Thu), or Combined XI on a match day |
| 2. Lunch | 12:30 | Big-number player card, or a "last time they met" stat |
| 3. Afternoon | 15:00 to 16:00 | Mini table with a story, or a Golden Boot chart |
| 4. After the match | Final whistle + 15 to 30 min | Result card (score, scorers, one star number) |
| 5. Late (match days) | 22:00 to 23:00 | Second result card or the updated table |

FotMob's result cards went up 10 to 30 minutes after the final whistle (MEASURED post times: Real Madrid 5-1 PSV at 22:05; Leeds 4-1 Chelsea at 17:14; Chelsea 3-0 Liverpool at 14:45). The kick-off times behind that gap are NOT CHECKED.

### 10 post ideas for this week

Fill every number from a real source on the day. Do not guess a stat (Football Tracker's posts are full of claims nobody can check; being right is how we beat them).

| # | Day and time (UK) | Post | Copy of which winner | Caption (draft) |
|---|---|---|---|---|
| 1 | Tue 8 Dec, 10:00 | **BARCELONA X MAN CITY: Combined XI.** One pitch, 11 players, club crest on each face. | FotMob Barca x Atlético Combined XI: 44,134 (MEASURED) | "BARCELONA X MAN CITY COMBINED XI 👀📊 Our best XI from both squads, based on this season's numbers. 6 Barca, 5 City. Who's missing? 👇" |
| 2 | Tue 8 Dec, 12:30 | **"Last time Barca met City"**: the old score and the line-up, with one big name circled. | FotMob "Last time Barcelona faced Deportivo": 32,806 (MEASURED) | "The last time Barcelona played Man City… [score, year, star]. 🤯 Same again tonight? 👀" |
| 3 | Tue 8 Dec, final whistle + 20 min | **Result card:** score, scorers with minutes, best player's photo and his one number (goals, assists or our rating). | FotMob result cards: 1.7x typical (MEASURED) | "[SCORE LINE IN CAPITALS] 🤯 [Star] was unreal: [stat]. Who was your man of the match? 👇" |
| 4 | Wed 9 Dec, 10:00 | **ARSENAL X REAL MADRID: Combined XI.** | FotMob Arsenal x Man City Combined XI: 15,904 (MEASURED) | "ARSENAL X REAL MADRID COMBINED XI 🤯📊 How many Arsenal players get in? Do you agree? 🤔" |
| 5 | Wed 9 Dec, final whistle + 20 min | **Result card** for Arsenal v Real Madrid, big photo of the decisive player. | FotMob Real Madrid 5-1 PSV card: 22,992 (MEASURED) | "[Club] were ELECTRIC… [one-line story]. 😮‍💨 Who's going through? 👀" |
| 6 | Thu 10 Dec, 10:00 | **Champions League Team of the Week** (Tue + Wed games), one pitch, player faces, a number by each. | FotMob CL Team of the Week: 64,148, its 3rd best post (MEASURED) | "CHAMPIONS LEAGUE TEAM OF THE WEEK 👀📊🌟 [Player] is our player of the week after [stat]. Who's missing from this team? 👀" |
| 7 | Fri 11 Dec, 12:30 | **Big-number card:** Haaland's Premier League goals this season, one giant number, before City v Chelsea. | Football Tracker "36 / 24" Yamal card: 14,204, its best post (MEASURED) | "HAALAND IS STILL TOP OF THE GOLDEN BOOT RACE 👑 [X] goals in [Y] games. Can Chelsea stop him on Saturday? 👀" |
| 8 | Sat 12 Dec, after both games (about 17:20 and 20:00, NOT CHECKED) | **Two result cards:** Liverpool v Leeds and City v Chelsea. Then a **"Premier League top 5 after Saturday"** mini table at 21:30. | FotMob "Liverpool top of the AWAY table" mini table: 4,558 (MEASURED) | "[Club] go [X] points clear… 🤯📊 Who finishes top 4? 👇" |
| 9 | Sun 13 Dec, Palace v Man United full time + 30 min | **Full Premier League table** after the round (see section 3), with Man United's row lit up. | Madrid Guy full PL table: 3,295, 4.4x his typical post (MEASURED in the earlier study) | "PREMIER LEAGUE TABLE AFTER GAME WEEK [N] 🚨 [one-line story]. Where does your team finish? 👇" |
| 10 | Mon 14 Dec, 10:00 | **Premier League Team of the Week** from the weekend games. | FotMob PL Team of the Week: 13,304 to 14,750 at its best; PL median 5,321 (MEASURED) | "PREMIER LEAGUE TEAM OF THE WEEK 👀📊🌟 [Player] wins player of the week after [stat]. Who's missing from this team? 👀" |

---

## 3. Our Premier League standings post

### What the two pages do for tables (MEASURED)

Neither page posted a plain 20-club Premier League table in these 200 posts. They do two other things.

| Page | Table-type post | How many | Typical engagement | vs page typical |
|---|---|---|---|---|
| FotMob | **Mini table with a story** (top 3, top 5, home table, away table, "upcoming fixture difficulty") | 18 | 1,436 | 0.8x |
| Football Tracker | **Golden Boot "standings"** (top scorers ranked, face in each row, big number) | 7 | 547 | **1.8x, their best type** |
| Madrid Guy (earlier study) | **Full league table** after each round | 20 photos | 331 | 1.8x (4.4x for his newest PL ones) |

Plain reading: a table on its own is not the hook. **A table that answers one story is.** FotMob's best one (4,558) was "Liverpool are TOP of the away table… but 18th in the home table".

### What their table pictures look like (looked at 6 by eye)

**FotMob mini table** (e.g. "PREMIER LEAGUE TOP 5", "PREMIER LEAGUE AWAY TABLE")
- Portrait 4:5. The top 60% is one big player photo with a strong face (shouting, hands on head). Dark background.
- A dark rounded box sits over the bottom: `# | Team | PL W D L +/- GD PTS`, club crest by each name, 3 to 5 rows only.
- The club in the story has a **green circle drawn round its row**, plus a green bar on the left.
- One white bold line in capitals under the box: "PREMIER LEAGUE - AWAY TABLE", with the key word in green.
- Small FotMob logo top right. No other text.

**Football Tracker Golden Boot chart** ("TOP SCORER LA LIGA 2026-27")
- Portrait. Black and green. Huge green title in condensed capitals at the top.
- A big cut-out of the leader on the left; on the right 6 rows, each a small face, name in capitals, and a **giant red or green number**.
- "FOOTBALL TRACKER" in tiny capitals, top corner.

### Captions that went with them (MEASURED, copied)

- FotMob, 4,558: "Liverpool are TOP of the Premier League AWAY table, picking up 13 from a possible of 15 points… but are 18th in the home table, with just 1 win! 🤯 They face Manchester United at HOME this weekend! 👀"
- FotMob, 2,299: "Last month, Tottenham were sat BOTTOM of the Premier League after 6 games… but now they are EIGHTH, and just 4 points away from the Top 4! 🤯📊 Five wins in their last six… where will Spurs be in the league at the end of the season? 👀"
- Football Tracker, 1,295: "HAALAND IS ON TOP OF THE GOLDEN BOOT STANDINGS! 🤖🏆 Manchester City's Norwegian superstar leads the Premier League scoring race with 10 goals in just 12 appearances! 🎯🔥 Will anyone be able to stop Haaland from claiming the Golden Boot? 👀⚽"

The pattern: **one capitalised word for the shock** (TOP, BOTTOM, EIGHTH), **one number**, **a "…" pause**, then **a question about the future**.

Football Tracker posted the same Golden Boot picture three times in 5 hours (19:53, 22:04 and 00:30) and got 1,295, 235 and 547 (MEASURED). Reposting the best card later in the night still earned something.

### Knowitball standings recipe, by type (NOT CHECKED: my plan from the numbers above)

| Type | When | Picture | Caption |
|---|---|---|---|
| **A. Full table** (weekly) | Sunday night or Monday 10:00, after the round | All 20 rows, 4:5, our colours; position, crest, name, played, GD, points; green top 4, red bottom 3; up/down arrow for places moved; the story club's row circled in green (FotMob's trick) | 1 shock line in capitals + one number + "Where does your team finish? 👇" |
| **B. Mini table with a story** (1 to 2 a week) | The day a story happens | Big player photo on top, 3 to 5 rows in a dark box, one row circled, one capitals line under it | "[Club] are [CAPS WORD]… [number]. [Question about the future]? 👀" |
| **C. Golden Boot chart** (weekly) | Friday 12:30, before the weekend | Leader cut-out, 6 rows with faces and giant numbers | "[NAME] IS STILL TOP OF THE GOLDEN BOOT RACE 👑 [X] in [Y]. Can anyone catch him? 👀" |

Accuracy check by a person before every table goes out: game week number, season label, points.

---

## 4. FotMob in detail (MEASURED)

200 posts, 9 Nov to 7 Dec 2026 (28 days). 693,678 followers. Typical post: 1,888 engagement (1,861 reactions, 12 comments, 4 shares).

### Format

| Format | Posts | Reactions | Comments | Shares | Engagement |
|---|---|---|---|---|---|
| Single photo | 20 | 6,983 | 63 | 11 | **7,048** |
| Swipe (2 to 5 photos) | 145 | 2,156 | 13 | 5 | 2,186 |
| Video / reel | 34 | 216 | 6 | 0 | 220 |
| Link | 1 | 78 | 0 | 0 | 78 |

Single photos do best because the single photos are the Team of the Week, Combined XI and Perfect 10 posts.

### Post type (classified by caption, about 20 pictures checked by eye)

| Type | Posts | Reactions | Comments | Shares | Engagement | vs typical | Best |
|---|---|---|---|---|---|---|---|
| Perfect-10 rating card | 3 | 14,206 | 38 | 26 | 14,270 | 7.6x | 195,356 |
| Combined XI (before a big game) | 5 | 7,733 | 31 | 2 | 7,766 | 4.1x | 44,134 |
| Match result + ratings card | 25 | 3,076 | 13 | 5 | 3,132 | 1.7x | 22,992 |
| Team of the week / month | 20 | 3,011 | 23 | 4 | 3,049 | 1.6x | 64,148 |
| "Last time they met" history stat | 10 | 2,269 | 13 | 4 | 2,282 | 1.2x | 32,806 |
| Player stat card | 76 | 2,176 | 13 | 6 | 2,203 | 1.2x | 58,371 |
| Mini table / team stat card | 18 | 1,420 | 10 | 3 | 1,436 | 0.8x | 4,558 |
| News / fun | 4 | 1,043 | 6 | 3 | 1,052 | 0.6x | 2,887 |
| Video: player battle | 10 | 645 | 40 | 0 | 704 | 0.4x | 23,346 |
| Newsletter link | 5 | 554 | 1 | 1 | 555 | 0.3x | 726 |
| Video: debate / quiz | 19 | 214 | 6 | 0 | 222 | 0.1x | 76,440 |
| Video: post-match ratings | 5 | 186 | 0 | 1 | 186 | 0.1x | 219 |

Premier League posts only: Team of the Week 5,321 (8 posts), Combined XI 4,713 (4), result card 3,132 (17), player stat card 2,186 (31), mini table 1,436 (10).
By subject: Real Madrid / Mbappé 3,674 (1.9x); internationals 3,324 (1.8x); Premier League 1,875 (1.0x); Barcelona 1,784 (0.9x).

What the pictures look like (looked at): dark, polished, one big player photo; the FotMob data in a dark rounded box laid over the bottom (pitch with faces and ratings, score box, mini table, top-stats bars); one white capitals line at the foot; small logo top right. Swipe posts: slide 1 the player, slide 2 the numbers.

### Captions

| Pattern | Value |
|---|---|
| Length | median 216 characters; 200 to 400 characters did best (2,299) against under 80 (253) |
| Question in caption | 43% of posts; 2,173 with against 1,734 without |
| Emojis | 97% of posts; median 4 (👀📊🤯🌟 most often) |
| Hashtags | only 12% of posts (the videos), 3 each. Photos have none |
| Capitals | one word in capitals for the shock (INSANE, ELECTRIC, EIGHT); the full-capitals title opener on 8% of posts (the Team of the Week, Combined XI ones) got 7,551 |
| Shape | Line 1: shock fact. Line 2: the number. Line 3: a question with 👀 |

### Top 10

| # | Date, time (UTC = UK) | Format | Type | Reactions | Comments | Shares | Engagement | Caption opens |
|---|---|---|---|---|---|---|---|---|
| 1 | [28 Nov 18:27](https://www.facebook.com/fotmob/posts/pfbid0fDDCRhnZWB4ptttBm36fysJf5Yba6vELMmnHunA4CR1QpZ3qFSnMwkvND1vuoK6Vl) | photo | Perfect-10 rating card | 193,521 | 1,289 | 546 | 195,356 | 🚨 WE'VE GOT ANOTHER FOTMOB PERFECT 10 RATING! |
| 2 | [3 Dec 11:53](https://www.facebook.com/reel/1543651497784408/) | video | Debate clip | 75,477 | 670 | 293 | 76,440 | Is Arda Güler better than these number 10s? |
| 3 | [26 Nov 09:57](https://www.facebook.com/fotmob/posts/pfbid0351WtnmLotw3zU9NwAkqB7zjvJ2dGhwhChXsTgp9Z9m2zNGyQZniV9pbbW8nayauTl) | photo | Team of the Week (CL) | 62,943 | 1,123 | 82 | 64,148 | CHAMPIONS LEAGUE TEAM OF THE WEEK! |
| 4 | [3 Dec 20:12](https://www.facebook.com/fotmob/posts/pfbid027TVPuTPzCyVDHKt7XtgWVxCoWviJ2CAguiQwTqFXDELZu5wFfdkN7xyr2A3LpNNQl) | swipe | Player stat card (6 ratings boxes) | 58,156 | 150 | 65 | 58,371 | When Endrick went on loan to Lyon… |
| 5 | [2 Dec 11:01](https://www.facebook.com/fotmob/posts/pfbid026srU12wQGYJ6PKGcVAJBAfnuLjRHdgZLUj14xioHr3gzrudsZT7Uqm1tPMyjyfR6l) | photo | Combined XI | 43,842 | 241 | 51 | 44,134 | BARCELONA X ATLÉTICO MADRID: Combined Lineup! |
| 6 | [15 Nov 16:10](https://www.facebook.com/fotmob/posts/pfbid02SCnZ7DYB4ADagn2Yn5aC93gqHnHh6Va6jrbFC1mqgZbJPHJ4GkUtgN6pq1wAgAtnl) | photo | Head-to-head results list (pre-match) | 32,984 | 139 | 115 | 33,238 | England have won just ONE of their last six games against Spain… |
| 7 | [29 Nov 11:44](https://www.facebook.com/fotmob/posts/pfbid02gac4pawT9zgvNQx1x5JzUDwRKLzjh4czw1TJWwixLPzJkt3yRhsp9sRGS2PXV2Vxl) | swipe | "Last time they met" | 32,606 | 134 | 66 | 32,806 | Last time Barcelona faced Deportivo A Coruña was in 2018… |
| 8 | [1 Dec 19:32](https://www.facebook.com/reel/1893753791780299/) | video | Player battle | 22,810 | 499 | 37 | 23,346 | Barcelona v Atletico Madrid player battle |
| 9 | [24 Nov 22:05](https://www.facebook.com/fotmob/posts/pfbid0LzVayTLAkuzSjzRoQoEyr81Rd6NRkBeJHn5m7oARNZY7cgCtDqyhTfc1Wk32ySC1l) | swipe | Result card | 22,819 | 110 | 63 | 22,992 | Real Madrid's attack were ELECTRIC as they beat PSV 5-1… |
| 10 | [18 Nov 20:23](https://www.facebook.com/fotmob/posts/pfbid035fXC1HzNy2BhPUTsGk6YarRYNuVAPwUizgysqY7h7xrWuugDcjTBPGXAYJBTVrzVl) | photo | Team of the Week (internationals) | 21,783 | 613 | 233 | 22,629 | This is the HIGHEST RATED team during the International Break… |

Two of the top 10 are videos, but videos as a group are FotMob's weakest format (220 typical). They are rare big hits, not a plan.

---

## 5. Football Tracker in detail (MEASURED)

200 posts, 19 Nov to 7 Dec 2026 (17.8 days). 204,584 followers. All 200 are single photos. Typical post: 310 engagement (277 reactions, 5 comments, 3 shares).

### Post type (classified by caption, about 20 pictures checked by eye)

| Type | Posts | Reactions | Comments | Shares | Engagement | vs typical | Best |
|---|---|---|---|---|---|---|---|
| Golden Boot / scorer chart | 7 | 542 | 8 | 3 | 547 | 1.8x | 1,295 |
| Record / milestone | 31 | 446 | 3 | 3 | 458 | 1.5x | 10,634 |
| Question / debate | 11 | 324 | 37 | 4 | 364 | 1.2x | 7,832 |
| Head-to-head comparison (Messi v Ronaldo etc.) | 29 | 311 | 9 | 3 | 335 | 1.1x | 8,683 |
| Player stat card | 59 | 270 | 5 | 2 | 308 | 1.0x | 14,204 |
| Ranking / list | 40 | 285 | 3 | 3 | 293 | 0.9x | 5,947 |
| News / quote card | 23 | 127 | 3 | 2 | 129 | 0.4x | 12,234 |

**Subject matters more than type here.**

| Subject (in the caption) | Posts | Engagement | vs typical |
|---|---|---|---|
| Barcelona / Yamal / Raphinha | 52 | 664 | 2.1x |
| Real Madrid / Mbappé | 23 | 500 | 1.6x |
| Internationals | 29 | 501 | 1.6x |
| Messi | 73 | 335 | 1.1x |
| Ronaldo | 49 | 278 | 0.9x |
| **Premier League** | 31 | **85** | **0.3x** |

Their fans are Barcelona and Messi fans, worldwide. Premier League posts flop there. So copy their **picture style**, not their **subjects**. FotMob is the better guide for what Premier League fans want.

What the pictures look like (looked at): black with neon green; one or two player cut-outs; **one or two giant numbers in green** ("36 | 24 GOALS ASSISTS", "455 GOALS", "74 GOALS BEFORE TURNING 20"); a one-line capitals label under the number; tiny "FOOTBALL TRACKER" top corner. Lists are rows of crests or faces with big numbers. They also reuse other apps' screenshots (one top-10 post uses FotMob's rating boxes).

### Captions

| Pattern | Value |
|---|---|
| Length | median 220 characters; 200 to 400 did best (490) |
| Question | 22% of posts; 405 with against 308 without |
| Emojis | 95% of posts; median 5 (🤯🔥🐐👀) |
| Hashtags | none at all |
| Capitals opener | 18% of posts open in full capitals ("RAPHINHA IS ON FIRE!"); no difference (309 against 310) |
| Bold "maths" letters (𝗗𝗜𝗗 𝗬𝗢𝗨 𝗞𝗡𝗢𝗪?) | 10 posts, 1,714 typical; small sample |
| Shape | Capitals headline + 2 emojis. Then a stat list with flag emojis (🇧🇷 Raphinha – 24 G/A). Then one question |

### Top 10

| # | Date, time (UK) | Type | Picture | Reactions | Comments | Shares | Engagement |
|---|---|---|---|---|---|---|---|
| 1 | [4 Dec 06:25](https://www.facebook.com/theamericatodayofficial/posts/pfbid02H6s6dX9dKBBPeDDgeKR48p6E9pcE12GWWGRCdZeSXRjk8RHPogSG1tPLbqVxdLpil) | Player stat card | Yamal with a child and World Cup; giant "36 / 24" | 14,051 | 104 | 49 | 14,204 |
| 2 | [23 Nov 17:24](https://www.facebook.com/theamericatodayofficial/posts/pfbid09yWGBeNpsQmi9BLaFZHFzQrZ9RGVhxNBHDVFUoWACHDC7Gd86YddfV8oS8Lvwk9Rl) | Player stat card | 4 Barca players in a grid, a giant G/A number each | 13,188 | 42 | 15 | 13,245 |
| 3 | [23 Nov 09:55](https://www.facebook.com/theamericatodayofficial/posts/pfbid0Ef15GiHedk3AUqLFubJNZJsct6yvhW12G2NVyTfqaiF15hmfS7PHm75i1aFiDa5Gl) | Player stat card | Yamal "CAREER STATS 206 / 73 / 71" | 12,482 | 44 | 31 | 12,557 |
| 4 | [19 Nov 17:13](https://www.facebook.com/theamericatodayofficial/posts/pfbid0jBCzcXFveWhFeSFkZ91ScGnow8VNazYyWhJM3v7W2wD6ZdFttHYRYFKxYQZ1iThJl) | News card | Messi kissing World Cup; top-5 ranking box | 10,991 | 961 | 282 | 12,234 |
| 5 | [3 Dec 19:10](https://www.facebook.com/theamericatodayofficial/posts/pfbid025MHTyuVHCc2JMxQQRVCyLpptPQuTvYCmtVqYMi2GHehUEZ5KEcC83peDRgrG7byMl) | Player stat card | Raphinha goals per season, 4 columns | 10,871 | 34 | 28 | 10,933 |
| 6 | [1 Dec 10:35](https://www.facebook.com/theamericatodayofficial/posts/pfbid02EXaGLURiEgAcqsSEMq6uKLu5RSqrYp8Ktg5b2yh1jee7d5dgzVvYPhWjpVQkUiZBl) | Record | Messi and Raphinha hat-tricks v Deportivo, two score boxes | 10,584 | 38 | 12 | 10,634 |
| 7 | [26 Nov 21:20](https://www.facebook.com/theamericatodayofficial/posts/pfbid0TiNdayjb3BuTvteEShJPVkRR6CnqSk4VwSJe8HSg2RBLHvS1ZMw6Rkvgrjw7LV3kl) | Comparison | Mbappé 455 v Neymar 461 goals | 10,338 | 125 | 19 | 10,482 |
| 8 | [23 Nov 21:30](https://www.facebook.com/theamericatodayofficial/posts/pfbid02R9dQjitPAkgo1PfaZ9UjoqvxLJJLqFUeCh44fkkPbNxUTTjCWeDgTuNHfssiWYg1l) | Ranking | Top 5 leagues "LEAGUE GOALS" mini table, Barca 51 | 10,223 | 43 | 35 | 10,301 |
| 9 | [2 Dec 07:30](https://www.facebook.com/theamericatodayofficial/posts/pfbid0tHg6ZznFBz32v69EbFYA1pdKn5pW8LCn4fA4CfCKQLnv5HbaToAuGwXzswGT6Qacl) | Comparison | Yamal 74 v Mbappé 73 "goals before turning 20" | 8,591 | 68 | 24 | 8,683 |
| 10 | [2 Dec 06:00](https://www.facebook.com/theamericatodayofficial/posts/pfbid0zTzazBhu1eTybemsoM1pgEKLB6ko2ZKwv3LeKs3nwNyZ4VcyzRVUPob9EWeA7Tkol) | Comparison | Messi, Neymar, Ronaldo: "500 goals in X games" | 8,140 | 175 | 31 | 8,346 |

7 of 10 are about Barcelona or its players (Yamal, Raphinha); 2 more are about Messi. 7 of 10 have one or two giant numbers as the main thing on the picture (looked at). Types in this table: #8 is a ranking by eye, though its caption put it in "player stat card".

---

## 6. Limits of this study

- 200 posts per page: 4 weeks for FotMob, 2.5 weeks for Football Tracker.
- Post types are sorted by caption words with rules; about 40 pictures were checked by eye. A few posts will be in the wrong group.
- Public counts only. No reach, no views for photos.
- A blank comment count was counted as 0.
- Kick-off times were not pulled, so "minutes after the final whistle" is NOT CHECKED.
- Big pages' numbers do not transfer to a small page one to one. Compare types inside one page (the "vs typical" column), not raw numbers.
- Both pages have one or two huge hits (FotMob's Perfect 10 at 195,356). Medians keep those from bending the picture.
