# v62 · Konsa is still sliding (troll Short, 9:16, 33.4 s, silent)

Brief (Harry, 14 Dec 2026): "let's make the konsa one more troll like and have it be that konsa slides out of the stadium, goes shopping, goes home and plays gta 6 while sliding, slides onto a spaceship, slides on the moon and plants an arsenal flag, slides across space back to earth and then lands and mbappe scores".
Skill: `viral-ai-short`, kind A (low-poly 3D troll). Reference watched with `screen-video` (`.recordings/troll-ref/`, "Man United vs NOBODY", 67.5 s, ad mode, 87 frames + transcript). Kept from it: the score bug top left, small yellow 2-3 word captions low in the middle, a cut every 1.5-3 s, a deadpan tone, a hook question in line 1. Not kept: the narrator. The brief and RUL-KIB-014 want captions only.
Build: `build.py` (read its header). It imports v58's chop, men, keeper, finish and stadium (`v58-mbappe-chop-3d/build.py`, which uses v56 `chop3d.py` on the v32 men3d rig). The new sets are our own flat-shaded polygons: street, shop, living room, launch pad, moon and space. Media go to `.recordings/v62-konsa-troll/` and are never committed.

Facts: Arsenal 2-4 Real Madrid, UCL, 9 Dec 2026, 19'. Mbappé chopped Konsa and scored low past Raya for 3-1. Konsa was subbed off at half-time (v56/v58 sources). "1.5 seconds" is our sim's time from the touch to the net (chop3d: shot at 0.95 s + 0.42 s flight + 0.16 s into the net). That is REASONED from our illustration, not measured off the broadcast. The match clock 18:53 → 18:54 is a joke, not the real clock. Every 3D frame says ILLUSTRATION.

Hook: "HOW FAR DID KONSA SLIDE?" over the sprint from frame 0. Running gags: the score bug clock stays on 18:53 for the whole trip, and a yellow "STILL SLIDING · 3 m → 3 km → 384,400 km → 768,800 km" counter keeps going.

| Time | Shot | Captions |
|---|---|---|
| 0.0-2.5 | The chop (v58 sim), tracking from the TV side, short slow-mo on the touch | HOW FAR DID / KONSA SLIDE? · MBAPPÉ · CHOPS KONSA |
| 2.5-4.9 | He lands (flash and shake), sits up and keeps sliding; the match slows to 0.03x | KONSA GOES DOWN · AND DOESN'T STOP |
| 4.9-6.1 | Past the frozen players, over the byline, through a gap in the boards into a tunnel | OUT OF THE · STADIUM |
| 6.1-7.7 | Street: out of a gate in the red stadium wall, across the road, parked cars | STILL SLIDING |
| 7.7-10.3 | Shop: down the aisle towards us, grabs a paper bag at the end | DOES THE · WEEKLY SHOP · GRABS A BAG |
| 10.3-13.6 | Home: slides across the rug with a controller; the TV shows our own drawn city/car game. Comment bait: an empty "UCL TROPHIES" cabinet on the back wall | GOES HOME · SLIDING... · AND PLAYING GTA 6 |
| 13.6-15.5 | Launch pad at dusk: up the ramp, in through the rocket's door | ONTO A · SPACESHIP |
| 15.5-17.2 | Lift-off: flame and smoke | SPACESHIP · STILL SLIDING |
| 17.2-19.6 | Moon: he slides through the dust and plants an Arsenal flag (red/white, ESPN badge) as he passes | SLIDES ON · THE MOON · PLANTS THE FLAG |
| 19.6-21.3 | The flag in front, Earth in the sky, he slides off towards the horizon | FOR ARSENAL |
| 21.3-23.7 | Space: stars stream past, Earth grows until it fills the frame | BACK ACROSS · SPACE · TO EARTH |
| 23.7-25.6 | From behind Mbappé: Konsa drops out of the sky, lands goalside and slides to his spot as Mbappé shoots | LANDS BACK · JUST IN TIME · FOR THIS |
| 25.6-28.2 | v58 finish from behind the net: near post past Raya. Bug turns ARS 1-3 RMA, 18:54 | MBAPPÉ · stamp 3-1 |
| 28.2-31.2 | Konsa sat on the grass, paper bag and controller beside him | TIME IT TOOK: · 1.5 SECONDS · SUBBED OFF · AT HALF-TIME |
| 31.2-33.4 | End card over the blurred last shot (v22 Discord pop-up), logo by `brand_big` | STILL SLIDING · DISCUSS IT WITH US · + JOIN THE CLOSED BETA · LINK IN BIO |

(The times above come from the edit after the shop and home were trimmed. `python3 build.py --list` prints the exact ones.)

Sound (RUL-KIB-010): only things on screen. The scrape under him is made in `build.py` from noise and follows him from floor to floor: grass swish, road grit, squeaky shop tiles, wood, a metal ramp rattle, sand, muffled moon dust. Space fades to quiet. Also: our own match-crowd bed under the pitch shots only (slowed with the picture), Mbappé's strides, the touch, the skid, two landing thuds, the paper bag, a small engine buzz from the TV game, the rocket roar, the flag thud, the strike, the net and the cheer. All are cued from the picture code. No music, no whooshes, no risers. -15 LUFS, peak -3.7 dBFS.

GTA 6 is named in words only. The TV game is our own drawing (night city, a red car, a mini-map), with no logo, art or UI from the real game.

## Upload copy
- **Title (YouTube Shorts / TikTok):** Konsa is STILL sliding after the Mbappé chop 😭 #Shorts
- **Caption:** Mbappé chopped Konsa so hard he went shopping, played GTA 6, went to the moon and still got back for the goal. Total time: 1.5 seconds. Discuss it in our Discord and join the closed beta: link in bio. 3D scenes are an illustration. #mbappe #arsenal #realmadrid #championsleague #football
- **Pinned comment:** Did anyone else spot what's in Konsa's trophy cabinet? 👀
