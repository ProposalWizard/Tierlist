---
id: FACT-KIB-048
type: fact
client: kib
tags: [engine, ui, team, rule, client-kib]
status: live
date: 2026-12-30
source: "tools/mb/README.md:1-33"
summary: Mo and Barry (/mb, team and testers only) is Leo's platformer for one to four players, online by room code; an original game, own rules in lib/mb, never the match engine. Four characters (Mo, Barry, Pip, Dilly), one of each per saved world, one bag for the team, kept on the account, seven looks, swipes instead of buttons, eight worlds of eight places, every level built around one great idea (learn it, harder, a surprise, big finish), two secret ways out in World 1, one big moment in each other world, a boss at the end of each, the last one in Dragon Castle.
---
Replaces FACT-KIB-047, FACT-KIB-046, FACT-KIB-045, FACT-KIB-044, FACT-KIB-043, FACT-KIB-042, FACT-KIB-041, FACT-KIB-040, FACT-KIB-039, FACT-KIB-038, FACT-KIB-037, FACT-KIB-036, FACT-KIB-035, FACT-KIB-034, FACT-KIB-033, FACT-KIB-032, FACT-KIB-031 and FACT-KIB-026 (its rounds 1 to 7 are the history). Still true: never add Nintendo's characters, levels, art, music or name. Each phone moves only its own player; enemies, lifts and bosses are sums of the level clock, and everything that happens is a short mark that is safe to repeat (`duo.ts`). Change a level: run `tests/mb/levels.mts` and `tests/mb/worlds.mts`. Bump `VERSION` in duo.ts when the rules, levels or messages change (22 now). The voice has a second route through the room line (`relay.ts`).

Round 8 (27 Dec 2026, Mikey's playtest of the live version):
- Loading: the live game stood still for about 10 seconds going into a world. Places are now built in slices and their looks compiled in the background under a moving cover (`Engine.wait`, `View.fetch/ready`). On a machine with no graphics card the longest standstill went from 4.3 s to about 0.15 s. A new look must be a uniform in `clay.ts`, never a new shader.
- The gift pot and the pairs game are one game now, Pilfer's Gate (`gate.ts`, `Huts.tsx`; the trellis and the turns are gone): 18 panels, 7 item pairs (6 of one thing at most), 2 each of two thieves; the same thief twice loses everything; the door leaves with what you have; both players get every item.
- Items go into a bag (`Tally.bag`, `BagBar.tsx`) and one press on the map puts one on.
- Wider view, and arms with elbows that stay outside the body.

Round 9 (27 Dec 2026, Mikey: "get it to Mario Wii level", "no controls ui or anything. no buttons!"):
- The look: characters, enemies, places, items and maps are sculpted in Blender and shown as glossy, finished pictures and shapes (`tools/mb/art/README.md`). As smooth as the look it replaced: measured frame by frame with `tools/mb/smooth.mjs`. Changed art files need `MADE` raised in `art.ts` / `sculpt.ts`, because phones keep them for a year.
- Phone controls: the left side is a faint floating stick (still to 5 points, full run at 34, an amount, not on or off); the right side is swipe up jump, swipe down slam or duck, sideways spin, tap throws, hold carries the friend, flick up on letting go throws, both thumbs tapped is the puff. All numbers in `FEEL` in `lib/mb/thumbs.ts`; run `tests/mb/thumbs.mts` after changing any. The old buttons and an invisible stick are switches in Settings.
- Throwing a friend no longer makes the thrower do a spinning jump as well.

Round 10 (27 Dec 2026, Leo: "i personally hate this look", "level design still isnt good and fun"):
- Looks: `lib/mb/packs.ts`, saved per device. The pixel looks use our own drawings only.
- "Stop when I let go" in Settings: no skid, physics unchanged. Off by default.
- Wall jump works whichever way you push, for 0.2 s after leaving the wall, and pushing back at the wall is ignored for 0.45 s after the kick (`WALL_NEAR`, `WALL_LATE`, `WALL_KICK` in `sim.ts`).
- You are only out once you are below the picture. You can crawl. Items leave a pot upwards or downwards depending on how it was hit, then slide.
- Every story place has a new piece in the middle and its own way to the top of the bell. Prove with `worlds.mts N:top` and `round9.mts`.

Round 11 (28 Dec 2026, Leo: "one player pausing pauses for both"):
- Online the two phones stop and start together: pause, a lost signal, a phone that goes to another screen, a slow load. Then 3, 2, 1 on both (`Duo.frozen` in `duo.ts`; `tests/mb/lock.mts`).
- Pause and mic sit above the swipe area. Carry on is at the top of the pause page.
- Wide view asks for the full screen by itself on the first touch.

Round 12 (28 Dec 2026, Mikey: "loading problems when you're switching between the main area and the levels", "saved worlds … save profiles of characters"):
- The dark cover never covered: its surround was a shadow of the hole and shrank with it. It is now a hole and four sheets that only move (`.mb-iris`). The level you stand at is built while you are on the map (`Engine.scout`, `View.prep/enter`); leaving closes the cover first.
- A save is a list of worlds; a world holds up to 8 characters, each with its own lives, continues, coat and bag (`lib/mb/save.ts`). The friend picks who they are from the host's world, and what happens to that character is kept on both phones. Nobody goes in before they have picked. Old saves turn into worlds by themselves.
- Account: `/api/mb/save`, table `mb_saves` (`supabase/migrations/mb_saves.sql`, RUN 27 Dec 2026). Without the table, or signed out, everything stays on the device. Two devices are put together, never overwritten (`tests/mb/saves.mts`).
- Items, two players (Mikey and Leo playing online: "I just ran through it without picking it up"): every pot gives two real things, one each way (`i` and `j` marks in `sim.ts`). What you see is what is there: whoever touches one has it and it is gone on both screens. Never hide a thing on one screen only. `tests/mb/share.mts`.
- Known: old places 5 and 13 each have one seed the level check cannot reach (also before this round).

Round 13 (27 Dec 2026, Mikey: "make it have up to 4 players"):
- One to four online, each on their own phone; two on one screen stays two. Seat (0 to 3, who sits where) and hero (0 Mo, 1 Barry, 2 Pip, 3 Dilly; `who.ts`) are different things: use `view.who[seat]`, never the seat, to know who somebody is.
- Four players send too much for the shared room line (about 100 messages a second for the whole project), so game messages go straight from phone to phone where they can (`direct.ts`) and slower over the room line where they cannot.
- Everybody can join in the middle, refresh, or drop out; a level waits for all of them, or anybody presses "Play on without them". Tests: `tests/mb/four.mts <seed>`.
- Pip and Dilly: `tools/mb/art/heroes2.py`, small faces `tools/mb/icons.mjs`.

Round 14 (27 Dec 2026, Mikey: "absolutely zero jerkiness or terrible loading times or freezing or lagging"):
- The rules move in steps of 1/120 s; pictures come when the screen wants them. Draw only between `World.between()` and `World.exact()` (`sim.ts`), or movement gets uneven again: it was 27 to 45% uneven at 60, 90 and 144 pictures a second, now 0.1% at most (`tools/mb/judder.mjs`). `pace.ts` evens out the browser's clock and takes a fast screen that the phone cannot fill down to every second picture.
- Friends: `duo.ts` places them by when they said it, not by when it arrived, and they keep their speed in between. On a mobile line 4.6% uneven (was 14.6%) and 0.13 tiles from the truth (was 1.02). `tests/mb/friend.mts`.
- `View.ease` gives a slow phone a lighter picture after 1 to 2 seconds, remembers it on the phone (`kib.mb.fit`, tried one step up again the next day), and leaves alone a phone that shows 30 a second whatever is drawn (saving its battery).
- Pictures are unpacked away from the page and handed to the graphics chip a few at a time (`art.ts` `hang`, `View.ready`); shape files are unpacked in slices (`sculpt.ts`). Never load a picture with TextureLoader for a place. The title does not wait for the enemies' file (0.7 MB). `View.busy` never waits more than 1.2 s for the graphics chip: without that a refreshed phone stood behind its cover for 20 s.
- Your shadow is drawn with every picture (every second one only on fast screens and weak phones), and the light moves in whole dots of the shadow picture.
- Measure freezes with `tools/mb/hitch.mjs`, the page's own work per picture with `tools/mb/play.mjs`. None of this has been measured on a real phone.

Round 15 (28 Dec 2026, Mikey's long playtest):
- Exactly four characters in a world, one of each, never two of the same. Lives, continues and suit belong to the character (`Char` in `save.ts`, ids `h0` to `h3`). Old saves with doubles keep the one played most.
- One bag for the team, kept in the trip (`Trip.in/out`, `bagOf`, `fillBag`, `spend` in `map.ts`). One press uses ONE and dresses everybody who is here now (`Duo.wearAll`); whoever comes later is not dressed.
- A suit picked up while small is worn at once; no bean first.
- World 2 froze for minutes: the map walked 12 old signposts against 11 new stops. `Engine.wait` now survives an error, tries again and never stays behind the cover for more than 30 s.
- World 2 is Ember Mountain (was The Hearth): volcano pictures (`volcano.py`), its own creatures (`ember.py`, `cast.ts` EMBER), map landmarks (`mapfire.ts`). Theme names in the code stay `hearth` (outside) and `flue` (crystal caves).
- Lord Pilfer never dies: `pilfer.ts` is the whole fight (9 steps: lids, the button opens the cage, Wick helps, the ending is in round 17). `tests/mb/pilfer.mts`.
- Potting Shed Castle (`castle.py`, `gadgets.ts`): stamps on chains, a rolling grindstone that chases you, a cage. Things that roll come out of a cart or a stone spout and burst at the end; nothing just appears or vanishes.
- The map is seen from above (camera in `mapview.ts`), with hills in steps.

Round 16 (28 Dec 2026, Mikey's playtest of Potting Shed Castle and Ember Mountain):
- A boss with `shut` is a battle zone (`World.zone`, `keepIn`): the "E" gate drops behind you, nobody can leave, friends still outside are fetched in, and you come back inside after a puff with his health kept.
- The boss bar (`.mb-boss`): his face, his name, one bar in thirds; gold with "Now! Hit him" for the bosses that must be dazed first.
- The grindstone (`rollerAt`) is not there until its dust falls, drops through the hole, and leaves below the bottom of the picture.
- Ember Mountain: whatever hurts has a light line round it (`EDGE` in `gadgets.ts`), and what only decorates is dimmed (`shade` in `art.ts`). Never give a decoration the colour and size of a danger.
- Bounce pads need open air above them, and no star may need a suit: `tests/mb/round10.mts`.

Round 17 (28 Dec 2026, Mikey: "currently impossible to do without losing a life", "more of a proper like animation"):
- A boss with `shut` can be hurt by a jump on his head at any time (`World.soft`); he tumbles from where he was hit (`KNOCK`, the place is in the `b` mark) and throws you to the middle. No crown. Two ledges in his arena. Slower timings in `pilfer.ts`. An average test player is touched 2 times a fight (was 6).
- The gates of a battle zone are plain walls: hang on them, jump off them, nobody is moved.
- The ending is a film of 18.4 s (`pilfer.ts`: CRASH to END, `shotAt` = 11 camera shots, `bedOf`, `huddle`). Players fly on their own curve (`World.play`), not with the game's physics.
- Map: landmarks and signposts stand off the paths and do not hide them (`offWay`, `signAt` in `roam.ts`; `tools/mb/cover.mjs`). Levels are no longer built while you walk (`Engine.scout`): late pictures on a slowed page 50 to 7 (`tools/mb/walk.mjs`).
- Music is recorded once and looped (`sound.ts`), so nothing the game does can starve or restart it: 13 silences to 0 (`tools/mb/tune.mjs`).

Round 18 (29 Dec 2026, Mikey: "exact feel and look", with pictures made for the game of how a finished level should look):
- The garden is the clean look in Mikey's pictures: smooth orange earth in waves, round grass, giant pumpkins and cabbages behind. Painted by `tools/mb/art/clean.py` and `clean_plants.py`; the far background is cut from Mikey's own picture (`garden-back.webp`). It replaces the leafy one. The pixel looks still work but are not redrawn for new things for now.
- Long smooth hills: `Make.rise(h)` in `make.ts`, slope tiles `1` to `9` and `0` (a quarter of a tile at a time).
- Jumps are a bit higher (`17.9` and `1.9` in `sim.ts`). A friend's bounce adds a little less, so three jumps in a row still end where they did.
- Pea Pod Row is rebuilt (284 long, was 198): a calm start, hills, a high road to the chime, three seeds, a way to the top of the bell.
- The ladybird is made after Mikey's picture; the snail is purple so it stands out from the grass.

Round 19 (29 Dec 2026, Mikey: "do the rest of World 1 and World 2, and then playing with friends, and a final polish, and more worlds"; live since pull request 875):
- The four heroes and all enemies are remade with the ladybird's care. Worlds 1 and 2 are in the clean look, with big hills in 17, 18, 20, 25 and 26.
- New worlds: 3 Sunny Isles, 4 Snow Peaks, 5 Night Carnival, 6 Steam Works, 7 Cake Mountain, 8 The Dragon's Back. 48 new places, six maps, their own ground, plants, machines and rafts. Bosses: Old Gulp, King Slush, The Paper Queen, The Great Kettle, Sir Sprinkle, and Pilfer for the last time in Dragon Castle, where the ending now is.
- Playing with friends: pairs of flower pads that make it rain drops, and a gold crown on whoever has the most. Nothing needs two players to finish.
- Checked by searching real moves: every leg, star and bell top, and every step of every boss without a scratch. Not checked: a person playing it all, or a real phone.
- How it is built: the last three lines of `tools/mb/README.md`.

Round 20 (29 Dec 2026, Mikey: "all of the things that you just said need to work", after the playtest in `tools/mb/PLAN9.md`; on the branch, live only once a pull request is merged):
- Every place opens its own way: `open(m, shape, hang)` in `openers.ts`, 16 shapes of ground and 8 ways to hang the pots, 64 different pairs. Never use a pair twice.
- Somebody is always about: `crowd.ts` fills quiet stretches after a place is laid out (2.5 creatures in the picture, was about 1). Nothing that cannot be jumped on before tile 45.
- 20 is a real climb, 22 has to be swum. Planks over ground are drawn as hills behind the path (`shelves` in `art.ts`), caves have round roofs (`vaults`); both are drawing only.
- Heroes have real legs and big boots in their own trouser colour, a jump pose, and plain light in every world. World 2's creatures have one strong colour each and no pale edge.
- The end of a place is in the place: big letters, seeds, a dance and fireworks (`.mb-fin`); no box. Alone or on one screen it goes on by itself after 11 s.
- The boss bar is at the bottom, words are up by the counters. What a find does is said twice per device (`told`).
- World 3 has its own creatures: `tools/mb/art/sea.py` (hermit crab, turtle, gull, flying fish, puffer fish, beach ball).
- Timed ledges in Worlds 1 and 2 stay 3 to 6 s longer. `tests/mb/round11.mts` checks the openings and the creatures.

Round 21 (29 Dec 2026, Mikey's plan page "World 1 rebuild plan", "Do it all"):
- World 1 is `lib/mb/kitchen.ts` (levels 1 to 7) and `shed()` in `worlds.ts` (the castle). Each level: learn it, harder, the surprise, big finish, plus a secret. Only these eight and the seven big moments (`lib/mb/moments.ts`: mine cart, turtle, avalanche, two-track coaster, the machine, the eaten cake, the dragon) were rebuilt to that shape; the other levels in worlds 2 to 8 were not.
- New words: pull, ride, chase, spot (a creature sees you), second bell (`sly`). Each is a mark, worked out from the level clock.
- Secrets: a second bell in place 3 opens the tunnel to 7, one in place 4 opens the cloud to World 3. The map hides both until found (`map.ts` edge 4th value, `mapview.ts`).
- The castle fight has two rooms: the floor goes half way (`boss.drop`, `pilfer.ts` TUG, fell, settle).
- `lib/mb/feel.ts`: heroes wobble at an edge, push, look at danger and friends, shiver, wipe their brow, shake water off, high five. Looks only, never movement.
- `lib/mb/band.ts`: every tune has a middle part (32 bars, was 16), its own extra instrument, footsteps by surface, a voice for each creature, a run for each prize. `Sound.scene` makes the tune follow the moment. Nobody has judged the sound by ear yet.
- "Jump higher" in Settings (off): 4.9 to 5.55 tiles running (`HIGH` in `sim.ts`). Mikey picks; then delete the switch.
- The prover (`worlds.mts`) cannot find 17:seed1, 55:seed0 and 55:seed1 (rides and slides); `round12.mts` proves those by hand.

Round 22 (30 Dec 2026, Mikey: "ok keep workng"; on the branch, live only once a pull request is merged):
- Worlds 2 to 8 are built again to World 1's shape: learn it, harder, a surprise that changes it, one big finish, three seeds, one spot for playing together. The line in round 21 that says they were not is out of date. Files: `ember.ts` (2), `sands.ts` (3), `frost.ts` (4), `fair.ts` (5), `steam.ts` (6), `bake.ts` (7), `wyrm.ts` (8); the big moments stay in `moments.ts`; `worlds.ts`, `isles.ts`, `shows.ts` and `peaks.ts` only put them in order. Boss fights are unchanged.
- New words in `make.ts`: `sea` (rises and falls) with `float`, `cap` (a lid on a geyser), `hang` (swings on a chain), `gust` and `wind` (can come and go, or wait for a lever), `flood` (a hold that fills), `spikes` (steps that hang until a lever: icicles, drums, teeth, shields), `bump` (bumpers), and the rides `car`, `rocket`, `tube`, `cloud`. Each is worked out from the level clock. `tests/mb/round13.mts` tries each by hand.
- Rules that came out of it: a seed at most 4 to 5 tiles above the highest place you can stand; a gap at most 9 to 10; no lantern between a lever and what it opens.
- Checked by searching real moves (every leg, seed, bell top and boss). Not checked: a person playing it all, or a real phone.
- Friends on rides: a phone now also says which lift its player stands on and how far along it (`i`, `j` in `duo.ts`), because a friend was drawn about one tile behind on a moving ride. Two players who step on together get the earlier start time on both phones.

Round 24 (30 Dec 2026, Mikey: "playtest it all … repeat the process one more time", "the biggest thing right now is probably still the designs"):
- Every one of the 64 levels has a place of its own (`lib/mb/scenes.ts`, drawn by `tools/mb/art/scenes.py`, `grounds.py`, `finish.py`). The level's `theme` still decides rules, creatures and sound.
- One matt surface with a grain for heroes, creatures and machines (`clay.ts`; `stain` = wood, iron, stone). It replaces the glossy one of 28 Dec.
- The friends' corner (`pals` in `kitchen.ts`) has eight kinds; never the same one twice running in a world.
- Findings, numbers and what is still weak: `tools/mb/PLAN10.md`.

Round 25 (30 Dec 2026, Mikey: "Mario Bros. Wii looks so clean and smooth with its designs, and consistent … ours does still kind of look like it's sort of messy", then "Do all of it"; on for everybody since he said "Put it live"; `?old` in the address shows the look before it):
- The clean look for all 64 levels: flat, bright, few colours, one simple pattern in the ground, one round edge of grass, a pale background of a few big shapes. Painted by `tools/mb/art/places_c.py` from one line per level in `places_list.py`; pictures in `public/mb/art/<place>_c`, colours in `lib/mb/looks.ts` (written by its `looks` step, never by hand).
- One switch: `lib/mb/clean.ts` (`CLEAN`, `neat`). The old look stays whole beside it.
- Creatures, bosses, machines and items are the same shapes built with `NEAT=1` (`body.py`): no mottling, crisp edges between colours. The four heroes are new people with a real body, legs, hair, a hat and a jacket each (`heroes_c.py`); small faces `public/mb/items/*_c.webp`.
- Dark is a colour, not a lack of light: in dark and stormy places everybody keeps their own colours (`dimmed` in `art.ts`, `lv.dark` in `view.ts`).
- Measured on 8 levels: brightness of the whole picture 28 to 44 of 100, drawing calls the same, 12 to 34% more triangles. Not checked on a real phone.

Round 26 (30 Dec 2026, Mikey: "Upgrade our heroes", after trying a private test character that bends its knees):
- Mo, Barry, Pip and Dilly have knees, ankles, hips and a head that moves on its own (`tools/mb/art/heroes_c.py`: thigh, shin, foot, head are parts of their own). How they hold themselves is one function, `limber` in `lib/mb/cast.ts`; looks only, never movement. The old look (`?old`) keeps its own heroes.
- After a hit you pulse softly instead of turning white (`view.ts`). The open mouth is a laugh, not a frown.
- Not checked on a real phone.

Round 27 (30 Dec 2026, Mikey: "recreate Mo and Barry to look that way", about the finish of the best platform heroes; asked for a near copy with small changes, which we do not make: the finish is learned, the people are ours):
- All four are made again in `heroes_c.py`: `tone` (one plain colour, one darker shade), `creased` (folds in cloth), `nape` (hair under a hat). Mo: green beanie with two leaves, brown curls, golden jacket, dark blue trousers. Barry: raspberry hat, black beard along the jaw, raspberry jacket, dark plum trousers. Pip: acorn cup, ginger hair, teal. Dilly: petals, golden hair, coral jacket, dark green trousers.
- New small faces in `public/mb/items/*_c.webp`. Same number of triangles as before.

Round 28 (30 Dec 2026, Mikey sent three pictures of Mo made for the game: "hes mostly the same in each picture"):
- Mo is built after his own character sheet (`tools/mb/art/sheets/mo-*.webp`), measured dot by dot: `tools/mb/art/heroes_d.py` → `public/mb/art/heroes_d*.bin`. He is one body on 13 joints (jacket with sleeves is one skin, trousers one skin), so nothing splits at the elbow or knee. `ONE` in `lib/mb/cast.ts` says where his joints and face are; `limber` moves them. Two pairs of hands: a fist to run, open to stand, reach, fly and swim.
- Another hero the same way = a sheet, one script like `heroes_d.py`, one line in `ONE`. Barry, Pip and Dilly are still in `heroes_c.py`.
- Measured: 30,827 triangles in 12 parts (was 25,338 in 24). Shapes in `body.py` think in tiles, not in dots of a drawing: scale first, or lines break.
- Not checked on a real phone.

Round 29 (30 Dec 2026, Mikey: "Mo is good, do Barry"):
- Barry is one body on a skeleton too, in the same script (`heroes_d.py`: `MO` and `BA` hold colours, shoulders and `FAT`; `ba_head` is his own). Built from his old look, no drawing of him: raspberry hat, tight black hair, beard along the jaw and no moustache, raspberry jacket, teal scarf, plum trousers; broader than Mo.
- Measured: 32,679 triangles in 12 parts (was 28,316 in 23 to 25). Pip and Dilly are still in `heroes_c.py`.
- Known: `tests/mb/round9.mts` fails now and then ("Cream Geysers", a jump a little too high, about 1 run in 7: 5 of 36). The rules and levels were not touched by the new heroes.
