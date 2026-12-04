# Knowitball football-video style guide

How a Knowitball football-story short looks, sounds and moves. Built on 1 Dec 2026 from Harry's
five style references (below) for v17b, the remake of v17. Brain rules it rests on: RUL-KIB-005
(VO ends "Follow for more."), RUL-KIB-006 (real images allowed in football stories), RUL-KIB-009
(comment bait, like nudge, Discord), FACT-KIB-003/004 (format, safe area), FACT-KIB-008 (render in
250-frame chunks), FACT-KIB-010 (voice E). Game ads still follow RUL-KIB-002/003.

## The five references (what each one teaches)

| # | Link | What it is | What we take |
|---|---|---|---|
| S1 | https://vm.tiktok.com/ZN89Hmu4n/ | 12 s cinematic fan edit, no voice, -9.6 LUFS, about 1 cut a second | Silhouette fill transitions (the figure flashes white, then fills with colour), pixel-smear glitch between shots, flash to black, radial zoom blur on the opener |
| S2 | https://vm.tiktok.com/ZN89H4Mcp/ | 10 s luxury hype montage, no voice, about 3 cuts a second | White flash frames between shots, whip blur, thin tracking boxes with tiny numbers, a small two-tone serif line ("Like a / SPARTAN"), sepia paper grade |
| S3 | https://vm.tiktok.com/ZN89Hu9xx/ | 11 s moody cinematic, about 2 cuts a second, -7.4 LUFS | HUD annotation lines (dotted curves, micro labels) that track the subject, sparks and dust, one-frame black flickers, ends by dissolving into particles |
| S4 | https://vm.tiktok.com/ZN89HVDSu/ | 12 s editor talking head, before/after split | Captions: small, centre-frame, word-by-word, white with ONE yellow emphasis word, never a full sentence on screen |
| S5 | https://vm.tiktok.com/ZN89HmnfQ/ | 30 s "triangle of editing" explainer, about 1.4 cuts a second | Kinetic type: one huge condensed word fills the screen on red ("FIRST", "CLEAN."), text BEHIND the subject, words orbiting a circle, mixed weights, red/white/black only |

None of the five has a football subject. They set the craft; the football comes from us.

## 1. Hook (first 2 seconds)
- Open mid-motion on a real place or face, never on a title card. Best opener we have: a stylised
  satellite zoom from Europe into one stadium (S1's radial zoom, done on a map).
- The VO's first line is a specific, checkable fact that sounds wrong ("One player at this stadium
  won more Ballon d'Ors than the entire Premier League"). The gap comes from the fact, not from a
  label like "you won't believe".
- Picture, words and sound all land in the first 0.3 s: a hit on frame 1, the first caption word
  on screen by 0.2 s.
- One on-screen headline of 2 to 4 words sits over the hook ("THIS STADIUM > THE PREMIER LEAGUE").
- No AI tells (from the de-ai craft rules): no "here's the thing", no "not X, it's Y" pairs, no
  closing button that repeats the line before it. Facts in the order they happened.

## 2. Captions
- Font: Montserrat 900 (tools/video-factory/assets), all caps, 74 to 92 px, white, 10 px black
  stroke plus a soft shadow.
- Word by word, 1 to 3 words on screen at a time, popping in from 85% scale over 0.12 s (S4).
- One emphasis word per group: the number or the name, in the scene's accent (gold #f6c445 for
  Ballon d'Ors, red #e0262b for the Premier League's side, club colour for a club).
- Position: centre-low, y about 1240 to 1400, inside the safe area x 64 to 950, y 150 to 1536.
- Key numbers get a full-screen slam instead of a caption (S5): one condensed word (Anton),
  600+ px, red or paper background, 0.4 to 0.7 s, with a hit.
- Text behind the subject (S5): the big word is drawn first, the cut-out on top.

## 3. Image treatment: "newsprint halftone cut-out" (one look for every real image)
- People: cut out (rembg isnet), lifted local contrast, round halftone dots in ink #0e0e12 over
  paper #f1eadb, kit colours kept as flat spot colours under the dots, a thick paper outline and
  an ink drop line offset down-right. Script: `docs/marketing/videos/v17b-messi-v-premier-league/stylise.py`.
- Maps and stadiums: satellite crops (Esri World Imagery; Google is also fine for football
  stories) toned ink / deep red / paper with a fine dot screen. Credit on screen, small:
  "Imagery ©Esri" (or "Imagery ©Google").
- Club badges: kept in their real colours (they must be recognised), as paper stickers with the
  same outline and drop line; they pop in with a small 3D tilt.
- Paper grain over everything at 6 to 8%, plus a slow vignette. Never raw stock photos.
- Source of every image goes in the video folder's credits.md.

## 4. Edit tricks (use 3 to 5 per video, never all at once)
- Zoom punch: scale 1.0 to 1.08 in 3 frames on a hit word, ease back over 10 frames.
- Map zoom: crossfade between zoom levels (x4 per level) while scaling, so it feels continuous.
- White flash (S2): 2 frames of paper white on a cut.
- Shake on the reveal: 6 to 10 px, decaying over 0.3 s.
- Silhouette fill (S1): a cut-out arrives as a flat white silhouette, fills to the halftone in 4 frames.
- HUD tracker (S2, S3): a thin box and a tiny label ("2009", "LIVERPOOL") locked to a subject.
- Speed change: a slow push for 1 s before a reveal, then the snap.
- Text orbit (S5): a word repeated around a circle for one beat at most.
- Cut length: 0.6 to 1.5 s a shot. Aim for 1 to 2 visual changes a second.

## 5. Sound kit (no licensed music)
- Whoosh on every scene change (filtered noise), hit on numbers and names (sine drop + click),
  pop on stickers and badges, riser into a reveal, a drumroll for counts.
- Game sfx from `public/sfx/` where they fit: crowd swells, the whistle, a goal net.
- Bed: a quiet synthesised pulse (about 120 bpm) under the VO, ducked 6 dB while the voice talks.
- Mix: VO on top, sfx 6 to 10 dB under it, whole mix about -14 LUFS, true peak under -1 dB.
- Voice: voice E (Chatterbox + humanise.sh, FACT-KIB-010), or Hugo on ElevenLabs when the key
  works (FACT-KIB-012). Pauses trimmed so it never drags.

## 6. Pacing and length
- 25 to 35 s. One idea, three to five beats, one twist near the end.
- A new picture at least every 1.5 s; a beat never holds longer than its line plus 0.5 s.
- Leave a 0.4 s pause after the comment-bait question so it lands.

## 7. Ending and engagement (RUL-KIB-009, RUL-KIB-005)
- Comment bait in the first 3 s, on screen and ideally in the VO: a real question with a short
  answer ("Can you name all three?", "Who was the best?").
- Like nudge late in the video ("Like this if you named all three").
- End card: logo (public/brand/knowitball-icon.png), JOIN THE DISCORD + discord.gg/4kvXDZRBnh as
  the biggest line after the logo, the knowitball.co.uk/beta pill, FOLLOW FOR MORE.
- The VO ends with "Follow for more." and nothing after it.
- script.md ships with the post caption and pinned comment, both ending with the Discord link.
  No fake comments or accounts.

## 8. Checks before it goes on the board
- Every fact has a source in script.md (data/ballondor/rankings.json or a named link).
- Contact sheet made and looked at: captions legible, nothing outside the safe area, no ugly
  cut-out edges, no wrong names under faces.
- mp4 under 20 MB, 1080x1920, 30 fps.
