# 073 · Most Scottish club trophies (tally video)

Harry, 18 Dec 2026: "Can we make a video similar to the best performing trophy vids recently, if you analyse the knowitball facebook".

## Facebook analysis (Apify facebook-reels-scraper on profile 61596153824058, 42 reels, 27 Nov to 17 Dec 2026)
Trophy / all-time count videos (same tally format, purple, badges stacking up):
- Most Premier League club trophies: 368K (4 Dec) · Most Serie A club trophies: 144K (7 Dec)
- Top 6 English cup trophies: 63K (16 Dec) · Most LaLiga club trophies: 7.4K (5 Dec) · Most trophies, 5 legends: 7.7K
Related tallies also did well: Most points in England 365K, Most PL goals 171K, Most PL points 58K.
Read: British and Italian clubs carry it; Spanish clubs did not (LaLiga 7.4K the day after the PL one did 368K).
Chosen: Scotland, because Celtic v Rangers is the biggest trophy argument in British football (comments).

## Counts (Wikipedia club pages via the REST page service, read 18 Dec 2026; major honours only)
| | League | Scottish Cup | League Cup | Europe | Total |
|---|---|---|---|---|---|
| Celtic | 56 | 43 | 22 | European Cup 1 | 122 |
| Rangers | 55 | 34 | 29 (incl. 2026-27) | Cup Winners' Cup 1 | 119 |
| Aberdeen | 4 | 8 | 6 | CWC 1 + Super Cup 1 | 20 |
| Hearts | 4 | 8 | 4 | - | 16 |
| Hibernian | 4 | 3 | 3 | - | 10 |
Not counted: Rangers' lower-tier titles and Challenge Cup, minor/regional cups.

## Build
Tally tool from the other branch (commit e3f35f0b0, tools/video-render/tally, needs tools/video-factory/assets fonts):
`node render.mjs data_sco.json out.mp4 music.mp4` (music = c08 English trophies music, commit 82ba15f4a). Then loudnorm -14.
Trophy pictures: Premiership (scottishfootball via substack), Scottish Cup (Forres Gazette), League Cup (thesportsdb), cut out with
rembg birefnet; European ones reused from c08. Badges: ESPN. Cover: cover.html (screenshot 1080x1920).
