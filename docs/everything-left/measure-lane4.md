# Lane 4: measurements and audits (no game code changed)

## Assumptions (read first)
- Three robot careers, built from the game's own functions (scripts/soak/robotCareer.mts). Real squads (read only).
  - star: starts National League North, trains 2 sessions a week when he has energy, 3 stars a drill, moves to the biggest interested club.
  - average: National League South, 2 sessions, 2 stars, moves only up a division.
  - lower: National League North, 1 session, 1 star, never moves.
- First contract 35 a week (the game's real first wage). One correct guess at each renewal (+8%), 3-year deals. Signs every sponsor offer.
- Match performances are simulated by the game's own "sim my match" (ratings and goals come from skills). Matches per season are in the season lines (about 36 to 54).
- Nothing is ever bought, so savings = total earned.
- The robot CANNOT show: playing skill, relationship games, shop, cans, casino, horses, story moments, youth and loan spells, haggling, injuries (off).

## R4/V11/V21: money (England, 3 seeds each; each cell lists seed 1 / 2 / 3)

| Career | End of season | Division | Wage a week | Sponsors a week | Total earned |
|---|---|---|---|---|---|
| star | 1 | NL North / NL North / NL North | 38 / 38 / 38 | 12 / 7 / 7 | 2,857 / 2,483 / 2,815 |
| star | 3 | Lg One / Lg Two / Lg Two | 381 / 144 / 141 | 120 / 33 / 46 | 39k / 17k / 18k |
| star | 5 | Premier / Champ / Champ | 17k / 1,967 / 2,019 | 4,303 / 598 / 812 | 1.1m / 197k / 221k |
| star | 10 | Premier / Premier / Champ | 37k / 37k / 30k | 25k / 35k / 21k | 12.5m / 12.0m / 10.5m |
| star | 20 | Champ / Premier / Premier | 23k / 50k / 70k | 141k / 193k / 215k | 68.2m / 77.2m / 79.7m |
| average | 1 | NL South / NL South / NL South | 38 / 38 / 38 | 7 / 4 / 7 | 2,773 / 2,091 / 2,791 |
| average | 3 | Lg One / Lg Two / Lg Two | 376 / 139 / 134 | 179 / 29 / 44 | 40k / 17k / 17k |
| average | 5 | Premier / Champ / Champ | 14k / 1,833 / 1,842 | 2,178 / 660 / 633 | 1.1m / 205k / 191k |
| average | 10 | Champ / Premier / Champ | 13k / 31k / 24k | 10k / 20k / 19k | 6.9m / 9.3m / 8.7m |
| average | 20 | Premier / Premier / Premier | 74k / 45k / 53k | 104k / 195k / 91k | 64.7m / 72.5m / 51.2m |
| lower | 1 | NL North / NL North / NL North | 38 / 38 / 38 | 12 / 7 / 3 | 2,985 / 2,605 / 2,162 |
| lower | 3 | Lg Two / Lg Two / Lg Two | 70 / 70 / 70 | 29 / 39 / 16 | 13k / 12k / 10k |
| lower | 5 | Champ / Champ / Lg One | 139 / 129 / 103 | 75 / 78 / 60 | 33k / 32k / 28k |
| lower | 10 | Champ / Champ / Champ | 192 / 162 / 150 | 185 / 136 / 180 | 119k / 103k / 108k |
| lower | 20 | Champ / Premier / Champ | 312 / 379 / 326 | 977 / 598 / 1,550 | 582k / 396k / 696k |

## V17 and U1/U2: prices in weeks of WAGE (middle of the 3 seeds; base catalogue prices, admin overrides not read; sponsors and bonuses not counted)

| Career, season | Wage | Garden app 5,000 | Studio Flat 4,300 | City Apartment 9,300 | Penthouse 22k | Mansion 280k | Island 1.3m |
|---|---|---|---|---|---|---|---|
| star 1 | 38 | 132 | 113 | 245 | 566 | 7,368 | 35,000 |
| star 2 | 45 | 111 | 96 | 207 | 478 | 6,222 | 29,556 |
| star 3 | 144 | 35 | 30 | 65 | 149 | 1,944 | 9,236 |
| star 5 | 2,019 | 2 | 2 | 5 | 11 | 139 | 659 |
| star 10 | 37k | <1 | <1 | <1 | <1 | 8 | 36 |
| star 20 | 50k | <1 | <1 | <1 | <1 | 6 | 26 |
| average 1 | 38 | 132 | 113 | 245 | 566 | 7,368 | 35,000 |
| average 2 | 41 | 122 | 105 | 227 | 524 | 6,829 | 32,439 |
| average 3 | 139 | 36 | 31 | 67 | 155 | 2,014 | 9,568 |
| average 5 | 1,842 | 3 | 2 | 5 | 12 | 152 | 722 |
| average 10 | 24k | <1 | <1 | <1 | <1 | 12 | 56 |
| average 20 | 53k | <1 | <1 | <1 | <1 | 5 | 25 |
| lower 1 | 38 | 132 | 113 | 245 | 566 | 7,368 | 35,000 |
| lower 2 | 52 | 96 | 83 | 179 | 413 | 5,385 | 25,577 |
| lower 3 | 70 | 71 | 61 | 133 | 307 | 4,000 | 19,000 |
| lower 5 | 129 | 39 | 33 | 72 | 167 | 2,171 | 10,310 |
| lower 10 | 162 | 31 | 27 | 57 | 133 | 1,728 | 8,210 |
| lower 20 | 326 | 15 | 13 | 29 | 66 | 859 | 4,080 |

National League wages seen across all runs: 37 to 52 a week, middle 43. 5,000 = about 116 weeks of wage.

## V6: star rating at the end of each season (middle of 3 seeds)

| Career | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| star | 2.6 | 3.1 | 3.5 | 3.8 | 4.2 | 4.6 | 4.9 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 |
| average | 2.5 | 2.9 | 3.2 | 3.4 | 3.7 | 4.0 | 4.4 | 4.5 | 4.7 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 | 4.9 |
| lower | 2.4 | 2.6 | 2.9 | 3.0 | 3.1 | 3.3 | 3.4 | 3.6 | 3.7 | 3.8 | 3.8 | 3.9 | 3.9 | 3.9 | 3.9 | 3.9 | 3.9 | 3.9 | 3.9 | 3.9 |

## N5 and N6/V28: sackings and captaincy, per 12 to 20 season run

| Run | Sackings | First captain season | Matches failing each captain test (team-mates / boss / stars / appearances) |
|---|---|---|---|
| average-1 | 0 in 20 (-) | 17 | 890/19/167/131 |
| average-2-England | 0 in 20 (-) | never | 1179/16/173/112 |
| average-2-Luxembourg | 0 in 12 (-) | never | 651/44/158/154 |
| average-3-England | 0 in 20 (-) | never | 1143/23/164/168 |
| average-3-Scotland | 0 in 12 (-) | never | 659/7/162/104 |
| average-4-Luxembourg | 0 in 12 (-) | never | 655/7/145/126 |
| lower-1 | 0 in 20 (-) | never | 1171/7/275/14 |
| lower-2-England | 0 in 20 (-) | never | 1076/13/277/14 |
| lower-3-England | 0 in 20 (-) | never | 1164/9/255/14 |
| star-1 | 0 in 20 (-) | never | 1133/57/136/149 |
| star-2-England | 0 in 20 (-) | never | 1106/23/119/185 |
| star-3-England | 0 in 20 (-) | never | 1139/29/121/185 |

No sacking in any run (the robot's clubs do well, so N5 is only "rare when your club does well"; only your own manager can be sacked). One captain in 12 runs (average, season 17). Team-mates below 78 is what blocks it; the robot plays no relationship games, so a real player can do better.

## P11: first call-up and first start (8 seasons, fixed recording)

| Career | Nation | First call-up season | First start season | Caps after 8 | Division at first call-up |
|---|---|---|---|---|---|
| average seed 2 | England | 2 | 2 | 40 | national league |
| average seed 2 | Luxembourg | 2 | 5 | 47 | national league |
| average seed 3 | England | 1 | 2 | 43 | national league south |
| average seed 3 | Luxembourg | 1 | 5 | 46 | national league south |
| average seed 4 | England | 6 | 6 | 13 | premier |
| average seed 4 | Luxembourg | 4 | 5 | 33 | league one |
| lower seed 2 | England | 8 | 8 | 7 | championship |
| lower seed 2 | Luxembourg | 5 | 7 | 32 | championship |
| lower seed 3 | England | 5 | none | 2 | league one |
| lower seed 3 | Luxembourg | 5 | 6 | 40 | championship |
| lower seed 4 | England | none | 4 | 4 | championship |
| lower seed 4 | Luxembourg | 6 | 8 | 28 | championship |

England is NOT out of reach for a lower-league player: two of three average careers were called up in seasons 1 and 2 while in National League or National League South, at overall 66 to 70. Cause, reasoned from lib/star/intl/career.ts 260-267: every club match adds (rating - 6.6) x 1.2 to the national manager bar, so a long run of 8+ ratings beats the gap in quality. England and Luxembourg come out nearly the same.

**What the money numbers say**
- Wage only rises by renewals (+8% per correct guess), promotion (+25%) or a transfer. A player who stays at a promoted club never catches up: the "lower" career reaches the Premier League on 312 to 379 a week, against 14,000+ for a player who transferred in.
- National League: about 43 a week. The Garden app (5,000) is about 116 weeks of wage there. Sponsors and goal bonuses make it sooner: total earned passes 5,000 during season 2.
- Once in the Premier League everything except the Island costs under 12 weeks of wage, and sponsors end up paying MORE than the wage (star, season 20: sponsors 141k to 215k a week against a wage of 23k to 70k).
- V6: the star career hits 5.0 stars in season 8 and stays there; average 4.9 from season 10; lower stops at 3.9 (1-star drills cap skills at 60).

## P1, P2, P3, R2: tables, clashes, world ratings
- P3/P2: tests/star/fixtureClashes.mts passes (50 seasons, 3,654 games, no clash). Its one written limit: a Championship club in the Europa League (25 clashes in 5 seasons, none before 1 January).
- The test wins every European tie so it never plays the knockout play-off round. scripts/soak/measureClashes.mts does (18 seasons each, Champions and Europa): EVERY time a Premier League club plays that round, both legs are the day before an FA Cup tie (Leg 1 then Fifth Round, Leg 2 then Quarter-Final). Two one-day gaps.
- P1, 5 seeds x 10 Premier League seasons (robot watching from the stands): champions 71 to 89 points, almost always City, Liverpool, Arsenal or Chelsea (Newcastle twice, Man United once, Villa once). None of those big clubs went down. Bottom three are mostly promoted clubs; Everton and West Ham turn up there too often (Everton 30 to 36 points in several seasons). Worst season 9 points (the real record low is 11). One watched club went down and seed 3 season 7 shows the Championship.
- R2: the list expected the top ratings to DROP. They RISE. Start: top 20 average 89.5, top 100 86.5, 91 players rated 85+. After 10 seasons (5 seeds): top 20 93.7 to 94.0, top 100 89.1 to 89.7, 126 to 135 players 85+. Real stars are replaced by a wall of 93s and 94s. Covers the players in your league and the foreign clubs the game holds (3,792).

## V5: same skills, season 1 against season 8 (seed 1)
| Career | all skills 50 | all skills 70 |
|---|---|---|
| star | 2.83 stars (70) then 3.40 (78) | 3.83 (84) then 4.40 (92) |
| average | 2.85 (70) then 3.40 (78) | 3.85 (84) then 4.40 (92) |
| lower | 2.84 (70) then 3.23 (75) | 3.84 (84) then 4.23 (89) |
Honours add 5 to 8 overall points on identical skills (lib/star/rating.ts computeStarRating).

## N6/V28: captaincy (lib/star/recognition.ts captaincyEarned)
Team-mates 78 or more AND boss 70 or more AND star rating 3.2 or more AND 15 appearances at this club. Kept until you move or the manager changes. Gives +3 team-mates when awarded, +1 a match.

## N8: what Star Man adds (lib/star/matchStats.ts 225-266)
Star Man = rating 8.5+ or 2+ goals. It adds boss +4, fans +5, team-mates +2, but no bar moves more than 6 from one match (relationships.ts MATCH_REL_CAP). So at rating 8.5+ (already +6 boss, +8 fans capped to 6, +3 team) it only really adds +2 team-mates. It matters for a 2-goal game on an ordinary rating.

## V4: all 90 training stars in one skill
30 levels x 3 stars = 90. Minimum 30 sessions = 15 weeks at the 2-a-week cap. All five live skills: 150 sessions = 75 weeks, about two seasons. In practice energy stops you first (a session costs 30): the robot managed about 9 a season and maxed its first skill in season 11.

## V22 and S31: president and vote ceremony
- Both CAN be reached. Phone > Owner app (15,000 to open) > Ownership > Rule Book > "Stand for president". The button is greyed until 90 reputation AND 90 influence in that body.
- 90 influence costs 801,000 per body (8,900 a point). Reputation starts at 0 and only rises in small steps (vote held +2, trophy +2, owned club success +3 to +5, clean season +1), so 90 is a very long climb. No robot measure of how long.
- The vote ceremony screen opens from rule changes, presidency votes and club boardroom votes.

## O8: achievements that cannot be earned today
Headers and volleys are switched off (lib/star/switchedOffKinds.ts), so these three are impossible: "Head On" (score a header), "Sweet Volley", "Complete Forward" (needs both). lib/star/achievements.ts lines 123, 125, 129. Nothing else found locked behind an off feature.

## O3/O4: the 22 records (10 Premier League / England, 12 Hall of Fame)
- Hall of Fame 12: all are your own careers' bests; all can be beaten. Nothing wrong found.
- 10 real ones: one looks OUT OF DATE (from my knowledge, not checked online): most PL appearances says Gareth Barry 653; James Milner passed it in February 2026.
- "Most England Caps" counts your caps for any country (the card says so). Odd for a non-English player.
- Others match what I know (Fernandes 21, Haaland 36, 5 goals, Shearer 260, Giggs 162, Vardy 11, Aguero 12, 9-goal win, Shilton 125). Whether a 9-goal win can happen in the match engine is not measured.

## W26: the "21" bug fixes behind Leo's switch (part "bugFixes", lib/star/leoUpdate.ts:45)
Safe = nothing found that would break if it were simply always on. Reasoned from the code, not run.
| # | What it does | Where | Safe for all? |
|---|---|---|---|
| 1 | Refresh comes back where you were | app/star-dev/page.tsx 885, 2964 | Yes, but it changes save loading: test on a phone first |
| 2 | Transfer signing survives a reload | page.tsx 2474 | Yes (same test) |
| 3 | Awards night resumes on refresh | page.tsx 2899 (also the awardsNight part) | Yes |
| 4 | No sacking straight after promotion | page.tsx 2277, careerFlow.ts 1793 | Yes; it is a rule change, Harry should know |
| 5 | Step 3 clubs say "Promoted" not "Finished 24th" | page.tsx 2372, 4824; transferInterest.ts 416 | Yes |
| 6 | Signing news uses the new division and age | page.tsx 2498 | Yes |
| 7 | Scout wording in the signing talk | page.tsx 4040, 4094 | Yes |
| 8 | "Their offer" label in contract talks | page.tsx 4850 | Yes |
| 9 | Back from Settings returns to the talks | page.tsx 4865 | Yes |
| 10 | Welcome tour names how soon the next game is | page.tsx 5649 | Yes |
| 11 | Pointer tour finishes once | PointerTour.tsx | Yes |
| 12 | Right calendar years | HallOfFame, CareerOverview, CareerEnd, ShareCard, StatsTabs, LegendShare, AllSeasonsNew, page.tsx 855 and 2430 | Yes |
| 13 | Media labels name your division | media/updateFlags.ts, media/Graphics.tsx | Yes |
| 14 | Goal recording runs to the end | CanvasMatch.tsx 6397 | Yes |
| 15 | Goal "how" in words; Escape closes the sheet | CareerGoalsGallery.tsx | Yes |
| 16 | Real manager name at signing | TransferSigning.tsx 68 | Yes |
| 17 | Your manager's name on the team sheets | LineupIntro.tsx 301 (MatchdayScreen.tsx 129 is a dead file) | Yes |
| 18 | Team sheet buttons moved into the header | LineupIntro.tsx 270-311 | Yes; visible layout change, look once |
| 19 | "Step x of 3" in career set-up | ProfileSetup.tsx 264 | Yes |
| 20 | Darker league and nation drop-downs | MiniLeague.tsx, IntlKit.tsx | Yes |
| 21 | Dark pill behind the transfer hint | TransferHub.tsx 286 | Yes |
| 22 | Club badges read once, not every time | clubLogos.ts 102 | Yes |
(I count 22 places; the switch's label says 21.) Leo's switch defaults are not to be touched without a yes.

## Z5, Z9, Z12, Z13, Z14: is there really no way in?
| Item | Screen | Result |
|---|---|---|
| Z5 | Press conference (PressConference.tsx) | No way in: nothing sets phase "press" (page.tsx 1931) |
| Z5 | Dilemma (DilemmaModal.tsx) | No way in (page.tsx 2076) |
| Z5 | Divisions changed (LadderScreen.tsx) | No way in: nothing sets phase "ladder" (page.tsx 4343) |
| Z5 | January transfer list | No screen mounts it; only the summer window is used |
| Z5 | Old one-penalty trial | Gone; an old save is moved on to the new trial (page.tsx 2924) |
| Z5 | Three casino game screens | Only leftover names in lib/star/types.ts (casino-blackjack, -roulette, -slots); the games live inside Casino.tsx |
| Z5 | "Life" screen (LifeScreen.tsx) | Imported at page.tsx 165, never drawn |
| Z5 | Summer tournament squad screen | No way in: page.tsx 1144 says tournDue = false (also kills phase intl-tournament) |
| Z9 | Trophies screen (page.tsx 5311) | Confirmed: nothing in the new look opens phase "trophies" (the old look has its own copy) |
| Z12 | "Walk the 3D shop" button (ShopPage.tsx 94-115) | Confirmed: ShopPage shows only when the shop look is "old" (page.tsx 5968), and nothing calls setShopLook. The 3D shop is still reached from the garden |
| Z13 | CupScreen, TitleScreen, MatchdayScreen, ShopItemsCard | Confirmed: no file imports them (components/star/) |
| Z13 | NewspaperHeadline, Retirement | Confirmed: only the frozen old look (components/star/legacy) uses them; deleting them would break it |
| Z13 | Memory-card game (RelationshipMinigame.tsx) | Game never drawn in the new look, BUT the file exports a type that RelationsPage, RelationshipGame and page.tsx use: move the type first |
| Z13 | Trophy level badge (shop2d/TrophyBadge.tsx) | NOT dead: the new shop draws it by default (ShowroomShop.tsx 1139). Do not delete |
| Z13 | also found | Dribble3D.tsx, TuningEditor.tsx, useFitWidth.ts have no importers |
| Z14 | Post-match reactions setting | Confirmed: setPostMatchReactionsEnabled (lib/star/postMatchPrefs.ts:19) has no caller; the reader at page.tsx 2102 is always on |

## T38/T39: every test page
History is shallow: "before 2026-11-27" means the date is unknown.

| Page | In the admin menu as | Last changed | Linked from | Verdict |
|---|---|---|---|---|
| /draft-challenge-dev | Challenge draft (Harry, live) | before 2026-11-27 | app/draft/page.tsx | keep |
| /draft-dev | Draft test (Harry, live) | before 2026-11-27 | no link | keep |
| /draft-dev2 | NOT LISTED | before 2026-11-27 | no link | delete-candidate (only forwards to /draft-dev) |
| /draft/preview | Draft design preview (Harry, old) | before 2026-11-27 | no link | delete-candidate (marked old) |
| /home-new-dev | NOT LISTED | before 2026-11-27 | no link | ask Harry (keep until he has picked the new home look) |
| /star-3d-area-dev/office | Manager's office (Harry, live) | before 2026-11-27 | app/star-3d-area-dev/page.tsx +2 | keep |
| /star-3d-area-dev | 3D test area (Harry, live) | before 2026-11-27 | app/star-anim3d-dev/page.tsx +2 | keep |
| /star-3d-area-dev/signing | 3D signing (Harry, live) | before 2026-11-27 | app/star-3d-area-dev/page.tsx +1 | keep |
| /star-3d-bench-dev/body | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/face | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/faces | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/hair | NOT LISTED | 2026-11-28 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/headshots | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/home | NOT LISTED | 2026-11-28 | lib/star/bench3d.ts | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev | 3D bench (Harry, live) | 2026-11-28 | lib/star/lagTest.ts +1 | keep |
| /star-3d-bench-dev/people | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/scene | NOT LISTED | before 2026-11-27 | lib/star/lagTest.ts +1 | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/skin | NOT LISTED | before 2026-11-27 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-3d-bench-dev/wearables | NOT LISTED | 2026-11-28 | no link | keep (the 3D bench and its filming scripts use it) |
| /star-aerials-dev | Headers and volleys (Harry, live) | 2026-11-28 | no link | keep |
| /star-anim3d-dev | 3D animations (Harry, live) | before 2026-11-27 | app/star-sprites-dev/page.tsx +1 | keep |
| /star-animations-dev | 2D animations (Leo, live) | before 2026-11-27 | app/star-anim3d-dev/page.tsx +1 | keep |
| /star-awards-night-dev | Season awards night (Leo, live) | before 2026-11-27 | no link | keep |
| /star-dev/media-lab | Media lab (Harry, live) | before 2026-11-27 | no link | keep |
| /star-dribble-dev | NOT LISTED | before 2026-11-27 | no link | delete-candidate (Harry took it off the menu) |
| /star-dribble-stick-dev | Dribble on a stick (Harry, live) | before 2026-11-27 | no link | keep |
| /star-drive3d-dev | The drive (Harry, live) | 2026-12-03 | no link | keep |
| /star-fhr-dev | NOT LISTED | before 2026-11-27 | app/star-play-dev/page.tsx | keep (reached from the Play Area) |
| /star-fiveaside-dev | Five-a-side (Harry, live) | before 2026-11-27 | no link | keep |
| /star-gallery-dev | Scenario gallery (Harry, live) | before 2026-11-27 | no link | keep |
| /star-garden-levels-dev | Garden levels (Harry, live) | 2026-11-28 | no link | keep |
| /star-garden3d-dev | 3D garden (Mikey, live) | 2026-11-28 | app/star-home3d-dev/page.tsx +2 | keep |
| /star-goal-clips-dev | Goal videos (Leo, live) | before 2026-11-27 | no link | keep |
| /star-goal-recreate-dev | NOT LISTED | 2026-12-02 | no link | delete-candidate (v2 replaces it) |
| /star-goal-recreate2-dev | NOT LISTED | 2026-12-02 | no link | keep (newest goal replay test) |
| /star-goals-gallery-dev | Career goals (Leo, live) | before 2026-11-27 | no link | keep |
| /star-guest-dev | Guest accounts (Harry, live) | before 2026-11-27 | no link | keep |
| /star-highlights-dev | Infinite Highlights (Harry, live) | before 2026-11-27 | app/star-fhr-dev/page.tsx +2 | keep |
| /star-home3d-dev | 3D house (Harry, live) | 2026-11-28 | app/star-garden-levels-dev/page.tsx +2 | keep |
| /star-intl-dev | International world (Mikey, live) | before 2026-11-27 | no link | keep |
| /star-life-dev | Living world (Harry, live) | 2026-11-29 | no link | keep |
| /star-life-dev/portrait | NOT LISTED | before 2026-11-27 | no link | keep while stories are being built (used to make story stills) |
| /star-live-chances-dev | Live chances (Leo, live) | before 2026-11-27 | components/star/LiveChancesSettings.tsx | keep |
| /star-loading-dev | Loading screens (Harry, live) | 2026-11-28 | no link | keep |
| /star-mss-dev | Mini Soccer Star look (Mikey, live) | 2026-12-04 | no link | keep |
| /star-pc-match-dev | PC match + radar (Harry, live) | before 2026-11-27 | no link | keep |
| /star-people-dev | Cut-scene people (Harry, live) | before 2026-11-27 | no link | keep |
| /star-people-women-dev | Women in 3D (Harry, live) | 2026-12-03 | no link | keep |
| /star-phone3d-dev | 3D phone (Harry, live) | 2026-11-27 | no link | keep |
| /star-play-dev | Play Area (Harry, live) | before 2026-11-27 | app/star-store-dev/page.tsx +2 | keep |
| /star-radar-dev | Match radar (Harry, live) | before 2026-11-27 | no link | keep |
| /star-real-goals-dev | Real Goals (Leo, live) | before 2026-11-27 | no link | keep |
| /star-real-moments-dev | Real moments (Mikey, live) | before 2026-11-27 | no link | keep |
| /star-real-shots-dev | Real shots (Harry, live) | before 2026-11-27 | no link | keep |
| /star-relgames-dev | Relationship games (Mikey, live) | before 2026-11-27 | no link | keep |
| /star-retirement-dev | Retirement screens (Leo, live) | before 2026-11-27 | no link | keep |
| /star-scene-editor-dev | 3D scene editor (Harry, live) | 2026-11-28 | app/admin/scene-generator/page.tsx +2 | keep |
| /star-season-reel-dev | Your season video (Leo, live) | before 2026-11-27 | no link | keep |
| /star-shootout-dev | Shootout habits (Leo, live) | before 2026-11-27 | no link | keep |
| /star-shop-dev | Menu shop (Harry, live) | before 2026-11-27 | no link | keep |
| /star-shop3d-dev | 3D shop (Harry, live) | before 2026-11-27 | app/star-garden-levels-dev/page.tsx +2 | keep |
| /star-sim90-dev | Full match (Harry, live) | before 2026-11-27 | no link | keep |
| /star-sound-lab-dev | Sound lab (Leo, live) | before 2026-11-27 | no link | keep |
| /star-sprites-dev | 3D match figures (Leo, live) | before 2026-11-27 | no link | keep |
| /star-store-dev | Store test (Harry, live) | before 2026-11-27 | lib/star/area3d.ts | keep |
| /star-stories-dev | Stories (Harry, live) | 2026-12-03 | app/star-life-dev/page.tsx | keep |
| /star-street-dev | Shopping street (Harry, live) | 2026-11-28 | app/star-garden3d-dev/page.tsx | keep |
| /star-talk3d-dev | Story talks in 3D (Harry, live) | 2026-11-28 | no link | keep |
| /star-tournament-dev | Tournaments (Leo, live) | before 2026-11-27 | no link | keep |
| /star-training-dev | Training levels (Mikey, live) | before 2026-11-27 | no link | keep |
| /star-training3d-dev | 3D training (Harry, live) | before 2026-11-27 | app/star-3d-area-dev/page.tsx | keep |
| /star-transitions-dev | Transition clips (Harry, live) | 2026-11-28 | no link | keep |
| /star-troll-dev | NOT LISTED | 2026-12-02 | no link | delete-candidate once that video is out (filming only) |
| /star-tuning-dev | Balance numbers (Harry, live) | before 2026-11-27 | no link | keep |
| /star-update-dev | Leo's Oct 13 update (Leo, live) | before 2026-11-27 | no link | keep |
| /star-vfx-lab-dev | Visual effects lab (Leo, live) | before 2026-11-27 | no link | keep |
| /star-wallet-dev | Gems test (Harry, live) | before 2026-11-27 | no link | keep |
| /star-weather-dev | Weather and pitch (Leo, live) | before 2026-11-27 | no link | keep |
| /star-world3d-dev | 3D world kit (Harry, live) | 2026-11-28 | no link | keep |
| /tester/[code] | NOT LISTED | before 2026-11-27 | no link | keep (tester links, a live feature) |

## X22/X23: admin pages

| Page | In the admin menu as | Last changed | Linked from | Verdict |
|---|---|---|---|---|
| /admin/app-plan | App plan (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/badges | Club badges (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/clubs | Club data (Mikey, live) | before 2026-11-27 | no link | keep |
| /admin/custom-clubs | Custom clubs (Mikey, live) | before 2026-11-27 | no link | keep |
| /admin/fans-fc | Fans FC (Harry, live) | 2026-12-01 | no link | keep |
| /admin/football | Tic Tac Toe data (Harry, live) | before 2026-11-27 | components/AdminPanel.tsx | keep |
| /admin/football/pl-clubs | PL clubs per season (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/football/players | SoFIFA players (Harry, live) | before 2026-11-27 | components/AdminPanel.tsx | keep |
| /admin/football/scrape | Scrape / import (Harry, live) | before 2026-11-27 | components/AdminPanel.tsx | keep |
| /admin/home | NOT LISTED | 2026-12-03 | no link | keep (a sub-page or landing page, not meant to be a menu row) |
| /admin/launch | Launch (Harry, live) | 2026-12-05 | no link | keep |
| /admin/marketing/client | Knowitball client (Harry, live) | before 2026-11-27 | components/admin/marketing/MarketingTabs.tsx | keep |
| /admin/marketing/library | Library (Mikey, live) | 2026-11-28 | components/admin/marketing/PostFlow.tsx +2 | keep |
| /admin/marketing | Production board (Harry, live) | 2026-11-29 | components/admin/marketing/PostFlow.tsx +2 | keep |
| /admin/marketing/post | Post (Mikey, live) | 2026-11-29 | components/admin/marketing/MarketingTabs.tsx +1 | keep |
| /admin/marketing/publish | Accounts (Mikey, live) | 2026-11-29 | components/admin/marketing/PostFlow.tsx +1 | keep |
| /admin/marketing/results | Results (Mikey, live) | 2026-11-28 | components/admin/marketing/MarketingTabs.tsx | keep |
| /admin/marketing/studio | Studio (Harry, live) | before 2026-11-27 | components/admin/marketing/MarketingTabs.tsx +1 | keep |
| /admin/marketing/uploads | Uploads (Harry, live) | before 2026-11-27 | components/admin/marketing/ProductionBoard.tsx +2 | keep |
| /admin/motion-refs | Motion references (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/new-look | New look (Leo, live) | before 2026-11-27 | no link | keep |
| /admin | NOT LISTED | 2026-12-05 | app/star-home3d-dev/page.tsx +2 | keep (a sub-page or landing page, not meant to be a menu row) |
| /admin/patch-notes | Patch notes (Shared, live) | 2026-12-03 | components/teamRoom/chat.tsx | keep |
| /admin/research | Research (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/scene-generator | Scene generator (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/site-content | Site content (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/social | Social Studio (Leo, live) | before 2026-11-27 | no link | keep |
| /admin/sound-board | Sound board (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/star-pass | Star Pass (Mikey, live) | before 2026-11-27 | no link | keep |
| /admin/star-xp | Career XP book (Mikey, live) | before 2026-11-27 | no link | keep |
| /admin/star/g/[group] | NOT LISTED | 2026-12-03 | app/admin/star/AdminHome.tsx +2 | keep (a sub-page or landing page, not meant to be a menu row) |
| /admin/star/game/[game] | NOT LISTED | 2026-12-03 | no link | keep (a sub-page or landing page, not meant to be a menu row) |
| /admin/star | Game home (Harry, live) | 2026-12-03 | app/star-home3d-dev/page.tsx +2 | keep |
| /admin/team | Team board (Harry, live) | 2026-12-03 | app/admin/star/AdminHome.tsx +2 | keep |
| /admin/testers | Tester access (Harry, live) | before 2026-11-27 | no link | keep |
| /admin/videos/live/[code] | NOT LISTED | before 2026-11-27 | no link | keep (a sub-page or landing page, not meant to be a menu row) |
| /admin/videos | Videos (Harry, live) | 2026-12-03 | app/admin/AdminHub.tsx +1 | keep |
| /admin/xp | Site XP rewards (Harry, live) | before 2026-11-27 | no link | keep |
