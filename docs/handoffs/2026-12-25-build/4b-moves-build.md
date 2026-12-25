# Lane: skill moves (workspace `/home/user/wt/moves`, port 3124)

Harry: "analyze all of the skill moves from YouTube … upgrade the animations." The list from the video: `docs/handoffs/2026-12-25-build/skill-moves-1.md` and `skill-moves-2.md`. Our own list of 20 first moves and the honest way to build them: `docs/handoffs/2026-12-24-analysis/3-people-motion-voice.md`, section C.

**We build our own animations.** Study when each foot touches the ball and how the body leans, then write the move ourselves. Never convert video into animation, never copy a game's own clip.

## Two halves

### 1. The moves themselves
- Builder and checker: `docs/marketing/videos/v64-ai-skill-move/move/build_move.py` and `move_test.py`, how-to in `docs/marketing/videos/v64-ai-skill-move/kit/BUILD-THE-MOVE.md`. Other clip tools: `tools/mocap3d/` (`keyed_moves.py`, `keyed.py`, `clipdefs.py`, `merge_clips.mjs`).
- Move the tool somewhere proper (`tools/skillmoves/`), one small file of numbers per move, one command that builds and checks them all. The checks stay: no body part through another, the boot on the ball within 2 cm at every touch, no bone stretching, under 60 degrees of turn per frame, feet not sliding while they carry weight.
- **143 moves were read off the video** (78 + 65 rows). Rows marked `sheet` or `S` were only seen at one picture a second: re-cut the move finely before you build it (`cd /home/user/Tierlist && nice -n 10 python3 scripts/screen-video/breakdown.py .recordings/skills-fc27/video.mp4 --clip-only --clip mm:ss-mm:ss --clip-fps 20`). The finely cut ones are under `/home/user/Tierlist/.recordings/skills-fc27/clips/`. Never commit those pictures.
- First 12, in this order (the readers' best for one thumb): step-over, body feint, La Croqueta, elastico, chop (the hard 90 degree cut), ball roll, fake shot, fake-shot flick, drag-back, Cruyff turn, step-over into a burst, roulette. Then: double step-over, open-up fake shot, heel-to-heel, rainbow flick, elastico chop, drag-back fake, first-touch flick, speed knock-on.
- Each at natural pace, 0.5 to 1.4 s, starting from a run or a stand as real ones do, ending in a run the game can carry on from. Both feet: mirror where the game mirrors.
- **Look at each one** as a sheet of 8 to 12 frames from behind and from the side on the game's real body. If it does not read as that move, it is not finished.

### 2. In the game
- Find out what the dribble does today: `components/star/FirstPersonDribble.tsx`, `lib/star/{firstPersonDribble,dribbleGesture,legs,mechanics}.ts`, the top-down dribble run in `CanvasMatch.tsx`, test pages `/star-dribble-dev`, `/star-dribble-stick-dev`, `/star-anim3d-dev`, `/star-animations-dev`. FACT-UI-006 says which one a career uses.
- The 3D match must show the move your thumb made, on the ball, at the right moment (`lib/star/style3d/engineView.ts` picks clips: that file belongs to the camera lane, so keep your change there to a small hook and say exactly where).
- More moves earned as a career goes on: which move at which technique rating, in one small table (`lib/star/skillMoves.ts`). Looks and names only: **the match engine's odds do not change** in this lane. If a move ought to beat a man more often, write that as a proposal with a number.
- A celebration-style gallery: the test page shows every move by name, slow motion, from behind and from the side.
- Weight: all new moves together under 250 KB packed.

## Yours
`tools/skillmoves/**`, `tools/mocap3d/**`, the clip files in `public/star/` that hold match moves, `lib/star/skillMoves.ts`, `lib/star/firstPersonDribble.ts`, `lib/star/dribbleGesture.ts`, `components/star/FirstPersonDribble.tsx`, `app/star-animations-dev/**`, `app/star-anim3d-dev/**`, new tests.

## Load first
Skills `3d-building` and `one-engine`; `docs/3D_HANDBOOK.md` on how to add a clip.

## Proof
One sheet per move (small WebP files in `docs/research/pictures/2026-12-25-moves/`), the checker's table, and one real picture of a move in the 3D match.
