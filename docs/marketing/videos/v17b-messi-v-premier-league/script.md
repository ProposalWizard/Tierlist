# v17b · Messi at Barça v the whole Premier League (remake)

Remake of v17 after Harry's notes (1 Dec 2026): weak hook, plain visuals; he asked for a more
curious hook, real-world images in one style, better captions, audio and edits. Style rules:
`docs/marketing/knowitball-editing-style.md` (built from his five reference TikToks).

1080×1920, 30 fps, 26.4 s, -14.7 LUFS, 15.6 MB. Voice: voice E (Chatterbox + humanise.sh,
FACT-KIB-010), seed 3 for most lines and seed 11 for "hook" and "like" (the seed-3 takes were heard as
"the stadium" and "all free"). Hugo (FACT-KIB-012) not used: the ElevenLabs key answers 401 in this
session. Real images (RUL-KIB-006): Commons player photos, FotMob badges, Esri satellite crops, all
restyled by `stylise.py` into the "newsprint halftone cut-out" look. Credits: `credits.md`.

## Hooks considered (scored 1 to 5: specific fact / open question / moving picture on frame 1 / true and sourced / comment pull)

| # | Hook | Score | Note |
|---|---|---|---|
| 1 | [Satellite zoom, Europe to Camp Nou] "One player at this stadium won more Ballon d'Ors than the entire Premier League." | 5/5/5/5/3 = **23** | Chosen |
| 2 | "Name the three Premier League players who've won the Ballon d'Or." | 4/4/2/5/5 = 20 | Strong bait, weak first picture; used as the pinned top sticker and line 3 instead |
| 3 | [Kane cut-out] "England waited 25 years for a Ballon d'Or winner, and he had to leave the Premier League to get it." | 5/4/4/5/3 = 21 | Gives away the ending |
| 4 | "Messi won six Ballon d'Ors at Barcelona. Every Premier League club put together has three." (v17) | 5/2/3/5/2 = 17 | Answers itself in one breath; no gap |
| 5 | "Twenty clubs, the richest league on earth, three Ballon d'Ors since 1992." | 3/4/2/2/3 = 14 | "Richest league" has no source in the repo |

**Why hook 1:** the claim sounds wrong (one man beats a whole league) and the picture does not say
who: "this stadium" makes you wait through the zoom to find out, and the name lands at 3.5 s.
It also gives the opening the only moving picture in the set (the satellite zoom; S1's zoom opener),
and every word is true: Messi's six were all won as a Barcelona player (rankings.json).

## Script

| Time | Voice-over | On screen | Visual source | Sound |
|---|---|---|---|---|
| 0.0–3.4 | One player at this stadium won more Ballon d'Ors than the entire Premier League. | Satellite zoom Europe → Barcelona → Camp Nou; "THIS STADIUM > THE PREMIER LEAGUE" (PL badge); tracker "CAMP NOU · BARCELONA"; pinned "NAME THE PREMIER LEAGUE'S 3 WINNERS ↓" | Esri tiles z5–z17, styled; FotMob PL badge | Reverse-riser + hit on frame 1, hit on STADIUM, whoosh, camera shutters on the pin, hit on ENTIRE, music bed starts |
| 3.5–5.6 | Lionel Messi. Six of them, all at Barça. | "MESSI" behind the cut-out; Barça badge; six golden balls 2009, 2010, 2011, 2012, 2015, 2019; "6 BALLON D'ORS" | Commons photo (Messi at Camp Nou), styled | Hit, a pop per ball |
| 5.7–9.2 | The Premier League? Three, since 1992. Can you name all three? | PL badge over the UK; full-red "3 / BALLON D'ORS / since 1992" slam; three blank silhouettes with "?"; "CAN YOU NAME ALL 3?", "ANSWER IN THE COMMENTS ↓" | Esri z6, styled; silhouettes from the three cut-outs | Hit on THREE, riser, 0.45 s pause |
| 9.3–12.8 | Michael Owen at Liverpool. Ronaldo at United. Rodri at City. | Each: his stadium from above (Anfield, Old Trafford, Etihad), name behind him, badge, golden ball with year 2001 / 2008 / 2024, tracker box | Commons photos, FotMob badges, Esri z16 | White flash + hit per man |
| 12.9–14.5 | Barcelona alone? Eleven. | "BARCELONA" orbiting the badge, then paper card "11 · BALLON D'ORS. ONE CLUB." with Real Madrid 9, Juventus 8, Premier League (all) 3; "Winners listed at one club · ballondor.com, 1956–2025" | FotMob badges | Drumroll, hit + goal net on ELEVEN |
| 14.6–18.6 | And this year's winner? Harry Kane. The first Englishman in twenty-five years. | Allianz Arena from above, "THIS YEAR'S WINNER?" + golden ball; flash to "KANE", Kane cut-out, Bayern badge, "FIRST ENGLISH WINNER", "25 YEARS" disc, "LAST: OWEN, 2001" | Commons photo (Kane), Esri z15/z17 | Riser, hit on HARRY, crowd, pop on 25 |
| 18.7–20.5 | And he only won it after leaving the Premier League. | Europe map, dotted arc London → Munich, PL badge crossed out, Bayern badge, "WON IN GERMANY" | Esri z6 | Whoosh, hit on PREMIER |
| 20.6–22.4 | Like this if you named all three. | Red card, heart, "LIKE / if you named all 3", the three winners | styled cut-outs | Pop (achievement-pop) |
| 22.6–26.4 | Follow for more. (RUL-KIB-005) | End card: logo, KNOWITBALL, JOIN THE DISCORD discord.gg/4kvXDZRBnh (biggest), knowitball.co.uk/beta pill, FOLLOW FOR MORE | public/brand/knowitball-icon.png | Hit, full-time whistle, music swells |

Music bed: the game's own `public/star/music/09-last-attack.mp3`, ducked about 9 dB under the voice.

## Facts and sources
- Messi's Ballon d'Ors as a Barcelona player: 2009, 2010, 2011, 2012, 2015, 2019 (his 2021 and 2023 were at PSG / Inter Miami). `data/ballondor/rankings.json` (ballondor.com).
- Premier League era (1992 to 2025) winners at an English club: Owen 2001 (Liverpool), Ronaldo 2008 (Manchester United), Rodri 2024 (Manchester City). Same file. (Before 1992 English clubs had more: Matthews, Law, Charlton, Best. That is why every line says "since 1992" / "the Premier League".)
- Winners listed at one club, 1956 to 2025: Barcelona 11, Real Madrid 9, Juventus 8. Same file; split years such as Figo 2000 "FC Barcelona/Real Madrid" are not counted.
- Kane won the 2026 Ballon d'Or at Bayern Munich: soccernews.com/kane-scoops-first-ballon-dor-after-pipping-yamal-mbappe/407033/ and yen.com.gh (as cited in `tools/video-factory/stories/re-ballondor-2027.json`). English winners before him: Matthews 1956, Charlton 1966, Keegan 1978/79, Owen 2001, so 25 years since Owen.

## For posting

**Caption:**
One player at Camp Nou won more Ballon d'Ors than the whole Premier League 🤯
Can you name the 3 Premier League winners without scrolling back? 👇 Like if you got all three.
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
#football #premierleague #ballondor #messi #harrykane #shorts

**Pinned comment:**
Owen 2001, Ronaldo 2008, Rodri 2024. Which one was the best Premier League Ballon d'Or winner? 👇
Argue it out with us in the Knowitball Discord: discord.gg/4kvXDZRBnh

## How it was made (all in this folder)
1. `fetch_maps.py` (satellite crops) and the photo/badge downloads (sources in `credits.md`) into `.recordings/v17b-assets/` (git-ignored).
2. `stylise.py` turns them into the house look.
3. Voice E per line (`scripts/marketing/voice/voice_e.py`), then `build.py WORK`: pace, word times (faster-whisper), camera hits, sound mix at -14 LUFS.
4. `render.cjs WORK frames A B` in 250-frame chunks (FACT-KIB-008), then a two-pass ffmpeg encode at 4.6 Mb/s to stay under 20 MB.
