# How each conversation is shown (job H, 28 Nov 2026)

Harry, 28 Nov 2026: *"every convo (or a lot of them) should be in 3D with a real person, or at
least 50/50; maybe some can happen while scrolling your phone or on a call then leading to stuff;
maybe some can be screens, like the manager asking you to play left back and it being a game thing."*

Stories stay OFF in real careers (`lib/star/life/flag.ts`). Nobody has seen any of this on a phone yet.

## 1. The stage word on every beat

Every beat in `lib/star/life/book/arcs/*.json` now has `"stage"`: `3d`, `phone` or `screen`
(a screen beat also has `"gameScreen"`). No story text changed. Made by
`scripts/life/stage-tags.mjs` (rules and the hand-picked lists are in it; run it to see the counts).

| Stage | Beats | Share | What it means |
|---|---|---|---|
| 3d | 362 | 52% | Face to face with the person in a 3D place |
| phone | 205 | 29% | A call, a text, a post, a letter or photo sent to you (some lead into a 3D meeting) |
| screen | 128 | 18% | A game screen |

Screens: game 45 (the beat opens a real game, already built), match 25 (a moment mid-match, over
the scoreboard), tactics 20, team-sheet 20, contract 18.

The checker (`validateArcs.ts`) knows the words: a known stage, a game screen only on a screen
beat, a call/text/post always `phone`, `game` only where a reply opens a game, and a board/sheet/
contract effect only on its own screen.

## 2. Game screens (real)

`components/star/life/GameScreens.tsx`, behind the talk on a `screen` beat.

| Screen | Shows | Real effect an ending can carry |
|---|---|---|
| Tactics board | The gaffer's magnets, the gap he wants filled, an arrow from you to it | `playAs: { pos, matches }` → `career.playAs` (the field the matchday screen, simMatch and the team sheet already read) for that many club matches, then back (`life.pa` counts down after each match) |
| Team sheet | The sheet on the door, your line from the real `selectionFor` | `pick: { as: "start" \| "bench", matches }` → `life.pick`; `selection.ts` reads it first (an additive check: only a story sets it) |
| Contract sheet | Your real `career.contract`; an offer in red pen, the old figure struck through after | `contract: { years, wagePct }` → `career.contract.seasonsRemaining` and `wage` |
| Match | The pitch, the scoreboard, the minute read from the beat's words | none of its own |

Wired so far: left back (`oop-1-ask` yes → LB for 1 match; `oop-1b-choice` keep → LB for 3),
the team sheet (`tsh-1-dropped` → bench 1; `tsh-4-back` → start 1), the last contract (`lct-1` →
1 year, wage −25%). The other 56 board/sheet/contract beats show their screen with the story's own
effects; each can take an effect the same way.

Playable: `/star-life-dev` → "How each talk is shown" (four buttons, any beat, the line showing
what really changed; "Saturday" plays a match and counts the board and the sheet down).

## 3. Every scene in FULL 3D (Harry, 28 Nov: "just needs everything to be in FULL 3D")

No flat drawn scenes anywhere (the drawn places of the morning are deleted; the empty garden and
stadium stills are no longer used as stand-ins). The place word picks the real 3D AREA
(`lib/star/life/places.ts`), each an existing 3D system imported read-only:

| 3D area | Places | What it is |
|---|---|---|
| The cut-scene director's sets (`talk3d.ts` + `TalkWorld3D.tsx`) | training ground, park pitch, dressing room, tunnel, the stadium, the office (not the manager), the garden | he walks up to you, the talk camera, the hand-over to a cut scene |
| `Office3D.tsx` | the manager in an office | the live talk stage that already existed |
| `Home3D.tsx` (+ its living house `houseLife`, visitors from `dayPlan`) | your house (living room, kitchen, bedroom, front door, hall, a mate's house) | the person comes in as the house's own visitor; you walk up to him (`tapThing`) |
| The world kit (`world3d/testScene.ts`): the compound grounds, its canteen and reception rooms, the gym | training-ground car park and gate, canteen, reception / corridor / stairs, the gym | the person is one of the place's people; you walk up to him (`tapId`) |
| `Drive3D.tsx` | in the car, the road | you in your car on the road |

- **Calls, texts, letters, posts** show you in the 3D place you are in when it reaches you (the
  house, the car, the compound…) with the words over it.
- **Video calls** (20): it rings over YOU in the 3D place you are in (your car on the drive's road,
  or your house), then the caller fills the phone as a real 3D person in his own place (the
  director's set: an office for the agent, the training ground for the club's people, outside his
  house for family), your camera's tile in the corner ("You, in the car"). One 3D picture at a time:
  the game shares one 3D renderer, and a second live 3D view in the corner stole his picture (seen
  28 Nov: him tiny in the corner, black behind the words). Stills: `H-video-call-ringing-in-the-car.png`,
  `H-video-call-driving.png`.
- **At the house**, the house's own camera sits high behind you, and on an upright phone a seated
  guest landed at the frame's edge, under the words. The talk now swings that camera round, lower
  and wider, through the house's own view hook (the 3D Scene Editor's `setEdit`; Home3D untouched),
  and raises the picture so the middle sits above the words. Seen working (`H-home-talk.png`: your dad
  over your shoulder), but 1 of 4 runs framed nobody: the camera eases while it is measured.
- **Women** (mum, partner, sister, the physio, the reporter, the kid fan, the neighbour) have no 3D
  body yet: their scenes show the real 3D place with you in it, without her (70 in-person scenes),
  and their calls stay voice calls.

`tests/star/lifePlaces.mts` fails if any scene would show a flat drawn backdrop, if a place word
has no row, or if the garden shows for anything but the garden; it prints the scenes per 3D area
and every place with no 3D area yet (shown with no picture, never drawn):

| No 3D area yet | Scenes | Needs |
|---|---|---|
| Outside the stadium (its car park, turnstiles) | 16 | the stadium from outside |
| The kit room / boot room | 14 | a room in the compound building (the compound chat) |
| A café / shop | 9 | a high-street café |
| A street | 8 | a town street (the drive's road could stop in one) |
| The physio room | 8 | a room in the compound building |
| The team hotel | 7 | a hotel room and lobby |
| A pub / social club | 6 | a pub room (the one casino beat could use Casino3D) |
| The team coach | 4 | the coach's inside |
| The players' lounge | 3 | the stadium's lounge |
| A yard / kart track | 3 | an outdoor yard |
| A ward | 2 · a studio 1 · a hall 1 | those rooms |

## 4. The hand-over to a cut scene (Harry: "the 3D scenes can transition into cut scenes")

Job H owns the talk stage and the places; job I owns the cut scenes and when they play. The seam,
built (`talk3d.ts`):

- `withCutScene(talk, cutScript)`: a cut scene written for the SAME set with the same two people
  ("you" and the person's own id) is appended to the talk's script, so one director plays both:
  nobody is rebuilt or moved, no black, and the cut scene's first camera BLENDS from the talk camera.
- `TalkWorld3D cutScene` prop: jumps the clock to the cut scene and plays it; `onCutDone` after.
- A beat cut scene: pass it when the beat opens and set `cutScene` at the moment. A choice cut
  scene: pick the script by the answer (different answers, different cut scenes) and set `cutScene`
  once `picked`. StoryScreen's `demoCut` shows the choice one with a stand-in (the beat library's
  handshake) on `/star-talk3d-dev` → "Talk → cut scene".
- Stills: `H-transition-the-tunnel-before.png` (the talk, over his shoulder at you) and
  `H-transition-the-tunnel-after.png` (1.6 s on: the cut scene's own camera, same tunnel, same two men).

**What job I must do** (H did not write any cut scene): write the story cut scenes for each set
(at least 2 a story), with cast ids "you" and the person's id and no `place` tracks at their start;
choose which plays per beat / per answer; call `withCutScene` and set `cutScene`. For the office
(Office3D, a different engine) a hand-over needs a director office scene in place of Office3D for
that beat, or a fade: the office stage is not the director.

## 5. Still missing, and from whom

| Gap | Today | Needs | From |
|---|---|---|---|
| Women have no 3D body | Her place in 3D with you in it, not her (70 scenes) | A woman's body: SAME skeleton and clip names (so Npc and the gym poses work), RUL-3D-005 | us, new files (the 3D world chat, 28 Nov: "go ahead") |
| His own look | Cast from his role's presets by his id (the same man every time; Sol reads younger than 60) | `castAll` (`cutscene/casting.ts`) keeping a `look.people` the script passes | the cut-scene owner |
| Talking at the house | The visitor is asked for by the test page's `?visit=crowd1` (the house's own switch); in a real career he is not there | Our own talk stage (below) placing him, or a day-plan visit a story can ask for | us: `lib/star/world3d/storyStage.ts` (new) |
| The rooms above | No picture | A 3D room each (table above) | us, new files (recipe below) |
| Talk lines wait for the walk | The words show while he is still walking | Telltale's "asking" delay set from `talk.intro` | job H, next |
| Office framing | Office3D's own shot puts his face mid-screen, under the words | A phone shot in Office3D (not edited here) | the Office3D owner |

### The 3D world chat's answer (28 Nov): we build these, in new files

It is not building a talk stage, people at spots, new rooms, rain, a family house or a woman's body.
- **Talk stage / a person at a spot**: start from `world3d/interact.ts` (`talkSpot(him, hisYaw, you)`,
  `personCard()`), `world3d/npc.ts` (`Npc`, `NPC_WALK`, `BODY_R`), `houseLife.ts startLife()` (named people
  in rooms); WRAP Office3D's two-shot camera, don't edit it. The camera hand-off to the cut-scene
  director goes in our own `lib/star/world3d/storyStage.ts`.
- **New rooms off reception** (kit room 14 scenes, physio room 8): copy the reception/canteen shape.
  ONE small additive commit may widen `RoomId` in `world3d/roomsPlan.ts` and add a door in
  `receptionSolids`; each room's build goes in a NEW file (`roomsPlace.ts buildRoom()` is the model).
  Keep it under its budget in `lib/star/places/placeBudgets.json` (`node scripts/size-guard.mjs`) and
  add it to `lib/star/places/placeList.ts` so it loads only when unlocked.
- **Rain**: an on/off overlay in its own file. **A family house**: a small-tier look in a NEW file
  in `lib/star/home3d`.
- Hands off (being edited now): the all-unlocked test career and its sweep of every place (small
  fixes across world3d, transitions and places), and the start screen / main menu (`lib/star/loading/`,
  the boot intro). If the sweep changes a file we use, it notes it in `docs/handoffs/world3d-for-stories.md`.

## 6. The newest 3D world, merged (28 Nov, last merge of origin/Harry and origin/main)

Merged last at the end of job H (origin/Harry: the start screen and main menu; nothing of ours
changed). Used, read-only: the compound's walk-in canteen and reception rooms (fuller canteen, real ceilings,
the reception sofa), the house's lobbies and real front door with its living visitors, the drive
(now with real English neighbourhood streets: the video call rings over them) and the people's new walks and faces. The transition
clips' three new sets (your drive, your bay at the training ground, your front door) have talk spots
in `talk3d.ts`, but no story place points at them yet: the car park and the front door stay in the
bigger compound and house areas.

## 7. Tone words can't crash a story again

Three tone words ("curious", "funny", "warm") had no colour and crashed the story player. Every
story now uses only the game's ten (humble, calm, confident, fiery, honest, lie, kind, cold, brave,
reckless: `decision.ts TONE_LOOK`), and `validateArcs.ts` fails any other tone anywhere in a story
(a choice, a talk reply, an outcome). `tests/star/lifeArcs.mts` checks the rule catches one.

## 8. Not done

- Stories in real careers: still off.
- No phone playtest of any of this: the stills in `docs/plans/story-world-shots/H-*.png` are from a
  headless browser at 390x844 with a software 3D renderer (made by `scripts/life/talk3d-shots.mjs`).
