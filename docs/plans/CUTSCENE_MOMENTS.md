# Cut scenes in stories: the rule and the library (job I, 28 Nov 2026)

Harry, 28 Nov 2026:
- "We also need to make sure we are making cut scenes where relevant."
- "Every story should have a couple cut scenes at least, even if that's a cut scene of you driving whilst on the phone."
- "It's not always cut scenes. It can actually be more so 3D scenes where you're talking to someone. Sometimes the options you pick will lead to different cut scenes."
- "Don't stop the cut scenes. Cut scenes are still big. When you get to certain points, the 3D scenes can transition into cut scenes."

## How it plays

1. **Talks are live 3D scenes** (job H: the person in the real place, the camera on whoever talks).
   A cut scene is never a conversation.
2. **At the key moment the talk turns into a cut scene**: a choice, a reveal, an ending. Same place, same
   people, the camera takes over (no cut to black), then back to the story (the outcome text, the next
   beat). See "The hand-over" below.
3. **Different answers lead to different cut scenes.** "Take the watch" plays him pressing it into your
   hand; "Don't turn up" plays you driving past the ground.

## The rule (checked by `npx tsx scripts/life/cutscene-check.mts`, both counts must print 0)

- Every story has **at least 2** cut scenes.
- Every story with real choices has **at least one decision where 2 or more different answers each lead
  to a DIFFERENT cut scene.**
- Never change story text to fit a cut scene. Tag the moment instead.

## Where the field goes

`"cutscene": "<id>"` (ids below; the story checker fails an unknown id):

| Where | Plays | Use it for |
|---|---|---|
| an **outcome** (`talk.ends.<end>[i]`, `choices[i].outcomes[j]`, a promise's `kept`/`broken`) | after the choice, before the outcome's text | **the main way**: one per answer, a different scene for each answer of the key decision |
| a **reply** (`talk.nodes.<n>.replies[i]`) | after the reply, before the next line (an outcome's own wins) | an answer that leads on to more talk |
| a **beat** (`beats[i].cutscene`) | as the beat opens, before its talk | the opening of a story (a phone call: the drive; a text: the sofa) |

Every answer of a decision that has an ending with `"if"` variants: tag each variant the same.

## Which scene fits which moment

Everyday scenes (short, 4 to 11 s, nothing to press):

| id | Scene | Fits |
|---|---|---|
| `cs-drive-call` | Driving, on the phone (hands-free, the call's first line as a caption) | a call you take or make; "ring him"; a phone-call beat's opening |
| `cs-drive-past` | Driving past the ground, not stopping | "don't turn up", "leave it", "say nothing", a no, walking away |
| `cs-car-park` | Pulling into the training ground car park, bag in hand | going in early, turning up, "I'll be there", getting it sorted |
| `cs-dressing-room` | Walking into the dressing room, the lads look up | facing the squad, an apology to everyone, a first day |
| `cs-sofa-text` | On the sofa at home, a text on the phone (its first line as a caption) | a text you send or get, staying in, thinking it over; a text-thread beat's opening |
| `cs-canteen` | The canteen table, a mug pushed across, a nod | sitting with someone, making up, lunch |
| `cs-pub-corner` | The pub corner, a drink pushed across | a pint, buying the round, an old team-mate |
| `cs-tunnel` | The tunnel before kick-off, the breath | playing anyway, a big game, a promise kept on the pitch |
| `cs-physio-room` | The physio room, a look at the knee, a hand on the shoulder | an injury, playing through it, owning up to the pain |
| `cs-doorstep` | Someone walks up to your door, a handshake | going round, someone turning up, an apology at the door |
| `cs-kit-room` | The kit man hands you a shirt, you hold it up | the kit man, a shirt, your name on a peg |
| `cs-bench` | On the touchline: the gaffer sends you on | going on as a sub, taking the chance |
| `cs-park-walk` | A walk side by side, you both stop | family, a partner, a pal; a hard thing said walking |
| `cs-hand-over` | He presses something into your hand (a watch, a medal) | taking a gift or an heirloom, being trusted |
| `cs-handshake` | He comes over, a handshake | yes, a deal, making up, thanks |
| `cs-quiet-moment` | People standing quietly, heads bowed | a farewell or a funeral: only people standing quietly, never acted out, nothing said; no real tragedies ever |

The big ones (for the moments that deserve them; at most one per story):

| id | Scene | Fits | Built |
|---|---|---|---|
| `cs-anthem` | The line-up on the halfway line, the anthem | a first cap, a call-up | real |
| `cs-legend-handshake` | The legend walks up in the tunnel and shakes your hand | meeting a club legend, his blessing | real |
| `cs-number-retired` | You hold your framed shirt up on the pitch, the chairman beside you | your last home game, your number retired | real |
| `cs-testimonial-walkout` | The walk-out with your family beside you | a testimonial or charity game | real |
| `cs-guard-of-honour` | Both teams clap you down the guard of honour | a title, a farewell | real |
| `cs-trophy-parade` | The squad on the open-top bus in the street by the ground, the trophy up | a title, a cup | smallest: the bus is parked (no route through town), one street, the crowd are simple figures |
| `cs-statue-unveiling` | You pull the sheet off your statue | your statue | smallest: a simple bronze figure (not your own body and face), the sheet drops rather than slides as cloth, the street stands in for the stadium front |

## When a big one is used

Only where the story is about that moment: a first cap (`cs-anthem`), meeting a legend
(`cs-legend-handshake`), a last game or a title (`cs-guard-of-honour`, `cs-number-retired`,
`cs-trophy-parade`), a testimonial (`cs-testimonial-walkout`), the statue (`cs-statue-unveiling`). On
the ending outcome that pays the story off. Everyday answers get everyday scenes.

## The hand-over (talk → cut scene, no cut to black)

The live talk is a script on the same director and sets as the cut scenes, so the hand-over is exact
(`lib/star/cutscene/handover.ts`):
- `talkFrame(talkScript, t)`: where each person stands at that second and which shot is up;
- `withHandover(cutScene, frame)`: the cut scene starts on that frame (the talk person plays the other
  man: same id and role, so the same look), the talk's own shot first with its move carried on, then the
  camera glides into the cut scene while the people step to their marks. A cut scene in another place
  (the drive after a talk in the canteen) cross-fades instead.
- The screen (`components/star/life/StoryCutscene.tsx`) fades the cut scene in over the talk (the same
  picture) and out over the screen it leads to. Never black.

## Tagging new stories (C1 English clubs, C2 European nights and last seasons)

1. Write the story as usual.
2. Pick its key decision (the turn of the story). Give each of 2 or 3 answers' outcomes a **different**
   `cutscene` from the tables above.
3. A phone call or a text that opens the story: `"cutscene": "cs-drive-call"` / `"cs-sofa-text"` on the
   first beat.
4. A big moment: the big scene on the ending that pays it off.
5. Run `npx tsx scripts/life/cutscene-check.mts` (both counts 0) and the story checker.
   `python3 scripts/life/cutscene-tag.py` tags any untagged story by its words (a first pass, then read
   it: it matches words, it does not read the story).

## The library in code

- ids and words: `lib/star/cutscene/storySceneIds.ts` (the checker reads it)
- the scenes: `lib/star/cutscene/storyScenes.ts` → `generateScript` → `storyBeats.ts` (beats + plans)
- new sets: car, lounge, canteen, pub, street (`presets/locations.ts`, `locations3d.ts`); new props: car,
  bus, statue, sheet, frame, mug, watch (`props3d.ts`)
- the Scene Editor and the 3D Area list them (`sceneList.ts`, "Story: …"); the bench plays one with
  `/star-3d-bench-dev/scene?scene=director&fixture=<id>`
- stills: `docs/plans/story-world-shots/I-*.png`
