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

## 3. 3D talks (the smallest real version, built)

Built without touching another chat's files: `lib/star/life/talk3d.ts` writes a two-person talk
script for the **cut-scene director** (`lib/star/cutscene/`, imported, not edited);
`components/star/life/TalkWorld3D.tsx` plays it in Telltale's `world` slot. Over your shoulder at
him while he talks; over his at you once you answer; each half loops. If 3D fails, the beat falls
back to its still. Test page: `/star-talk3d-dev` (five 3D beats, a phone call leading into a 3D
meeting, and the left-back board).

### What it does NOT do yet, and who it needs

| Gap | Today | Needs | From |
|---|---|---|---|
| Women have no 3D body | A woman's beat (mum, partner, sister, physio, reporter, the kid fan, the neighbour) keeps its 2D still (`NO_3D_BODY` in talk3d.ts). About a quarter of the 3d beats | A woman's body and heads on the people layer (`lib/star/people3d.ts`, `lib/star/people/presets.ts`) | the 3D / people chat |
| His own look | He is cast from his role's presets by his own id (the same man every time), not his pool look (Den's `trk-old-physio`) | `castAll` (`lib/star/cutscene/casting.ts`) to keep a `look.people` the script passes in: about 3 lines | the cut-scene owner |
| The house | Home beats use the director's garden set | A director set for the lounge/kitchen, or a talk mode in the house | the Home3D / houseLife chat (do not touch their files from here) |
| The compound | Training-ground beats use the director's training-ground set | The compound place (`lib/star/world3d/compound*`) exposing a "two people talk here" spot | the compound chat |
| Walking up to you | Both already standing | The walk (`people/life.ts`, stride) and cut-scene timing | the walk chat |
| Lips to his words | The mouth moves on a timer | Recorded lines per beat (voice.ts) fed to the speak track | voice work, later |
| Grey world, he stays in colour | Off for 3D (Telltale `keepColour`) | A second pass or a mask in the director | the cut-scene owner |
| A phone that cannot run 3D | Falls back to the still | Nothing more | – |

## 4. Not done

- Stories in real careers: still off.
- No phone playtest of any of this: the three stills in `docs/plans/story-world-shots/H-*.png` are
  from a headless browser at 390x844.
