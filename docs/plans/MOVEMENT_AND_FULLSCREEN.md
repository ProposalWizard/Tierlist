# Walking and full screen in every 3D place (3 Dec 2026)

Harry asked for three things:

1. "When you get to the training compound, you can't even click to move anymore. And that happens in quite a few
   areas." Tap to move must work in every walk-around place.
2. "I don't want any area like this to not be full screen ... The only thing that can probably change is the angle
   of the camera." Every 3D area and every 3D drill fills the phone.
3. "Having some drills be fully first person, over the shoulder, wider." One shared camera choice for drills.

**The ruling** (now in `.claude/skills/ui-house-style/SKILL.md` and `docs/3D_HANDBOOK.md`, rule 12): every 3D
area is full screen; only the camera angle changes.

Nobody has tried any of this on a real phone yet. Everything below was checked in a desktop browser made to act
like a phone (390 x 844, touch on), with software 3D.

## 1. What was broken

Measured with `scripts/star-sandbox/tap-to-move.mjs` before the fix. Each place gets one floor tap, eight taps all
over the picture, a slow press (held 0.9 s), the keys and the on-screen stick.

| Place | Taps that walked you (of 8) | Slow press | Keys | Stick |
|---|---|---|---|---|
| Compound after the drive (Skip) | 3 | no | no | none on screen |
| Compound gym (through its door) | 0 | no | no | none on screen |
| Reception | 5 | no | no | none on screen |
| Canteen | 3 | no | no | none on screen |
| Story room (kit room) | 7 | no | no | none on screen |
| Your house | 0 | yes | yes | yes |
| 3D shop | 6 | no | yes | yes |

Four causes:

1. **A tap on a wall, the sky, a roof or far floor did nothing.** Every place only walked you when the finger landed
   on floor it could path to. In the gym and the house, after one walk you face a wall, so every later tap failed.
2. **A press longer than 0.6 s was not a tap.** A careful thumb on a phone often holds that long.
3. **The compound, its gym, reception, canteen and the story rooms had no stick and no keys.** One missed tap and you
   had no other way to move.
4. **Standing at a thing trapped you.** Under the pull-up bar or at a counter, the thing's tap area filled the
   picture, so every tap opened its card again.

Two more were found while checking the fix. First: just out of the car after the drive, you stand on a spot the map calls
blocked (beside the car). The keys and the stick refused to move you off it, so after the drive they did nothing.
Second: just out of a door (back out of the gym or the canteen), you stand on the door's own spot. The door's tap
area filled the picture, so 4 of 8 taps re-opened the door's card instead of walking you.

## 2. What changed

- **A tap always walks you that way** (`lib/star/tapWalk.ts`: `tapFloorPoint`, `reachableToward`, `walkToTap`). No
  floor under the finger: you walk 12 m that way (8 m in a story room). Floor further than 40 m (60 m in the
  compound): pulled in to that. No way to the point (inside a building, past a fence): you walk to the nearest floor
  on the line back towards you. Used by the compound places, the story rooms, the garden and the house.
- **A press up to 2.5 s is still a tap** (`TAP_HOLD_MS`), in the compound places and the story rooms. It was 0.6 s.
- **The stick and the keys everywhere** (`lib/star/world3d/stickWalk.ts`). The same stick as the garden and the shop,
  bottom left. W A S D and the arrows too. Up on the stick is the way the camera looks. Pushed right over, you jog.
  You walk on the same legs and round the same walls as a tap. Added to the compound, its gym, reception, canteen,
  the home gym and all 12 story rooms. It hides while a card, a gym set or the drive's arrival has the screen.
- **The stick can walk you off a blocked spot** (`clearLeaving`), so it works straight after the drive.
- **At a thing, a tap away from it is a walk.** "At it" means beside its tap area or on one of its own spots (a
  door's). A tap whose floor point is free floor walks you; a tap on the thing itself (floor point inside it) still
  opens it.
- **Full screen, no more 3D in a box:**
  - The manager's office talk (`components/star/relgames/BossChat.tsx`): was a 30% box, now the whole phone with the
    talk laid over the bottom.
  - The office moments (`components/star/ManagerMoments.tsx` `OfficeMoment`): was a 46% box, now full screen.
  - Left out of the squad (`components/star/LineupIntro.tsx`): his office was a 34% box in the card, now behind it.
  - The office camera: on an upright phone your own head filled half the picture. It now keeps the sideways view of
    a 3:4 picture (`lib/star/signing3dScene.ts`, office only; the signing scene is unchanged).
  - The training pitch's drill picker and a drill's pre-screen (`components/star/Training3D.tsx` `TrainingFrame`):
    was a dark page with a list, now the training ground edge to edge with the choices over the grass.
  - The 3D drills themselves, the crossbar challenge, the garden, house, shop, casino, street, compound and story
    rooms were already full screen.
- **The drill camera choice** (`lib/star/three3d/drillView.ts`, button `components/star/DrillViewButton.tsx`). One round
  camera button, top right. A tap goes Over the shoulder → Wide → First person and says the name for 1.4 s. The
  choice is kept per drill on the phone. Each drill says which views it allows. Two Touch, Keep-ups, Free Roam and
  Wembley: Over the shoulder and Wide only. The ball sits at your feet and to one side, and from your own eyes on
  an upright phone you never see it (seen on a still of Free Roam). Pace Sprint, Headers & Volleys (hidden for now)
  and the crossbar challenge: all three. Only the camera moves: no size, kick, rule or control changes. In
  First person your own body is hidden. Wide is 1.9 times further back on the same line and at least 4.2 m up.
  Test pages take `?view=first|shoulder|wide`.

## 3. Which places were checked after the fix

Run on 3 Dec 2026, 390 x 844, touch, software 3D. "Seen" = the script measured you moving.

| Place | How you got in | Taps that walked you (of 8) | Slow press | Keys | Stick | Before |
|---|---|---|---|---|---|---|
| Compound after the drive (Skip) | the drive's arrival, Skip | 8 | yes | yes | yes | 3, no, no, none |
| Compound gym | the compound's gym door | 5 | yes | yes | yes | 0, no, no, none |
| Compound reception | its door | 5 | yes | yes | yes | 5, no, no, none |
| Compound canteen | its door | 5 | yes | yes | yes | 3, no, no, none |
| Compound, back out of the gym | gym door in, back out | 7 | yes | yes | yes | not measured |
| Gym | straight in | 5 | yes | yes | yes | not measured |
| Story room: the café | the story opens it | 6 | yes | yes | yes | not measured (kit room: 7, no, no, none) |

The run also failed twice along the way, and both were fixed: after the drive the keys and stick did nothing
(0 moves; now 8 of 8 taps and all yes), and back out of a door only 4 of 8 taps walked you (now 7).

Not re-checked after the fix, because the machine ran out of memory (other builders' servers share it; the
browser or the dev server was killed again and again): the house, the garden, the street, the shop, the casino, the
other 11 story rooms, the home gym, the world kit lounge and garden, and the career chain
(`/star-drive3d-dev?career=1`: the drive, the compound, each door and back). Before the fix the house, garden,
street and shop already had the stick and the keys, and a first tap moved you in every one of them.

Pictures (390 x 844 at 2x): `docs/plans/fullscreen-shots/`.

| Picture | What it shows |
|---|---|
| `01-training-picker.webp` | The drill picker over the training ground, edge to edge (was a dark page). |
| `02-camera-over-the-shoulder.webp` | Free Roam, Over the shoulder (the drill's own camera, as before). The round camera button is top right. |
| `02-camera-wide.webp` | Free Roam, Wide: the same line, further back and higher; you, the goal and the keeper all in. |
| `02-camera-first-person.webp` | Pace Sprint, First person: your own eyes, your body hidden, the goal ahead. |
| `03-drill-two-touch.webp`, `03-drill-wembley.webp`, `03-drill-pace-sprint.webp` | The other drills, full screen. |
| `03-wembley-setup.webp` | A drill's pre-screen over the training ground. |
| `04-compound-1-before-tap.webp` → `04-compound-3-arrived.webp` | A tap on the forecourt at the compound: you walk 3.4 m towards it (measured: z 34.6 → 31.2). The stick is bottom left. |
| `05-gym-with-stick.webp` | The gym with the new stick. |
| `06-story-cafe-with-stick.webp` | A story room (the café) with the new stick. |
| `07-office-talk-full-screen.webp` | The manager's office talk, full screen, the talk over the bottom (was a box a third of the screen high). |

## 4. What is still weak

1. **Nobody has tried it on a real phone.** All of this is a desktop browser acting as a phone, with slow
   software 3D. How the stick and taps feel under a thumb is not known.
2. **"Taps that walked you" is 5 of 8 in the gym, reception and canteen.** The taps that miss land high on the
   picture (a far wall, the ceiling): you are already against that wall, so the walk is under 0.2 m and the check
   counts it as nothing. Not proved to be a bug; not proved fine either.
3. **The camera button sits over the drill's top line in Pace Sprint** (it hides the end of "3★ UNLOCKS ..."). Small.
4. **The crossbar challenge's three views were not seen.** Its first screen is the flat aiming view; the 3D views
   only show once a shot is in the air, and the still did not get that far. Reasoned only.
5. **The office's wider lens was seen once** (the office talk). The other two office screens (the office moments
   and "left out of the squad") use the same scene and the same code, but were not looked at.
6. **The training picker's backdrop is a drawn sky, hedge and grass**, not the 3D training ground. It is full
   screen, but it is a picture, not the place.
7. **The test pages show their own admin buttons** (the eye, the chat bubble, "ADMIN") over the game. They are not
   in the career.

## 5. How to check it again

```bash
npm run dev -- -p 3147 &
node scripts/star-sandbox/tap-to-move.mjs                     # every place, about an hour on software 3D
node scripts/star-sandbox/tap-to-move.mjs --only compound     # names containing "compound"
npx tsx tests/star/walkAndView.mts                            # the maths: taps, the stick, the three views
```

Read the "taps that walked you" column, not just "tap". One good tap is not proof.
