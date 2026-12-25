# Lane 6d: the story's football (workspace `/home/user/wt/story-match`, port 3126)

Read `0-ground-rules.md`, then `6-story-mode.md`. Load the `one-engine` skill first: **the story's football is the real match** (`EngineFeature` in `components/star/EnginePlay.tsx`), never a copy. Pattern to start from: `app/star-mss-dev/page.tsx` (set chances one after another in the 3D match view). Harry's words: like Score Hero and Mini Soccer Star, "set chances".

**First command:** `cd /home/user/wt/story-match && git merge --no-edit Harry`.

## Build `components/star/storyMode/match/StoryMatch.tsx`
```ts
export interface StoryMatchProps {
  match: StoryMatch;                 // lib/star/storyMode/types.ts: title, start "0-1", number, place, mood, moments
  flags: Record<string, FlagValue>;
  onDone: (results: Record<string, boolean>) => void;   // by moment id
}
```
What the player gets, each match one to three moments of 10 to 25 s:
1. **Kick-off card**: the two teams, the score, the minute, where. Two seconds, tap to skip. A small scoreboard stays at the top.
2. **A moment**: one short line from `what` (it is written in the script: show it), then the chance is live at once. `as` says who you are: when you play as MARV or ELLIS, say so big ("MARV", his number) and the scoreboard name changes. Kinds: `left`, `right`, `either` (a shot from there), `pass` (put him in and he finishes, or you get it back: the run after a pass is in the game already), `penalty`, `dribble` (one man to beat, then the finish).
3. **Feel is the story.** `hard` 0 to 1 sets your skills, the keeper and the pressure. Your LEFT foot in October is a joke that goes over the fence; by May it works. **MARV'S LEFT IS THE BEST KICK IN THE GAME**: steady aim, huge power, the net jumps. In `rec2.marvleft` and `secondmarv` the player must say "oh". Vibration, a beat of slow motion, the sound of the strike. Marv's right is honest and a bit scruffy.
   There is no weak foot in the engine: do it with skills and which side the ball sits. If the player needs to see which foot, show the boot. Do not change the engine for it; if there is no other way, additive, off by default, and say so.
4. **After it**: goal: the ball in the net, the scorer's name, the score rolls, the crowd for that ground (14 people and a dog at the Rec, 80,000 at the final). Miss: a line, no shame. Then **once per match** the player may "Go again" on a miss; the story goes on either way.
5. **Between moments** a cut with the minute, half a second. At the end the final score, then `onDone`.
- The score must agree with the story whatever happens: read how each match is used in the script (`grep -n "derby1\|debut" lib/star/storyMode/script/*.txt`). Team-mates and rivals score off screen where the script needs it (the final is 1-1 at half-time whatever you did; say it in one line).
- **Which picture**: only the team's drawn chances (FACT-UI-003), through `servedChances` (`lib/star/fhr/servedChances.ts`). For every one of the 36 moments pick a chance that looks like its `what`, by a fixed seed, and write the table `lib/star/storyMode/match/moments.ts` (moment → chance, skills, keeper, kits, crowd, time of day). Look at every one in a picture. The same moment is always the same picture.
- **Grounds**: the Rec (park pitch, no nets, no stand, rain or gold), the cage (hard court, fence, numbers to hit: `cage1`, `cage2` are not matches), a training pitch, a small floodlit ground, the national stadium. Use what the 3D match has (stadium size, crowd, time of day, weather). A park with no stand and a fenced court may need an option in the match's 3D surroundings: ask what exists in `lib/star/style3d/{stadium,engineView,setPiece3d}.ts` first; the camera builder is working in `engineView.ts`, `match2dCam.ts`, `camZoom.ts`, `gameCam.ts`: do not edit those, make a separate file it can call and tell the lead.
- **The camera** is being rebuilt by another builder and will arrive by a merge. Build on the 3D match layer as `/star-mss-dev` does and do not tune cameras yourself.
- Kits: amber v the opponents in the table in `6-story-mode.md`. Faces: Jamie dark hair, Marv ginger, Ellis neat, Garrity bald.
- Screens: 390x844, 844x390, 1440x900. Known faults on the match screen today, fix them inside your screen: the aim hint covering the commentary, words running into each other at phone width.

Test page: `/star-story-match-dev?m=derby1&moment=boo` lists all 17 and plays any of them. With the eye button (`admin-page-guide` skill).
Tests: `tests/star/storyMatches.mts`: every moment has a chance, it is the kind it says, it is scoreable at its difficulty (sample a few hundred shots through the engine's own test helpers), the score agrees with the script in every route.

## Yours
`components/star/storyMode/match/**`, `lib/star/storyMode/match/**`, `app/star-story-match-dev/**`, `tests/star/storyMatches.mts`.
## Load first
Skills `one-engine`, `game-feel`, `3d-building`, `ui-house-style`.
## Proof
A sheet of all 36 moments as they open at 390x844, and three played through (a goal by you, Marv's left at the Rec, a penalty), at 390x844 and 1440x900. `npm run -s test:star match story`, `node scripts/one-engine-guard.mjs`.
