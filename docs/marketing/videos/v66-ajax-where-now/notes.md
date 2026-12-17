# v66 · Ajax 2019: where are they now? (short code 070)

Asked: Harry, 17 Dec 2026: "also do Ajax first now", then "Yes use Higgsfield" (kit swaps by AI, about 1.5 credits each).
Reference: Score 90's Monaco 2016/17 reel (each player shown in his CURRENT club's kit, on his own body).

## Photo and who is who
- Ajax at Juventus, Champions League quarter-final, 16 Apr 2019 (the pennant says so), gameofthepeople.com, 3543x2362, no watermark.
- XI from ESPN event 538690. Front row by the numbers on their shorts: Mazraoui 12, Ziyech 22, Neres 7, De Jong 21, Schöne 20; keeper Onana 24.
- Back row (De Ligt, Blind, Van de Beek, Tadić, Veltman): left-to-right order NOT confirmed by numbers. Harry to check.

## Kit swaps (Higgsfield, Seedream 5.5 via model auto; De Ligt on GPT Image 2 after 3 Seedream failures)
- One 9:16 crop per player (`.recordings/v66-ajax-where-now/crops/`), prompt: change ONLY his kit, plain colours,
  no sponsor/badge/text; keep face, skin, pose, everyone else. Results in `hf/`.
- Seedream edits come back pixel-aligned (measured: 1-2 grey levels off at the crop edges), so the builder keeps
  ONLY the pixels that changed, inside the player's own SAM outline (front) or a torso box (back, then hidden behind
  the front row). Faces stay the real photo. GPT Image redraws the whole crop, so De Ligt's shirt is taken by colour
  (`pick_rgb`). The real club badge is popped on top by the builder.
- Schöne: retired, grey + boots shield, no AI.
- Credits: 11 edits submitted (8 + 1 test on Seedream ok, 3 Seedream failures, 1 GPT Image 2).

## Build
`python3 docs/marketing/videos/v70-united-2021-where-now/kitswap.py docs/marketing/videos/v66-ajax-where-now [--check]`
(the v70 builder, now with `edit`, `crop_y`, `hook_until`, `pan_start`, auto-placed back-row badges, whole-outline flash).
Loudness: `ffmpeg -i v66....mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5`. Cover: v67 `cover.py` on `check_final.jpg`.
11.9 s, 30 fps. Hook for 1.25 s, then it fades so it never sits on the back row's heads; logo stays.

## Known flaws
- Back-row order unconfirmed (see above).
- De Jong's flash covers the pennant for 2 frames.

## Sound v2 (Harry, 17 Dec: "compare audio to the original" -> "Remake the sound")
Measured the reference (.recordings/monaco-ref/video2.mp4): one bright bell-like hit per swap, a soft held chord
stepping every ~2.6 s, light bass, -14 LUFS. v1 (v45 music) was the same loudness but muddy: 4.4 sounds a second,
brightness 676 Hz, heavy rumble under 200 Hz. v2 = `docs/marketing/videos/_shared/wn_music.py`: a bell on each swap
(chord tones climbing, panning with the camera), a darker lower bell for the retired player, a chord step every 4
players (Am F C G), a last ring when the question lands, high-pass 160 Hz. Measured: 1.1 sounds a second, all on the
swaps; brightness 1,340 Hz (reference 1,285); -13.9 LUFS.
```
python3 docs/marketing/videos/_shared/wn_music.py --swaps 1.425,2.175,...,8.925 --dur 11.88 --grey 10 --question 9.38 --out music_v2.wav
ffmpeg -i v66-ajax-where-now.mp4 -i music_v2.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 192k -shortest out.mp4
```
