# Plan: rebuild what was lost, and test Unreal / Unity (28 Dec 2026)

Harry's words: RUL-3D-018, RUL-TEAM-038. The builders' notes, with their exact
tuned numbers, are in `notes/`. Their code is mostly gone; the notes hold some of it.

## Rebuild, in this order
Every step: built on today's Harry branch, type check, its own tests, looked at in
real pictures, pushed the same hour, then an old/new clip to Harry.

1. **Ball, kick, run, standing** (`notes/movement.txt`, `notes/ball-looks-speed.txt`).
   Ball SIZE3D 1.05, matt. The way in to each kick and tackle must show (it was cut:
   side-foot 47%, slide tackle 35%). Own jog, run and sprint. Settled pose while aiming.
   Still open when lost: the sprint's jerk line (115 against a limit of 60).
2. **Kick camera 3** (`notes/kick-camera.txt`, KICK_CAM numbers are in full). Low, on the
   kicking side, goal and keeper clear. Left foot and penalty spot still to fix.
3. **Match look B, Big match** (Harry, 28 Dec 2026: "nah I prefered b I think"), vivid, not gloomy. Same or lower cost than today.
4. **Skill moves on the new ball, touches, headers, tackles.**
5. **Story rooms**: office, coats, phone, better face shots. No notes survive: rebuild from the review list.
6. **Homes**: van, starter room, flat, house. No notes survive either.
7. **Streets, map, towns** (`notes/streets-map.txt`).
8. **Join-up**: all match tests, a full playtest, speed check, phone link.

Steps 1 and 2 touch the same moment, so two builders share it as before: movement owns the
body, camera owns the camera and the ball on the strike screen.
Face acting waits for test A below: Unreal may replace that work.

## Test A: one story scene (roadmap 1 and 2)
The Rec opening. Same words, same camera, about 20 seconds.
- A0: as it is in our game today.
- A1: made in Unreal, played as a film.
- A2: a person and movements made in Unreal, cleaned and shrunk in Blender, playing live in our game.
Judge on Harry's phone: look, faces, wait before it plays, smoothness, hours it took.
A2 must fit today's limits for people. Before A2 ships: read the MetaHuman terms.

## Test B: one playable chance (roadmap 3)
At the Rec: wait, aim, kick, keeper, goal. Same people and movements as test A.
- B1 Unreal phone app, B2 Unity phone app, B0 our game. No menus, no career.
- Unity also as a web page. Unreal's web version only if B1 looks clearly better.
Judge: look, feel of the kick, app size, wait, heat and smoothness after 10 minutes, hours it took.
**Go further only if** one wins clearly on look AND is as smooth as ours on an ordinary phone.
Even then the next step is one full match, not the whole game.

## Needs from Harry
- A Windows PC with a good graphics card, with Claude running on it. The cloud computer has no graphics card.
- A free Epic account and a free Unity account, made by Harry.
- An Android phone is the easy test phone. An iPhone also needs a Mac and a paid Apple developer account.

## Match camera distance (Harry, 28 Dec 2026)

Shown the same chance at 1 close (today), 2 middle, 3 far (the old New Star Soccer view): "I think 2 and 1 is a good mix".

- Aim from 2 (zoom 0.5). Ease in to about 0.4 as the ball is played, never closer (Harry, later the same day: "far too zoomed in", "still way too zoomed"). The kick camera shows all of him, at most half the picture's height.
- Default for everyone, no switch. Pinch, wheel and the zoom slider stay.
- The play fills the picture at 2 (no empty bottom third). The ball stays real size, with a clear ring.
- Built by the camera builder, straight after kick camera 3.

## The computer for tests A and B (28 Dec 2026)

Harry has a MacBook with an M3 Pro. Epic's Mac page (read 28 Dec, not tried): M3 is the recommended chip, 16 GB memory
the minimum, 32 GB recommended; Xcode 26.0 or 26.1.1, not 26.4. Nanite is beta on Mac and ray-traced Lumen experimental.
MetaHuman Creator runs on Mac since 5.7 and MetaHuman Animator since 5.8. So test A needs no Windows PC.
Still to learn: its memory and free space. A Mac also makes the iPhone build possible for test B.

He already has Unreal and an Epic account (about 16 GB memory, a few hundred GB free). The message for a Claude chat on his Mac is `MAC_UNREAL_TEST.md` beside this file.

## No paid models or animations (Harry, 28 Dec 2026)

"don't be looking at paid stuff , just do free models or create your own". Free means a licence that allows a commercial game, checked before use.

## Scope, changed by Harry on 28 Dec 2026

"I actually really like our current models so don't do a complete rebuild": the bodies and heads stay (RUL-3D-021). The work is
sizes, and steadier cut scenes, faces, clothes and logic. Other chats: `SHARED_WITH_OTHER_CHATS.md`.

## Match players (decided 28 Dec 2026)
Harry, from pictures: "Use size 3", "don't like the outline / how blocky players are", and on the no-outline picture "much better".
Match players stand at real heights, about 1.81 m, on the slim body with smaller heads. No outline round a career's men,
rounded shading and smooth edges. No switch. The keeper is about 1.85 to 1.93 m.

## One set of models, and what comes first (Harry, 28 Dec 2026, later)
"woa the models have been completely changed there no?", "I kind of only want the faces/hair fixed the actually models are cool",
"I don't want story mode body to not be our models though". So: the original match bodies and heads in every match, career
and story; the slim body is out. Real height, no black outline and smooth edges stay.
"the main focus is faces, hair, animations, those while moving, clothes, environments and lag now - also animations in game /
vfx in game". Order of builders: faces and hair; movement (run, kick, touches, reactions, faces and hair while moving);
clothes; environments; effects in the match; lag measured with every one of them.

## People who must never appear (Harry, 28 Dec 2026)
Shown a bald man with a painted beard and a man with laid-on hair stepped at the temple: "there should NEVER be people like this".
Cause: the close-cut heads (h3, h7, h8, h9) worn bald, with separate hair on top, or with a painted strand beard. The original heads,
with hair and beard sculpted in, are the standard. One list of allowed looks, a test that walks everyone, then new sculpted looks one by one.

## Match camera lower and closer; story mode follows Mini Soccer Star (Harry, 28 Dec 2026)
"the far out camera is too far out and too high should be slightly more zoomed by default and lower (this should be changeable
either in settings or with a toggle)". "in story mode we will abide by mini star soccer a lot more - energy, career moments etc".

- Default match camera: a bit closer and lower than half way out. Distance and height both changeable by every player.
- Story mode takes its loop from Mini Soccer Star: energy, career moments between matches. The career keeps its own rules.
- The ideas are learned from, never copied: no words, art or names of theirs.

**Open (Harry, 28 Dec 2026: "not sure on real time wait yet"):** whether running out of energy in story mode ever makes you wait in real
time. Build the energy so it works without waiting, with one place to add a wait later. Do not decide it for him.

## Faces: variety, race, hair, and the same person everywhere (Harry, 28 Dec 2026)
On the first sheet after the ban: "yeah still not enough diversification/choices and races don't really match how they look sometimes - also
lack of hair options / lack of hair physics - and also when it comes to cut scenes and walking around they always look different".
1. A head is only worn by people it suits: features, hair and skin go together, from the nation. No head recoloured to every skin.
2. At least 12 clearly different men and 6 women; no look on more than about 15% of a squad; the hidden barber cuts come back sculpted.
3. Long hair moves (fringe, bun, ponytail, locs), near players only, nothing heavier.
4. One person, one look: the same head, hair, skin, beard and body in the match, cut scenes, walking around, menus and shop.

## Match camera: Score! Hero and Mini Soccer Star; the 2D keeps the NSS look (Harry, 28 Dec 2026)
"camera still isn't right - think score hero and mini soccer stars - the 2d will still be nss vibes (with the new ball kick tech still)".
Read off both games' store pictures and one play-through (by eye): the man on the ball is 12 to 20% of the picture's height, seen from
behind, looking at the goal; the crowd is 0 to 30%. Ours now: 13% (was 8), ball 73% down, goal half the width on a long shot, crowd 14%.
A long lens for shots, a middle one for passes, a short one for corners. gameCam.ts GAME_CAM, PULL_BACK; camZoom.ts ZOOM_HOME.
The 2D match keeps its view from above and gets the new kick screen (full ball, goal behind).

## Always facing the ball (Harry, 28 Dec 2026)
"make sure the player is always somewhat facing the ball". Standing, waiting, aiming, watching a pass or a shot: chest within 60 degrees
of the ball, head towards it as far as a neck goes. Running somewhere else: legs go where he runs, chest and head turn to the ball.
Not while his back is to it on purpose (shielding, a turn) or in a celebration. A test measures it over every phase.

## Dribbling, built again: matches and training (Harry, 28 Dec 2026)
"we can completely overhaul dribbling highlights and dribbling training".
Today: the match is a thumb stick run past three waves of men, and Pace training is an older first-person version of it. Two different dribbles.
1. One dribble, the same in the match and in training. Camera behind you like the rest of the match (RUL-3D-031), never through the eyes. The 2D match keeps its view from above, same controls.
2. You read a man and beat him. He leans, plants or dives in, and you can see it. Steer with the thumb; a flick beats him: sideways = cut
   that way, back = drag it back and turn, forward = knock it past him and run, hold = put your body between him and the ball. The skill moves you
   have unlocked sit on the same flicks. Right way and right time = past him; right way, late = he gets a touch and you fight for it; wrong way = he has it.
3. Short: 4 to 8 seconds, one to three men, one clear reason (get to the byline, get into the box, get away from a press, go round the keeper, hold it up). Not three waves every time.
4. It ends in football: a shot, a cross or a pass you play yourself, or a foul (free kick or penalty). The reward ladder in dribbleReward.ts stays.
5. Still rarer than standing chances (RUL-3D-027), more often and with quicker, cleverer men as you go up the divisions.
6. Training, the same moves one at a time: cones and gates (close control), one man (read him), knock and run (pace), keep it (shielding), then a run that mixes them. Faster and tighter at each level.
Keep: one engine, old saves, what the stats do. Before it goes in the match: how often each kind of player gets past now and then, side by side, and Harry plays it on the test page.

## People: many more, black hair back to its old standard, growth on everybody (Harry, 28 Dec 2026, 16:40)

"feel like we already had black hair kind of down, is our hair growth system in place for all new faces - also probably
quadruple or 8x how many people ur making - also for managers, staff and women"

- Black hair: the original Curls and the original older bearded man are the standard. Start from those and from the modelled
  locs, afro, high-top, twists and braids already in public/star/people3d/hair; do not sculpt them again from nothing.
- 48 new people (8 times the six), in batches of 8: 24 players, 10 managers and staff (men), 14 women (players, managers, staff).
- Every one has hair that grows week by week, and a beard that grows where he has one. Shown at 0, 8, 16 and 24 weeks.
- Only the heads a match or scene needs are downloaded.

## Match players must never read skinny or blocky (Harry, 28 Dec 2026, evening)

"why are you trying to go back to this skinny blocky model again". The body file had not changed: taking the outline off that morning had taken about 2 cm off every arm and leg.
- Match men are filled out by that much below the neck (`CAREER_MEN.fillM`, smallMen.ts), with no outline.
- The men nearest you always draw in full detail.
- Any change to how a match man is drawn (line, light, detail, size) goes beside the old one, zoomed in, before it is pushed.
