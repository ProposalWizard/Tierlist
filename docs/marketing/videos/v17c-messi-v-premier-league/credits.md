# v17c credits: where every real image and sound came from

Raw downloads and styled copies stay in the git-ignored `.recordings/v17b-assets/` (shared with v17b). Every image was
restyled into the house look by `stylise.py` (cut-out, halftone, paper outline).

## The Ballon d'Or trophy (new in v17c, replaces every drawn gold ball)
- File: "2016 Ballon dOr CR7Museum.jpg" — https://commons.wikimedia.org/wiki/File:2016_Ballon_dOr_CR7Museum.jpg
- Author: Tkotw12 (own work). Licence: **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/). Changes: cut out, recoloured, halftoned, outlined.

## Player photos (Wikimedia Commons)
- Harry Kane at Bayern (new): "FC Red Bull Salzburg gegen Bayern München (2025-01-06 Testspiel) 16 (cropped).jpg" — https://commons.wikimedia.org/wiki/File:FC_Red_Bull_Salzburg_gegen_Bayern_M%C3%BCnchen_(2025-01-06_Testspiel)_16_(cropped).jpg — author Werner100359, **CC BY-SA 4.0**. Bayern training jacket with the club crest.
- Lionel Messi at Camp Nou: https://commons.wikimedia.org/wiki/File:Lionel_Messi_in_a_La_Liga_match_at_Camp_Nou,_Barcelona_(_Ank_Kumar,_Infosys_Limited)_01.jpg
- Michael Owen: https://commons.wikimedia.org/wiki/File:Michael_Owen.jpg
- Cristiano Ronaldo (Manchester United, 5 Nov 2008): https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_of_Manchester_United,_November_5,_2008.jpg
- Rodri (Manchester City): https://commons.wikimedia.org/wiki/File:Yokohama_F._Marinos_-_Manchester_City_(3-5)_-_53075487835_(Rodri)_(cropped).jpg

## Club and league badges (FotMob image server)
- Barcelona .../teamlogo/8634.png · Liverpool 8650 · Manchester United 10260 · Manchester City 8456 · Bayern Munich 9823
- Premier League https://images.fotmob.com/image_resources/logo/leaguelogo/47.png · La Liga (new) .../leaguelogo/87.png

## Satellite imagery (Esri World Imagery tiles, via `fetch_maps.py`)
- Camp Nou, Anfield, Old Trafford, Etihad, Allianz Arena, Europe around Wembley. On screen: "Imagery ©Esri, Maxar, Earthstar Geographics" on every map shot of a stadium.

## Sound
- Voice: ElevenLabs v4 (`elevenlabs_v4`) through Higgsfield, preset voice Callum (858499d9-fef5-40e1-bc29-b4dc661dc283). 13 requests (9 lines + 2 retries of rate-limited lines + 2 alternative reads), 7.1 Higgsfield credits.
- Music bed: `public/star/music/09-last-attack.mp3` (Knowitball's own track, VSCO 2 CE samples, CC0).
- Game sfx: `public/sfx/` crowd cheer, goal net, full-time whistle, achievement pop. Whooshes, hits, riser, drumroll, clock ticks: synthesised in `build.py`.

## Facts
- `data/ballondor/rankings.json` (ballondor.com, every winner 1956 to 2025).
- Kane, 2026 Ballon d'Or at Bayern: https://www.soccernews.com/kane-scoops-first-ballon-dor-after-pipping-yamal-mbappe/407033/ and https://yen.com.gh/sports/football/314521-ballon-d-2026-official-top-10-rankings-harry-kane-beats-mbappe-yamal/

## Fonts
- Schibsted Grotesk 700 (CS-1 captions, OFL, via @fontsource), Anton, Montserrat 900/800 (OFL), Liberation Serif Bold Italic (OFL).
