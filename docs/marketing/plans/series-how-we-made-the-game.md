# The series: how we made the game (from patch notes zero to the beta)

Board card: `idea-build-football-game-series`. Started 17 Dec 2026. Status: outline, nothing filmed.
Harry, 16 Dec: it "starts at patch notes zero, not today; viewers should feel they built with us up to the beta".
Every number below comes from a patch note (`lib/patchNotesData.ts`, version in brackets) or `SESSION_LOG.md`
(RUL-KIB-004). Footage: real game only, old builds where we have them, or "ILLUSTRATION" (RUL-KIB-002).

## Sources read

- 146 patch notes, 21 Sep 2026 (v0.1) to 28 Nov 2026 (v0.151).
- `SESSION_LOG.md`: the site before the game (tierlists Mar-Apr 2026, PL Draft June, the star career from 25 Jul,
  the match engine rebuilt 7 Aug).
- Git history here only goes back to 10 Nov 2026 (the clone is shallow). Older footage must come from the patch-note
  pages, the artifacts linked in them, and the team's own recordings.

## Where Harry's indie-dev references slot in (waiting on Harry)

1. **The format of every episode** (devlog diary, or story with a narrator, or a mix). Decide before episode 1 is cut.
2. **The trailer / episode 0** (how indie devs open a series).
3. **A recurring segment** (for example "what broke this week", "the number of the week").
4. **The shorts style** (the indie "day 1 vs day 100" shorts).
Until they arrive, the outline below is format-neutral.

## Episodes (long form, about 10-14 min each)

| # | Title (working) | Covers | Patch notes |
|---|---|---|---|
| 0 | Two of us can't code. We're building the best football game ever. | Trailer: who we are (Harry, Mikey, Leo), the tools (Claude), where it is going (the beta). 90 s. | 0.149 |
| 1 | Before the game | A tierlist website (Mar 2026), PL Draft (June), the first star career (25 Jul): squads of 20 made up players. The first match was a countdown and a coin flip. | SESSION_LOG 25 Jul, 7 Aug |
| 2 | The match gets real | 7 Aug: a real match around you, 300 simulated matches, 1.75 goals a match. Patch notes zero: v0.1 on 21 Sep, three mates, three branches. | 0.1-0.10 |
| 3 | One engine | Why the trial and training felt like a different game, and the guard that stops copies. 6 → 4 copies, later 4 → 1. | 0.9, 0.10, 0.57 |
| 4 | Making it feel like New Star Soccer | Training levels, getting picked, the drawn chances, penalties with a run-up, 450 fixes in two weeks. | 0.12, 0.13, 0.16, 1.0 |
| 5 | It goes 3D | The reskin, 3D players, the live 3D signing, the shop, the garden, the casino. | 0.17, 0.25, 0.30, 0.42 |
| 6 | Goals become videos | Every goal recorded (7-15 KB), cameras, crowd and commentary, 9 → 78 lines, the social feed. | 0.35, 0.36, 0.38, 0.129-0.132 |
| 7 | The whole football world | Internationals (211 nations), the transfer window, the world season, the 10-round FA Cup, the Lower League Trophy. | 0.49, 0.59, 0.114, 0.116, 0.73 |
| 8 | The overnight builds | 19-21 Oct: about 40 patch notes in 3 days, B1 to B20, built while we slept. The Brain (CLAUDE.md 441 → 43 KB). | 0.66-0.105h |
| 9 | Feel | Keepers, live chances, the top-corner free kick (11% → 79%), headers and volleys, music. | 0.123, 0.126, 0.133-0.135, 0.105h, 0.117 |
| 10 | Life off the pitch | Sleep, six lived-in houses, cloth clothes, the gym. | 0.141, 0.142, 0.151 |
| 11 | Getting it on phones | The app, the Play Store page in 86 languages, the lag hunt. | 0.18, 0.139, 0.150 |
| 12 | The beta | The 60-day plan: closed beta in Discord, open beta, the app. Filmed live as it happens. | 0.149, 0.140 |

## Shorts list (72 ideas, grouped)

**A. Before and after (the number that changed)** (RUL-KIB-001: number first)
1. 15.2 s → 0.5 s from Play to your first chance (0.25)
2. 124 → 44 ms a frame: aiming 3× smoother on a slow phone (0.18)
3. 4.9 → 2.6 MB to open the game (0.18)
4. 94% → 0% yellow skin in the 3D signing scene (0.69)
5. 3.4 s → 0.4 s until the loading screen shows (0.150)
6. 441 → 43 KB: we shrank the AI's rulebook (0.98h)
7. 105 → 0 px: Home fits one phone screen (0.22)
8. 4,025 → 931 px: Settings went from 5 screens to 1 (0.42)
9. ~45 settings toggles deleted: the game decides (0.48)
10. 1.79 → 0.088 px worst camera jump (0.93)
11. 8.3 → 0.1 repeated commentary lines a match (0.19)
12. 13% bigger than the picture → 0% (0.7)

**B. Bugs that were funny**
13. The grass was never drawn at all (0.2)
14. A centre-back won the Golden Boot as a striker (0.37)
15. 34% of shots were blocked by your own team-mate (0.3)
16. Players stood on you while celebrating: 0.23 m → 1.60 m (0.121)
17. 554 shootouts where both team-mates missed the same way (0.25)
18. Power-100 shots that sailed over: 15.7% → 0.7% (0.53)
19. The play-off where a team lined up as the other team (0.37)
20. 70 Ballon d'Ors in 213 seasons: it was far too easy (0.29)
21. 170 fixture clashes, found by a checker that played 45 seasons (0.78)
22. Two shirts looked the same in 7 real goals (0.115)

**C. Real football vs our game**
23. A game-made one-on-one scored 68%, a real one 19% (0.43)
24. Take-ons won 76% → 46% (real is about 50%) (0.45)
25. 13 → 24 shots in matches you don't play (real 25) (0.45)
26. Headers are 18 goals in 100, volleys 23 (0.101h)
27. The perfect top-corner free kick: saved almost always → 79% in (0.135)
28. The Henry finish: 3 in 4 saved → 1 in 2 (0.55)
29. The wall is 9.15 m, the real rule (0.2)
30. 2,104 real matches we can use for free (0.64)
31. Play any of 4,625 real goals (0.115)
32. Arsenal's title chance: 58% (0.114)
33. League Two beating a Premier League club in a cup: 34% → 8% (0.114)

**D. How AI builds a game (the process)**
34. Seven Claude chats building at once (0.118)
35. Five AI testers played the whole game overnight: 75 findings (0.125)
36. 15 of 15 cheats caught by the save guard (0.34)
37. Live share: show Claude your screen (0.91)
38. Patch notes that write themselves; the Patch bot (0.138)
39. The Brain: 13 of 15 questions right, 0 wrong (0.98h)
40. 450 problems fixed in two weeks (1.0)
41. 166 / 34 / 21 pushes in a week: Harry, Mikey, Leo (0.78)
42. A lag test anyone can run in 5 minutes (0.89)
43. "Neither of us writes code" (RUL-ALL-002): how a non-coder gives notes

**E. The 3D world**
44. A hug made in Blender: hand to back, 45 mm gap (0.40)
45. The 360° standing ovation at 85' (0.37)
46. Every man 1.8 m on every 3D screen (0.47)
47. The casino: 6 games (0.42)
48. Six houses with people living in them (0.141)
49. Walking: 0.5 → 9.3 cm between the feet (real 8.0) (0.141)
50. Cloth clothes (0.141)
51. The gym: 13 exercises (0.151)
52. Your 3D man on the FIFA card (0.108h)
53. 3D headshots for the awards (0.79)

**F. Features people will want to play**
54. Goal videos: 3 cameras, 30 frames a second, 7-15 KB (0.35)
55. 78 commentary lines, two commentators (0.38)
56. The football Twitter feed: 52 made-up accounts, 899 lines (0.131)
57. Six goal-edit styles: cold, aura, rewind (0.132)
58. Eleven original orchestral tracks (0.117)
59. Live chances: one touch, then finish (0.133)
60. The keeper rushes you: 22% smothered round him, 91% straight at him (0.133)
61. Sleep passes the night: +10 energy (0.141)
62. The 20-season career and the Hall of Fame (0.31)
63. The farewell match (0.33)
64. 211 nations in their real kits (0.59)
65. The sponsor bidding wars (0.21)
66. Pick the Pass: 263 real passes (0.76)

**G. The team**
67. The 40-minute call that made 6 decisions (0.3.5)
68. Team Room bots (0.138)
69. Mikey's playtest video → 35 of 38 changes built (0.15)
70. The Ballon d'Or got harder: 19 → 3 of 20 careers (0.29)
71. Patch notes zero vs today, side by side (0.1 vs 0.151)
72. Road to the beta: the 60-day plan in 40 s (0.149)

## Episode 1 beat sheet: "Before the game" (about 11 min)

| Time | Beat | Footage | Source |
|---|---|---|---|
| 0:00 | **Hook:** today's game (3D career, goal video, the gym) then a hard cut to a plain tierlist page. "This is where it started." | real now + real old site | 0.151, SESSION_LOG Mar 2026 |
| 0:20 | **Who we are:** three mates; two of us can't write a line of code. | facecams | FACT-KIB-001, RUL-ALL-002 |
| 1:00 | **Spring 2026:** a website for football tierlists. Drag players into tiers, vote. | the live site | SESSION_LOG 25 Mar, 11 & 16 Apr |
| 2:30 | **June:** PL Draft. A real-squad draft game, multiplayer. The database hit 1.02 GB and had to be cut to 0.37 GB. | the draft game | SESSION_LOG 23 & 30 Jun |
| 4:00 | **The idea:** a career game like New Star Soccer, but real clubs. | facecam | SESSION_LOG 25 Jul |
| 5:00 | **25 July:** the first star career. 20-player made-up squads, goals with names. | ILLUSTRATION if no footage | SESSION_LOG 25 Jul |
| 6:30 | **The first match was fake:** chances arrived on a countdown and a coin flip decided the other team's goals. | ILLUSTRATION | SESSION_LOG 7 Aug |
| 7:30 | **7 August:** a real match around you: possession, territory, team-mates who run. 300 matches simulated, 6.5 chances and 1.75 goals a match. | the engine today, a sim run | SESSION_LOG 7 Aug |
| 9:00 | **21 September: patch notes zero.** v0.1: 14 → 64 different chances; Mikey's 0.6 and Leo's 0.2 the same week. | the 0.1 page | 0.1, 0.6, 0.2 |
| 10:15 | **The promise:** "From here, every episode is one stretch of patch notes, until the beta. Build it with us." | facecam | 0.149 |
| 10:45 | End card, "Follow for more." | | RUL-KIB-005 |

What Harry needs to find for episode 1: any recording or screenshot of the July/August career; the old tierlist site
looks; Mikey's and Leo's first memories (a 5-minute voice note each).
