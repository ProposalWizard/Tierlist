---
name: viral-ai-short
description: Knowitball's viral AI-made shorts (9:16, mostly silent or flat-narrated) - three kinds - (A) the low-poly 3D troll ("Man United vs NOBODY", "Could prime Haaland stop the asteroid?"), (B) the AI fable animations ("In this town...", "The match never ends", "Roblox AI Animations"), (C) Higgsfield AI likeness ideas (Mikey becomes Ronaldo, abandoned football, us in famous goals). Load WHENEVER someone says "viral short", "troll video", "vs nobody", "in this town", "roblox animation", "AI video", "Higgsfield short", "go viral", or remakes a viral TikTok with AI. Read praise-log.md first. NOT the explainer, NOT last-to-win.
---

# Viral AI shorts

**Why (Harry, 14 Dec 2026):** *"We're here to go viral. Viral, viral. We will do anything ... I actually think not talking in some of this content will make it better because we can put captions, but not everyone speaks English."* (RUL-KIB-014: real faces may be AI-made for viral content.)

**Read first:** `praise-log.md` (here). Then:
- Kind A: `docs/marketing/videos/v22-poch-training-cones/script.md` and `build/`, `v45-haaland-asteroid/script.md` (copies v22's settings), first one `matchday-2026-12-02/troll3d/`. Brain: FACT-KIB-020.
- Kind B: `v46-keeper-town/script.md`, `v47-match-never-ends/script.md` (+ `build/`, `quiz.json`).
- Kind C: `docs/marketing/videos/_ideas/2026-12-14-formats-and-viral-ai.md` (ranked ideas, Higgsfield costs). `docs/marketing/rulings/2026-12-14-viral.md`.
- Kind D (25 Dec 2026): the 3D SHORTS studio, Zack D style true stories, why-shorts, what-ifs and block world, 240 ideas: `tools/shorts3d/README.md` first. Our own cast, no credits.
- Remaking someone's TikTok: also load `tiktok-remix`. Watching the reference: `screen-video`.

## The original videos
- A: the "Man United vs NOBODY" TikTok, https://www.tiktok.com/@jogaboquizo/video/7713309649629383958 (`.recordings/troll-ref/index.md`); the de Gea / Newton "could prime X stop Y" TikTok, https://vm.tiktok.com/ZN8Ceobr3/ (`.recordings/ref-haaland-stop/`).
- B: the "In this town" fable (1.9M views, `.recordings/town-ref/index.md`) and the "We never stop running" fable (8.6M); Harry's links of 10 Dec (https://vm.tiktok.com/ZN8CMG9T4/, https://vm.tiktok.com/ZN8CMak1y/).
- D: Zack D. Films (YouTube, 1,152 Shorts, 48.2 billion views, median 35M, measured 25 Dec): first word at 0.0 s, "he" and never a name, a new picture every 1.5 to 3 s, a blue "explain it" room, small white captions of 1 to 3 words, ends on the consequence, no call to action. And @replaylab3 on TikTok ("Could 11 Dalots put up one Christmas tree?"): 12 of his videos between 96K and 592K views since November.
- C: Harry's abandoned-nostalgia idea (14 Dec, the Po statue walk-through), the Özil-goal AI trend (in the ideas file).

## The method, step by step
1. **Watch the reference properly** (screen-video): beats, timing, voice, music, caption style, length. Harry, 2 Dec: *"did u even watch the example"*.
2. **Keep its FORMAT, write our own words.** Hook question or world rule in line 1, escalation, a payoff.
3. **Make it current.** Tie it to this week's story (a United loss, a Haaland game). Harry, 4 Dec: *"make another type of thst vid relevant to smth"*.
4. **Kind A build:** low-poly Blender 3D, clean models, no bloom, flat ElevenLabs "Adam" narrator at v22's settings, yellow captions 2-3 words at a time, real sped-up quotes where a real person said it, a comment-bait detail in the background, ~59 s, Discord pop-up at the end.
5. **Kind B build:** match the reference's voice and music exactly (clone or pick the same kind), keep the picture rich, not flat.
6. **Kind C build:** say it is AI in the first frame (part of the joke). Draft each shot first, final once. ASK Harry before every Higgsfield call, with the credit cost (RUL-3D-002 still live).
7. **Silent is preferred** for C: captions, music and real sounds only.
8. **Check the joins:** play every transition and every voice line end to end before sending.
9. **Cover** (`short-cover`), captions per platform (`youtube-upload-copy`), Frame.io series folder (`frameio-organise`).

## Hard rules (each from Harry)
1. **Clean models, no heavy glow.** Harry, 2 Dec: *"make sure on the troll video the models are quite clean"*; *"the post processing, lighting and bloom was way too much"*.
2. **Real meme audio, sped up.** Harry, 4 Dec: *"use actual sped up voice clips for poch's quotes"*; *"we shld add some meme sounds like. 'we are animals of the grass' and 'I am not nice'"*.
3. **No lag, no voice cut-outs, no harsh joins.** Harry, 4 Dec: *"theres alot of those lag blups throughout"*; *"please diagnose why this voice is cutting in and out"*; *"the transition is too harsh (don't need to rerender full thing just fix transition)"*.
4. **Farm comments.** Harry, 4 Dec: *"something missing on the last vid was comment farming ... maybe adding someone like casemiro in the background or something like that where people want to point it otu"* (RUL-KIB-009).
5. **Same voice and music as the reference (kind B).** Harry, 10 Dec: *"we need the exact voice as in the video from the roblox, and the music needs to be the same"*; *"looks flat/not good enough not the same voice"*.
6. **No stock AI sound effects** (RUL-KIB-010).
7. **Fix only the broken part.** Re-render the one transition or line, not the whole video.

## "Where are they now?" team-photo shorts (Score 90 format, Harry 17 Dec 2026)
Harry on v67: *"too many people half cut off, also it showed them in their new clubs kits."* The method now
(`docs/marketing/videos/v70-united-2021-where-now/kitswap.py`, read its `notes.md`):
1. Close framing: photo height = screen height (heads to boots), about 2.5 players across; hook above the heads, logo on the grass under the boots. Nobody cut by text or frame at his swap moment.
2. The kit swap: a REAL recent photo of each player in his current kit, cut out (UEFA.com 2026/27 cut-outs where they exist, else rembg birefnet-general), sized by face boxes. White flash, new picture, badge pop. Back row goes behind front-row SAM masks (box prompts, not points).
3. Retired = light grey + white shield with boots; free agent = light grey + white no-entry shield.
4. Clubs: ESPN athlete record + the club's ESPN squad list + ESPN news (a stale squad list once still listed a retired player).
5. Photos: never a watermarked preview (Alamy, Getty, Reuters Connect, NurPhoto). Identity from the page title.

6. **Which teams (Harry, 28 Dec 2026: "we need big teams only - barcelona, madrid, united, liverpool", "follow the format that's winning").** Our YouTube, 28 Dec: Real Madrid 2014 268K, Real Madrid 2022 101K, PSG 2020 final 54K, Real Madrid 2018 46K, Chelsea 2021 35K, United 2017 32K, Liverpool 2019 13K; Ajax 2019 8K, Arsenal 2019 5.5K, United 2021 1.7K. So: a giant club, the side that won or reached a big final, 2014 or later so most still play. Smaller clubs are in Short Form/Archive.
7. **The winning look:** always "WHERE ARE THEY NOW?" (not "Where did they end up"), every retired man goes GREY with the boots shield (Harry's note, 28 Dec 2026), no "still playing" tags, "WHO HAD THE BEST CAREER?" at the end, about 14 s. Title: "Where Are <Club>'s <year> UCL Winners Now? Who Had The Best Career?". Cover: the stars whole, in the old kit.

8. **Best line-up only (Harry, 28 Dec 2026: "make sure they are perfect and have the teams best lineup").** The eleven that won it, not a midweek side: name every man against the real first eleven before any work. Failed: Leicester 2017 (no Kante), Barcelona 2020 (no Suarez), Inter 2021, Arsenal 2018 and 2021, United 2011. Look at the `--check` end picture at full size: no half-changed kit, no other man's colour on a leg. Held for that: Inter 2023, Bayern 2013.

## Before sending
- A contact sheet (1 frame a second) looked at; models clean; captions inside the safe area (FACT-KIB-019).
- Every voice line heard to its last word.
