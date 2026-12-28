---
name: knowitball-explainer
description: The LOCKED Knowitball "explainer" video style (Harry, 7 Dec 2026: "this style of video, we need to lock it ... the style, the transitions, the 3D modelling, the captions, the pace, everything ... call this explainer"). A 40-41 s 9:16 short that answers one football "how/why" (the Cunha slip, how Raphinha became elite) with real photo cut-outs for the hook and ending, 3D recreations in the middle, a chapter progress bar, Tifo captions, an AI UK voice, and an A/B pair. Load WHENEVER someone asks for an "explainer", "explain how X", "explainer video", "do it like the Cunha one", or starts any new video in this format. NOT a patch-notes video (`patch-note-video`) and NOT a TikTok remake (`tiktok-remix`).
---

# Knowitball explainer: the locked style

Reference build: `docs/marketing/videos/v31-cunha-slip/build7.py` (+ `poses.py`, `fig3d.py`, `_shared/kit.py`).
Copy it for a new explainer. Change the content, keep everything below. Changing any rule here needs Harry's yes.

**Read `praise-log.md` first** (every time Harry praised or knocked an explainer, newest first). Append his next reaction there in the same commit. Agent: `.claude/agents/knowitball-explainer.md`.

**Long version (YouTube, 3-10 min, Harry's voice + facecam + 3D).** Formula: RUL-KIB-013 (the Cunha formula: question title, 3D habit in the first 20 s, numbers, 3D mechanics, star comparison, twist, re-hook every 30-40 s). Method: §8 and §8b below. Reference builds: `v31-cunha-slip/long/` (the hit), `v50-dele/build/render_v4.py` + `cam_takes.py` (the edit rules, learnt the hard way). Follow-ups of a hit: `comment-follow-up` skill. Titles/description: `youtube-upload-copy`. Cover: `short-cover`.

## 1. Shape (40-41 s)
| Part | Lines | What it does |
|---|---|---|
| Hook A | 1 line, ~4 s | A curiosity question ("It feels like X ... but could it actually be on purpose..."). |
| Hook B | 1 line, ~2 s | "This is <the thing>, explained in <N> seconds." N = B's real length, exactly. |
| The setup | "To start with, ..." + one stat | One number that proves the thing is real (balls dropping into two nets). |
| Reason 1 | How + Why | Shown in 3D, with a HOW and a WHY label. |
| Reason 1 payoff | 1 short line | The consequence. |
| Reason 2 | 1-3 sentences | Shown in 3D with one drawn line that proves it. Ends on the name of the thing. |
| Example | 1 line | One real match, with a stat stamp (e.g. "0.04 xG / 4 in 100"). |
| The turn | "And one of the best players in the world does it too." | A black silhouette with "?" inside it. |
| The reveal | 1-2 lines | The famous player, named, shown in 3D, then both celebrate. |
| End | 1 line | Loops straight back into the hook. The last frame matches frame 0. |

~165-175 spoken words for A. Both A and B run 43 s (Harry, 7 Dec: Axell "a little bit robotic, let's extend to 43 seconds"; no speed-up at all); B lands on its stated length exactly.

## 2. Picture
- **Hook and end use real photo cut-outs** (BiRefNet cut, clean edges checked at 2x). The player drops into the middle in 0.3 s, then slides left. The mystery silhouette slides in on the hook's second half, with the "?" fully INSIDE the body (`fit_q`).
- **The middle is our own 3D** (`fig3d.py`), marked ILLUSTRATION. Shirts: KNOWITBALL on the front, FOLLOW + number on the back.
- **Pitch:** realistic, textured (`pitch_real`), soft dim ad boards.
- **Every key moment fully in shot:** the goal and the far corner when a curl goes in; the whole kick, run-up to follow-through; both men head to feet in celebrations. The silhouette is fully revealed and held a beat before any transition.
- **A pause gets a joke:** any hold (e.g. a celebration) gets a slow comedic push-in and a sound cue. No dead air.
- **Transitions:** the creative wipes from build7 (net, runner, slide, keeper).

## 3. Top bar and pill (every frame)
- Chapter bar (`timer_bar2`): The setup name / Reason 1 / Reason 2 / ???. The icon riding the bar is the real player cut-out, then the reveal player once named.
- Under it a pill. A: KNOWITBALL only. B: stopwatch + countdown + KNOWITBALL, red for the last 10 s. No B title box.

## 4. Captions
Tifo style: Poppins ExtraBold, solid label boxes, 2 lines max, ~62 px, the spoken word highlighted in green.
A = white label, dark text. B = dark label, white text. Under the action, never over a face.

## 5. Safe zone (measured, every scene)
Nothing important above y=268 (top 14%). Captions may go down to ~y=1440. No head under the bar or pill.
Run the `BOX` + `overlaps()` check on every 3rd frame and report it. No overlaps anywhere.

## 6. Voice and pace
- **DEFAULT VOICE since 28 Dec 2026: Harry's new clone, made with `docs/marketing/voice-clone/say.py` (RUL-KIB-023: "DAMN new voice is CRAZY").** This replaces the hold below and the old clone in rule 21.
- ~~Superseded:~~ **ON HOLD (RUL-KIB-020, Harry 18 Dec: "I think the voice sucks"): Harry records the voiceover; the clone is not the default until a Professional Voice Clone wins a blind test.** ~~DEFAULT since 18 Dec 2026: Harry's voice clone (RUL-KIB-019)~~ for every explainer, short and long: `ISo8kyWKQQ06muEuLa7A`, `eleven_multilingual_v2` only, how-to in §8b rule 21. Harry records only his facecam lines. Same voice on A and B, so the A/B test only tests the hook.
- ~~AI UK library voice (Axell, `2mltbVQP21Fq8XgIfRQJ`) as the default~~ RETIRED AS DEFAULT 18 Dec 2026 (RUL-KIB-019); Axell stays only as a fallback if the clone is unavailable.
- Make each line with `eleven_multilingual_v2` at speed 1.1-1.2 (`scratchpad` vo7.py pattern; respell names: "Kunya").
- **Never sound robotic:** no atempo speed-up (1.0); make the line at ElevenLabs speed 1.2 and keep breaths: `TAIL=0.28 GAP=0.16 STOPGAP=0.38`. The last line slower (speed ~0.95). Squeezing every pause to 0.09 s at 1.46x was "too robotic" (Harry, 7 Dec).
- The last line gets room: ~0.4 s before it and ~0.4 s held after it ("a tiny bit rushed" otherwise).
- Check every line with faster_whisper before the picture is timed to it.

## 6b. The A/B test (Harry, 7 Dec 2026)
*"let's stick to the same two a/b tests with this kind of video (unless it flops completely then we need to scrap and try 2 different types completely)."*
- Every explainer posts as ONE Facebook Reel A/B test in Business Suite with 2 versions: A = curiosity-question hook, B = "explained in N seconds" clock hook. Everything after the hook is identical.
- 2 versions, not 4: the page is small, so 4 slices are too thin to read (revisit at ~20k followers).
- If a video flops completely, scrap both hook types and test 2 completely different ones next time.

## 7. Process
Script in a plan artifact with comment threads → picture (builder agent, contact sheet + silent previews) → voice → sound (music bed 130-140 bpm on the beat, effects via `listen`) → Meta A/B upload.
Every claim to Harry is SEEN (full-size frame), MEASURED (a script) or NOT CHECKED. Third-party photos and audio stay in `.recordings/`, never in git.
Post timing for a match-day topic: 6-10 h before kick-off.

## 8. The long version for YouTube (Harry, 7 Dec 2026, a test)
*"Can we make this a three to five minute video for YouTube ... with my voiceover ... I can even record some clips of me talking ... in this Vox kind of interesting style with the motion graphics ... two to three of those a week on YouTube and then also have a short that could potentially go viral linking to them."*
- 16:9, 3-5 min, Harry's own voice reads the whole script; his talking-head clips cut in as B-roll.
- Same look as above (3D, real cut-outs, Tifo captions, chapter bar), stretched into more chapters and more examples.
- Every long video has a short of its own (this 41 s format) that points to it.
- **On YouTube, real match screenshots are allowed** (Harry, 7 Dec 2026: "on youtube we can use screenshots of the matches as well"). Use a still of the real moment (the goal, the freeze frame) next to our 3D recreation, as commentary. Stills only, a few seconds each, credited on screen; no match video clips. The screenshots stay in `.recordings/`, never in git. The Facebook/TikTok shorts stay photo cut-outs + our own 3D.
- Filming help: `v31-cunha-slip/long/teleprompter.py <words/s> <out.mp4>` makes a scrolling teleprompter of the script with the facecam cues in yellow.
- **Facecam sections get edit effects (Harry, 9 Dec 2026: "these could also help with making facecam sections more interesting in the edit").** Reference: a TikTok of 20 code-built effects on a talking head (kept in `.recordings/ref-facecam-fx/`). The ones that fit us, each tied to what is being said: clone row (a row of copies behind him), a dial or board behind him (a cut-out of him in front of a graphic), head stack (words or names pile up on his head), impact frame (a one-frame high-contrast stamp on a key word), dolly zoom (on a reveal), rack focus, paper tear (a transition into the next chapter), sketch words. Each needs a person matte per frame (cut him out from the background). PROVISIONAL: none built yet.
- **Thumbnail level (Harry, 11 Dec 2026: "this is what we need for dele alli and going forward this is the level").** Photoreal, a packed night stadium behind for depth, the player's real club shirt ("needs to be a real city top"). Reference: `.recordings/v49-haaland-thumb/higgs/city_a.png`.
- **Thumbnail ORDER, never skip a step (Harry, 11 Dec 2026: "first things first is finalise title based on script, finalise concept thumbnails, make amazing in blender with depth and THEN finish in higgs and ALWAYS ask before using").**
  1. Finalise the title from the script. Harry picks.
  2. Finalise the thumbnail concepts (sketch or rough layout). Harry picks.
  3. Build it properly, with real depth (foreground figure, mid-ground players, stadium behind). Blender is ONE way, not the only one (Harry, 11 Dec 2026: "doesn't always have to be blender too - that's just some of the tests - u need to use ur research"): the research decides each round of the thumbnail lab (`video-concepting` 3e).
  4. Only then finish in Higgsfield, and ASK Harry before every Higgsfield call, with the credit cost. No Higgsfield call without his yes in that message.
- **Thumbnails folder on Frame.io (Harry, 11 Dec 2026).** Harry's Account > Harry + other clients > Knowitball > `<Week>/<NNN Name>/Thumbnails` (NEVER Zocialgen, NEVER a "Personal" folder: see `docs/marketing/team-system.md`). Each thumbnail carries one comment, "TITLE: ...", the title it is paired with; Harry changes the title by replying there. Upload with `_shared/frameio_kib.py up "<Week>" "<NNN Name>" thumb|long|short <file> <name>`.
- Target: 2-3 long videos a week. PROVISIONAL until the first one is out.

## 8b. Long-video edit rules (Harry's Dele notes, 11 Dec 2026; worked example `v50-dele/build/render_v4.py` + `cam_takes.py`)
Every one of these was a note Harry had to give. Build them in from the first render.
1. **His voice only.** ~~(the whole voiceover)~~ Since 18 Dec 2026 (RUL-KIB-019): his CLONE reads every non-facecam line (rule 21); his real recorded voice only on facecam lines. The rest of this rule applies to those facecam lines. Use his take list (`cam_takes.py` `TAKES`, word indices into the raw transcript). Never the AI guide voice, even for a line the matcher missed. A line he never recorded is picture + music, max 1.5 s.
2. **Pauses are cut from the real sound, not from whisper's word times** (`gap_cut`: 10 ms loudness, breaths fall under the threshold). Whisper times are ~0.1 s off: cutting on them clipped "volley" and left an in-breath at every cut.
3. **No wipes, no whooshes.** Hard cuts only, and the next picture lands ~0.3 s BEFORE the line ends (an L-cut). Never the same transition over and over. Sound effects only where they mean something (the "?" riser, the silhouette boom, the goal).
4. **Leave his face the moment he stops talking** (hard cut at his last word + 0.12 s). A wipe out of facecam shows his face twice; a long hold shows the camera freeze.
5. **Captions on the whole video**, word-timed from what he actually said (not the script), the spoken word green, bottom band, never over a label.
6. **The opening shot holds until the ball is in the net** before anything pops over it.
7. **Each question/claim gets its own real picture**: a person named = that person on screen (Poch OUT, Mourinho IN); an interview = the interview card; "work ethic" = training footage.
8. **Fast feedback:** check with `--still t1,t2,...` (seconds) or `--range a-b` (a 15 s clip in ~1 min), never a full 12-min render for one note. Upload every version to Frame.io in Harry's naming (`NNN - Title - Long - vN - 16x9.mp4`) so it STACKS on the last one, and watch the comments (poller in the session) as they come in.

8b. **Never re-render from scratch (RUL-KIB-015).** Every build caches each scene on its own key (`_shared/scene_cache.py`; worked example `v56-mbappe-chop/long/build.py` `scene_jobs`/`picture`): a run prints "re-rendering N of M scenes (~X min)" and draws only changed scenes; a full redraw needs `--from-scratch` and Harry's yes. Estimates count changed scenes only.

9. **Whisper runs with no prompt** (`condition_on_previous_text=False`, no `initial_prompt`). With the script as a prompt it skipped real words and made up others, so every shot after 0:55 in v6 landed early ("stats sped through"). Words on silence are dropped before matching.
10. **Nothing on screen for under 1 s** (Harry, 11 Dec). `--times` flags any shot under 1.2 s; fix every flag before a render.
11. **Before sending, check the stats stretch against his voice**: `--range` over the busiest 30 s, a 1-per-second sheet next to the word times. A 5 s sheet does not catch timing.
12. **Hold a question open to the end** (Harry, v56 v2 note 0:24, 14 Dec: "we need a ??? section that hooks people until the end"). The last chapter on the bar is "???" (it glows, then shows the answer's name). Plant it in the intro (a third card that is a black silhouette with "?") and re-open it at every chapter end in plain talk ("stay to the end", "you'll see it again at the end"). The reveal comes last, then a side-by-side payoff. Worked example: `v56-mbappe-chop/long/build.py` (promise, loop1, loop2, rome_sil, reveal, split).
13. **The key move gets a 3D slow-mo, played where it really happened** (Harry, v56 v2 notes 0:06, 0:40, 0:58, 1:16). Put it on the right side of the pitch, in the right part of the box, with the real shirt numbers and kit colours, from the broadcast side (the attack runs the way TV showed it). Slow-mo = a time warp through the touch (`warp()`), letterbox + grade + SLOW-MO tag, an orbiting camera, and matching sounds (whoosh, touch, slide). A position the reports don't give is tagged POSITION: OUR READING. Worked example: `v56-mbappe-chop/long/chop3d.py` + `build.py` open3d / gvardiol3d.
   - **The chop itself (v4, Harry: "rebuild the chop").** Shoulder to shoulder; a push slightly ahead; the standing foot planted PAST the ball and pinned to the grass; the other foot wraps behind the standing leg and the ball rides its inside through contact (`_foot_ball`), then leaves backwards at the cut angle; his first step goes with it. The defender carries on 1-2 strides, looks back, his plant foot slides, legs go, he lands and slides. Check RUL-3D-005 with a capsule-distance overlap test on every frame, not by eye.
   - **The slow-mo camera.** One shared move for every chop (`cine_cam`, `CINE_RATE`, `CINE_KEYS`): real speed in, ramp down just before the push, push in tight so the key frame (foot behind the standing leg) fills the screen, hold, orbit round to show the ball coming out past the heel, ramp back to speed and pull out wide as the defender slides. Eased keys only. A white ring marks the touch. Every sound cue reads the chop's own contact frames (`cine_sfx`), never a fixed second.
13b. **The cold-open film look** (Harry on mb-ref4, 14 Dec: "like this angle, this pace, everything is so cool"). Low, side-on, long lens at pitch level, tracking; a blurred body crossing the lens to open; background stands and boards out of focus and streaked with the pan, men sharp on top (`draw3d_film`); dark, contrasty, slightly desaturated grade with warm reds (`film_grade`); a behind-the-net shot through soft netting for the finish (`open_net`); out on a body wipe (the defender's back fills the lens). The body wipe is the one exception to rule 3, because Harry asked for this look; no whoosh with it.
14. **Sound effects are cued from the picture code** (`sfx(t, name, gain)` in build.py, written out by `--events`, mixed by `mix.py`), one music bed per chapter, crossfaded at the cards. This replaces the v54 "one bed, no effects" rule for long explainers: Harry asked for "matching sound effects" and "more interesting" music.
15. **The film look is the look of EVERY 3D shot** (Harry on the v4 cold open, 14 Dec: "this animation is sick ... we need to do this for every clip, the crowd, the colors, the transitions"). `draw3d` renders through `draw3d_film` + `film_grade` (stands, crowd, boards, soft background, the grade); a cut from one 3D shot to the next is a 0.5 s whip pan (`whip`: the whole frame slides and smears sideways, the cut at the peak of the blur, a whoosh under it). Never a body crossing only the middle of the frame: Harry saw it as "a weird Gvardiol flash" and "half a transition" (v5, 14 Dec). Cuts to or from a 2D card stay a 0.3 s dissolve. Don't show the same camera twice in a row: a new angle (from behind and above, from in front) for each beat (Harry, 14 Dec: "the same visual over and over is boring"). Players get Pro Clubs name tags (`name_tag`) when the shot explains who is who; labels go on the side away from the players.
16. **Chapter bar edge to edge, badge small in the bottom-right** (Harry, 14 Dec: "the badge ... bottom left or the bottom right and the bar at the top should be the full screen"). Each chapter's stretch fills fast, then creeps (`bar_x`), and the rider icon is the chapter's own picture (`CH_ICON`). Credits move up off the badge.
17. **The end screen starts on Harry's last facecam line** (Harry, 14 Dec): his face in a framed window in the middle, SUBSCRIBE at the top, two empty video slots on the sides for YouTube's cards; when he stops, the window closes and full-body cut-outs of the two stars slide in (never cut off at the bottom). The video ends about 3.6 s after his last word (end screen 5-20 s in all). The top bar stays off for the first 9 s of the video, then fades in where it would be.
18. **Our 3D men's skin is measured, not guessed**: the median skin pixel of a real photo of that player (face area, skin-hue mask), written in `SKIN` with where it came from; a player with no photo on disk is marked "our reading". Heads sit low on a shirt collar (`neck_fix`, `NECK_K` 0.12: head centre 0.61 above the pelvis, v4 0.75): no bare neck (Harry, 14 Dec: "too much neck"; 14 Dec: v5's change was too small to see). Show a v4/v5/v6 before/after strip.
19. **Harry's facecam recording is the voice** (v56 v5 worked example: `harry_takes.py` + `timings.py --harry`). One window per line in his recording; cut on silence (-50 dB, 10 ms), pauses over 0.45 s inside a line closed to 0.3 s (never on a facecam line), his own pause kept between lines of one take (0.16-0.32 s), his room tone under every gap; cleaned (75 Hz low cut, gentle de-noise, a 420 Hz dip, compressor, a soft expander that cuts his room's tail) and set to the last guide voice's loudness. Never let one line's audio start before the previous line's ends (the v5 "weird audio echo" at 4.6 s and 85 s was the same audio played twice); trim silence that whisper folds into a first word; give each line end 0.12 s of tail so no word is clipped (v5 141 s "career"). Mix: -14 LUFS, effects ducked 4 dB while he talks, a quiet crowd under every 3D shot, a whoosh on each whip, a thud on each chapter card, a soft pop on each stamp. Captions use HIS wording (`lines.json` is updated to what he said). His face only where he says "this is face cam"; the face frames come from the same take, frame-exact.

20. **A player doing an action is shown full body in action, never a portrait cut-out** (Harry on v55 v3, 17 Dec 2026: *"making the same mistakes again where u are showing a cut out of bellingha instead of full body"*). Wherever the line has the player DOING something (on the floor, a shot, a pass, a tackle, a dive), show him head to boots doing it: our 3D man in his real kit, or a full-body real still (on YouTube, credited, §8). A head-and-shoulders press cut-out is only for naming a player who is doing nothing. A real event that is named ("against Alavés he got a yellow for diving") gets the real moment on screen, not a scoreboard graphic. Worked example: `v55-slip-part2/long/scenes55.py` (`real_still`, `fig_fixed`, `s_bell_comment2`).

21. **(Voice, model and settings here are superseded by RUL-KIB-023: use `voice-clone/say.py`.) Harry's voice clone can read the voiceover** (Harry, 18 Dec 2026, on the clone test: "2 - that's really close to my voice - 3 is MILES off"). ElevenLabs Instant Voice Clone `ISo8kyWKQQ06muEuLa7A`, model `eleven_multilingual_v2` ONLY (never `eleven_v3`), stability 0.45, similarity 0.85, style 0.2, speed 1.05. His facecam lines stay his real recorded voice (lip sync). Check every clone line with ElevenLabs `scribe_v1` against the script (faster_whisper mishears Mbappé/Konsa/Gvardiol even on his real voice); remake a line that differs. Match the clone to his recorded voice chain: a 1/3-octave EQ match (+-6 dB) and the same loudness, his room tone under it, so the join into his real facecam line does not jump. Worked example: `v56-mbappe-chop/long/vo.py --clone` + `timings.py --clone` (v7). ~~DEFAULT for every explainer and long video (RUL-KIB-019)~~ ON HOLD since 18 Dec 2026 (RUL-KIB-020): the instant clone was judged "the voice sucks" on Bellingham v4. Harry records only the facecam lines: give him a teleprompter with just those lines and their times.
22. **Words sit over a moving 3D scene, never on a flat colour for more than 2 s** (Harry on v55 v5, 24 Dec 2026: *"re-script redo the visuals"*; v5 was mostly cards on one colour from 0:30). Comments, scores and numbers are small, over a film shot; only chapter cards are flat. Every shot gets its own place, light, height and distance (`v55-slip-part2/long/film55.py` `PLACES`), and the man in the explanation is the man in the title. The question of the hook is argued all the way through (against, for, verdict), not dropped until the end. Worked example: `v55-slip-part2/long/scenes6.py`; its overlap check also stops any word from sitting on a man.

## 9. The cover (Harry, 7 Dec 2026: "this will probably be a template so do it well")
**Use the PLAIN cover** (Harry picked it: "plain background, very plain"; "far right good"): `_shared/plain_cover.py <out> "The <thing>" "explained" dark <hero cut-out>`: near-black background, the title in big white Poppins ExtraBold, a green EXPLAINED box, the real hero cut-out under it (bottom faded if the photo is cut), small KNOWITBALL at the bottom. The busier pitch cover below is the old option.
`docs/marketing/videos/_shared/explainer_cover.py`: one config per video (hero cut-out, mystery cut-out, kicker, 2-line title, stamp).
Look: KNOWITBALL + green EXPLAINED pill, a dark kicker label, the title in two Tifo boxes (white, then yellow, slight tilt), the real hero cut-out big with a white outline, the reveal player as a black silhouette with the "?" fully inside, one yellow stamp on the key moment. Title and face stay inside y 285-1635 so a 4:5 grid crop still shows them. The cover image itself stays in `.recordings/` (press photo).

## 10. The sound effect pool (Harry, 9 Dec 2026: "Great sound effect pool")
Taken from a creator's "steal my favorite SFX" TikTok (vm.tiktok.com/ZN8Ceyap1). **Use their real sounds** (Harry, 9 Dec: "just use the sounds. We don't always have to make our own version of everything."). Cut files: `.recordings/sfx-pool/tiktok/*.wav` (third-party audio, never in git; cut points in `docs/marketing/videos/_shared/sfx_pool.md`).
| Sound | Use it on |
|---|---|
| Metallic riser | the 1-3 s before a reveal (the "?" silhouette, a big stat) |
| Camera click | every cut to a real photo or REAL STILL card |
| Ding | a stat stamp or pill landing |
| Mouse click | a chapter-bar step, a tile ticking on |
| iPhone charging chime | a "plant" line ("Remember that") |
| Mac typing | a caption or kicker typing on |
| Gear | a diagram ticking forward, a clock or calendar turning |
| Camera shutter | a photo cut-out dropping in |
| Punch stop riser | the turn ("And one of the best players in the world...") |
| Cinematic impact | the reveal and the chapter cards |
PROVISIONAL until Harry has heard them in a video.
