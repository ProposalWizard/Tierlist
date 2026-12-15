# Simulation series: what our engine can do, and what gets views (15 Dec 2026)

Asked by Harry: a viral series of SIMULATION videos made with our own match engine
("Ronaldo in every era" style). "What could we possibly do it on?"

Tags: **SEEN** = read in code, in the database, or on a search page. **GUESSED** = reasoning, not checked.
Method: `video-concepting` skill (steps 1-3 and the saturation idea). Not a full saturation gate:
YouTube blocked per-video lookups after ~10 (bot check), so upload dates are missing for most rows,
and TikTok was not checked. Run the full gate (`yt_niche.py`, 28-32 searches) on the chosen idea before building.

---

## Part 1 — What the engine can do today

### The pieces (all SEEN in code)

| Piece | Where | What it does |
|---|---|---|
| Match radar (the "Football Manager" view) | `app/star-radar-dev/page.tsx`, `lib/star/matchRadar.ts` | Watch a whole 90 minutes, minute by minute, from the real unseen-match `tick` (`lib/star/hiddenMatch.ts`). |
| Full match | `app/star-sim90-dev/page.tsx`, `lib/star/sim90.ts` | A whole simulated 90 with 22 men in formation. One switch: 2D, 3D or Radar. Real squad names when the squads route answers. |
| Tournament | `app/star-tournament-dev/page.tsx`, `lib/star/tournament.ts` | Draws and plays a whole Euros or World Cup in seconds (groups, knockouts, extra time, penalties). Nation strength is a fixed table, not from player ratings. |
| League model | `lib/star/season.ts` `simulateFixtureScore(home, away, rng)` | Any two team strengths (0-100) in, a score out. This is what every season sim uses. |
| Player-at-a-club season sim | `tools/video-render/twin/model/sim_season.mts` | Plays one player's season at many clubs, 400 times each, with the league model + a Champions League. Keeps the best run and every goal in it. Built for v16 "Where should Vinícius go?" (on the board at "check", not posted). |
| Highlights to video | `tools/video-render/twin/highlights/make_reel.cjs` | A goals list becomes a 1080x1920 MP4 in the game's own goal-clip look: 3D figures, stadium, score bug, GOAL banner, slow replay, crowd and commentary. 4 goals = about 31 s, made in about 40 s. |
| Every league and cup | `lib/star/world/` | Plays every league and cup in a season (club rating from a real squad's best XI). |
| Speed | `scripts/soak/careerSoak.mts` | 20,029 matches in about 85 s (its own header). |

### The data (SEEN: database query, 15 Dec 2026)

`sofifa_players` holds **20 full FIFA editions, FIFA 07 to FC 26** (`fifa_year` 2007-2026),
**10,916 to 23,125 players per edition**, **30-45 leagues each** (Premier League down to League Two,
La Liga, Serie A, Bundesliga, Ligue 1, Eredivisie, Liga MX, MLS, Brazil, Argentina and more).
Plus FC 27 (4,959 players, hand-edited current season). Ratings, positions, clubs and nations per edition.
Ballon d'Or: every winner 1956-2025 (`data/ballondor/`), names and rankings only, no ratings.

So: **every club, in every league, at every point from 2006/07 to 2025/26, has a real rated squad.**
That is the edge. FIFA and FM players can't easily load "Barcelona FIFA 11 vs Man City FC 24";
our data has both squads side by side.

### What that makes possible

| Setup | Today? | Effort | Note |
|---|---|---|---|
| One player's season at any club (now) | YES | S | Done once (v16). SEEN. |
| A team from any year vs a team from any year | YES with a small script | S | Best XI from that edition's ratings -> strength -> `simulateFixtureScore`. GUESSED (same method as `clubRating.ts`). |
| A player from one year dropped into another year's team ("FIFA 07 Ronaldinho at 2026 Wolves") | YES with a small script | S-M | The v16 "strength with him in the XI" trick. GUESSED. |
| A whole league of teams from different years (e.g. 20 PL champions) | YES with a script | M | Double round-robin with `simulateFixtureScore`. GUESSED. |
| Champions League / World Cup of all-time versions | Partly | M | `euro.ts` / `tournament.ts` exist; national-team strength from ratings needs building. GUESSED. |
| Many seasons fast (100 years, 10,000 runs) | YES | S | Speed SEEN in the soak. |
| Goal highlights of the sim | YES | S | `make_reel.cjs`. SEEN. |
| Radar or full-match view as a full-screen video | NO, needs a recorder | M | The page exists; no tool films it to MP4 yet. `make_reel.cjs`'s Playwright frame capture is the likely base. GUESSED. |
| "11 Messis vs 11 Ronaldos" | Weak | M | The match model works on TEAM strength, not single players, so 11 copies only changes one number. Would look fake. GUESSED. |
| Players before 2006 (Pelé, Maradona, prime R9, Zidane) | NO | L | No ratings before FIFA 07. Ballon d'Or file has names only. |
| A full "replay his career" (S2G style) | Partly | L | The star career exists but is built for a made-up player. |

**Two honest limits.**
1. FIFA ratings drift between editions (a 90 in FIFA 08 is not a 90 in FC 26). Rank inside each edition, or say it on screen ("by that year's FIFA ratings"). GUESSED; check before the first video.
2. Faces: only some editions have self-hosted photos. The game draws its own figures, so highlights don't need them. SEEN (CLAUDE.md data status).

---

## Part 2 — What gets views (YouTube search pages, 15 Dec 2026)

Views SEEN on YouTube search results (yt-dlp). Dates only where the video page answered (8 rows).
TikTok: NOT CHECKED (time and login walls).

### The videos (40)

| # | Title | Channel | Views | Date | Link |
|---|---|---|---|---|---|
| 1 | FC Imperialism: Last Player Standing Wins! | Pazjor | 9,439,863 | – | https://youtu.be/KMPUVQ2ATWA |
| 2 | FC Imperialism: Last Country Standing Wins! | Pazjor | 7,735,729 | – | https://youtu.be/b2CHt2nKEJ8 |
| 3 | I Built A Draft In Every FIFA | Futcrunch | 5,766,582 | – | https://youtu.be/Uv1x3MR50U4 |
| 4 | Scoring 1 Amazing Goal with Ronaldo in Every FIFA | Huge Gorilla | 5,292,328 | – | https://youtu.be/rucz089P-k8 |
| 5 | I Put Ronaldo and Messi in the Same World Cup Group! | BFordLancer | 4,874,069 | 2022-11-11 | https://youtu.be/IusRkm58lsg |
| 6 | I Created England's Best Club... Full Movie | RespectTheJeff | 4,365,293 | – | https://youtu.be/xIiJaUf7oYE |
| 7 | I Put Prime Pele In The Worst Team In FIFA | SIM2 | 3,444,513 | – | https://youtu.be/rpyoCsiblKU |
| 8 | I Put Prime Messi on the Worst Team | Pazjor | 3,272,176 | – | https://youtu.be/pGMEi0E5nWc |
| 9 | FC 26 Imperialism: Last Team Standing! | Pazjor | 2,972,174 | – | https://youtu.be/MVyCZetyIhc |
| 10 | I Won the Champions League in EVERY FIFA... | S2G | 2,914,882 | 2024-03-18 | https://youtu.be/kFUtgda2cDQ |
| 11 | I Replayed Ronaldo's World Cup Career... | S2G | 2,779,485 | – | https://youtu.be/LtP0PG7Irh0 |
| 12 | Completing 1 Draft In Every FIFA | Chuffsters | 2,677,355 | – | https://youtu.be/PsNC9bOMk8I |
| 13 | Can a Team of Messis Win the World Cup? | Pazjor | 2,283,762 | 2023-02-18 | https://youtu.be/jMBRt-7kOEg |
| 14 | I Won the Premier League in EVERY FIFA… | S2G | 2,130,498 | – | https://youtu.be/0zvzuYSXDWs |
| 15 | Which AI Will Win the World Cup? | Pazjor | 2,097,993 | 2026-03-03 | https://youtu.be/wqJXb8XldUk |
| 16 | I Replayed the Career of Lionel Messi... | S2G | 2,077,159 | – | https://youtu.be/xCJnyG6RS6I |
| 17 | I Played the Career of Erling Haaland until he Retires… | S2G | 1,959,818 | 2024-03-21 | https://youtu.be/J-DzQn3lang |
| 18 | Champions League, But Everyone Is In Their Prime | Zik | 1,926,836 | – | https://youtu.be/PZPBfqOvozY |
| 19 | I Replayed the Entire Career of Cristiano Ronaldo... | S2G | 1,917,607 | 2026-11-09 | https://youtu.be/Ie1wP4KUpng |
| 20 | FC27 Imperialism: Last Team Standing Wins! | Pazjor | 1,825,180 | – | https://youtu.be/La1jjt17PN8 |
| 21 | We simulated 100 YEARS in the FUTURE! | Bit Fut | 1,695,442 | – | https://youtu.be/9Jf_jZs4JP8 |
| 22 | I Gave Lamine Yamal Messi's Career | Jechlan | 1,525,185 | – | https://youtu.be/yPqJhpDlI-g |
| 23 | I Put Prime Messi & Ronaldo On The Worst Team In FIFA | Zik | 1,464,184 | – | https://youtu.be/i4IaJOGTgT0 |
| 24 | I Made Messi and Ronaldo Teammates | Jechlan (92k subs) | 1,032,153 | 2026-03-31 | https://youtu.be/ECN0F_tvrtI |
| 25 | What If Messi And Ronaldo Played Together At Inter Miami? FC 25 Simulation | Vapex Karma | 892,321 | – | https://youtu.be/ggACM7c1JWQ |
| 26 | World Cup, But It's All Time Countries | TN25Official | 860,516 | – | https://youtu.be/xSy2eeHyOXI |
| 27 | I Put Messi and Ronaldo Back in their Prime | KIX | 596,155 | – | https://youtu.be/XBp8KlHsmV0 |
| 28 | I Reversed The English Football System | Tsar FC | 569,316 | – | https://youtu.be/mSPkSnxXM4g |
| 29 | Champions League, But It's All Time Teams | Jechlan (92k subs) | 555,975 | 2026-10-25 | https://youtu.be/RxJZ2Q8ZtJM |
| 30 | I Reset World Football To 2008 and Re-Simulated HISTORY... | Ramman | 530,200 | – | https://youtu.be/DcxDBlw10Zk |
| 31 | 1000 Years Into the Future on Football Manager | Zealand | 530,081 | – | https://youtu.be/6EyxZYQ_W0Y |
| 32 | World Cup, But It's All Time Teams | Jechlan | 513,392 | – | https://youtu.be/9uZhZFq9EJw |
| 33 | Champions League, But It's All Time Teams | TN25Official | 476,579 | – | https://youtu.be/enftUTZa1c8 |
| 34 | I Played FIFA 08 on FC25, It's INSANE | NickRTFM | 420,001 | – | https://youtu.be/jFkCVTOR_uo |
| 35 | I simulated the LAST 30 YEARS of FOOTBALL! | lollujo | 408,330 | – | https://youtu.be/uiM9a2D3TnQ |
| 36 | I Simulated The World Cup 10,000 Times! | James Lawrence Allcott | 363,544 | – | https://youtu.be/MUIoxrLSKng |
| 37 | I Simulated the World Cup, and Spain won* (28k times) | Right of the Bell | 355,625 | – | https://youtu.be/w5NK7bPjQkw |
| 38 | Football Manager 100 Years in the Future | TomFM | 333,336 | – | https://youtu.be/8yBrx9WHc8o |
| 39 | I Dropped the Big Six Into League Two for 100 Years | Aaron Data | 262,182 | – | https://youtu.be/O05HrODvdOo |
| 40 | I Reset Premier League Teams Back To 2008 | MWS | 199,247 | – | https://youtu.be/jx3Eb5o161g |
| – | Man United relegated? We simulated it 50K times | Football Meets Data | 47,473 | – | https://youtu.be/a2FhNUrI_GU |
| – | I Simulated the 2026 FIFA World Cup 50,000 Times | Nipun Jayasinghe | 261 | 2026-06-29 | https://youtu.be/CFPeT1XTe8c |

### The patterns, ranked (from the table above; SEEN numbers, GUESSED grouping)

| Rank | Pattern | Examples (views) | 1M+ in the sample |
|---|---|---|---|
| 1 | **Last one standing / Imperialism** (map conquest, one team knocked out at a time) | 9.4M, 7.7M, 3.0M, 1.8M (all Pazjor) | 4 of 4 |
| 2 | **"In every FIFA"** (the same thing done across editions) | 5.8M, 5.3M, 2.9M, 2.7M, 2.1M | 5 of 5 |
| 3 | **Prime superstar in the wrong place** (worst team, a team of him) | 3.4M, 3.3M, 2.3M, 1.5M, 0.6M | 4 of 5 |
| 4 | **Career replay / swap** (replay X's career, give Yamal Messi's career) | 2.8M, 2.1M, 2.0M, 1.9M, 1.5M | 5 of 5 (mostly S2G, 2.8M subs) |
| 5 | **Messi + Ronaldo together** | 4.9M, 1.0M, 0.9M, 0.6M | 2 of 4 |
| 6 | **All-time / prime teams in one competition** | 1.9M, 0.86M, 0.56M, 0.51M, 0.48M | 1 of 5 |
| 7 | **History / future sims (FM)** (reset to 2008, 100 years) | 1.7M, 0.57M, 0.53M, 0.53M, 0.41M, 0.33M, 0.26M, 0.20M | 1 of 8 |
| 8 | **"Simulated it 10,000 times"** (prediction) | 2.1M (AI angle), 0.36M, 0.36M, 47k, 261 | 1 of 5; flops are common |

Read: the formats that hit 1M+ most often are **conquest/last-standing**, **"in every FIFA"**, and
**a superstar dropped somewhere absurd**. Plain prediction sims ("10,000 times") are crowded and mostly small.
Jechlan (92k subs) hit 1.0M and 556k in 2026: a small channel can break in with this format. SEEN.

### The gaps (GUESSED from the table; check with the full gate)

1. **"Every era" with REAL ratings from each year.** The big "in every FIFA" videos replay each game by hand
   (one edition per segment). Nobody in the sample put the eras **against each other** in one competition
   using each year's own ratings. We can: 20 editions, every club. Closest: "I Reset Premier League Teams Back To 2008" (199k), "Reset World Football To 2008" (530k).
2. **All-time competitions are made with made-up "prime" picks** (Zik, Jechlan, TN25 hand-pick XIs). Ours can
   say "by that season's FIFA ratings": a rule, not an opinion. That is the comment-section fight the format runs on.
3. **Lower leagues.** We have League One and League Two in every edition. "Prime X in League Two" was searched for
   and found nothing direct (the Haaland/League Two search returned only Haaland promos). Aaron Data's "Big Six into League Two" (262k) is the nearest.
4. **Our own look.** Every competitor shows FIFA/FM gameplay or a map. We have a radar + 3D goal highlights with commentary that nobody else has.

---

## Top 10 video ideas, ranked

| # | Hook title | Proof (comparable) | Today? | Effort |
|---|---|---|---|---|
| 1 | **Premier League, But Every Club Is Its Best Ever FIFA Version** | Zik "Champions League, But Everyone Is In Their Prime" 1.93M; S2G "Won the PL in EVERY FIFA" 2.13M | Yes, with a script (best-edition XI per club, then a season + reel) | S-M |
| 2 | **Every Premier League Champion Since 2007 In ONE League** (Ronaldo's United v Pep's City v Leicester) | S2G "Won the CL in EVERY FIFA" 2.91M | Yes, with a script | S-M |
| 3 | **Premier League Imperialism: 2008 Teams vs 2026 Teams** (last one standing) | Pazjor Imperialism 9.4M / 7.7M / 3.0M | Partly: sim yes, map + knock-out graphic to build (we have the `last-to-win` ring) | M |
| 4 | **I Put Every Version of Messi in the Worst Premier League Team** (FIFA 07 to FC 26) | Pazjor "Prime Messi on the Worst Team" 3.27M; Huge Gorilla "Ronaldo in Every FIFA" 5.29M | Yes (v16 method, 20 editions) | S-M |
| 5 | **Same with Ronaldo** (or both: "Messi vs Ronaldo, Every Version, Worst Team") | Zik "Prime Messi & Ronaldo On The Worst Team" 1.46M; BFordLancer 4.87M | Yes | S (after #4) |
| 6 | **I Put Prime Ronaldinho (FIFA 07) in League Two** | SIM2 "Prime Pele In The Worst Team" 3.44M; Aaron Data 262k | Yes | S-M |
| 7 | **Champions League, But Every Club Is Its Best FIFA Version** | Zik 1.93M; Jechlan 556k; TN25 477k | Partly (`euro.ts` format, more clubs to rate) | M |
| 8 | **World Cup, But Every Nation Is Its Best FIFA Version** | TN25 861k; Jechlan 513k; Pazjor "Team of Messis" 2.28M | Partly (nation strength from ratings to build) | M |
| 9 | **I Reset the Premier League to 2007 and Simulated 20 Years** (does history repeat?) | Ramman 530k; MWS 199k; lollujo 408k | Yes (`lib/star/world` + FIFA 07 squads); ageing over years is the hard part | M-L |
| 10 | **I Simulated This Premier League Season 10,000 Times** (mid-season, uses FC 27 squads) | Pazjor "Which AI" 2.10M, but most are 0.36M or less | Yes | S. Crowded: needs a trigger (a title race twist) |

Not recommended now: "11 Messis vs 11 Ronaldos" (our model is team strength, so it would look fake), anything before 2006 (no ratings),
full career replays (L, and S2G owns it at 2.8M subs).

## The single best first video

**#1 "Premier League, But Every Club Is Its Best Ever FIFA Version."**
- Why: it sits on the two most reliable patterns (all-time competition 1.93M + "every FIFA" 2.1-2.9M), the rule
  "each club's best FIFA team" is ours alone (real ratings, 20 editions), and the UK audience fights about it
  ("2008 United would batter 2023 City").
- Build: pick each current PL club's highest-rated XI across FIFA 07-FC 26 (one query), play the season 1,000 times
  with `simulateFixtureScore`, show the table, then the best run's big games as a `make_reel.cjs` reel.
  Radar footage needs the recorder (M) and can come in video 2.
- Before building: run the full saturation gate on "best ever version" / "all time teams premier league", and the
  rating-drift check (Part 1, limit 1).
