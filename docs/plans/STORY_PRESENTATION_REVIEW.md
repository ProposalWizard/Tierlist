# How stories are SHOWN: the review and the plan (job K, 28 Nov 2026)

Harry, 28 Nov: *"IT SUCKS. Every screenshot starts from the same look, there's barely any 3D scenes,
it's not using the new updated gym, training compounds, shops, driving, outside 3D areas, cut scenes."*
Later: *"Starting to look better already, just needs everything to be in FULL 3D."*

**The rule from now on: no flat drawn scene anywhere.** Every scene is a real 3D place. A place with
no 3D yet is put on a list with what it needs. It is never drawn flat.

**Where it stands (28 Nov, after jobs H, I and C2 were merged into this branch, with the newest 3D world):**

| Check | Result | How |
|---|---|---|
| Flat drawn scenes | **0 of 839** | measured: `scene-map.mjs --flat lib/star/life/places.ts` |
| Scenes in a real game area / on a director set / waiting for a 3D place | **641 (76%) / 99 (12%) / 99 (12%)** | measured: `scene-map.mjs` |
| Cut scene rule (part 3, point 5) | **passes**: 0 stories under 2 cut scenes, 0 without an answer that branches, 60 standalone cut-scene beats (60 needed) | measured: `cutscene-check.mts` |
| Tone words | **passes**: the story checker fails any tone with no colour | measured: `story-check-quick.mts` |

Part 1 is the review of what the game showed BEFORE H and I. It is kept as the starting point.
The numbers above are measured from the story files. The 95 new cut-scene tags and the 3 new
standalone beats (part 3, point 5) were NOT seen played: no stills were taken of them.

Stories are still OFF in real careers. Nobody has seen any of this on a phone. All pictures here are
from a headless browser at phone size (390 x 844) with a software 3D renderer, so 3D looks softer and
slower than on a phone.

Pictures: `docs/plans/review-shots/`. Check script: `scripts/life/review/scene-map.mjs`.

---

## 1. The five numbers (30 stories, 107 scenes, played on the story test page)

I played 30 stories on `/star-life-dev` at phone size, opened every beat, took one picture of each,
and graded every picture by eye. Contact sheets: `sample-sheet-1.webp`, `-2`, `-3`.

| # | What | Count | Seen or measured |
|---|---|---|---|
| 1 | Scenes that show **the same look** (the garden tree at dusk, or a plain dark card) | **82 of 107 (77%)**: the tree 38, the dark card 44 | seen |
| 2 | Scenes that show **a person** standing in the place | **0 of 107**. A name tag floats over empty scenery. 8 show a small drawn head, 8 an emoji in a purple circle (phone calls) | seen |
| 3 | Scenes that are **3D** | **0 of 107** | seen |
| 4 | Scenes in **a real game area** (the compound, the house, the gym, the car …) | **0 of 107** | seen |
| 5 | Scenes with **a cut scene** | **0 of 107**. Across the whole book: 0 of 216 stories, 0 of 703 beats have one. (Now, after job I: 775 cut-scene moments in all 237 stories; counted, not seen) | seen + counted |

The other looks: stadium at night 8, the dial screen's green strip 8, the chalk door 1.
The tree is shown for a car radio, a hotel at 2 am, a car park in the rain, a café, the stairs.

**Why:** `stillFor()` in `components/star/life/StoryPlayer.tsx` gives every beat that is not in a
stadium the same picture (`bg-garden-dusk.webp`). Across the whole book that is **560 of 703 beats**.

### Six typical bad ones

| | | |
|---|---|---|
| ![](review-shots/bad-1-kitman-on-pitch-two-is-a-tree.webp) The kit man on pitch two: a tree, a name tag, nobody there | ![](review-shots/bad-2-car-park-in-rain-is-a-tree.webp) "Sat in his car in the rain": a tree | ![](review-shots/bad-3-car-radio-is-a-tree.webp) Dad on the car radio: a tree |
| ![](review-shots/bad-4-hotel-2am-is-a-tree.webp) Team hotel, 2 am: a tree | ![](review-shots/bad-5-phone-call-is-an-emoji.webp) A phone call: an emoji in a purple circle | ![](review-shots/bad-6-canteen-moment-is-a-plain-card.webp) The canteen at six in the morning: a plain dark card |

---

## 2. What 3D the game already has (the inventory)

Each row: what it shows, who can be in it, can a story talk happen there TODAY, what is missing.
Pictures are `review-shots/area-<name>.webp` (taken from each place's test page; see part 6 for
the ones the machine could not take).

| # | Area | Picture | Who can be there | Talk there today? | Missing for a story talk |
|---|---|---|---|---|---|
| 1 | **Training compound grounds** (car park, gate, 3 pitches, stand, building front) | `area-compound.webp` | Coach, Den the kit man, 4 team-mates on routines | **Yes, nearly.** Tap a person: he stops, you walk up, he turns to you. A 3-seat bench | A talk camera; a way to start a story talk at a spot; the person a story picks |
| 2 | **Compound reception** (new today) | `area-compound-reception.webp` | Callum at the desk | Tap him: he says the next match | Any other person; a talk camera |
| 3 | **Compound canteen** (new today) | `area-compound-canteen.webp` | Chef or cook by club size, 3 team-mates eating, on chairs | Sit by a team-mate: the lunch card | The canteen lady as a story person (women: see 18) |
| 4 | **Gym** (club gym, and a home gym at every house level, new today) | `area-gym3d.webp`, `area-home-gym-villa.webp` | Club gym: one team-mate on a treadmill, not tappable. Home gyms: nobody | No | A second person; a talk spot |
| 5 | **Your house (Home3D)**: rooms, lobbies and the real front door (new today) | `area-home3d.webp` | 1-4 team-mates; day visitors (mate, chef, cleaner); a phone-call step | Tap a person: a card. Sofa seats. Day, night, morning light | Family people; a talk camera; a chosen person at the door |
| 6 | **Garden3D** | `area-garden3d.webp` | 3 team-mates on the bench, your horse | Only a strip of faces | Tap-to-talk; a talk camera |
| 7 | **Drive3D / the drive to training** (now on real English streets: the neighbourhood, `lib/star/neighbourhood/`) | `area-drive3d.webp`, `area-drive3d-call.webp` | Nobody in the car; a fan at a crossing | **Yes for calls**: agent / team-mate calls on the dash; job H's video calls ring over the drive | A passenger seat for talks; a cabin to sit in (job I's drive cut scenes use their own car inside) |
| 7b | **Transition clips** (new, 28 Nov): garden to your car, out at your bay, through your front door (`lib/star/transitions/plan.ts`, `cutscene/transitionSets.ts`) | `/star-transitions-dev` | You, your own car, clothes and house | Cut scenes only. Job I plays the doorstep at your own front door and the car park with your real car and its door | Off in the career (Settings → Transition clips) |
| 7c | **World map** (new, 28 Nov): area types, the map along the drive, the backdrop hook (`neighbourhood/worldMap.ts`, `docs/plans/WORLD_MAP_PLAN_2026-11-28.md`) | — | — | No | The hook to put a story's café, park pitch or away ground on the map (part 5, piece 6) |
| 8 | **Office3D** (the manager) | `area-office3d.webp` | The manager, sitting | **Yes: the one real live 3D talk.** The camera cuts to whoever talks | Only this room; other people |
| 9 | **Signing scene** | `area-signing3d.webp` | The manager | Same as the office | Other places |
| 10 | **Street3D** | `area-street3d.webp` | 1-6 random walkers | No | Tap-to-talk; a named person |
| 11 | **Barber3D** | `area-barber3d.webp` | Rico the barber, a waiting customer | Only the haircut | Talk lines |
| 12 | **Shop3D** | `area-shop3d.webp` | Nobody | No | Staff |
| 13 | **Casino3D** | `area-casino3d.webp` | Croupier, dealer, punters | Only the tables | Talk |
| 14 | **Season awards night** | `area-awards-night.webp` | Host, winners; guests are simple shapes | No (scripted) | Talk |
| 15 | **Ballon d'Or night**, **farewell** (guard of honour, ovation) | `/star-retirement-dev` | Host and finalists; both teams | No (scripted) | Talk |
| 16 | **Cut-scene director** (+ Scene Editor) and its **sets**: office, pitch, tunnel, dressing room, awards stage, press room, training ground, airport, garden | `area-tunnel-walkout.webp`, `area-cutscene-mentor.webp`, `area-scene-editor.webp` | Anyone, cast by role | It plays scenes; job H plays talks on it (`talk3d.ts`) | The sets are separate from the places you walk in |
| 17 | **Star Pass podium**, **3D phone**, **3D bench** (test shots) | `area-phone3d.webp`, `area-bench3d.webp` | Nobody | No | (not story places) |
| 18 | **People layer** | `area-people3d.webp`, `area-people-sheet.webp` | Walk, talk, sit, stand-up, nod, point, hug, handshake clips | — | **No woman's 3D body anywhere.** No phone-in-hand clip |

**Times of day:** compound and garden `day / sunset / night`; the house day, night, morning.
**Weather:** rain only in the drive and one cut-scene mood. No rain in any place you walk round.

---

## 3. The target: one model for how a story is shown

![A story is a row of scenes](review-shots/scene-flow.png)

1. **A story is a row of SCENES.** Every scene is 3D. There are five kinds:
   1. **Live 3D talk** in a real area, the Office3D way: the camera on whoever talks. The person
      walks up to you (Den across the training ground) or is already there (the canteen lady
      behind the counter, the gaffer at his desk).
   2. **Phone:** a text, a call or a FaceTime. You are shown in the 3D place you are (at the wheel
      in Drive3D, on your sofa in Home3D) with the phone. On FaceTime the caller is the real 3D
      person in his own 3D place (your mum in her kitchen), you small in the corner.
   3. **Game screen:** the tactics board, the contract, the team sheet. A real object in a 3D room
      (the board on the office wall, the sheet on the dressing-room door, the contract on the desk):
      the camera pushes in, then the screen works as a game screen.
   4. **Mini-game:** full screen (Den's hundred, the gym board, keep-ups). Back to the talk after.
   5. **Cut scene:** the director, same place, same people, the camera takes over.
2. **Scenes flow into each other:**
   - a talk turns into a cut scene at its key moment (no cut to black);
   - a cut scene can **stop and hand back to an optional live talk**: tap to speak, or let it play
     on. The talk is the live 3D talk (kind 1), never words inside the cut scene. Each answer can lead
     to a **different** cut scene;
   - a cut scene can **start on its own** from a game moment (you park at training, a goal in the
     23rd minute, the walk-out).
3. **Which area each kind of beat uses:**

| Place word in the story | 3D area | Count (703 beats, before C2; all 836 now: part 6) |
|---|---|---|
| `training:*`, `compound:pitch-*`, `club:pitch-two` | The compound grounds | 148 |
| `*:car-park`, `*:gate` | The compound car park (the drive arrives here) | 60 |
| `*:canteen` and "canteen / breakfast" words | **The compound canteen** (new) | 23 |
| `*:corridor`, `*:reception`, `*:stairs` | **The compound reception** (new) | 17 |
| `*:gym` | The gym (club, or your home gym) | 6 |
| `home`, `home:sofa`, `home:kitchen`, `home:bed`, `home:door` | Home3D: lounge, kitchen, bedroom, **the lobby and front door** (new) | 172 |
| `home:mums`, `home:dads`, a pal's house | Home3D at a smaller level, dressed as theirs | 9 |
| `*:office`, `*:boardroom` | Office3D | 59 |
| `driving`, `town:car` | Drive3D | 13 |
| `town:street`, `town:high-street` | Street3D | 8 |
| barber / casino / shop | Barber3D / Casino3D / Shop3D | 1 |
| `stadium:pitch` | The stadium (farewell bowl / director pitch) | 32 |
| `*:dressing-room`, `stadium:tunnel` | Director sets (3D stand-ins) until a real one exists | 63 |
| pub, players' lounge | Job I's new director sets | 9 |
| kit room, physio room, café, hotel, coach, ward, studio … | **No 3D yet: on the list in part 5, never flat** | 82 |

4. **Variety is guaranteed by rules, not luck:**
   - never two scenes in a row with the same backdrop AND the same camera (114 pairs share a
     backdrop today: each gets a different camera: over-the-shoulder, two-shot, walk-and-talk,
     wide-then-close);
   - time of day from the moment: arriving at training = morning, after a match = night, at home in
     the evening = evening (254 morning, 325 evening, 91 night, 33 day);
   - weather: a rain roll for outdoor scenes in autumn and winter (needs rain in the walk-around places);
   - who is around: the compound's routines keep team-mates walking past; the canteen has its three
     eaters; the house has its visitors.
5. **The cut scene rules** (Harry, 28 Nov; job I's `docs/plans/CUTSCENE_MOMENTS.md`, checked by
   `npx tsx scripts/life/cutscene-check.mts`):
   - a talk is a live 3D scene. **A cut scene is never a conversation**;
   - every story has **at least 2** cut scenes ("even if that's a cut scene of you driving whilst on
     the phone");
   - every story with choices has **one decision where 2 or more answers each lead to a DIFFERENT
     cut scene**;
   - **at least 1 story in 4** has a standalone cut-scene beat, with no talk, started by a game moment;
   - a cut scene plays in the 3D world build's own place where one exists (the compound canteen, your
     front door, your real car), never a copy;
   - never change story text to fit a cut scene. Tag the moment instead.

   Job C2's 21 new stories came in with no cut scenes. This job tagged them (job I's word tagger, then
   each of the 92 tags read and 70 corrected by hand: a lap of honour had "a doorstep visit", a shirt
   swap on the halfway line had "the kit room") and added 3 standalone beats (the kit man's goodbye,
   your last derby, the last away trip) to reach 60.

---

## 4. Storyboards: three stories under the target

Each row is one scene. "Area" pictures are from part 2.

### 4a. A hundred balls in the dark (the kit man)

| # | Beat | Scene kind | Area (picture) | Camera, time | Who | Cut scene / branch |
|---|---|---|---|---|---|---|
| 1 | b1 the offer | cut scene → 3D talk | Compound grounds, pitch two (`area-compound.webp`) | wide on the shed light, then walk-and-talk; dusk | Den walks up from the shed with the bag | Starts on its own as you walk to your car (`arrive:training`). "Feed me a hundred" → mini-game. "Not tonight" → cut scene: you in the car park, looking back at the light. "You wash the kit" → cut scene: he bags the balls alone |
| 2 | (game) the hundred | mini-game, full screen | Pitch two, the real match engine | — | Den counting | — |
| 3 | b2 the gaffer | 3D talk (dial) | Compound reception, outside the boot room (`area-compound-reception.webp`) | over-shoulder; morning | The gaffer; Den in the doorway behind | — |
| 4 | b2b ten fingers | cut scene → moment | Stadium (the goal), then the dressing room (`area-tunnel-walkout.webp`) | the goal, then an insert of the note in your boot; night | Den in the tunnel, ten fingers up | Cut scene starts from the match moment, with no talk |
| 5 | b3 Thursdays | 3D talk + mini-game | Compound grounds, floodlit (`area-compound.webp`) | two-shot on the van step; night, a rain roll | Den, two flasks of soup | "Bring your grandson" → a later cut scene |
| 6 | b4 the door | 3D talk + mini-game | **Kit room: no 3D yet** (part 5, piece 6) | insert on the chalk door | Den | Beat 94 → cut scene: he goes for the chalk |
| 7 | b5 last season | 3D talk | Kit room (no 3D yet) | over-shoulder; morning | Den at his coat hook | The promise "I'll be there" |
| 8 | b6 the night | 3D talk + mini-game + cut scenes | Stadium pitch with tables (`area-awards-night.webp` for the room look) | wide-then-close; night | 400 guests, Den in a suit | **Optional talk inside the cut scene:** the speech. Each speech → a different cut scene (the laugh / the quiet chairman's table). Crossbar mini-game |
| 9 | b6b the letter | phone/moment | Home3D, the front door (`area-home3d.webp`) | insert: the letter on the mat; morning | you | "Drive over" → cut scene in Drive3D (`area-drive3d.webp`), arriving at his shed |
| 10 | b7 your turn | 3D talk + mini-game | Compound grounds, pitch two | the same shot as scene 1, mirrored: now you hold the bag | the academy lad | Callback |
| 11 | b7b text from Den | phone text | Drive3D at the wheel, or the sofa | — | Den's picture message | — |

### 4b. The wages

| # | Beat | Scene kind | Area | Camera, time | Who | Cut scene / branch |
|---|---|---|---|---|---|---|
| 1 | wag-1 late | 3D talk | Dressing room (director set, `area-tunnel-walkout.webp` look) | wide-then-close; morning | The captain on the physio bench, the squad | "We train" → cut scene: the squad walking out onto the compound pitch. "No training" → cut scene: boots off, sat in silence |
| 2 | wag-2 staff | 3D moment | **Compound canteen at six in the morning** (`area-compound-canteen.webp`) | two-shot; early morning | The canteen lady with her own bread, the captain with an envelope | — |
| 3 | wag-3 bucket | cut scene → moment | Stadium outside / turnstiles (no 3D yet; until then the tunnel) | walk-and-talk | The girl fan and her dad with the bucket | Starts from the walk-out moment |
| 4 | wag-4 forum | 3D talk (dial) | Social club (job I's pub set) | wide-then-close; evening | Chairman, 300 fans, the buyer at the back, the reporter | Each answer → a different cut scene (applause / silence / the reporter writing) |
| 5 | wag-5 summer | cut scene → moment | Compound car park (`area-compound-arrive.webp`), the new sign | wide; summer morning | The girl fan, a FAN OWNER badge | — |

### 4c. The stopped watch (new story, job C1)

| # | Beat | Scene kind | Area | Camera, time | Who | Cut scene / branch |
|---|---|---|---|---|---|---|
| 1 | sw-1 corridor | 3D talk | Outside the heritage room: compound reception until a stadium heritage room exists (`area-compound-reception.webp`) | over-shoulder, insert on the watch; morning | The club legend on his chair | "Can I hold it?" → cut scene: the watch in your hand |
| 2 | sw-2 tea | 3D moment | Players' lounge (job I set) | wide on eight old men; evening | The old players | "Sit down" → cut scene: a cup pushed across. "Wave from the door" → cut scene: the empty chair |
| 3 | sw-3 the minute | cut scene → 3D talk | The goal (match), then the tunnel stairs (`area-tunnel-walkout.webp`) | scoreboard 23', then two-shot; night | The legend, out of breath | **Starts on its own** from a goal in the 23rd minute. Take it → hand-over cut scene. "It's yours" → he puts it back. "Wind it on" → close-up of the hands moving |
| 4 | sw-4 the lad | 3D moment | Compound canteen, seasons on (`area-compound-canteen.webp`) | two-shot; morning | The academy lad | "Give him the watch" → the same hand-over, mirrored |

---

## 5. The build plan

### 5a. What H, I and E already cover

**Update, 28 Nov afternoon:** H and I are finished and merged into Harry (and into this branch). H:
every story talk in full 3D on the newest 3D world, video calls ring over your real 3D place then show
the caller in his, house talks over your shoulder, and the tone check. I: cut scenes in the 3D world's
own places (the compound canteen, your front door, your real car and its door). So of the "must change"
list below: H (1) to (2) are done in `places.ts` (0 flat, real areas first); I (1) is done for the
canteen, the doorstep and the car park, and still open for the lounge, the pub, the street and the car
inside. Still not built by anyone: the camera variety rule (H 3), game screens opening from their 3D
object (H 4), and the cut scene that stops for an optional talk (I 2).

The table as first written (read from their worktrees, read-only):

| Job | Has built (WIP) | Fits the target? | What must change |
|---|---|---|---|
| **H** (stage words, places, 3D talk) | A stage word on all ~700 beats (3d / phone / screen); game screens (tactics, team sheet, contract, match) with real effects; a 3D talk on the director's sets (`talk3d.ts`); its newest WIP moves every place to a real area (house, compound canteen and reception, car) with 0 flat scenes; 3D video calls | **Mostly yes** | (1) Training beats use the director's training-ground SET: switch them to the real compound grounds. (2) The office uses a director office set: use Office3D (it already says so for the manager). (3) Add the camera variety rule and time of day. (4) Game screens should open from their 3D object |
| **I** (cut scenes) | 23 story cut scenes, a tag on outcomes / replies / beats, standalone cut-scene beats (58), the talk → cut scene hand-over with no black | **Yes** | (1) Its new sets (car, lounge, canteen, pub, street) duplicate real areas: play cut scenes in Drive3D, Home3D, the compound canteen and Street3D where they exist. (2) Not built: a cut scene that **stops for an optional talk** and branches |
| **E** (Story Book screenshots) | New screenshots for the new stories | Yes | Re-shoot once H and I land; the book should show the area name and the scene kind under each picture |

### 5b. The pieces, in order

Done (28 Nov): 1 (area part; camera and time of day still open), 2, 5 (calls and FaceTime ring in
your place; no phone-in-hand clip yet), 8 (canteen, doorstep, car park), and the cut scene rule
(part 3, point 5) over the whole book.

| # | Piece | Size | Who |
|---|---|---|---|
| 1 | **The scene map in the game**: every beat → scene kind + area + camera + time of day, from the place word and the beat kind (this job's `scripts/life/review/scene-map.mjs` is the first version; H's `places.ts` is the game's). One table | S (1 day) | H. **Area: done.** Camera + time of day: open |
| 2 | **The check in the tests**: fails on any flat scene, prints scenes per 3D area and the NEEDS list (this job's script; H's `tests/star/lifePlaces.mts` does the same) | S (½ day) | H. **Done** |
| 3 | **A talk stage for any walk-around place**: lift Office3D's two-person camera (talk / reply shots, who-looks-at-whom) into one helper the compound, the canteen, reception, the house, the gym and the garden can all call at a spot | M (2-3 days) | needs the compound and house owners' OK: their files are imported, not edited |
| 4 | **"Put this person at this spot"**: a hook in the world kit so a story places Den on pitch two or mum at your front door | S-M (1-2 days) | the 3D world chat |
| 5 | **Phone in your 3D place**: the phone over the live 3D place you are in, a phone-in-hand clip, the caller in his own place on FaceTime | M (2 days) | H (video calls started) |
| 6 | **The missing rooms**: kit/boot room and physio room off the compound reception (39 scenes), café (11), hotel (10), team coach (5), park pitch (5), away ground (4), yard (3), hall (2), ward (2), studio (1). Ordered by count. Reuse first: the hotel from Home3D's penthouse rooms; the park pitch from compound pitch 3; the away ground from the stadium in other colours | L (1-2 days a room) | the 3D world chat |
| 7 | **A woman's 3D body** (mum, the canteen lady, the physio, partners, reporters) | L | the people chat |
| 8 | **Cut scenes in the real areas**, not stand-in sets | M | I |
| 9 | **The optional talk inside a cut scene**: the scene pauses at a mark, shows "tap to speak" for a few seconds, plays on if you do nothing; each answer jumps to a different cut scene | M (2 days) | I |
| 10 | **Weather in the walk-around places** (rain on the compound and street) | M | the 3D world chat |
| 11 | **Retag all ~260 stories automatically**: run the mapper, write `scene` + `area` + `camera` into each beat (no story text changes), then the check; read the 82 NEEDS beats by hand | S (½ day) | H |
| 12 | **Re-shoot the Story Book** with the area and scene kind under each picture | S | E |

### 5c. Changes needed in other chats' files (listed, NOT made here)

1. `lib/star/world3d/testScene.ts` (compound chat): export a "stand this person at this spot,
   facing you" call and a "start talk here" call (pieces 3, 4).
2. `lib/star/world3d/roomsPlan.ts` / `roomsPlace.ts` (compound chat): add the kit/boot room and the
   physio room off reception (piece 6).
3. `components/star/Home3D.tsx`, `lib/star/world3d/houseLife.ts` (house chat): let a story put a
   named person (mum, dad, a pal) at the front door or on the sofa; a family-house look for a
   smaller house level (pieces 4, 6).
4. `components/star/Office3D.tsx`, `lib/star/signing3dScene.ts`: pull the two-person talk camera out
   into a shared helper, without changing how the office looks (piece 3).
5. `lib/star/drive3d/calls.ts`: a FaceTime picture on the dash for a 3D caller (piece 5).
6. `lib/star/cutscene/` (job I): an optional-talk mark in a script (piece 9); play in real areas (piece 8).
7. `lib/star/people3d.ts` / `human3d` (people chat): a woman's body (piece 7); a phone-in-hand clip.

---

## 6. The check, and what this job could not do

- `node scripts/life/review/scene-map.mjs` — every scene's kind, area, time and camera. Now (839
  scenes, 237 stories, after C2 and the 3 new standalone beats): **0 flat scenes, 641 in real game
  areas (76%), 99 on director sets (12%), 99 waiting for a 3D place (12%)**. The 99: kit/physio room
  45, café 14, hotel 11, park pitch 8, team coach 8, away ground 4, yard 3, studio 2, hall 2, ward 2.
  (Before C2: 549 of 703, 78%.)
- `--flat lib/star/life/places.ts` checks the game's own place table (H, merged): **0 flat**. H's
  earlier table failed with 203. `--strict` also fails while any NEEDS place is left.
- `npx tsx scripts/life/cutscene-check.mts`: 0 / 0 / 60 of 60 (part 3, point 5).
- `npx tsx scripts/life/story-check-quick.mts`: clean, with H's tone check (a tone the game has no
  colour for fails the check, so it can never crash the story player again).
- Area pictures: the machine is shared with other jobs and ran out of memory several times; the
  heaviest places were shot at 1x pixels and scaled up when 2x crashed. Any `area-*.webp` missing from
  the folder could not be taken; open its test page from part 2.
- Nothing here was seen on a real phone.
