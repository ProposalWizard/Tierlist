# v17b credits: where every real image came from

Where each image came from (not its licence). Raw downloads and the styled copies stay in the
git-ignored `.recordings/v17b-assets/`; only the finished video is in the repo. Every image was
restyled into the house look by `stylise.py` (cut-out, halftone, paper outline).

## Player photos (Wikimedia Commons)
- Lionel Messi at Camp Nou (Barça away kit): https://commons.wikimedia.org/wiki/File:Lionel_Messi_in_a_La_Liga_match_at_Camp_Nou,_Barcelona_(_Ank_Kumar,_Infosys_Limited)_01.jpg
- Michael Owen: https://commons.wikimedia.org/wiki/File:Michael_Owen.jpg
- Cristiano Ronaldo (Manchester United, 5 Nov 2008): https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_of_Manchester_United,_November_5,_2008.jpg
- Rodri (Manchester City): https://commons.wikimedia.org/wiki/File:Yokohama_F._Marinos_-_Manchester_City_(3-5)_-_53075487835_(Rodri)_(cropped).jpg
- Harry Kane (England, 23 June 2026): https://commons.wikimedia.org/wiki/File:Harry_Kane_England_v_Ghana_23_June_2026-024_(cropped).jpg

## Club and league badges (FotMob image server)
- Barcelona https://images.fotmob.com/image_resources/logo/teamlogo/8634.png
- Liverpool .../teamlogo/8650.png · Manchester United .../teamlogo/10260.png · Manchester City .../teamlogo/8456.png
- Bayern Munich .../teamlogo/9823.png · Real Madrid .../teamlogo/8633.png · Juventus .../teamlogo/9885.png
- Premier League https://images.fotmob.com/image_resources/logo/leaguelogo/47.png

## Satellite imagery (Esri World Imagery tiles)
- https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (fetched by `fetch_maps.py`)
- Places: Camp Nou (zoom 5 to 17), Anfield, Old Trafford, Etihad (zoom 16), Allianz Arena (zoom 9 to 17), Europe around Wembley (zoom 5, 6)
- On screen: "Imagery ©Esri, Maxar, Earthstar Geographics" on every map shot.

## Sound
- Voice: voice E (Chatterbox built-in voice + `scripts/marketing/voice/humanise.sh`, FACT-KIB-010).
- Music bed: `public/star/music/09-last-attack.mp3` (Knowitball's own track, VSCO 2 CE samples, CC0).
- Game sfx: `public/sfx/` camera shutters, crowd cheer, goal net, full-time whistle, achievement pop.
- Whooshes, hits, pops, riser, drumroll: synthesised in `build.py` (numpy).

## Facts
- `data/ballondor/rankings.json` (ballondor.com, every winner 1956 to 2025).
- Kane, 2026 Ballon d'Or at Bayern: https://www.soccernews.com/kane-scoops-first-ballon-dor-after-pipping-yamal-mbappe/407033/ and https://yen.com.gh/sports/football/314521-ballon-d-2026-official-top-10-rankings-harry-kane-beats-mbappe-yamal/ (as cited in `tools/video-factory/stories/re-ballondor-2027.json`).

## Fonts
- Anton and Montserrat 900/800 (`tools/video-factory/assets/`, OFL), Liberation Serif Bold Italic (system font, OFL).

## Higgsfield
- No Higgsfield credits used: every image was restyled in code.
