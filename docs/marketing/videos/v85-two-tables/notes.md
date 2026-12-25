# 218 The Real Doomsday (short, 13.2 s, 25 Dec 2026)

A remake of a TikTok format Harry sent: two league tables closing in on a United fan. For Facebook and YouTube.

| Part | Reference | Ours |
|---|---|---|
| Picture | Premier League table drops, Championship rises, 13 s, black background (SEEN) | The same moves; our own tables from the real standings of 25 Dec (ESPN), and they touch on the last frame |
| Person | The creator in a United shirt: stares, facepalm, looks up (SEEN) | Harry, made with Higgsfield from Harry's own facecam frames, at Harry's request |
| Words on screen | one line, all the way through | "The real Doomsday" |
| Song | a parody of the film trailer's ballad | our own song: own tune, own words, a generated singer (ElevenLabs Music) |

Song: "Relegation... now the sky's falling in on the top flight, and we can't buy a win any more."

Rebuild: `build.py tables`, `build.py key <clip>`, `build.py cut <song.wav> <out.mp4>`, `cover.py <still> <out.jpg>`, `song.py <take>`.
The tables go out of date with the next round (26 Dec): rerun `tables` with new standings before posting later.
Learned: a single long prompt drops the first word of a short song; a composition plan with 3 sections (first one at least 3 s) sings all of it.

## Captions
- Facebook: "United are bottom of the league at Christmas and the Championship is getting closer by the week. Be honest, do they stay up? #MUFC #PremierLeague #Championship"
- Instagram: "Went to see Doomsday. Came home and checked the table. Same film. #mufc #premierleague #avengersdoomsday"
- YouTube title: "The Real Doomsday: Man United Are 20th At Christmas #shorts"
- YouTube description: "11 points from 16 games. Manchester United are bottom of the Premier League and the Championship is coming up to meet them. Do they survive? #manutd #premierleague #avengersdoomsday"

## v2 (25 Dec): the singing
Harry on v1: "the song is too high quality, it needs to be more sounding like my voice, bad quality on person but in the exact melody of the song".
Now sung badly in Harry's AI voice, phone-mic sound, cheap piano behind it: `song_bad.py <1|2>` (guide song, stems, voice change), then `song_bad_mix.py`.
The melody is still our own, not the film song's. Picture unchanged (RUL-KIB-015).

## v3 (25 Dec): the collision
Harry: "let's add a bit where the tables collide". `crash.py <song.wav> <out.mp4>`: pull back at 11.9 s, slam at 12.55 s, words fly apart, the Man Utd row falls over the Championship. 14.0 s long.
The slam sound is made in the script (thud, cracking, bits falling). Sung by take 2 (`bad_2.wav`).
