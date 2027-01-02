# The devlog series: ten episodes up to the closed beta (Harry, 25 Dec 2026)

This is the plan in force (RUL-KIB-022). It replaces the framing in `DEVLOGS.md`, `DEVLOG-EPISODES.md`, `v66-series-ep0-trailer/` and
`v81-devlog-shorts/`. Their footage, old builds and checked facts are still good; their scripts are not.

## Rules
1. The build on screen is "the game". Present tense. No THEN, NOW, TODAY, dates or "that version, run again".
2. No intro about who we are, coding or AI. Open on the game.
3. Each episode: the game as it is, what is wrong with it, we fix it, we play the next build, one problem left over for next time.
4. A fix is shown on the next build in line. Today's game appears only in the last episode.
5. Claude's proposal, not Harry's words: say nothing that is false if checked. No made-up dates, "this week" or "Day N".
   No link to the live game before the last episode.
   A devlog can be about ONE feature (say, 3D) and needs no new build of its own. A playable version comes out with a devlog only when the game has changed enough (RUL-KIB-029, Harry, 2 Jan 2027).
   Nothing undecided is ever shown or mentioned, and every devlog gets loads of shorts (RUL-KIB-028, Harry, 2 Jan 2027).
   Proposed: version 10 is the closed beta, a few versions behind today; ten shorts a week. This overrides "today" in rule 4 and row 10 once Harry says yes.
6. One continuous build, feature by feature: "we built this, then this, then took it out, then this", taken from the patch notes (Harry, 2 Jan 2027).
   Shorts go on TikTok, YouTube and Instagram. Proposed: every step is one short, and the week's shorts lead up to Tuesday's devlog and version. This replaces the old rule that shorts never run ahead of the latest episode.

What each build can show, and what to block (real player photos): `DEVLOG-BUILDS.md`.

## Six videos, four releases (PROPOSED, 2 Jan 2027; no yes yet)

| # | Out | Title | About | To play |
|---|---|---|---|---|
| 1 | Thu 14 Jan | My Football Game Has No Other Team | the first version | version 1 (`de8efac17`) |
| 2 | Tue 19 Jan | I Lost 1-0. My Game Said We Drew | a real match and a career | version 2 (`54cdbe01d`) |
| 3 | Tue 26 Jan | Nobody Can Miss A Penalty In My Game | one feature: the keeper (filmed on `a70178116`) | links to version 2 |
| 4 | Tue 2 Feb | My Players Were Made Of Paper | one feature: 3D | version 3 (`b9916b0b7`) |
| 5 | Tue 9 Feb | I Took Headers Out Of My Football Game | one feature: headers, out and back, then the bicycle kick, out and back (filmed on `70063d2d7`) | links to version 3 |
| 6 | Tue 16 Feb | I'm Letting 100 People Into My Football Game | the closed beta | the beta |

Proof to check in each script: headers went off 24 Sep and came back 20 Oct (patch note 0.88); the bicycle kick came out 25 Oct (0.119) and went back in with the aerial moves on 26 Oct. 3D: at least 247 changes on 23 days, 28 Sep to 29 Nov; keeper on 37 days (counted from change titles, so not exact).

## The ten (PROPOSED, Harry has not approved the list)
| # | The game in this episode | Main patch notes | Build |
|---|---|---|---|
| 1 | Dots. A keeper learns to dive. There is no other team | before 0.1 | 22 and 24 July, both run |
| 2 | A real match: another team, passes, runs | before 0.1 | 19 August, run |
| 3 | A career: club, manager, garden | before 0.1 | `54cdbe01d`, 19 September, run |
| 4 | Goalkeeper mode with no grass, team-mates in the way | 0.1 to 0.5 | 21 September, run |
| 5 | Training, getting picked, penalties | 0.12 to 0.16 | `a70178116`, 28 September, run |
| 6 | It goes 3D: players, signing, shop, garden | 0.17, 0.25, 0.30 | `25f5c45fd`, 5 October, run |
| 7 | Keepers dive properly, a centre back wins the Golden Boot | 0.32, 0.37 | `b9916b0b7`, 7 October, run (looks close to 6: film the dives close) |
| 8 | Goals become videos, the whole football world | 0.35, 0.36, 0.49, 0.59, 0.114 | `c2247410e`, 19 October, run (3D match view on) |
| 9 | Headers, free kicks, life at home | 0.105h, 0.135, 0.141, 0.142 | `70063d2d7`, 21 November, run |
| 10 | Today's game, and the closed beta opens | 0.149 on | today |

## Episode 1, first draft (Harry has not approved it)
1. We're making a football game. This is all of it.
2. You're the blue dot. The clock runs, it stops, and a box comes up that says shoot.
3. The idea is you're one player. You start at the bottom and try to win the Ballon d'Or. Right now you're a dot.
4. First problem. The keeper doesn't dive.
5. So we taught him. That's him diving.
6. Second problem. We just won six one, and we never saw the other team.
7. There isn't one. The game rolls a dice, and that decides if they've scored.
8. So that's next. We need somebody to play against.
9. When it's good enough, we're letting a small group in to play it. A closed beta. We're nowhere near yet.
10. What would you fix first?
