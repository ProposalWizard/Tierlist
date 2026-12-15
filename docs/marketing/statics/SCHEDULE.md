# Statics schedule (every static, by time)

Harry, 12 Dec 2026: "we are gonna have a section in the upload schedule where you are gonna start storing every time based one".
Frame.io: every static also goes into **Knowitball › Upload Schedule › <date>** (Harry's Account), named "HH:MM - Name - POSTED|SCHEDULED",
with its caption as a `CAPTION:` comment: `frameio_kib.py sched <date> <file> "<name>" "<caption>"`. Analytics go there later.

Files are in `.recordings/pl-images/` (not in git: they carry third-party photos). Make them with the script named.

Status: **ready** (made and checked at phone size) · **to fill** (template ready, needs the real score) · **posted** · **idea**

## Sat 12 Dec 2026 (Matchweek 15, day 1)

| UK time | Static | File | Script | Status |
|---|---|---|---|---|
| 12:58 | City v Chelsea "who wins?" poll (Like = City, Comment = draw, Share = Chelsea). Caption: "Man City v Chelsea at the Etihad, 5:30pm today 🔥 Who are you backing? 👍 Like = City 💬 Comment = Draw ↪️ Share = Chelsea #ManCity #Chelsea #MCICHE #PremierLeague #Knowitball" | `city_chelsea_2026-12-12_poll.png` | `photo-posts/match_statics.py examples/city_chelsea_2026-12-12.json poll` | **posted** (on Frame.io) |
| 14:00 | PL Matchweek 15 fixtures (4 big games + 6 small; new Haaland photo). Caption: "Matchweek 15 ⚽ Liverpool v Leeds, City v Chelsea, Arsenal v Bournemouth, Palace v Man United, and six more. Which game are you watching? 👇 #PremierLeague #ManCity #Chelsea #Arsenal #Liverpool" | `pl_fixtures_mw15_v2.png` | `photo-posts/pl_round_v2.py examples/pl_fixtures_mw15.json` | **posted ~15:50** (on Frame.io) |
| 15:00 | City v Chelsea head-to-head (27-21, no Chelsea win in 10) | `city_chelsea_2026-12-12_h2h.png` | `photo-posts/match_statics.py examples/city_chelsea_2026-12-12.json h2h` | ready |
| 15:15 | SHORT: Squad value City v Chelsea v3: Mikey's players, values and music in the original reel's style (plain purple, cut-out heads, Anton numbers, winner's name slides out, bars on the beat) | `.recordings/v55-squad-value/knowitball-squad-value-v3.mp4` | `videos/v55-squad-value-city-chelsea/mikey_v3.py <mikey.mp4>` | scheduled (on Frame.io, v6: starts on frame 1, always moving, light green, our house track) |
| 16:00 | City v Chelsea matchday card | `city_chelsea_2026-12-12_matchday.png` | `... matchday` | ready |
| 19:50 | City 3-3 Chelsea full time (score checked on ESPN + BBC). Caption: "FULL TIME: Man City 3-3 Chelsea 🔥 Six goals at the Etihad. Rate the game out of 10 👇 #ManCity #Chelsea #MCICHE #PremierLeague #Knowitball" | `city_chelsea_2026-12-12_fulltime.png` | `match_statics.py ... fulltime --score 3-3` | ready (on Frame.io) |
| 20:15 | PL Saturday results so far (4 of 10; ESPN + BBC). Caption on Frame.io | `pl_results_mw15_v2.png` | `pl_round_v2.py examples/pl_results_mw15.json --espn` | ready (on Frame.io) |

| 20:00 | PL table after Saturday, split with arrows, Haaland + Palmer (ESPN = football-data + 4 BBC-checked results). Caption on Frame.io | `pl_table_v2_split.png` | `pl_table_v2.py "AFTER SATURDAY · MATCHWEEK 15" --split --extra "Fulham 0-2 Brentford;Ipswich 0-3 Newcastle;Liverpool 0-0 Leeds;Man City 3-3 Chelsea"` | ready (on Frame.io) |

## Sun 13 Dec / Mon 14 Dec

| UK time | Static | File | Script | Status |
|---|---|---|---|---|
| Sun ~21:00 | PL results after Sunday (Hull v Spurs still to play) | `pl_results_mw15_v2.png` | as above | to fill |
| Mon ~22:00 | PL Matchweek 15 full results | `pl_results_mw15_v2.png` | as above | to fill |

## Frame.io login from a cloud chat (12 Dec 2026)
1. `uv tool install frameio-mcp`
2. `~/.local/share/uv/tools/frameio-mcp/bin/python docs/marketing/videos/_shared/frameio_login_twostep.py url 665fd9c865dd4d05930726872546b9c9`
   (public Adobe app id, not a secret) and give Harry the printed link. He signs in (incognito), the browser fails on
   `https://localhost:8723/callback?code=...`, and he pastes that address back.
3. `... frameio_login_twostep.py code '<pasted address>'`. Tokens land in `~/.frameio-mcp/tokens.json` (never print or commit).

## 13 Dec 2026
| Time | Post | Status |
|------|------|--------|
| tbc | Cunha static FINAL v2 "NOT CLUMSY." with the 15° lean guide (cunha_static_final.py). Ignore every earlier Cunha upload | READY on Frame.io |
| tbc | v56 Maze FINAL v4 + COVER: 96 clubs vs VAR monster (53 s), "COMMENT WHO WINS NOW!" at 10 left, notes on every catch, Real Madrid win. 2-1 countdown like the original. angry monster, no riser. Ignore every earlier maze upload | READY on Frame.io |
| ~21:00 | PL table after Sunday (Palace 2-1 Man United FT; Spurs v Hull Mon still to play) | READY on Frame.io |

## 14 Dec 2026 (night)
| Time | Post | Status |
|------|------|--------|
| ~21:35 | PL table with Hull 2-0 Spurs counted as a Hull win (score at 70', ESPN + BBC; table worked out with Hull +3, Spurs 0, arrows vs before this game). Kudus (annoyed) + Bruno Fernandes (distraught). `.recordings/pl-images/pl_table_hull_spurs_v2_split.png`, made with `pl_table_v2.py --split --game "Hull 2-0 Spurs" --highlight "Hull,Spurs" --players ...` | READY on Frame.io (Statics, Slot 1). Not the real full-time table: redo with `--final` if the score changes |
