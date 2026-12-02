# Trend 3: "In this town" / HUSS dance — Poch dances, Dalot cuddles a football (Newcastle v Man United, 2 Dec 2026)

Same style, street, caption bar, sound and drop as trend2. Post the cut for the full-time result.

| Result | Post this | Check-only copy (faint click on the drop and beats) | Caption on screen |
|---|---|---|---|
| Loss | `loss/knowitball-trend3-poch-dalot-loss.mp4` | `loss/knowitball-trend3-poch-dalot-loss-CLICK-CHECK.mp4` | poch and dalot 10 minutes after losing at newcastle: |
| Win | `win/knowitball-trend3-poch-dalot-win.mp4` | `win/knowitball-trend3-poch-dalot-win-CLICK-CHECK.mp4` | poch and dalot after finally winning a game: |
| Draw | `draw/knowitball-trend3-poch-dalot-draw.mp4` | `draw/knowitball-trend3-poch-dalot-draw-CLICK-CHECK.mp4` | poch and dalot celebrating a point at newcastle: |

1080×1920, 30 fps, 10.0 s, silent track. Never post the CLICK-CHECK copy. No AI tag on screen.

**When posting, turn on the app's own AI-generated label.**

## What happens

- Poch (left, dark navy suit, grey-flecked hair) does the trend dance: ref 2's right-hand dancer, move for move.
- Dalot (right, plain red kit, No. 2) does not dance. He stands there the whole video cradling a football like a baby and gazing at it lovingly, swaying a little. He is driven by one frozen frame of ref 2's left dancer (hands in front of her tummy), swayed a few pixels.
- Why this gag: it is one still pose, so it generates cleanly (keepie-uppies or a ball to the face would need fast ball physics, which motion transfer cannot drive), and it reads at phone size: suit man going wild, footballer in a trance with the ball.

## The sound (add it in the TikTok app)

- "original sound" by **HUSS HERO** (@synelite1), the "In this town" / HUSS sound (see `../trend2/script.md` for the decode).
- Start the sound at 0:00. **Drop at 3.64 s**; beat every 0.43 s (140 BPM) after it. Measured on ref 2's audio.

## Post caption

- **Loss:** `poch dancing, dalot in love with a football. tactics 🕺⚽ who's to blame tonight? 👇 join the discord: discord.gg/4kvXDZRBnh`
- **Win:** `poch and dalot when the full-time whistle went 🕺⚽ what was the score? 👇 join the discord: discord.gg/4kvXDZRBnh`
- **Draw:** `a point at newcastle and poch is out partying 🕺⚽ good result or bad result? 👇 join the discord: discord.gg/4kvXDZRBnh`

Hashtags (5): `#manutd #newcastle #inthistown #footballtiktok #knowitball`

**Pinned comment:** `AI parody, not the real poch or dalot 🎮 who should dance next? 👇 discord.gg/4kvXDZRBnh`

## Credits

- **Motion source:** ref 2 (https://vm.tiktok.com/ZN89wMnbW/, @picklebaddie67): the dance and the frozen pose.
- **Reference photos (Wikimedia Commons):**
  - Mauricio Pochettino: "Mauricio Pochettino USMNT v Belgium Mar 28 2026-3 (cropped).jpg" — https://commons.wikimedia.org/wiki/File:Mauricio_Pochettino_USMNT_v_Belgium_Mar_28_2026-3_(cropped).jpg — **Bryan Berlin**, **CC BY-SA 4.0**.
  - Diogo Dalot: "Diogo Dalot 2022 (cropped).jpg" — https://commons.wikimedia.org/wiki/File:Diogo_Dalot_2022_(cropped).jpg — **Ardfern**, **CC BY-SA 4.0**.
  - Changes: turned into one new 3D-cartoon caricature image by Nano Banana Pro (Higgsfield), with trend2's still as the style and street reference. No photo pixels appear in the video.
  - Credit line if wanted: *Refs: Bryan Berlin, Ardfern (CC BY-SA 4.0), Wikimedia Commons.*
- **Made with:** Higgsfield Nano Banana Pro (still, job e555ff6a) and Genjutsu motion control `hf_mult_motion_control` 480p (job cdb6c3a7). 720p was quoted at 70 credits, over the 45 budget.

## How it was made

1. Driving video (10 s, 576×1024): left strip = ref 2's right dancer (x 288–576), first 10 s; right strip = ref 2's left dancer frozen at 1.2 s, swayed ±6 px (ffmpeg crop with a sine offset).
2. Still: Nano Banana Pro, 9:16, refs = trend2 still + the two Commons photos.
3. Motion: `hf_mult_motion_control`, still + driving video, 480p.
4. Cut: `python3 build/compose.py <dance.mp4>` (captions in `build/captions.json`).

## Rough edges (checked by eye, every 0.25 s)

- **Centre seam:** the model drew the join of the two-strip driving video as a thin black line down the middle (x 236–242 of 480). I painted it out in post with the background on each side (`.recordings/trend2-work/dance-poch-dalot-fixed.mp4`). A very faint line is left in the sky if you zoom in.
- **Poch is boxed into the left half:** at about 4.5–5.5 s, when he steps right, his shoulder is cut off by that invisible middle line for about 1 s.
- About 0.5 s of a stray hand at the far left edge around 5 s (from the driving strip).
- Faces, the suit, the No. 2 kit and the ball hold in every frame. The ball never leaves Dalot's hands.
- 480p scaled up 2.25×, so it is soft (720p was 70 credits).
- Higgsfield credits used: 36.0 (Nano Banana Pro still 3.5 + Genjutsu 480p 10 s 32.5), within the 45 cap. Running total today: 75.4.
