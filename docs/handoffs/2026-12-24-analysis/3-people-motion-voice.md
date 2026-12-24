# Brief 3: people, movement, faces, voices (24 Dec 2026)

**For:** a fresh chat on branch `Harry`. Load the skill `3d-building` first. Harry is not a coder: plain English and real pictures.
**Labels:** V = checked at the maker's own page. R = reported elsewhere. E = estimate.

## Rules that do not move
- People's sizes never change (RUL-3D-006). No body part through another (RUL-3D-005). Every model loader calls `withMeshopt` (RUL-3D-007).
- Show Harry one person, before and after, before doing all 16 bodies.
- No Higgsfield run without his yes (RUL-3D-002). No real people's faces, names or voices. No broadcast, TikTok or YouTube footage as a source of moves.
- Women's files: 2150 KB budget. "Nobody has seen it on a phone" stays in every report until somebody has.

## A. Faces that react (first: biggest gain, cheapest)
**Found:** in every story talk the face is fixed: "talking" while speaking, "focused" while listening (`lib/star/life/talk3d.ts`, the `type: "face"` tracks). The 881 spoken nodes carry no feeling. `lib/star/cutscene/types.ts` already names 17 expressions, and `style3d/toon/face.ts` already turns them into shapes.
1. Give each talk node a `feel` (one of those 17) and an amount. Default from the reply's tone when missing, so nothing breaks.
2. Play it on the speaker when the line lands, and a REACTION on the listener about 0.3 s after you pick a reply. Hold it. Then settle.
3. Body too: pick the clip by feeling (arms folded, hand on head, step back), not always `talk`.
4. **Framing:** on a phone the words cover the mouth in the office scene, and one home scene shows only the back of a head (`docs/plans/story-world-shots/H-office-3d.png`, `H-home-talk.png`). Keep the speaker's whole face above the words. Check all places, not two.
5. Do one story, "a hundred balls", film it before and after, show Harry, then roll out.

## B. Hands
**Found (measured, 16 bodies):** the thumb joints exist but move nothing (weight 0.000). `scripts/people3d/build_toon_bodies.py`: "The thumb stays with the hand". So a fist, a thumbs-up, a pen and a phone can never look right. Men's hands have about 260 triangles; women's 660.
1. Weight the thumbs in that script. One man first: fist, microphone, pen, thumbs-up, before and after.
2. If still poor, swap in a MakeHuman hand (CC0, V) cut to about 800 triangles, near people only. About +1,100 triangles and 10 to 15 KB a man (E). Match the wrist; hide the join under a cuff where there is one.

## C. Football moves
**Today:** `tools/mocap3d/retarget.py` moves a clip onto our people, pins feet and finds the contact moment.
1. **The free pack (about 1 day, E).** Anderson Rohr's soccer pack: 21 clips at 60 a second, dribbles, juggling, kicks, penalties, three saves, three celebrations. Free for commercial use, not to be passed on as a pack (V: andersonrohr.gumroad.com/l/mocap_pack5). Ship only our converted clips, never the originals. Re-read the licence on the day.
2. **Film our own.** NVIDIA GEM-X turns video into movement; the code is Apache and the weights are stated ready for commercial use (V: github.com/NVlabs/GEM-X, huggingface.co/nvidia/GEM-X). It needs a rented graphics card (Higgsfield L40S, 71 credits an hour). Test stepover, volley and bicycle kick first. New work: a reader beside `video.py`, and a rule that pins the foot to the ball at contact.
3. **By hand for what a camera misses.** Cascadeur Indie, $19 a month or $8 a month billed yearly (V: cascadeur.com/plans).
4. **GPT-6.3 Astra** reads video but does not give movement data. OpenAI says it can miss brief or fast motion. Use it only to sort takes and compare our version with the film.

**The 20 moves:** stepover, double stepover, elastico, roulette, rabona, rainbow flick, Cruyff turn, drag-back, body feint, heel flick, side volley, half-volley, scissor volley, bicycle kick, diving header, slide tackle, low dive, high dive, knee slide, jumping celebration. No pack was confirmed to hold elastico, rabona, roulette or rainbow flick.
**Filming:** 2 or 3 phones, 120 a second (240 for strikes), 5 to 8 m away, waist height, whole body in shot, fitted clothes, one clap to line up, 3 takes, a signed release, crash mats for dives and overhead kicks.

**Do not use (licence):** GVHMR, WHAM, TRAM, Hunyuan3D and HY-Motion (both exclude the UK), SMPL-based outputs, LL3M, WorldPose. **Unclear, ask first:** Mixamo inside a web game, Move AI, Rokoko Vision, Tripo, Rodin, the Fab Soccer Mega Collection.

## D. Blender and AI
The "AI Blenders" are AI driving ordinary Blender. We already do that here with scripts. Nothing to buy. Worth a trial: QuadLoom (MIT, V: github.com/AidenZhao/QuadLoom) to clean one head's mesh so lips and lids fold better. One head only; keep it only if a before/after wins. Do not replace all the bodies.

## E. Voices
**Measured:** talk scenes have 1,063 spoken lines, 73,313 characters, 1.6 hours. 6.5% of spoken lines hold a name. One story is voiced today (67 clips, 2.8 MB, about 3 times bigger than needed).
1. **Mood sounds and rooms first.** A sigh, a laugh, a tut: 12 voices x 8 moods x 3 = 288 clips, about 1 MB. Plus footsteps and room sound, of which there are none.
2. **Then the 980 talk lines with no name in them.** About $23 (£18) at ElevenLabs' $0.08 per 1,000 characters (V: elevenlabs.io/pricing/api), 15 to 21 MB, about 3 hours for somebody to listen through (E).
3. **Names:** keep the name in the words on screen, record "son" or "mate". `voice.ts` needs a second field for the spoken words.
4. **Mouths:** Rhubarb (MIT) works out mouth shapes from each clip in advance, about 1 KB a line.
Leave the narration and your own replies silent. Get ElevenLabs' yes for game use in writing. Library voices can be withdrawn: keep the masters. Ship MP3. Download a voice only when its story opens.

## F. Harry's own list (24 Dec): faces, hair, collars, hats, hands
Seen in real stills (`docs/plans/3d-audit/raw/`, `docs/plans/accessory-fit-v2/`); causes read in the code.
1. **Lips.** Presets, women and kids get a drawn face (`applyToonFaceId`, `style3d/toon/faceIdApply.ts`). No call was found that gives YOUR player one, so he keeps the file's painted face with near-skin lips. Put him on the drawn face, keeping his likeness. In `faceIdShader.ts` lips are skin mixed with the lip colour on purpose ("never a bright slab"): raise the contrast against each skin tone and check light, tan, brown and deep.
2. **Beards** are colour in the shader, with no depth. Try a thin raised shell with a broken edge for short, boxed and full beards; keep stubble painted. Colour from the hair, slightly darker. Eight heads also have a beard painted in the file (`TOON_PAINTED_BEARD`).
3. **Hair.** The swing exists (`toon/hair.ts`). Callers of `update(dt)`: `play3d/scene.ts:648`, `people/women3d.ts:168` and one bench page. Call it for men in talks, garden, shop, casino, street and cut scenes; measure the frame cost. Then better styles.
4. **Neck and collar.** Jagged collar edge and dark leftover cloth on the neck on m1 and m2 (`cap-side.webp`, `glasses-after.webp`). Give collars a real folded edge, clean the neck, and check with the head turned.
5. **Glasses.** `style3d/fit/rigid.ts`, about line 636: each arm is one straight bar kept 4 mm off the widest part of the head, so it runs past the ear. Bend it and rest it on the ear top. Harry's 24 Dec message lists glasses as a fault; confirm his yes to the arm fix that was waiting.
6. **Cap.** It sits high and wide on some heads. Lower it and bring it in, using the photo study. `tests/star/accessoryFit.mts` checks poking through, not "looks worn": add a gap check (glasses to ear, band to skull).
7. **Pick up, sign, press, open.** `mocap.glb` (74 clips) and `mocap-ual.glb` (77) have no reach, pick-up or door clip by name. `world3d/handProps.ts` puts a prop straight in the palm. `signing3dScene.ts` has its own pen hold. Build ONE shared action: step to a marked spot, look, reach (arm IK), close the fingers to the object's grip, attach on contact, lift, put back. Needs section B's thumbs first. Start with pen, cup, door.

## G. The talk screen
**Measured** on `/star-talk3d-dev?play=0`, stretched to each size: phone 390x844, words and answers start 465 px down (bottom 45%). PC 1440x900, answers are 1,408 px wide. Phone sideways 844x390, only 1 of 4 answers is on screen, because `.dd-tt` has `min-height: 560px`. Their line and every answer appear together at 0.6 s (`Telltale.tsx`, `setAsking`).
**Options shown to Harry** (mock-ups): A, a small subtitle with a 2x2 grid of answers (phone: bottom 26%). B, their words in a bubble near the head, small answers at the bottom, or to one side on a PC. B recommended. **Harry, 24 Dec: the bubble has potential on the phone, not as good on widescreen.** New PC drawing: subtitle at the bottom, answers at the side. See brief 4.
1. Their line first, alone. Answers after a reading pause (by length) or on a tap.
2. No more than 30% of the screen for answers. Never over a face. Long answers must still fit: test the longest line in the book.
3. Pull the camera back so both people fit; tight close-ups only for the big line.
4. The bubble must follow the speaker's real head position and stay on screen.
5. Check EVERY story place, cut scene and animation at 390x844, 844x390, 1440x900 and 1920x1080: all answers visible, no face cut off, scene fills the screen. Write a script that fails when an answer is off screen.

## Decisions only Harry can make
PC talk layout · who gets filmed and when · the voice spend · whether voices ship at all · the sunglasses arm fix (still waiting).
