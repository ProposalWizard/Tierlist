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
2. **Each place is a letter.** H your house · T training ground · S high street · C casino · G stadium. Green letters are places a story opened. A place too far away sits on the rim, as in GTA.
3. **Tap the mini-map** for the full map (north up, the whole area).
4. **Tap a place, then "Go here".** A yellow line shows the way on both maps. Pale yellow dashes on the road show it too, and a thin beam of light stands over the place until you are close.
5. **The line follows you.** Take a different turn and it works out a new way.
6. **A star** marks the place a story wants you at now.
7. The streets are real English streets from OpenStreetMap, with no names on them. The credit is on the full map.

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
| Kart track, cage pitch, the rec, your mural, your statue | yes, once a story has opened it | **Not built yet** as a place to drive into. Each has a fixed spot on the map and the card says so. |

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
