# v54 Every Man City v Chelsea PL game: the Piano Tiles version (v2 of v53)

Harry, 12 Dec 2026: "stick to the idea of the results going up or to the side and going through the win-loss-draw.
But just match that to the music, like a piano tiles type of vibe ... maybe a more dynamic background with badges or
players, something a little bit different about it."

## Make it
1. Piano (CC0, VSCO 2 CE), once per container:
   `git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/VSCO-2-CE .recordings/vsco/vsco`
   then in that folder `git checkout HEAD -- "Keys/Upright Piano"`. Needs `pip install soundfile librosa`.
2. `VSCO_DIR=.recordings/vsco/vsco python3 docs/marketing/videos/v54-city-chelsea-tiles/build.py` (about 3 min on 3 CPUs)
   - `--still 6 14 27` for stills; `--audio-only` re-mixes the sound onto the finished picture.
3. Output: `.recordings/v54-city-chelsea-tiles/knowitball-v54-city-chelsea-tiles.mp4` (not in git). 33.3 s, 1080x1920, 60 fps.

## v2 edits (Harry, 12 Dec 2026)
"make sure it's centred and cut the last few seconds with the results reveal and discord, just have follow for more in there sometimes in the tiles".
- Lanes centred on the frame (x 120 to 960).
- Three magenta "+ FOLLOW FOR MORE" tiles ride in the stream after games 14, 32 and 48 (own beat, a soft high note, never counted).
- Ends on the three gold "?" tiles (game 59): no banner, no Discord card. 30.3 s. 61 notes, sync median 5 ms, worst 25 ms.

## What it is (v1 of this build; the banner and Discord card below are now cut)
- Three lanes: CITY WINS, DRAWS, CHELSEA WINS. Each of the 58 results is a tile that rises from the bottom into its
  lane's header. On the hit the header flashes and its count goes up. Tiles speed up: 0.50 s apart at the start,
  0.35 s at the end. Gold tiles for the two 6-0s. Then three gold "?" tiles (game 59) hit together, the banner
  ("Chelsea lead 27 wins to 21, but no Chelsea win in the last 10, GAME 59: TODAY 5:30PM"), then the Discord card.
- Background: our Premier-League-feel purple, a slowly drifting wall of both badges, Haaland and Palmer faded in.
  Cut-outs from YouTube thumbnails (rembg birefnet-general), kept in `.recordings/pl-images/cut/`.
- Sound: the tiles are the music. One piano note per hit: City win high, draw middle, Chelsea win low, chosen from
  Am-F-C-G (one chord per 4 tiles), left-hand bass, a full chord on the 6-0s, an open "question" chord on game 59.

## Checked (measured on the finished mp4)
- Sync: piano note onsets vs tile hits, median 4 ms, worst 23 ms (under 1.5 frames).
- Loudness rise at each hit: median +8.5 dB. Three City notes rise under 2 dB (a high note under the ringing chord).
- Data: same 58 checked games as v53 (`../v53-every-city-chelsea/data/verify.csv`). Last Chelsea PL win over City:
  1-2 on 8 May 2021 (three sources agree); since then City 7 wins, 3 draws.

## If posted after kick-off
Change `KICKOFF` / the banner line in `build.py` to the real result (check two sources), re-render.
