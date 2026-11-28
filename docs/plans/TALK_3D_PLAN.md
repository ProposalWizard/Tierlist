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

## 3. Where each talk happens (Harry, 28 Nov: "I don't know why there's just this image of a tree on 95% of the stories")

The tree came from `stillFor()` in StoryPlayer.tsx: every beat not in a stadium fell back to
`bg-garden-dusk.webp`. Now every talk is shown in the place its words name (`lib/star/life/places.ts`):

| Shown as | Talk beats | How |
|---|---|---|
| The training ground | 219 | 3D set (the cut-scene director's), else drawn |
| Your living room | 44 | drawn |
| The car park | 41 | drawn |
| The ground (stadium) | 39 | 3D set |
| The dressing room | 30 | 3D set |
| The office | 28 | Office3D (the manager) / 3D set |
| The tunnel | 21 | 3D set |
| Inside the club 17 · kit room 17 · physio room 15 · kitchen 13 · canteen 12 · café 11 · hotel 10 · street 9 · park pitch 9 · pub 6 · front door 6 · yard 5 · team coach 5 · car 4 · hall 3 · ward 2 · bedroom 1 · studio 1 · garden 1 | | drawn (the park pitch: 3D set) |

`tests/star/lifePlaces.mts` fails if more than 5 beats show a place their words do not name (today: 0)
or the garden for anything but the garden, and prints the table above. `training:corridor` (176
beats, the writers' word for "at training") is shown as the training ground.

- **3d beats**: 162 get a real 3D person in a real 3D set; 212 are drawn (no 3D set for that place,
  or a woman: no woman's 3D body yet). Drawn places (`PlaceScene.tsx`) have the person in them,
  walking up to you, or already behind the canteen hatch.
- **The manager in his office** plays on the existing live talk stage, `components/star/Office3D.tsx`
  (Harry: "build on THAT"), read-only: the camera follows whoever talks.
- **Everywhere else in 3D** (`talk3d.ts` + `TalkWorld3D.tsx`): the same stage pattern and camera rule
  (over your shoulder at him while he talks, over his at you when you answer), on the cut-scene
  director's sets. He walks up to you first (Den: across the training ground, from 5 m away).
- **Video calls** (`VideoCall.tsx`): a call from someone close when you are driving or at home: his
  face fills the top, you small in the corner with the car or your living room behind you. 33 of 82
  calls; plain voice calls and texts for the rest.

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
| Women have no 3D body | Their beats are drawn (88 of the 3d beats) | A woman's body and heads on the people layer | the 3D / people chat |
| His own look | Cast from his role's presets by his id (the same man every time; Sol reads younger than 60) | `castAll` (`cutscene/casting.ts`) keeping a `look.people` the script passes | the cut-scene owner |
| The house, the canteen, the car, the pub in 3D | Drawn | 3D places (the house is Home3D/houseLife: another chat's) exposing "two people talk here" | the Home3D chat; a new place for the rest |
| The compound | The director's training ground | The compound place (not on this branch yet) | the compound chat |
| Talk lines wait for the walk | The words show while he is still walking | Telltale's "asking" delay set from `talk.intro` | job H, next |
| Office framing | Office3D's own shot puts his face mid-screen, under the words | A phone shot in Office3D (not edited here) | the Office3D owner |

## 6. Not done

- Stories in real careers: still off.
- No phone playtest of any of this: the stills in `docs/plans/story-world-shots/H-*.png` are from a
  headless browser at 390x844 with a software 3D renderer (made by `scripts/life/talk3d-shots.mjs`).
