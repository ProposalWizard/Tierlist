# SUNDAY 20 Dec: Claude invents a brand-new skill move, we make it real, Mikey judges (v64)

Board card: `idea-ai-new-skill-reveal`. Research: `docs/marketing/videos/v64-ai-skill-move/saturation.md`.
Reference: uuest, "I TROLLED Pros with an IMPOSSIBLE Training Pack" (953k in 2 weeks).
Closest rival: Kieran Brown, "I Asked AI to Invent NEW Football Moves (Then Tested Them)" (1.19M, real life only).

## 0. The answer in five lines

1. **Gap:** "AI invents a move" works (1.19M, 4.1M). Nobody has then built the move into a football game. We can.
2. **Two halves (Harry's formula):** about 8 minutes making it, then the reveal to Mikey.
3. **Made real twice:** Harry tries it with a real ball, and our 3D footballer does it in our game's stadium, ball and all.
4. **Mikey is the defender who does not know the move** (the top comment ask on Kieran's video) and the deadpan judge.
5. **Honest line:** on Sunday the move is a 3D animation in our game's 3D world. It is NOT a button in the real match
   yet. We say so. If Mikey rates it, it goes in a later patch note (RUL-KIB-004).

## 1. How a new move becomes a real animation (the 3D side)

Read first: `docs/3D_HANDBOOK.md` §3 (Animations, step by step). Two routes; use both if Harry can do the move.

| Route | How | Time (Claude) | Good for |
|---|---|---|---|
| **A. Keyed by hand** | Claude writes the move pose by pose in the keyed-moves file (`tools/mocap3d/keyed_moves.py`; the bicycle kick made for the UCL video is the model). Built into `public/star/anims3d/mocap.glb` by `tools/mocap3d/build.py`. | 3-5 h with checks | a move nobody can do yet |
| **B. From Harry's own video** | Harry films himself doing the move on the DJI (side-on, 4K 60 fps, whole body in frame, 10 tries). `tools/motionref/pose_video.py` reads the body points, `tools/mocap3d/video.py` turns them into a clip on our skeleton. | 1-2 h | a real human version of the move |

Then the move is filmed with the ball in our 3D stadium by the UCL video's moves pipeline
(`docs/marketing/videos/ucl-imperialism/match3d/moves/`): it puts the ball where the foot meets it, checks every frame
that no body part passes through another (RUL-3D-005, `check.mjs`) and films frame by frame (`film-moves.mjs`).
Shots: wide, side-on, the defender's view, 0.25× slow motion, and a frame strip of the move.

**On camera this is the "AI got it wrong" beat:** show the first keyed tries where a leg goes through the body or the
ball, and the fix. Real, from the check report.

## 2. Episode structure (target 14:00)

| Time | Beat |
|---|---|
| 0:00 | **Hook:** our 3D player does the move in slow motion. Cut to Mikey, flat: his real line. |
| 0:15 | **Line 1:** "I asked Claude to invent a skill move that has never existed. Then we made it real, and showed Mikey." |
| 0:40 | **The ask (screen):** Claude invents 5 moves, each with a name, the steps, and why it beats a defender. Read the names out. |
| 2:00 | **Harry picks one.** Rate the 5 on screen, quick. |
| 3:00 | **Can a human do it?** Harry in the garden or a park with a ball, 10 tries on the DJI. Fails stay in. |
| 5:00 | **Making it real in the game.** Time-lapse of the build, the broken first versions, the fix, the first clean render in the stadium. |
| 8:00 | **The reveal to Mikey** (in his garden): Harry plays the 3D clip on a laptop or phone. Mikey's first reaction, untouched. |
| 9:30 | **Mikey reads the AI's name and the steps out loud.** Deadpan. |
| 10:00 | **Mikey defends** while Harry tries the move, without being told which move is coming (he has seen it now, so do this BEFORE the reveal if possible, see section 3). |
| 12:00 | **Mikey tries it himself.** |
| 13:00 | **The verdict:** Mikey scores the name, the look, "would it work in a match". Harry: "if this gets 10,000 likes, it goes in the game." |
| 13:40 | End card, "Follow for more." |

## 3. Filming list

| # | Shot | Camera | Film time | Note |
|---|---|---|---|---|
| K1 | Harry asks Claude to invent 5 moves (screen) + facecam | OBS | 20 min | the real chat, once, Saturday morning |
| K2 | Intro to camera | DJI | 10 min | |
| K3 | Harry tries the move with a ball | DJI tripod, side-on, 4K 60 fps | 30 min | also the source for route B |
| K4 | **Mikey defends first, before he sees the clip** (so he truly does not know) | DJI wide + phone | 20 min | the comment ask |
| K5 | The reveal: Mikey watches the 3D clip on the laptop | DJI on Mikey's face, phone on the screen | 20 min | do not tell him anything first |
| K6 | Mikey reads the name and steps, tries it, verdict | DJI | 30 min | |
| K7 | Thumbnail stills: Mikey flat face, Harry laughing | DJI stills | 5 min | |

Green screen: not needed. Mikey needs a lapel or phone mic outside (wind). About 2.5 h of filming in total.

## 4. Title and thumbnail

1. **AI Invented a Skill Move That Doesn't Exist. So We Put It in Our Game.**
2. **I Asked Claude to Invent a New Skill Move (Mikey Was Not Impressed)**
Thumbnail: the 3D player mid-move on the LEFT with the AI's name in 2-3 words, Mikey's flat face on the RIGHT.
Real 3D frames only, marked as our game.

## 5. Timeline

| When | Who | What |
|---|---|---|
| Sat 09:00 | Harry | K1 (Claude invents the moves) + K2. Picks the move. 30 min |
| Sat 09:30 | Harry | K3, 10 tries on the DJI, upload. 40 min |
| Sat 10:00-15:00 | Claude | Route A and route B clips, overlap checks, stadium renders, 4 camera angles, the frame strip |
| Sat afternoon | Harry + Mikey | K4 then K5-K7 at Mikey's (about 1.5 h) |
| Sat night-Sun 08:00 | Claude | Cut v1, thumbnail lab, upload copy |
| Sun 10:00 | Harry | Notes on cut v1 (45 min) |
| **Sun 18:00** | Harry | **Post** |

Saturday is also the Premier League past-and-present post day. If the weekend is too full, film K4-K7 Saturday and
post Sunday as planned, but move the skill clip work to Friday night.

## 6. Open points

- Which Claude invents the move on screen: claude.ai or Claude Code? Recommended: claude.ai, it reads well on camera.
- The move only becomes a match button if Mikey and Harry want it in the game; that is a normal build later.
