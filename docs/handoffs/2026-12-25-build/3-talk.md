# Lane: how a conversation looks (workspace `/home/user/wt/talk`, port 3123)

Harry: "faces never react", talks are "screenshots while people are talking", "weird angles", the talk screen is "too big", "too zoomed", text "hard to follow", "every scene must work full screen on PC and mobile". He likes the Telltale and Sims idea. He chose: **phone = speech bubble by the speaker's head, short answers at the bottom. PC and sideways phone = film subtitle at the bottom, answers at the side.** Words wait until the scene is ready.

Read `docs/handoffs/2026-12-24-analysis/3-people-motion-voice.md` sections **A** and **G**, and `4-story-mode-and-speech.md`.

## Build
1. **One shared talk screen**, `components/star/talk/TalkUI.tsx` + `talkUi.css`. **Do this first and commit it early: the story mode uses it too.**
   ```ts
   export interface TalkLine { id: string; who: string; name: string; text: string; you?: boolean; how?: "say" | "shout" | "quiet" | "narration" | "phone" }
   export interface TalkAnswer { id: string; text: string; tone?: string; toneColor?: string; note?: string; locked?: string; silent?: boolean }
   export interface TalkUIProps {
     line: TalkLine | null;
     /** Where the speaker's head is on the stage, in CSS px, asked every frame. null = off screen: use the subtitle. */
     head?: () => { x: number; y: number; r: number } | null;
     answers?: TalkAnswer[] | null;
     /** Seconds on the clock, or null. The last answer marked `silent` is picked when it runs out. */
     clock?: number | null;
     onAdvance: () => void;
     onAnswer: (id: string, timedOut: boolean) => void;
     /** Hidden while the scene loads or a cut scene plays. */
     hidden?: boolean;
     strip?: React.ReactNode;
   }
   ```
   - The line comes first, alone. Words appear quickly (not letter by letter for long lines), stay for a reading time (about 0.35 s + 0.28 s a word), then the answers come. A tap or Space goes on sooner. Never faster than a slow reader can follow unless he taps.
   - Bubble: 2 to 4 short lines, tail to the mouth, follows the head smoothly, never over a face, never off the screen, never under the notch. Phone upright only.
   - Subtitle: one or two lines, bottom centre, soft dark edge, the speaker's name in his colour. Answers in a column at the right, not the full width.
   - Answers take 30% of the screen at most and are ALL visible at 390x844, 360x640, 844x390, 1024x768, 1440x900, 1920x1080. 44 px tall to tap. Keys 1 to 4, Space. Reduced motion respected. Test the longest line and the longest four answers in the whole book.
2. **Use it in the career stories**: `Telltale.tsx` keeps its logic (clock, memory, result) and shows words through TalkUI. Fix the `min-height: 560px` that hides answers sideways.
3. **Words wait** for the 3D: nothing readable before the scene is on screen (`TalkWorld3D` `onReady`), with a safety time-out so a slow phone never gets stuck.
4. **Faces and bodies react** (section A): each line and reply gets a feeling (from the data if given, else from its tone and its words), played on the speaker when the line lands and as a reaction on the listener about 0.3 s after your reply. The body too: arms folded, hand to head, a step back, a shrug, a nod, looking away. Not always `talk`. Small life all the time: blinks, weight shift, eyes that leave and come back.
5. **Cameras for talking** (`lib/star/life/talk3d.ts`, `lib/star/cutscene/cinema.ts` and `presets/camera.ts` if needed). Now it is two fixed cameras. Make it film grammar: start on both people in the place, over the shoulder for the talk, closer only for the line that matters, a cut to the listener for a reaction, never crossing the line between them, never the back of a head filling the frame, never a face under the words. A slow push-in on a big line. Different framing for phone upright, sideways and PC. Fix the tunnel story where he should be standing close.
6. **A checker**: `scripts/talk/screen-check.mjs` opens a set of talks at the six sizes and fails when an answer is off screen, a bubble covers a face or leaves the screen, or a head is cut off (project the head's place through the camera). Run it over every story place.

## Research (short, before the camera work)
What makes conversations in games and films feel alive: shot size, cut timing, reaction shots, the 180 line, eye level, listener behaviour. WebSearch and WebFetch first; Apify at most $1 (the login is added by the network, send no key). One page with sources and numbers: `docs/research/talk-scenes-2026-12-25.md`.

## Yours
`components/star/talk/**`, `components/star/life/{Telltale,TalkWorld3D,StoryPlace3D,StoryPlayer,StoryCutscene,ToneDial,VideoCall,LivePlace3D,DecisionParts}.tsx`, `components/star/life/*.css`, `lib/star/life/{talk3d,decision,talk}.ts`, `lib/star/cutscene/{cinema,face,perform3d,storyBeats}.ts`, `lib/star/cutscene/presets/**`, `scripts/talk/**`, `app/star-talk3d-dev/**`, `app/star-stories-dev/**`.

## Load first
Skills `3d-building` and `ui-house-style`; `lib/star/cutscene/README.md`; `lib/star/life/README.md`. Test pages: `/star-talk3d-dev`, `/star-stories-dev`, `/star-life-dev`. A ready-made photographer: `/tmp/claude-0/-home-user-Tierlist/81462a7b-f613-5fd6-b373-720f213a6d58/scratchpad/clean.js`.

## Proof
Four stories, before and after, at 390x844 and 1440x900, plus one sideways: the line, the answers, the reaction. Small WebP files in `docs/research/pictures/2026-12-25-talk/`.
