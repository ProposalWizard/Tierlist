# Lane 6a: the story mode itself, screens and stage (workspace `/home/user/wt/story`, port 3125)

Read `0-ground-rules.md`, then `6-story-mode.md`. Then `docs/research/talk-scenes-2026-12-25.md` if it is there (the talk builder's research) and `lib/star/cutscene/README.md`.

**First command:** `cd /home/user/wt/story && git merge --no-edit Harry && git merge --no-edit wt-talk` (the talk screen `components/star/talk/TalkUI.tsx` and its stage `talkStage.ts`; the talk builder is still working there on faces and cameras. Merge `wt-talk` again when the lead tells you).

## Build, in this order. Commit after each.
1. **The whole story playable end to end with simple backgrounds** (first two hours at most; the lead needs it early). `components/star/storyMode/StoryMode.tsx` + parts + `storyMode.css`, test page `app/star-story-mode-dev/page.tsx`:
   - **Cover**: full screen, one strong picture (a pair of wet boots hanging on a peg, or the Rec in the rain), the title HALF EACH, the one line from the book, ONE big button ("Play", or "Carry on: Chapter 3, The cage"). Below it, small: Chapters · Endings. Nothing else.
   - **Chapters**: eight, each a picture card. Done, now, or locked. The next locked one shows its title and its `next` teaser so there is always something to want. Tapping a done chapter plays it again from the state you had when it started.
   - **The scene player**: `step()` beats → TalkUI. The card ("Monday, 8:52.") small, bottom left, 2 s, like a film. `narr` lines are the camera's words: a caption without a name, softer than speech, never in a bubble. `phone` and `telly` lines: he is not in the picture, so the subtitle form with a small phone or TV mark. Choices with their clock. A silent answer (`...`) shows as "Say nothing".
   - **The match slot**: `<StoryMatch match={…} onDone={(results) => …} />` from lane 6d. Until it lands, a placeholder with "It went in" / "It didn't".
   - **Chapter end**: "What you did": the recaps of this chapter's choices in plain words, one line each, then the next chapter's title and teaser, one button. No percentages of other players (we have no numbers: never invent them).
   - **Endings**: black, the ending's name, the credits (cast list: character names only, "Written and made by Knowitball"), then the scene after the credits (`afterCredits`), then "You found 1 of 5 endings" with the other four as dark cards with a hint each, and a button to go back to the choice that leads elsewhere (chapter 6, "the wall" or chapter 8, "half-time").
     Names: `each` Half each · `pair` The pair of you · `other` The other end · `both` Both halves · `telly` On the telly. Hints: "Who's his nine?" · "Room for two, if he trusts you." · "He asked what you'd do." · "Keep it." · "Sign it. Then change your mind."
   - **Saving**: `lib/star/storyMode/save.ts`, its own key `knowitball:story:half-each`: the state at the start of the scene you are in, the state at the start of every chapter, the endings found. Safe when the script changes: a scene that is gone sends you to the start of its chapter. Never touches the career save. Works with storage blocked.
   - **Way in**: a "Story" tile on the main menu (`components/star/menu/MainMenu.tsx`, `lib/star/menu/mainMenu.ts` `menuItems()`, handler in `app/star-dev/page.tsx` near the other menu handlers: a phase that mounts StoryMode with a dynamic import, so the career never carries its weight). Look at the menu first and make it sit there properly.
2. **The stage**: `components/star/storyMode/StoryStage.tsx` + `lib/star/storyMode/stage.ts`. It plays the beats in the real 3D places with the cut-scene director. The player sets the pace, so it is a LIVE timeline: at each beat add tracks starting now (camera, clip, pose, move, look, face, reach, prop) and keep drawing with `frameSeek(t)`; between beats people keep living (breathing, blinking, weight shifts, eyes that leave and come back, listening faces). Turn every direction in the list into something.
   - **Marks**: `lib/star/storyMode/marks.ts`: (place, mark name in the script) → where and which way. New places (6b, 6c) name their marks exactly as the script does; for the places that exist already you make the table. Nobody overlaps, nobody stands inside a thing, two people talking are 1.0 to 1.6 m apart and face each other a little open to the camera.
   - **Camera like a film, not a security camera**: open on the place with people in it; over the shoulder while they talk; closer only for the line that matters; cut to the listener for a reaction; hold on a face through a `[wait]`; never cross the line between two people; never the back of a head filling the frame; eye level unless there is a reason; a slow push on `[slow]`. Cut on a line's start or in a pause, never mid-word. Different framing for upright, sideways and PC.
   - **Faces and bodies answer**: a line's `(grin)` is played; without one, pick from the words and the moment. The listener reacts about 0.3 s after your answer. Marv's face is the film: hurt shows for half a second, then the joke.
   - **Van scenes**: everybody faces forward, side by side. Shoot through the windscreen and from the dashboard, and look across from the passenger seat.
   - Missing place or prop: use the nearest place that fits the words and carry on, and list it.
3. **Casting**: `lib/star/storyMode/cast.ts` from the table in `6-story-mode.md`, with outfits per scene (`cast` + chapter), the same person every time. Make one picture sheet of all 18 and look at it: can you tell every one apart at phone size?
4. **Sound**: an ambience per place and the script's sounds from what is in `public/sfx` and `lib/star/gameMusic.ts` (its tracks are ours). A quiet bed that drops on `[slow]`. Missing sounds: list them, do not download random ones. Mute works. Nothing starts before a tap.
5. **Look at every scene.** `scripts/story-mode/film.mjs`: plays given routes on the test page and saves a picture per line at 390x844, sheets by scene; and a check that fails when a speaker's head is out of the picture, a bubble covers a face, or an answer is off screen (the talk builder's `scripts/talk/screen-check.mjs` does part of this: reuse it). Then 844x390 and 1440x900 for one scene of each place. Open the sheets and fix what looks wrong. Do this chapter by chapter, chapter 1 first, and make chapter 1 superb before you go wide.

Test page: `/star-story-mode-dev` with `?scene=spell&flags=told=chips,sheet=van&ch=5`, `?auto=1` (plays itself, for pictures), and the eye button (`admin-page-guide` skill).

## Yours
`components/star/storyMode/**` (except `match/**`), `lib/star/storyMode/{save,stage,marks,cast,sound}.ts`, `app/star-story-mode-dev/**`, `scripts/story-mode/film.mjs`; the small menu and `page.tsx` additions named above. Not `script/*.txt` words, `parse.ts`, `run.ts`, `check.ts` (tell the lead), not the talk builder's files.

## Load first
Skills `3d-building`, `ui-house-style`, `admin-page-guide`, `game-feel`.

## Report
As in the ground rules, plus: the test page's address, how to get in from the menu, which scenes are film-quality and which are not yet, with a picture of each.
