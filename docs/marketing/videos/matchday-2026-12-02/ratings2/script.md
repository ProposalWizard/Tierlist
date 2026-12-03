# Matchday · Team of the Night (ratings v2, Wed 2 Dec 2026)

Harry, 2 Dec 2026: "we need the player ratings to be perfect too btw, best rated player in every position, great image,
great transitions." v1 (the top 10 list, `scripts/matchday/ratings.sh`, folder `../ratings/`) is untouched and still works.

## Run it
```
scripts/matchday/ratings2.sh 20261202            # tonight, after the last whistle
scripts/matchday/ratings2.sh 20261128,20261129 docs/marketing/videos/matchday-2026-12-02/ratings2/test-weekend
```
It refuses to run while a match is still going. Timed on the test: 197 to 346 s.
Output in this folder: `knowitball-team-of-the-night-<date>.mp4` (music + effects, -14 LUFS), `...-silent.mp4`,
`cover.png`, `contact-sheet.png`, `contact-sheet-safe-box.png` (every 0.5 s), `table.md` (the XI and the top 5 in every
position), `input-check.md` (every source row and the starter it was matched to), `ratings2.json`, `sound.md`.

## Where the number on screen comes from (first one that exists)
1. **Sofascore, from Harry's screenshots.** File `ratings-input/<date>.json` in this folder:
   `[{match, team, player, position, rating, source: "Sofascore"}]`. On screen: "MATCH RATING" + "Ratings: Sofascore" on
   every card, the hook card and the XI. Sofascore and FotMob block this machine and we do not work around that, so the
   numbers are typed in from screenshots of each game's line-up view. There is no text reader (OCR) on this machine:
   Claude reads the screenshots by eye, writes the file, then `python3 scripts/matchday/ratings2.py <date> <outdir> <work>
   --check-input` prints the table to check (their name → ESPN starter → rating, and every row it could not place).
   Proof of the path: `test-sample-input/` (numbers are a SAMPLE, not Sofascore's; 44 of 45 rows matched, the made-up
   45th was reported, and the game with no rows was reported as unpickable).
2. **Official Premier League data (used tonight unless a Sofascore file arrives).** The Premier League's Bonus Points
   System (BPS, Opta-based) for every player, from the official Fantasy Premier League API (open, no key), turned into a
   mark out of 10. On screen: "MATCH RATING" + "Based on official Premier League data". Never "official rating".
3. **Knowitball formula** (below), only if both fail. On screen: "KNOWITBALL RATING · our formula, not official".

One source per video: the three are never mixed.

### BPS → mark out of 10 (one fixed curve, every position)
Straight lines between these points, one decimal, floor 4.5, cap 10.0:

| BPS | -5 or less | 0 | 7 | 13 | 23 | 34 | 45 | 55 | 65 | 75 or more |
|---|---|---|---|---|---|---|---|---|---|---|
| Rating | 4.5 | 5.4 | 6.1 | 6.6 | 7.4 | 8.2 | 8.9 | 9.4 | 9.8 | 10.0 |

- Calibrated on gameweeks 10 to 12: 606 starters with 60+ minutes. BPS 3 is the 10th percentile, 7 the 25th, 13 the
  median, 23 the 75th, 34 the 90th, 45 the 98th; the best of each round was 64, 69 and 67.
- So an average game is 6.6, a poor one about 5.7, the best of a round 9.8 to 9.9.
- Under 60 minutes the mark is pulled towards 6.0 in step with the minutes: `6.0 + (mark - 6.0) × minutes / 60`.
- Same curve for every position. Checked: the best keeper and the best defender in those three rounds both had 44 BPS
  (8.8); midfielders reached 69 and forwards 67 (9.8 to 9.9). Defenders sit a little lower in the middle (median 9 = 6.3
  against 16 = 6.8 for midfielders). Not skewed enough to need a curve per position, so there is none.
- BPS straight after the whistle is provisional; the Premier League confirms it within about an hour. Small changes are possible.
- Code: `BPS_CURVE` and `bps_rating` in `scripts/matchday/ratings2.py`.

### Knowitball formula (fallback only)
Everyone starts at 6.0, clamped 3.0 to 10.0. Stats: ESPN's full player line (clearances, tackles, duels, passes, goals prevented).

| Area | Points |
|---|---|
| Attack | goal +1.0 (midfielder +1.1, defender or keeper +1.3) · assist +0.7 · chance created +0.15 (max +0.6) · shot on target, no goal +0.1 (max +0.3) · dribble won +0.08 (max +0.4) · penalty missed -0.5 |
| Passing | outfield, 40+ passes: (pass % - 80) × 0.02, between -0.2 and +0.3 |
| Defending | tackle won +0.12 · interception +0.12 · block +0.15 · clearance +0.05 · recovery +0.03 · (duels won - lost) × 0.05, -0.3 to +0.4. Block capped: defender +1.6, midfielder +1.2, others +0.6 |
| Keeper | save +0.2 · goals prevented × 0.4 (-0.6 to +0.8) · penalty saved +1.0 · high claim +0.05 (max +0.2) |
| Team | clean sheet (60+ min): keeper +0.8, defender +0.7, CM +0.3 · conceded while on: keeper/defender -0.25 each (max -1.0), CM -0.1 · won +0.3 · lost -0.2 |
| Discipline | yellow -0.3 · red -1.5 · own goal -1.0 · foul given away -0.05 · foul won +0.03 |

Test, weekend 28 to 29 Nov, formula only (measured): GK Hornícek 9.5 (8 saves, clean sheet) · RB Kayode 7.9 · CB Ajer 9.2
(goal, clean sheet) · CB Muharemovic 8.8 (14 clearances, 9 duels won, no goal) · LB Gudmundsson 8.4 · CM Slater 8.9 ·
CM Szoboszlai 8.1 · AM Longstaff 9.4 (2 goals, 1 assist) · RW Ouattara 9.4 (3 assists) · ST McBurnie 8.2 · LW Tavernier 8.0.

## Who can be picked, and where
- Starters with 45+ minutes. ESPN gives a place on the pitch only to starters.
- The place is ESPN's formation + formation place, not the label alone (ESPN calls the two holding midfielders of a
  4-2-3-1 "LM" and "RM", and the two tens of a 3-4-2-1 "CF-L" and "CF-R"). Table `SLOT` in `ratings2.py`.
- XI: GK, RB, CB, CB, LB, CM, CM, AM, RW, ST, LW. A wing-back fills the full-back spot and the card says "RIGHT WING-BACK".
  If no number 10 played, the AM spot takes the next best central midfielder and the card says so. Nobody plays out of position.
- The stat chips on each card are match facts from ESPN (goals, assists, saves, clean sheet, clearances, duels won...).

## The video (layout 3, 34.6 s) — Harry, 2 Dec: "do it like this though" (Mikey's Ballon d'Or ranking layout)
Built from Mikey's ranking page: `tools/video-render/ranking/ranking.html` + `ratings3.main.js` → `ratings3.html`
(`build_ratings3.py`). The first layout (cards + pitch, 37.5 s) is still there: `LAYOUT=2 scripts/matchday/ratings2.sh <date>`.

| Time | What |
|---|---|
| 0 to 0.3 s | Gold panel on the left: KNOWITBALL pill, "TEAM OF THE NIGHT", chip "PREMIER LEAGUE · 2 DEC", 11 empty gold rows marked ST, LW, RW, AM, CM, CM, LB, CB, CB, RB, GK from the top; the golden ball on its black column on the right |
| 0.3 to 30.0 s | 11 players, keeper first, striker last, 2.7 s each (the list fills from the bottom up, as in the reference, and reads as a team sheet). The new row slides in and flashes white, then settles gold: badge, name, mark. On the right the player's picture changes with a hard cut. On the column three numbers count up from 0: the mark out of 10 (biggest), then two match stats that suit his position |
| 28.7 s | "WHO DID WE MISS?" pill under the list |
| 31.6 to 34.6 s | Discord end card |

- Under the list on every frame: "RATINGS BASED ON OFFICIAL PREMIER LEAGUE DATA".
- Safe area FACT-KIB-019 (x 64 to 940, y 270 to 1420): the header, the list, the three numbers, the pill and the source line
  sit inside it (`contact-sheet-safe-box.png` draws the box). Mikey's original put the header at y 118 and the numbers down to
  y 1880, so the header moved down and the ball and column moved up 465 px; the column runs on down off the screen.
- Pictures: a cut-out photo is drawn big (head at the top right, chest behind the ball). A small headshot (the game
  portrait, 120 px) goes in a 640 px frame in the club's colour with the badge faint behind. No picture: the same frame with
  badge and shirt number.
- Stats by position (`stat_chips`): an attacker shows goals, assists, chances created, shots on target, dribbles before any
  defending; a keeper shows saves first; a defender shows clearances, tackles, interceptions, duels.

## Pictures (in this order)
1. **Free photo, cut out.** `scripts/matchday/photos2.py`: the photo on the player's English Wikipedia page, only if its
   Wikimedia Commons page shows a free licence (CC BY, CC BY-SA, CC0, public domain, Attribution). Cut out with rembg
   (isnet-general-use), framed on the face (OpenCV YuNet). No clear face = no photo. Cache:
   `.recordings/ratings-photos/<player>/` (raw, cut, author, licence). The credit is on the card
   ("Photo: author, licence · Wikimedia Commons"). Photos can show an old club's kit.
2. **Shirt card + the game's own portrait.** The back of the shirt in the club's colours with number and surname, and the
   player's portrait from our own site (the same picture Road to the Golden Ball shows) in a small circle, and on his spot
   on the pitch. Matched by name and club through knowitball.co.uk's player search; only a near-exact name and the same
   club count. To turn one off: `"rejected": true` in `.recordings/ratings-photos/<player>/portrait.json`.
   **These portraits come from SoFIFA / EA Sports FC. They are not free-licence pictures.** Harry decides whether they go
   in a public video; `PORTRAITS=0 scripts/matchday/ratings2.sh <date>` makes the same video with shirt cards only.
3. **Shirt card alone.** No AI faces, ever.

**Wikimedia stopped serving this machine on 2 Dec at about 21:00** (HTTP 429, "does not comply with our robot policy").
We did not work around it: every request stopped. At 21:30, with Harry's yes, we tried once more with a contact address in
the User-Agent ("KnowitballBot/1.0 (https://knowitball.co.uk; knowitballcontact@gmail.com)"); the first request was
refused again, so it stopped again. 39 photos were already saved. The file `.recordings/ratings-photos/_blocked` (written
by itself at the first 429) keeps every run from asking; delete it to try again another day.

## Sound (RUL-KIB-010)
Music bed: the game's own `03-winning.mp3`. One effect, made with ElevenLabs from a real-object prompt
(`scripts/matchday/assets/ratings2/card-1.mp3`, `card-2.mp3`): a card put down on a table as each player's row lands on the
list (11). No whistle in layout 3 (nothing on screen for it). Times: `sound.md` in each output folder. Mix -14 LUFS. The
silent copy is for a trending sound.

## Self-grade (editor-feedback order)
1. Hook: title and the empty team sheet on frame 0, the keeper at 0.3 s. The picture side is empty for the first 0.3 s.
2. Pace: 2.7 s a player, a hard cut each time; 34.6 s in all.
3. Proof readable: each mark stands still about 1.5 s after counting up; it also stays on its row in the list.
4. Weakest part: the pictures are mixed (free photos in old kits next to game headshots in frames).
5. Below y 1420 there is only the column and the stadium (under the app's caption).

## Tonight's XI (Wed 2 Dec 2026, all 8 games, run at 22:12)
Source: official Premier League data (BPS → mark out of 10). At the run all 8 games were "provisional" in the official
data, none confirmed, so a mark can still move a little. To redo it later: `scripts/matchday/ratings2.sh 20261202`.

| Pos | Player | Club | BPS | Mark | On the column | Picture |
|---|---|---|---|---|---|---|
| GK | Bart Verbruggen | Brighton | 35 | 8.3 | 5 saves, clean sheet | game headshot |
| RB | Matheus Nunes | Man City | 30 | 7.9 | 3 interceptions, 7 duels won | game headshot |
| CB | Marc Guéhi | Man City | 32 | 8.1 | 8 clearances, 3 tackles won | free photo (England kit) |
| CB | António Silva | Bournemouth | 33 | 8.1 | 15 clearances, 5 duels won | game headshot |
| LB | Ferdi Kadioglu | Brighton | 34 | 8.2 | 7 duels won, 5 clearances | game headshot |
| CM | João Gomes | Aston Villa | 38 | 8.5 | 1 goal, 3 tackles won | free photo (training top) |
| CM | Ryan Yates | Forest | 32 | 8.1 | 1 goal, 2 chances created | game headshot |
| AM | Florian Wirtz | Liverpool | 46 | 9.0 | 1 goal, 5 chances created | free photo (Germany kit) |
| RW | Cole Palmer | Chelsea | 28 | 7.8 | 4 chances created, 2 shots on target | game headshot |
| LW | Harvey Barnes | Newcastle | 57 | 9.5 (best of the night) | 2 goals, 2 chances created | game headshot |
| ST | Erling Haaland | Man City | 35 | 8.3 | 1 goal, 1 chance created | game headshot |

Top 5 in every position: `table.md`. Every one of the 8 headshots was looked at next to the name before use.

## Posting copy
- **Shorts title (32 characters):** Premier League Team of the Night
- **Caption:** Best rated player in every position from tonight's 8 Premier League games. Barnes 9.5, Wirtz 9.0, João Gomes
  8.5. Who did we miss? 👇 Ratings based on official Premier League data.
- **Hashtags (5):** #PremierLeague #TeamOfTheNight #PlayerRatings #Football #Knowitball
- **Pinned comment:** Who should be in this XI instead? Tell us, then come and argue it out with us: discord.gg/4kvXDZRBnh
- **Photo credits (put in the description):** Marc Guéhi and Florian Wirtz: Bryan Berlin, CC BY-SA 4.0. João Gomes: Timmy96,
  CC0. All via Wikimedia Commons. Other player pictures: EA Sports FC.

## Folders here
- this folder: tonight's final (`knowitball-team-of-the-night-20261202.mp4`, `-silent.mp4`, `cover.png`, sheets, `table.md`)
- `restyle/`: the new layout on the first 4 finished games (review cut) · `first-cut/`: the old card + pitch layout on 3 games
- `test-weekend/` and `test-sample-input/`: the 28 to 29 Nov tests (old layout)
