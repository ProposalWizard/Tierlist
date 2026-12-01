# v17c · How has ONE player won more Ballon d'Ors than the best league in the world?

Final cut of the Messi v Premier League short, built from Harry's locked notes on v17b (1 Dec 2026).
1080×1920, 30 fps, 33.2 s, -14.9 LUFS, 18.8 MB. Captions: **CS-1** (docs/marketing/knowitball-editing-style.md, "Caption styles").
Voice: ElevenLabs v4 through Higgsfield, preset voice **Callum** (Harry has not picked yet; see "Voice" below).

## What changed from v17b (Harry's notes)
1. New hook: "How has ONE player won more Ballon d'Ors than the best league in the world?" ("at this stadium" dropped); ONE in big gold (CS-1 emphasis).
2. Messi starts as a blacked-out "?" silhouette and is revealed 6.4 s in, on "Lionel".
3. New La Liga beat: 16 trophies fill a grid, then the question, then a 2.2 s answer pause (was 0.6 s) with a draining clock, "HOW MANY?" and "COMMENT YOUR GUESS ↓".
4. The pinned "Name the Premier League's 3 winners" sticker is gone. Less on screen: no tracker boxes, one picture idea per beat.
5. Every gold ball that stood for a Ballon d'Or is now the REAL trophy (Commons photo, cut out, halftone, paper outline).
6. The "Barcelona 11" beat is dropped: it no longer fits the story. (Recounted with the club as the second-to-last field: Barcelona 11 is right on its own, 14 with the split years 1973, 1997, 2000.)
7. No dark red on red anywhere. Kane is now in a Bayern training jacket (Commons, Jan 2025 friendly at Salzburg).

## Script

| Time | Voice-over | On screen (CS-1 word captions at y 470 throughout) | Sound |
|---|---|---|---|
| 0.0–4.5 | How has ONE player won more Ballon d'Ors than the best league in the world? | Europe map; Messi as a black silhouette with a gold "?"; the real Ballon d'Or pops in on "Ballon", the Premier League badge on "best"; "one" huge gold | Hit on frame 1 and on ONE, pop on Ballon, whoosh, hit on world |
| 4.5–6.4 | And we all know who it is. | The silhouette alone, slow push in; trophy and badge fade out | Riser on "who" |
| 6.4–10.6 | Lionel Messi has eight Ballon d'Ors, all to himself. | White flash, silhouette fills into the Messi cut-out over Camp Nou, MESSI behind him; 8 real trophies stack down both sides: 2009, 2010, 2011, 2012, 2015, 2019 Barça · 2021 PSG · 2023 PSG/Miami; "8" huge gold | Hit on Lionel, crowd, hit on 8 |
| 10.6–14.1 | That's sixteen for La Liga since 1992. | 16 real trophies fill a 4×4 grid with a running count; La Liga badge, "LA LIGA · SINCE 1992"; "16" huge gold | Drumroll, goal net on 16 |
| 14.1–18.3 | So how many has the best league in the world, the Premier League, got? | Premier League badge over the UK map | Whoosh on Premier |
| 18.3–20.6 | (2.2 s pause to answer) | Gold clock ring drains round the badge; "HOW MANY?"; "COMMENT YOUR GUESS ↓" | Clock ticks, music drops |
| 20.6–22.0 | Three. | The lion badge huge; next to it three tiny trophies and a tiny "3", "that's it."; "three" huge gold | Hit |
| 22.0–25.6 | Michael Owen, Cristiano Ronaldo, and Rodri. | Each: stadium from above, name behind him, badge, real trophy with 2001 Liverpool / 2008 Man United / 2024 Man City; pill "♥ LIKE IF YOU GUESSED 3" | Flash + hit per man |
| 25.6–30.1 | And this year's winner, Harry Kane? He had to leave the Premier League to get it. | Allianz Arena, the trophy "2026"; flash to KANE behind the Kane cut-out (Bayern jacket), Bayern badge, trophy "2026 BAYERN"; on "Premier": "LEFT THE PL" with the PL badge crossed out | Riser, hit on Harry, crowd, hit on Premier |
| 30.1–33.2 | Follow for more. (RUL-KIB-005) | End card: logo, KNOWITBALL, JOIN THE DISCORD discord.gg/4kvXDZRBnh (biggest), knowitball.co.uk/beta, FOLLOW FOR MORE (RUL-KIB-009) | Full-time whistle, music swells |

Music bed: the game's own `public/star/music/09-last-attack.mp3`, ducked under the voice and dropped during the answer pause.

## Facts and sources (`data/ballondor/rankings.json`, ballondor.com; club = second-to-last field)
- Messi 8: 2009, 2010, 2011, 2012, 2015, 2019 FC Barcelona; 2021 Paris Saint-Germain; 2023 Paris Saint-Germain/Inter Miami.
- La Liga since 1992 (1992–2025): 16 = Stoichkov 1994, Rivaldo 1999, Figo 2000 (Barcelona/Real Madrid, both La Liga), Ronaldinho 2005, Messi ×6, Ronaldo ×4 (2013, 2014, 2016, 2017), Modrić 2018, Benzema 2022. 19 if the split years 1997, 2002, 2006 are counted.
- Premier League since 1992: 3 = Owen 2001 Liverpool, Ronaldo 2008 Manchester United, Rodri 2024 Manchester City.
- Kane won the 2026 Ballon d'Or at Bayern Munich: sources in `credits.md` (as cited in v17b).

## Voice (ElevenLabs v4 via Higgsfield)
- Settings: `voice.json` (model `elevenlabs_v4`, one preset `voice_id`). **Swapping the voice is one line:** change `voice_id`, run `python3 voice_requests.py`, send the printed requests to Higgsfield `generate_audio_batch` (6 at a time), save each result as `WORK/vo/takes/<id>.mp3`, then `build.py` + `render.cjs` + the encode below.
- Lines used (Callum): `vo/<id>.mp3`. Alternatives for comparison (first 10 s: hook + reveal + Messi line): `voice-alts/archie-hook.mp3`, `voice-alts/harrison-hook.mp3`.
- Checked with the screen-video tooling (`scripts/screen-video/breakdown.py --model medium.en`) on the final mp4: every line heard word for word as written ("Ballon d'Or's" is the transcriber's spelling). No line needed a re-take.

## For posting

**Caption:**
One player has more Ballon d'Ors than the whole Premier League 🤯 How many did you guess? 👇
Join the Knowitball Discord: discord.gg/4kvXDZRBnh
#football #premierleague #ballondor #messi #laliga #harrykane #shorts

**Pinned comment:**
Owen 2001, Ronaldo 2008, Rodri 2024, and that's it. Which one deserved it most? 👇
Argue it out with us in the Knowitball Discord: discord.gg/4kvXDZRBnh

## How it was made (all in this folder; working files in git-ignored `.recordings/v17c-work/`)
1. Assets from v17b (`fetch_maps.py`, `stylise.py`), plus `python3 stylise.py ASSETS ASSETS/styled trophy kanebayern badges` for the trophy, Kane at Bayern and the La Liga badge.
2. Voice per line (above) → `vo/takes/<id>-0.wav`, then `python3 build.py WORK` (pace, word times with faster-whisper, hits, sound mix at -14 LUFS).
3. `node render.cjs WORK frames A B` in 250-frame chunks (FACT-KIB-008), then a two-pass ffmpeg encode at 4.3 Mb/s to stay under 20 MB.
