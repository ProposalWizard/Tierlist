# Free driving and the map (3 Dec 2026)

For Harry. Built on a branch, not pushed. **Nobody has seen it on a phone yet.**

Harry, 3 Dec: *"when you're driving around you're just forced to drive in a certain way … There's no map in the top right like a GTA or a Zelda. You don't really have that much say in where you're going."*

**Key point.** You now steer the car yourself on every street of the map, with a mini-map top right, and you can get out at your house, the training ground, the high street and the casino.

**Key number.** About 2 to 3 km of real streets per area (measured: 2.1, 2.2 and 3.2 km for the three areas), two thirds or more of it reachable from your street.

**Key change.** The old drive (the car follows the road, you hold to go faster) is kept as the fall-back. Nothing that used it has changed.

How sure: **seen** = I looked at it in a browser on this machine; **measured** = a number I pulled; **reasoned** = my call, not checked.

Pictures (phone size, 390×844): `docs/plans/drive-shots/`.

---

## 1. What you can do now

1. **Steer yourself.** One thumb: hold anywhere to drive, slide left or right to steer, pull down to brake, keep pulling to reverse. On a computer: W A S D or the arrows. [seen: both the thumb and the keys move the car]
2. **Go anywhere there is a road.** Your street, the roundabout and its two other roads, the high street, the lane, the compound road, and every side street the map has. [seen: drove 580 m through side streets in the test]
3. **Turn at junctions.** At the roundabout, and into any side street. [seen]
4. **You cannot leave the road.** At a kerb the car slides along it and loses speed. Head-on it stops. You cannot hit a building, because you cannot leave the road. [seen]
5. **Three cameras** on one button: behind the car, in the car, wide. [seen]
6. **A call can still ring** on the dash while you drive. [reasoned: same code as before, not re-watched in this mode]
7. **Skip the drive** takes you straight to where you were going.

## 2. How the map works

1. **Mini-map, top right.** It turns with the car: the way you face is always up. Your car is the white arrow. A small N shows north.
2. **Each place is a picture** (it was a letter; see 2a). A place too far away sits on the rim, as in GTA.
3. **Tap the mini-map** for the full map (north up, the whole area).
4. **Tap a place, then "Go here".** A yellow line shows the way on both maps. Pale yellow dashes on the road show it too, and a thin beam of light stands over the place until you are close.
5. **The line follows you.** Take a different turn and it works out a new way.
6. **A star** marks the place a story wants you at now.
7. The streets are real English streets from OpenStreetMap, with no names on them. The credit is on the full map.

## 2a. The map (look pass, 3 Dec 2026)

Harry, 3 Dec: *"I don't like how flat the map is, let's give it some textures and when going full screen it should have that Ocarina 3D vibe."*

**Key point.** The mini-map is now a painted picture, and the full map is a 3D model of the neighbourhood on a board. **Nobody has seen it on a phone yet.** Pictures: `docs/plans/map-shots/`.

**Mini-map (top right).**
1. Painted ground with light and dark patches, parks, woods and fields. [seen]
2. Roads have a pale kerb. Main roads have a dashed centre line. [seen]
3. Every building is a small block with a shadow. They are the real houses of the drive. [seen]
4. Each place is a picture, not a letter: house, training cone and ball, shopping bag, die, stadium, chequered flag, goal, tree, paint roller, statue. A gold star sits on the place a story wants. [seen]
5. A place that is not built yet is grey with a dashed edge. [seen]
6. North is a red notch on the rim. The edge goes dark like a lens. [seen]
7. It still redraws only on the drive's own frames. It has no loop of its own.

**Full map (tap the mini-map).**
1. A model on a turf board with a bevelled edge, floating in the dark. You look down at about 55 degrees. [seen]
2. The streets are painted into the board. Houses and trees are small chunky pieces. [seen]
3. Each place has its own model, made in code: your house (blue roof), the training pitch and clubhouse, the row of shops, the casino with a die on its roof, the stadium bowl, the story places. [seen]
4. Opening: the map tilts up from flat and the pieces grow, in about half a second. [seen as 4 held frames, not as motion]
5. Drag to turn it and tip it. Pinch, the mouse wheel or the + and − buttons zoom. Left alone it sways a little. [buttons and hold-still views seen; drag, pinch and sway reasoned]
6. Tap a place, or its chip at the bottom: it lifts, a ring glows under it, its name floats above it, and the card shows how far it is by road and "Go here". [seen; a tap on the model itself picked the training ground in the test]
7. A place not built yet is a grey see-through model. Its name says "not built yet". [seen]
8. A white marker bounces and turns over your car. A yellow beam and arrow stand over where you are going. The way there is a raised yellow ribbon with a glow. [seen as stills]
9. The compass turns with the view. The OpenStreetMap credit, the chips and the close button stay. No street names, no brands.

**How it is drawn.** One 3D context: the map is drawn by the drive's own renderer on the drive's own canvas, from the drive's own loop. While the map is open the drive's picture is not drawn (the car still rolls to a stop). The map's lights are its own on purpose ("a model under studio light"); it is listed in `scripts/look-guard.mjs`. The drive's tone curve and brightness are not touched.

**Weak phones.** On Low 3D quality, or if the model cannot be made, you get the same painted map flat, north up (pictures 11 and 11b). [seen]

**Nothing downloaded.** Every texture is painted in code. Files: `lib/star/drive3d/mapPaint.ts` (the paint and the pictures), `lib/star/drive3d/map3d.ts` (the model), `components/star/DriveMap.tsx`. Retake the pictures: `node scripts/drive3d/map-shots.mjs`.

**Still weak.**
1. The story places' models can stand on top of ordinary houses or close to a road: they are placed beside their bay, then pushed apart from each other only.
2. Turned to the side, the whole board is kept on screen, so it gets small on a tall phone. Zoom fixes it by hand.
3. Zoomed in, the view centres on your car and the board sits high on the screen.
4. The grass is one strong green. The models have flat colours, no painted detail.
5. Frame rate of the 3D map on a real phone is not measured. It is one extra scene of about 15 draws; the drive is not drawn under it.
6. The flat map has dark bars left and right on a tall phone (the area is tall and narrow).

## 3. Arriving

1. Each place has a coloured ring on the road. Stop in it.
2. A card comes up with **"Get out here"**.
3. Getting out opens that place the normal way.

## 4. What is real, and what is "not built yet"

| Place | Drive there | Get out |
|---|---|---|
| Your house | yes | **yes**: the garden [reasoned: same hand-over as the old "Home" choice] |
| Training ground | yes | **yes**: the real compound, with the barrier and your bay, then "Drive home" [seen on the career's drive screen] |
| High street | yes | **yes**: the 3D shopping street (shop, showroom, boutique, barber) [seen on the career's drive screen] |
| Casino | yes | **yes**: the casino [reasoned: same hand-over as the old "Casino" choice] |
| Stadium | yes | **Not built yet.** The card says so. |
| Kart track | yes, once a story has opened it | **yes**: the kart race (three laps), then back in your car at the bay [seen, pictures 08 to 10] |
| Cage pitch, the rec, your mural | yes, once a story has opened it | **yes**: their 3D story places [reasoned: same hand-over as the kart track, not filmed] |
| Your statue | yes, once a story has opened it | **Not built yet.** |
| A story's temporary place (a studio …) | yes, while it is on the map | **yes**: the story's scene [seen, picture 07b] |

## 4a. Places a story adds (3 Dec 2026)

Harry asked: how does the map change when a story sends you somewhere for a while (a TV studio to film a documentary), or when a new place opens for good (the go-kart track)?

**Places are a list, not fixed code.** `lib/star/drive3d/placeDefs.ts` has one line per place: its name, its picture, the small model on the 3D map, the kind of spot it gets (end of a side street, the main road, by the roundabout, the far edge), and what opens when you get out (a screen, a 3D story place, the kart race, a story's scene, or nothing: "Not built yet"). There is a ready set for stories to point at: a studio, an office, a restaurant, a hospital, a hotel, a park. The map's seed picks the spot, so it is the same every drive, and it is never on another place or a house.

**A place that opens for good** (the kart track, the cage pitch, the rec, your mural, your statue):
1. A story builds it.
2. The next time you drive, the full map opens by itself. The camera glides to the spot, the model rises out of the board, and a card says "New: Your kart track" (pictures 01, four frames).
3. It stays for the rest of the career, in that town (picture 02).
4. Drive there and get out: the kart race opens. "Leave" puts you back in your car at the same spot (pictures 08 to 10).

**A place for a while (a mission):**
1. A story beat says "be at the studio". Its file gets a small `map` part (the worked example: "The sofa", the screen test at an invented "Pike Lane Studios").
2. The map shows it rising with a red ring, a clock and "New: Pike Lane Studios · Be there: Sunday, seven sharp" (picture 03).
3. Its card shows the deadline and how long is left; the drive offers the route to it first; the top of the screen says where you are going and "2 weeks left" (pictures 04 to 06).
4. Drive there, "Get out here": the story's scene plays (pictures 07, 07b).
5. When the scene is done, or the deadline passes, it sinks into the board with "Gone from the map" and leaves (pictures 11, 12). Not turning up counts: the story's promise breaks (your agent remembers it), with the cost the story already gives a broken promise.
6. Without a story: one plain call (`dropMission`) puts any place on the map with a deadline. Random street missions can use it later.

**Towns.** Every place is saved with the town it is in (your club). Moving club gives you a new town; the old town keeps its places, and the code can list "places in town X". A story never skips because this town has no studio: it adds one here. Only a story that is about an old town's place uses that town. Built since: see section 11, "Towns".

**Your streets belong to the club**, not the division. A promotion or relegation never changes your streets; only a move does. A separate "upkeep" number (how well kept the streets are) does go up with a promotion. Nothing draws it yet: it is the hook for "the streets look richer as the club gets richer".

**Only on the test pages for now.** Stories are off in real careers, and the drive is off for real players, so nobody sees this in the game yet.

**Where to look:** `/star-drive3d-dev?career=1&open=kart-track` (a place opens for good), `&mission=studio` (the screen test's studio), `&expire=1` (its time is up), `&at=<place>` (start at its spot). The story test page (`/star-stories-dev`) has an "On the map" filter and a map preview for each story with a place. Pictures: `docs/plans/map-places-shots/` (made by `scripts/drive3d/place-shots.mjs`).

**Weak (seen):**
1. In the 3D drive itself there is nothing standing at a story place: you stop in a ring on an empty field (pictures 07, 08). Only the map board has the model.
2. The studio has no 3D set yet, so its scene is the plain story card (picture 07b), not a 3D studio. Its time chip says "Next morning" when no week has passed.
3. The studio's choices still offer "Text the producer you're ill. Stay home." after you have driven there.
4. The deadline line mixes a day ("Sunday, seven sharp") with weeks ("2 weeks left"), because the story clock counts weeks.
5. Nobody has seen any of it on a phone.

## 5. What is still weak (seen in the pictures)

1. **No other cars.** Free driving has no traffic and no roadside events (the fan, the speed camera, the race). The old drive has them.
2. **The side streets look bare.** Grey road, no white lines, no kerbs you can see well. Some houses stand very close to them.
3. **The fog is close.** You see about 85 m. That keeps phones fast but you cannot see a place from far off.
4. **The map is small.** It is the area round the old drive, not a town. Some streets on the map are cut off from yours (drawn faint).
5. **The stadium and casino roads are short stubs** with nothing at the end to look at. The high street on the drive is a plain road with a few houses: it does not look like the shopping street you get out into.
5a. **The edge of the map is empty field.** At the end of a side street you look out at grass and fog (picture 06).
6. **The route line can ask for a U-turn** on a road too narrow to turn in. You have to reverse.
7. **Parking is loose.** The ring is 4 m wide and you can stop at any angle.
8. **The steering has not been felt by a person.** My key-pressing test driver wobbled and took 67 s over a 150 m trip once; the game's own route follower drove 330 m in a straight run with no trouble. I cannot tell from here how a thumb will feel. [measured, then reasoned]
9. **The in-car view** shows a rough bonnet and the marker post can sit right in front of you.
10. **The look** is the drive's own (I did not touch lights or exposure: another builder is doing the shared look).

## 6. Speed

1. Low quality, free driving: **33 draws, 18,000 triangles** in view [measured], inside the drive's Low target (37 draws, 35,000 triangles).
2. Medium: 35 draws, 53,000 triangles [measured].
3. The map adds 3 draws (rings and posts, the dashes, the beam) and no new files.
4. Frame time on a real weak phone: **not measured.** This machine has no graphics card, so its numbers mean nothing for a phone.

## 7. Checked by really driving it

1. Test page, in a browser: thumb, keys, a turn at the roundabout, a side street to a dead end, the stadium's "Not built yet", the full map, a destination, the route line, arriving at the high street, all three cameras, "Get out here". [seen]
2. The career's own drive screen (`scripts/drive3d/free-career-check.mjs`, pictures c1 to c8): your house → drive to the training ground → "Get out here" → the real compound, you at your car → "‹ Drive home" → open the map, pick the High street, "Go here" → drive there → "Get out here" → the real 3D shopping street. No errors. [seen]
3. **Not checked:** the same trip started from a real save through the garden's training gate. The game page was too heavy for this machine (the server ran out of memory three times). Two things are therefore reasoned, not seen: the garden gate opening the drive (unchanged code), and one new line that sends "high street" to the shopping street's screen. Getting out at your house and at the casino use the old "Home" and "Casino" hand-overs and were not re-watched.
4. A test (`tests/star/freeDrive.mts`) drives a car to every bay in all three areas and checks it never leaves the road. [measured: passes]
5. The old drive's tests still pass (`tests/star/drive.mts` and the three other drive tests): Skip on the way home still lands on Home / Casino / Shop.

## 8. Where it is

1. Test page: `/star-drive3d-dev` → "Free driving". The career's drive screen with a made-up career: `/star-drive3d-dev?career=1`.
2. In the career: only where the drive is already on (it is off for real players; your test career has it on). Free driving is then the default.
3. To get the old drive back on one device: the test page's "Career drive is free driving: Off".

## 9. What to decide next

1. **Traffic.** Other cars on the streets? (They need to follow any street, not one road. Medium job.)
2. **A bigger map.** Join more real streets so it feels like a town, and draw the stadium and casino at the end of their roads?
3. **Fast travel.** Keep "Skip the drive", or make it "tap a place on the map to go there at once"?
4. **Fuel, damage, police, speed cameras.** Any of these, or keep driving calm?
5. **Story places.** Which first: the cage pitch, the kart track, the rec or the mural? Each needs its own small 3D place to get out into.
6. **Parking.** Real bays you must line up in, or is the ring enough?
7. **Sat-nav voice or arrows** at junctions, or is the yellow line enough?
8. **On for everyone?** The drive itself is still off for real players.

## 10. On foot and by bike (3 Dec 2026)

Harry, 3 Dec: *"why not just make this whole map walkable/bikeable — maybe a good way to have random missions pop up"*.

**Key point.** Stop the car anywhere and press **Get out**. You walk the whole map, ride your bike, and small things happen in the street.

Pictures (phone size): `docs/plans/walk-bike-shots/`. **Nobody has seen it on a phone yet.**

1. **Get out, get in.** Stop the car and press Get out (key E). You step out by the door and the camera eases behind your shoulder. The car stays parked and shows on the mini-map. Walk back to it and press Get in. [seen]
2. **Walking.** Hold and drag to walk; push further to jog. Or tap the ground: he walks there round things, with a marker and a dashed line. Keys: W A S D. [seen: both]
3. **Where you can go.** Pavements, grass, roads, parks, up to front doors. Not through houses, hedges, cars, trees or lamp posts: he slides along them, he does not get stuck. [measured: 40 houses pushed at, three 5-minute random walks, never once inside a thing]
4. **Camera button.** Over the shoulder, your own eyes, or wide.
5. **The bike.** It starts outside your house. On foot, Bike brings it beside you; Ride gets on. It steers like the car, tops out at 6 m/s (13 mph), leans into turns, and goes on roads, pavements and grass. Step off when it is nearly stopped; it stays there and shows on the mini-map. Key B. [seen and measured]
6. **Places.** Stop by a place's bay or door on foot or by bike and you get the same "Go in" card as in the car. [seen at your house]
7. **The mini-map** shows a car arrow, a walker or a bike in the middle, plus your parked car, the bike and any "!" moment.
8. **Street moments.** Someone stands on the pavement with a "!" over them. Walk up: two or three lines, two replies (the stories' compact reply style), a small bit of play, a small effect on fans, reputation or mood, then they wave and walk off. Walking away counts too (a small minus). Six of them, all in one file (`lib/star/drive3d/streetMoments.ts`): a photo for a young fan; a kickabout (five keep-ups, or one shot at coats for goalposts); a shirt to sign; a lost ball to fetch; a race against a kid on a bike; a parcel to carry two doors down.
9. **Pacing.** The first after about half a minute, then 2½ to 4 minutes apart. Never two at once, never the same one twice running, none while a story with a deadline is waiting, never on the road itself. The same seed gives the same moments. [measured: an hour of play gives 14 moments, 5 kinds]
10. **The football bits** are tiny 3D toys of their own (a few lines of ball flight). They never use the match engine.
11. **Pedestrians.** 4 on Medium, 6 on High, none on Low. They walk the pavements of your street and step round you.

### Speed [measured, this machine; not a phone]

| | Low draws | Low triangles | Medium draws | Medium triangles |
|---|---|---|---|---|
| Car, before this work | 34 | 22,200 | 35 | 52,700 |
| Car, now | 35 | 22,200 | 41 | 60,300 |
| On foot | 24 | 28,500 | 31 | 61,600 |
| On the bike | 29 | 28,500 | 33 | 66,700 |
| On foot, a moment on | 29 | 28,500 | 35 | 87,600 |

On Low a moment's people are the coarse far bodies. The Medium moment's 87,600 triangles is the cast at full detail close up.

### Fixed after looking at the pictures

1. **The talk camera lost both of you.** It stood side-on, and a phone picture is too narrow: you and the fan fell off the edges (pictures 40b, 41b, first take). Now it stands three-quarters on, 4.5 m back: both faces are in (40b, 41b, 42b). [seen]
2. **The keeper never reached his goal.** He walked straight at the coats, met your back and stopped for good. Now he steps back and out round you first, and you can only shoot once he is in goal (42d-1). [measured: stuck at 8 m short before; in goal after]
3. **Near a wall or hedge the camera lost you** (it came in so close you were under it). Now it swings round you a little first, and looks down at you when it must come close (47). [seen]
4. **The signed shirt was a flat red square.** Now it is a shirt: body, sleeves, collar, a pen line.

### What is still weak

1. Nobody has held a phone and walked or ridden it. The thumb feel is reasoned only.
1a. **Feet slide a little.** A planted foot moves 0.14 m/s on average walking (at 0.64 m/s, slowing down) and 0.34 m/s jogging (at 3.2 m/s); worst moments 0.7 to 0.9 m/s. [measured] In the stills the strides look right; in motion it may show as a slight skate.
1b. **The kickabout's coats can sit half on the road edge** (42d). Nobody drives there in free driving yet, but it is not tidy.
1c. **The signing is hidden behind the fan's back** from some angles (43d), and the cast of three stand close (their shoulders touch in 41b).
1d. **On Low the camera can end up behind the parked car's roof** when you are next to it (62).
2. Street moments have no lasting memory: the same fan can come back another day.
3. Only your street has pedestrians.
4. The "!" marker is the scene's own; when a shared "mission marker" exists on the map, `footScene.ts` hands its markers over through one function (`marks`).

### Where it is

`/star-drive3d-dev?free=home`. Code: `lib/star/drive3d/{footScene,onFoot,walkGround,bike3d,streetMoments,footMarks}.ts`, `components/star/DriveFootHud.tsx`. Tests: `tests/star/walkBike.mts`. Pictures: `node scripts/drive3d/walk-shots.mjs` (no dev server needed).

## 11. Towns (3 Dec 2026)

Harry, 3 Dec: a transfer is *"a real move"*: a new town, *"greyed till you drive past"*.

**Key point.** Each club you play for has its own town. A new town is grey until you drive, walk or ride past it. Old towns stay, with what you built there, and you can go back.

### The rules

1. **The town belongs to the club**, not the division. A promotion or relegation changes only the "upkeep" number (drawn since towns v2: section 12).
2. **A transfer is a move.** The next drive opens with moving day. The new town has its own layout (a new seed) and its own invented name.
3. **Only your house and the training ground are known** in a new town. Every other place is a grey "?" pin. Streets you have not seen are faint grey lines.
4. **About 60 m round you is seen** as you pass, by car, on foot or by bike. The mini-map plays a short bright ring where the grey lifts. A place you pass is "found": its "?" turns into its picture with a flash. What you have seen is saved.
5. **Old towns stay**, with their places (your kart track) and their seen streets. Going back to an old club opens its old town again.
6. **Stories:** a story's place is added to the town you live in now. Only a story about an old town's place puts it in that town (you must visit it).
7. **Names** are made up, British-sounding, and checked against a list of real UK towns (Wendby, Calderley, Little Rookford). A real village not on the list could still match by chance.

### What you see

1. **Moving day** (pictures 04 to 07): the old town's board, as you knew it (its grey and its "?" pins); it tips away; the new town's board rises, mostly grey; a card "New town: Calderley" in the new club's colours with its crest. Skip at any time. Then you drive from your new house (08).
2. **The fog** on the mini-map (01, 02) and on the full map (03).
3. **The training ground** wears the new club's colours, crest and sign (09). This was already built in: the compound reads the club and the kit. The map's model of the training ground now also wears the club colours.
4. **Map → Towns** (10): the towns you have lived in, the one you live in first, then the old ones with club, years and places you built. "Visit" plays a short trip card (11), then you drive that town (12) with its places (13: the kart track). "‹ Back to <town>" (top left) and the trip card (14) take you home (15).
5. In an old town, the training ground opens the old compound (no team-mates); your house, the high street and the casino say "just visiting".

### Where it is

1. Test page: `/star-drive3d-dev?career=1&move=1` (moving day: you have just signed for Aston Villa), `&towns=3` (a career that has lived in three towns), `&fog=0` (no fog).
2. Code: `lib/star/towns/` (`towns.ts` the record, `fog.ts`, `names.ts`, `townMap.ts`, `devCareer.ts` for the test page), `components/star/TownMove.tsx` (moving day, the trip card), the fog drawing in `lib/star/drive3d/mapPaint.ts` and `map3d.ts`, the Towns list in `components/star/DriveMap.tsx`, the visits in `components/star/DriveToTraining.tsx`. The save gets one new field, `career.towns`; an old save loads as one town with no moving day.
3. Test: `npx tsx tests/star/towns.mts`. Pictures: `node scripts/drive3d/towns-shots.mjs` (no dev server) → `docs/plans/towns-shots/`.

### Weak (seen in the pictures)

1. **Every town has the same main road.** The drive's route (house, roundabout, compound) and the places along it sit in the same spots in every town. Only the side streets, the buildings and the name change (pictures 04 and 06). The street right outside your house looks the same in every town (08, 12, 15).
2. **The full map showed the flat painted map** in these pictures, not the 3D board (03, 10, 13). The 3D board does show on moving day.
3. **The reveal ring is small** on the mini-map, and squares are 16 m, so the grey edge steps a little.
4. **In an old town**, your house, the high street and the casino only say "just visiting". The old compound has no team-mates.
5. If the "transition clips" setting is on, moving day may play under the clip. [reasoned, not seen]
6. Nobody has seen any of it on a phone.

## 12. Towns v2: richer clubs, own roads (3 Dec 2026)

Harry: *"maybe naturally the area starts improving if your club becomes richer (would be a nice way to show progression)"* and *"just a randomised layout and a re-skin to match the club you're at"*.

**Key point.** Each town now has its own main road, and its streets show 4 steps of upkeep. The upkeep rises when your club plays above its usual level.

### The upkeep steps (`lib/star/drive3d/upkeep.ts`)

The career's upkeep 0..4 (`upkeepLevel`, forCareer.ts: 2 + how far the club plays above its usual division) gives 4 steps. Step 4 looks like step 3.

| Step | Road | Lamps and street | House and shop fronts | Green |
|---|---|---|---|---|
| 0 Run down | 12 potholes, 14 patches per 100 m, cracks, no kerbs | Rusty, leaning, dark lamps; litter; a dumped mattress, sofa or fridge | Every 3rd house boarded; to-let boards; shops in plywood | Gappy hedges, muddy verges |
| 1 Tired | Some potholes and patches | Old lamps; some litter; bins with bags | Some boards; shutters | Hedges thinner |
| 2 Kept | As before towns v2 | Plain lamps | A rare to-let board; some awnings | As before |
| 3 Smart | Dark fresh tarmac, clean kerbs | Black heritage lamps with flower baskets; benches, planters, street trees | Painted doors, window boxes; awnings and planters | Trimmed |

Parked cars go from older to newer. Your own house has a door and a flag in the club's colours. All pieces are boxes and decals on the house look (`withGrime`, `houseGround`): no new files, no new lights.

### Own roads (`lib/star/drive3d/route.ts` `routeForTown`)

1. The town's seed sets the street length (70 to 98 m), the roundabout (straight over, or a right exit), the link and the lane's three bends.
2. Each road is centred in the fog grid. 997 of 997 seeds fit with 60 m to spare; 5 fall back to the old road.
3. The seed also sets which roundabout arm the stadium and the casino are on, and which kerb the high street is on.
4. The brick colour of the houses changes per town. The training ground already wore the club's colours.
5. Test: `tests/star/townRoads.mts` (3 clubs, 3 different road nets, each joined up; the car drives home → high street → casino → home → stadium). `tests/star/upkeep.mts` (each step has no more wear than the one below).

### The full map showed flat (job 3): a test-page quirk, not a bug

The career drive used the device's own 3D quality. On the shot machine (no graphics card) that is Low, and on Low the full map is the flat map by design. With Medium the 3D board shows. Fix: the test page now passes `?q=` through. [seen]

### Pictures (`docs/plans/towns-v2/`)

`upkeep-street-0123` and `upkeep-highstreet-0123` (the same place at steps 0 to 3), `upkeep-street-0`/`-3`, `layouts-fullmap-3-towns` (Arsenal, Doncaster Rovers, Crystal Palace), `layouts-minimap-3-towns`, `fullmap-3d`. Made by `node scripts/drive3d/towns-shots.mjs --only upkeep,layouts`.

### Weak

1. Steps 1 and 2 look close; step 0 and step 3 are clearly different. [seen]
2. The road can only be made darker, not more faded: step 0's road colour is close to step 2's. [measured: 108 vs 113 grey]
3. On the test page every club plays in the Premier League, so a small club (Doncaster) shows a high upkeep. [reasoned]
4. Moving day shows the 3D board even on Low. [reasoned]
5. The side streets and buildings still come from the area type; only the main road, the places' sides and the brick are seeded.
6. Nobody has seen it on a phone.
