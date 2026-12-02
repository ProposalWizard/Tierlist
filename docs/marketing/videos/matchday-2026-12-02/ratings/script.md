# Matchday · Top player ratings (Wed 2 Dec 2026, midweek round)

Harry, 2 Dec 2026: a post-match short tonight in the style of Mikey's Ballon d'Or ranking videos (r01 to r03):
"top player ratings from tonight", every Premier League game, not only United.
Test run on last weekend's round (28 to 29 Nov, 9 games): `test-weekend/`.

## Run it tonight (all games end about 22:10 UK)
```
scripts/matchday/ratings.sh 20261202
```
- Takes only FINISHED matches (ESPN status). Run it after the last whistle; it prints any match still going.
- Output: `docs/marketing/videos/matchday-2026-12-02/ratings/knowitball-ratings-20261202.mp4` (game music, -14 LUFS),
  `...-silent.mp4` (to add a trending sound in the app, as Mikey did for r03), `cover.png`, `contact-sheet.png`,
  `contact-sheet-safe-box.png`, `ratings.json` (every rated player, with the points behind each rating).
- Full test run, timed: **338 s (5 min 38 s)** with Wikimedia photo lookups (most of it waiting out Wikimedia's
  rate limit), **155 s** with `NO_COMMONS=1`. Frames: 879 in 4 pages, about 100 s.
- If Wikimedia refuses (HTTP 429), that player gets a name card. Cut-outs are cached in `.recordings/matchday-<date>/cut/`,
  so running it a second time only retries the missing ones.
- `TOP=5` for a top 5. `NO_COMMONS=1` skips photo lookups (name cards only, fastest).
- Before posting: open `contact-sheet-safe-box.png` and check every frame (names, ratings, photo cut-outs if any).

## The look (copied from Mikey's ranking pipeline)
`tools/video-render/ranking/ratings.html` is `ranking.html` (r01 to r03) with the same pieces: stadium background
(Mikey's three), gold sparkles, gold panel with its curved edge, KNOWITBALL pill, gold title box, gold board with
badge + flag + name, white highlight sweep on each reveal, the trophy on its podium. Changes:
- Everything that must be read sits in the safe box (FACT-KIB-019: x 64 to 940, y 270 to 1420). Mikey's header (y 118)
  and plinth stats (y 1494+) were outside it, so the header is lower and the stats are a card under the board.
- Each row ends in a rating chip. A stat card shows the player on screen: the rating counts up from 6.0, up to three
  stat lines, the score.
- Player picture: a Wikimedia Commons photo with a free licence (CC BY / CC BY-SA / CC0 / public domain, checked on
  Commons), cut out with rembg (isnet-general-use, as r01). No free photo = a name card in the club's ESPN colours
  with the badge. In the test 5 of 10 had a photo (Longstaff, Maddison, Wilson, Ajer, McBurnie); Wikimedia refused the
  other 5 with HTTP 429. Test credits: Bryan Berlin (CC BY-SA 4.0); KrispyKrumpets (CC BY 4.0); Mattythewhite
  (CC BY-SA 4.0); TNT Sports (CC BY 3.0); Timmy96 (CC0), via Wikimedia Commons.
- Badges: ESPN's club logos; flags: ESPN's country flags (badges as in Mikey's ranking videos).
- Order: 10 to 6 at 1.5 s each, 5 to 2 at 3 s, number 1 for 4.2 s, then "WHO DID WE MISS? 👇" big for 2.2 s,
  then the Discord end card (as v21b) for 3 s. 29.3 s with 10 players.
- Comment bait "WHO DID WE MISS? 👇" is on screen from 0.3 s (small, under the board) and big at the end, inside the safe box.
- Voice: none. Mikey's ranking videos have no voice and no captions (the board is the text), so this follows them:
  no Higgsfield credits used.
- Sound (RUL-KIB-010): no sound effects at all; music bed only (the game's own `03-winning.mp3`, fade in 0.3 s,
  out 1.2 s, -14 LUFS). The silent cut is for a trending sound, as r03.

## The Knowitball rating (our formula, not official)
On screen: "KNOWITBALL RATING" on the stat card and "KNOWITBALL RATINGS: OUR FORMULA FROM ESPN MATCH STATS, NOT OFFICIAL"
under it. Source: ESPN match summaries (player stats, key events, commentary). FotMob and Sofascore are blocked here;
Understat returned only its error page from this machine, so there is no xG in the formula.

Everyone starts at **6.0**, then:

| What | Points |
|---|---|
| Goal | +1.0 (defender or keeper +1.3) |
| Assist | +0.7 |
| Chance created (a team-mate's shot "assisted by" you, not a goal) | +0.15 |
| Shot on target that is not a goal | +0.15 |
| Save (keepers) | +0.2 |
| Clean sheet (60+ minutes, nothing conceded while on) | keeper +0.8, defender +0.8, midfielder +0.3 |
| Goal conceded while on the pitch | keeper/defender -0.3, midfielder -0.1 |
| Team won / lost | +0.4 / -0.3 |
| Foul won / foul given away | +0.05 / -0.05 |
| Yellow / red card / own goal | -0.3 / -1.5 / -1.0 |

Kept between 3.0 and 10.0, one decimal. Only players with 30+ minutes can make the list. Ties: more goals + assists,
then more minutes. Code: `scripts/matchday/ratings.py`.

## Test result: weekend 28 to 29 Nov (9 games, 212 players rated)
| # | Player | Club | Rating | Line |
|---|---|---|---|---|
| 1 | Dango Ouattara | Brentford | 9.1 | 3 assists (Man United 0-4 Brentford) |
| 2 | Sean Longstaff | Leeds | 9.1 | 2 goals, 1 assist (Leeds 3-0 Coventry) |
| 3 | James Maddison | Spurs | 8.8 | 2 goals |
| 4 | Lukás Hornícek | Newcastle | 8.8 | 8 saves, clean sheet |
| 5 | Regan Slater | Hull | 8.4 | 1 goal, 1 assist |
| 6 | Callum Wilson | Brentford | 8.4 | 2 goals |
| 7 | Kristoffer Ajer | Brentford | 8.4 | 1 goal, clean sheet |
| 8 | Oliver McBurnie | Hull | 8.2 | 1 goal, 1 assist |
| 9 | Caoimhín Kelleher | Brentford | 8.2 | 5 saves, clean sheet |
| 10 | Michael Kayode | Brentford | 7.8 | 1 assist, clean sheet |

Names are as ESPN spells them (ESPN drops the háčeks in Horníček).
Checked by eye: every 0.5 s frame of the test (`test-weekend/contact-sheet-safe-box.png`): all names, ratings, cards,
the bait and the end card sit inside the safe box; only the stadium, gold panel and trophy run past it.

## For posting (fill the names from tonight's `ratings.json`)

**Caption (TikTok / Reels):**
Tonight's top 10 Premier League players by Knowitball rating 📊 Who did we miss? 👇
Our own ratings, worked out from match stats (not official).
Join the Knowitball Discord: discord.gg/4kvXDZRBnh

**YouTube Shorts title:**
Top 10 Premier League player ratings from tonight (2 Dec) #shorts

**Hashtags (5):** #premierleague #football #playerratings #pl #epl

**Pinned comment:**
Who deserved a spot in tonight's top 10? Tell us who we missed, and argue it out in the Knowitball Discord: discord.gg/4kvXDZRBnh

**Credit line:** if a Commons photo is used, `data.json` → `credit` holds the photo credits (also drawn small at the
bottom of the video); add them to the caption.
