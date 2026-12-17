# v70 · Man United: where are they now? (kit-swap rebuild of v67)

Asked: Harry, 17 Dec 2026, on v67: "ours isn't executed anywhere near as good as them, too many people half
cut off, also it showed them in their new clubs kits." And: "is 2017 even the best year for this, could just
do even 2021 with Ronaldo, varane, sancho, casemiro, greenwoood, martial, cavani etc".
Reference: Score 90's Monaco 2016/17 reel, `.recordings/monaco-ref/video2.mp4` (9.5 s, 1080x1920).

## What the reference does (watched frame by frame again, 17 Dec)
- One team photo, heads to boots fill the height, about 2.2 players across, straight left-to-right pan.
- Each player: one or two frames of a white silhouette, then he is back IN HIS CURRENT CLUB'S KIT (shirt, shorts,
  socks; an AI edit) with a big club badge on his chest. Everyone stays changed.
- Retired: light grey + a white shield with hung-up boots. Free agent: light grey + a white shield with a red no-entry sign.

## The photo: NOT the 2021 XI (needs Harry's call)
No clean photo of the 11 Sep 2021 XI (v Newcastle) or of any 2021/22 line-up was found in 9 Apify Google Images
searches (about 400 results looked at). Every 2021/22 line-up pose found was an Alamy/Getty watermarked preview
or a small Instagram/Facebook copy. A fan's Wikimedia Commons set of that match exists but has no United line-up
shot. Used instead: **Man United v Sheriff Tiraspol, Europa League, Old Trafford, 27 Oct 2022 (3-0)**,
strettynews.com, 1200x800, no watermark. This has Ronaldo and Casemiro, which were both on Harry's list, but not
Varane, Sancho, Greenwood, Martial or Cavani. Hook says "MAN UNITED 2022". To switch to a 2021 photo, change
`photo` in `video.json`, redo the face boxes, masks and `players.json`; the builder stays the same.
XI checked on ESPN's match record (event 652756): De Gea; Dalot, Lindelöf, Martínez, Malacia; Casemiro, Eriksen;
Antony, Bruno Fernandes, Garnacho; Ronaldo.

## Current clubs, checked 17 Dec 2026 on ESPN (athlete record + club squad list + news)
| Player | Shown as | Source |
|---|---|---|
| De Gea | Fiorentina | ESPN athlete 108482; on Fiorentina's squad; played 13 Dec v Parma |
| Lindelöf | Aston Villa | 204679; on Villa's squad; played 13 Dec v Coventry |
| Dalot | Man United | 238902; on United's squad; played 13 Dec v Crystal Palace |
| Casemiro | Inter Miami | 173666; on Inter Miami's squad; last game 28 Nov v Columbus |
| Ronaldo | Al Nassr | 22774; on Al Nassr's squad; played 16 Dec v Al Fayha |
| L. Martínez | Man United | 233937; on United's squad |
| Antony | Real Betis | 281558; on Betis' squad; scored v Sevilla 21 Nov |
| Malacia | FC Cincinnati | 259863; on Cincinnati's squad; played 6 Dec v Charlotte |
| Eriksen | RETIRED | ESPN news 9 Dec 2026 "Christian Eriksen retires at 34" (left Wolfsburg 23 Sep; Wolfsburg's ESPN list still carries him) |
| Garnacho | Aston Villa (on loan from Chelsea) | 325555; on Villa's squad; ESPN 23 Jul 2026 "joins Aston Villa on loan from Chelsea" |
| Bruno Fernandes | Man United | 124091; on United's squad |
Also checked for the 2021 XI (if Harry gets a 2021 photo): Varane RETIRED (ESPN 25 Sep 2024); Sancho FREE AGENT
(left United June 2026; ESPN 16 Oct 2026 "Getafe interest in free agent Jadon Sancho"); Pogba FREE (left Monaco,
ESPN 19 Aug 2026); Greenwood Fenerbahçe; Matić Sassuolo; Wan-Bissaka Aston Villa; Maguire, Shaw, Bruno United;
De Gea Fiorentina; Ronaldo Al Nassr.

## Kit photos (identity from each page title, never the face alone): `photo_sources.json`
UEFA.com 2026/27 squad cut-outs: Lindelöf, Dalot, Antony, Garnacho, Bruno. Rest cut out with rembg birefnet-general:
De Gea (violanation.com, Fiorentina keeper kit), Martínez (manutd.com profile), Ronaldo ("in Al Nassr's next season
2026-2027 jersey", Facebook post, Google thumbnail), Casemiro (Instagram post "The best start in the MLS ... InterMiami",
Google thumbnail), Malacia ("Get to know one of our newest additions" Instagram reel, Google thumbnail).
Rejected: Reuters Connect / NurPhoto / Alamy / Getty previews (watermarks); a "Malacia" club-page image that showed
José Martínez; a NamuWiki image (behind a Cloudflare check).

## Build
```
python3 docs/marketing/videos/v70-united-2021-where-now/kitswap.py docs/marketing/videos/v70-united-2021-where-now --check   # stills
python3 docs/marketing/videos/v70-united-2021-where-now/kitswap.py docs/marketing/videos/v70-united-2021-where-now           # video
python3 docs/marketing/videos/v67-united-where-now/cover.py --photo .recordings/v70-united-2021-where-now/src/sheriff2022.jpg \
  --out .recordings/v70-united-2021-where-now/cover.jpg --line1 "MAN UNITED 2022" --crop 545,150,1095,780
```
Then loudness: `ffmpeg -i v70....mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5 ...` (done; -14.4 LUFS).
- Front-row masks: rembg SAM with a box per player (`.recordings/v70-united-2021-where-now/masks/front_*.png`).
  Back-row swaps sit behind them. Point-only SAM bled red-on-red; boxes fixed it.
- Each cut-out is sized and placed by matching OpenCV face boxes (photo vs cut-out). Front-row shirts end just
  under the old waistband (fade on the white shorts). Short pictures continue their own shirt down to the old hem.
- 11.1 s, 30 fps; zoom 2.4 (photo height = 1920); swaps every 0.75 s from 0.675 s on the 160 BPM grid of the v45
  music (no other sound, RUL-KIB-010); question at 8.7 s; logo on the grass under the boots.

## Worse than the reference (honest)
- Wider: about 2.7 players across, not 2.2, so the hook has room above the heads without covering anyone.
- Upper body only: old United shorts and socks stay (reference repaints the whole kit with AI).
- The 2022 photo is 1200x800 upscaled 2.4x, so it is softer than the new cut-outs; Ronaldo, Casemiro and Malacia
  come from ~400 px thumbnails, so they are soft too.
- A sliver of De Gea's old blue keeper sleeve still shows at his right shoulder.
