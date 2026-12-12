# Statics schedule (every static, by time)

Harry, 12 Dec 2026: "we are gonna have a section in the upload schedule where you are gonna start storing every time based one".
The upload schedule is not set up yet (see `docs/marketing/team-system.md`, point 5). Until it is, every static lives here,
one row per post, UK time. Move the rows across when the section exists.

Files are in `.recordings/pl-images/` (not in git: they carry third-party photos). Make them with the script named.

Status: **ready** (made and checked at phone size) · **to fill** (template ready, needs the real score) · **posted** · **idea**

## Sat 12 Dec 2026 (Matchweek 15, day 1)

| UK time | Static | File | Script | Status |
|---|---|---|---|---|
| 12:58 | City v Chelsea "who wins?" poll (Like = City, Comment = draw, Share = Chelsea). Caption: "Man City v Chelsea at the Etihad, 5:30pm today 🔥 Who are you backing? 👍 Like = City 💬 Comment = Draw ↪️ Share = Chelsea #ManCity #Chelsea #MCICHE #PremierLeague #Knowitball" | `city_chelsea_2026-12-12_poll.png` | `photo-posts/match_statics.py examples/city_chelsea_2026-12-12.json poll` | **posted** (Frame.io: to store once logged in) |
| ~14:00 | PL Matchweek 15 fixtures (4 big games + 6 small) | `pl_fixtures_mw15_v2.png` | `photo-posts/pl_round_v2.py examples/pl_fixtures_mw15.json` | Harry posting |
| 15:00 | City v Chelsea head-to-head (27-21, no Chelsea win in 10) | `city_chelsea_2026-12-12_h2h.png` | `photo-posts/match_statics.py examples/city_chelsea_2026-12-12.json h2h` | ready |
| 16:00 | City v Chelsea matchday card | `city_chelsea_2026-12-12_matchday.png` | `... matchday` | ready |
| ~19:25 | City v Chelsea full time | `city_chelsea_2026-12-12_fulltime.png` | `... fulltime --score H-A` (check the score on two sources) | to fill |
| ~19:30 | PL Saturday results so far (4 games) | `pl_results_mw15_v2.png` | `pl_round_v2.py examples/pl_results_mw15.json --espn` (check a second source) | to fill |

## Sun 13 Dec / Mon 14 Dec

| UK time | Static | File | Script | Status |
|---|---|---|---|---|
| Sun ~21:00 | PL results after Sunday (Hull v Spurs still to play) | `pl_results_mw15_v2.png` | as above | to fill |
| Mon ~22:00 | PL Matchweek 15 full results | `pl_results_mw15_v2.png` | as above | to fill |
