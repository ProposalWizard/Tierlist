---
name: ui-house-style
description: The house UI rules for Knowitball, kept as a living record of what Harry and Mikey have actually said about screens. Load BEFORE building or changing any screen, panel, card, gallery or dev tool — and after they give visual feedback, WRITE THE RULING INTO THIS FILE so it never has to be said twice. Triggers on any work touching components/star/**, app/star-*/**, app/admin/**, or any request phrased as "make it nicer", "too much text", "that looks wrong", "Appleified", "simplify the page".
---

Standing rules: search the Brain first (grep brain/_index*.md), cite codes.

# House UI style

Neither Harry nor Mikey writes code. Every screen is judged **by looking at it on a
phone**. This file is the accumulated record of what they have ruled, so the same
correction is never needed twice.

## How this file updates itself

**This is the point of the skill.** Whenever they give feedback on a screen:

1. Make the change they asked for.
2. **Immediately add a line to "The rulings" below**, in their own words where
   possible, with the date and — if there is one — the number that proves it.
3. If the new ruling contradicts an older one, do not delete the old line.
   Strike it and say what replaced it. The history is why a rule exists.
4. If a ruling was inferred rather than stated outright, mark it `(inferred)` so
   a future session knows it is weaker than a direct quote.

A ruling with no number is still a ruling. A ruling with a number is stronger.

## Before you build

- **Screenshot the current state first**, at 390x844, and get the full-page pixel
  height. That number is the before. You will need it.
- **Show work in progress, not just the finished thing.** Stated directly,
  21 Sep 2026: *"Show me screenshots also while you're going, of changes. Don't
  just give me the final output with screenshots, because I'm not going to be
  able to do anything about it then."* Send a screenshot at the halfway point,
  even when it is ugly.
- The dev server is usually already running on :3000. Check before starting one.
  Do not kill it — another agent may be using it.

## The rulings

Newest first. Each is something that was actually said.

### 30 Dec 2026: no timing rings on headers and volleys (Harry)
- **"I dont like the yellow and green circle for the headers and volleys, just let the user shoot."** No ring closing
  on the ball, no green flash, no box telling you to tap as it closes. The ball itself is the signal. (RUL-3D-041)
- (inferred) The same for any other first-person ball moment: never lay a timing gauge over the football.

### 30 Dec 2026 — the Hall of Fame: no painted ball (Harry)
- **"This dead 2d golden ball has to go, the whole hall of fame could look way better - need options".** A trophy on a
  player's page is a picture of our own 3D trophy with real light on it, never a flat drawing. Three looks wait for his
  pick on `/star-hall-dev` (FACT-UI-072).
- (inferred, waiting for his pick) An empty Hall shows the career being played now, unlit, with one line on what turns
  the light on. Never question marks.

### 30 Dec 2026 — the kick-ups loading screen is gone (Harry)
- **"this loading screen with the kick ups has to go aswell."** Every 3D place now loads behind a still of itself, its
  name low left and the small ring (RUL-UI-023). No ball, no counter, no "Tap as it lands". The still never moves
  (measured: 18.3 s to load the garden with it moving, 15.2 s without).
### 30 Dec 2026 — every save screen matches the new Settings (Harry)
- **"All of D needs to match the new ui decided in C".** Load career, Earlier saves, which copy, a save that won't open,
  the save warnings, the match left half way, the save code, "Save your career" and "Your saves are full" share Settings'
  Your ground look: his ground behind, one dark gold bar, one card, one gold button, one bordered quiet button. Written
  once (`components/star/careers/careers.css`, FACT-DAT-028); never a second style for a save.
- (inferred) A message about one career shows him across its top; behind cards that already show him, only the ground.

### 30 Dec 2026 — the main menu: your own 3D player, and one line at the bottom (Harry)
- **"You, but the animation has to match the opening screen or use your current players model (also has to match where
  you are in your career)."** Never a stranger with your number on: the save's own 3D player (head, hair, skin, kit, name,
  number, boots) stands from behind at the place his career has reached, moving. The opening's push goes on into it.
- **"bits at the bottom shouldnt take up 2 lines."** One row, measured at 360, 375, 390 and 430 px
  (`lib/star/menu/career/line.ts lineFits`, `tests/star/careerMenu.mts`). What does not fit goes behind More; nothing shrinks
  under 12 px and nothing is dropped.
- (inferred, waiting for his pick of three layouts on `/star-menu-dev`) Continue and Story mode are two cards side by side:
  the two things a player comes for, with room for Story to grow. Load, New career, Settings and More are the line.
- (seen) A 3D man on a photo reads as one picture when he takes the photo's light: rim from the picture's own sun, its dark
  at the bottom, its colour and its grain. Without the rim he was a cut-out. (FACT-UI-067)

### 30 Dec 2026 — Settings: picture tiles, and your ground behind account and saves (Harry)
- **"use picture tiles but for the account and saves screen use 'your ground' version".** And: **"All of D needs to match
  the new ui decided in C."** Every group of settings is a photograph; anything about your account or your saves has your
  own player at his ground filling the screen, dark gold cards over it (RUL-UI-022, FACT-UI-068, `lookOf`).
- (seen) His face must show: on a phone the cards stand on the bottom of the screen, so he has the top. With cards from
  the top down, all that was left of him was a dark shirt. Where he fills the screen, no card shows him a second time.
- (inferred) The big picture for the next page is painted under this one before the tap, so nothing flashes.

### 29 Dec 2026 — the content hub's Plan page is pictures (Harry)
- **"A mix of A and B — whenever shorts relate to a video have them be like B."**
  Plan opens on big pictures with a YouTube | Shorts | Pictures switch; under a
  YouTube video, its shorts sit in a small row. Table, Board and Notebook stay
  as other ways of looking.
- (measured) Two switch rows plus the "needs you" box left one picture half off
  a 390x844 phone: on the phone the other views sit behind one ⋯ button.

### 29 Dec 2026 — Settings: account and saves first, one screen, no test switches (Harry)
- **"Feel like saves should have it's own setting section with account settings (settings needs a complete overhaul
  anyway)."** Account and saves is the first and biggest thing in Settings: who you are, your careers, sign out.
- (inferred; he picked the look on 30 Dec, above) The first page fits one phone screen (360x640 too) and never
  scrolls: account, four one-tap switches (sound, music, vibration, full screen), four groups (Match, Graphics, Your
  player, Help). A group opens its own page; Back puts you where you were. One switch, one gold button, one quiet button.
- (inferred, cards E4 and M36) A test switch or team tool is never on a player's page: they are on Team tools, seen by
  testers and admins only. A new setting gets a line in `lib/star/settings/pages.ts`; the test fails without one.
- (measured) Today: 37 rows for a player, 3,966 px with every group open (4.7 screens). New: 844 px, 9 things to tap, 26
  rows kept, 11 test switches moved to Team tools, none deleted. (FACT-UI-064, `/star-settings-dev`)
- (seen, my own fault) `justify-content: flex-end` on a page that can be taller than the screen hides its top for good:
  push it down with a top margin of `auto`.

### 29 Dec 2026 — the careers page: your own 3D player on every save (Harry)
- **"your grounds but change the name and make it so it's your 3d character at that time in the save".** Where a career
  is shown, show HIM: the real 3D player of that save (face, hair, age, kit, number), facing us, in front of the ground
  he has reached. Never a stranger, never from behind when his face could show. A picture drawn once, not live 3D
  (`components/star/YouPicture.tsx`, FACT-DAT-027). Title: "Choose your career".
- (seen) He needs the light of the ground behind him: gold on a gold ground, cool under floodlights. The
  number goes on the middle stripe of a striped shirt, or it is lost.

### 28 Dec 2026 — story mode's level map (Harry)
- **"nah the rest screen sucks we want that mini star soccer candy crush stuff."** Said of a dark page with an energy
  bar and "Rest your legs / Work on your left". A page that asks you to pick a chore is dead. Between levels: a bright
  winding map, numbered levels with stars, one big green Play (RUL-UI-020, `components/star/storyMode/LevelMap.tsx`).
  Story mode only; the career keeps its own screens.

### 28 Dec 2026 — saves: "my careers", never our plumbing (Harry)
- **"In general D is confusing and looks bad - think it needs a big revamp."** Said of every Saves card: phone copy
  against online copy, "not checked online", Backups, three warning bars and four button styles, in a panel at the
  bottom of Settings.
- (inferred; he picked the grounds look, above) Saves are the player's careers: one full page of cards with his
  player, one tap plays. A career says Saved, Saving or Only on this phone, nothing else. Rare things sit behind
  "...". Every rare message is one card: what happened, what is safe, one gold button; never over a match.
  (FACT-DAT-027, `/star-careers-dev`)

### 28 Dec 2026 — the content hub is an app on the phone and the PC (Harry)
- **"can you make this a desktop app for me and would it still be internet connected? I want a phone and pc app."**
  The same live site, installed: its own icon and window, always the newest version, nothing to download again.
  "Get the app" is a line in the menu (behind More on a phone) and goes once this device has it; the window shows
  this device first (one button, or three steps with the browser's own signs drawn in them) and beside it the other
  one (a code for the phone's camera). Not built on purpose: a store app, a download, a badge on the icon.
- (seen, my own fault, 8 minutes live) A bar's look was given to every button inside it, and the menu behind More
  opens inside that bar: white words on white. **Paint a bar's own buttons only (`.bar > button`), and open every
  menu in a picture before a bar's look changes.** Guard: `hub/tests/app.test.ts`.

### 28 Dec 2026 — the content hub: one page for one job (Harry)
- **"The plan section is rlly confusing rn - feel like we need a seperate ready to upload page just for read ymade
  videos."** A list that mixes ideas, cuts to look at and finished videos is three lists. Each is a page of its own,
  and a video moves to the next one by itself: **Plan** (ideas and what is being made), **Edits** (cuts to look at),
  **Ready to upload** (finished videos, nothing else). Measured on the real list: the Plan went from 190 videos to 72.
  A page that is for finished things shows nothing unfinished on it, also not greyed out.
- **"We also need to make the frame.io page for edits too."** Watching, writing a note at a moment and saying yes are
  one screen: on a phone the player, "Write a note at 0:07" and "Approve" all fit on the first screen (390x844), and
  "2 of 4" with arrows goes to the next cut without going back to the list.
- (inferred) A number in a menu stands on the page where the thing is done, not on the first page. Several of the same
  in a "needs you" box become one line ("3 cuts to look at", See them), never three lines.
- (inferred) A phone page that is a list says which ones it shows, in a heading with a count ("Being made 72").
- (measured) Page heights, phone / computer: Ready to upload 1,379 / 1,005; Edits 1,266 / 950; Plan 6,165 / 4,166
  before and 6,369 / 4,280 after (it draws the first screens of a list either way). Page errors: 0.
  (hub/web/src/screens/ready, edits, plan; which video stands where: hub/shared/stand.ts)

### 25 Dec 2026 — the story's score card: the real place behind it (Harry)
- **"b but make it better."** Picked the score card over holding a frozen picture between a story scene and its
  match. The card is a still of that very place, full screen, moving in slowly; the names, score and minute sit low
  left, team colours only as a thin edge; no big colour blocks, no loading ring. On the way back it shows only if the
  score changed, and the number turns over.
- (inferred, from the pictures) On a wide screen the words keep to the bottom left corner: at 844x390 the first
  version covered the players.

### 30 Dec 2026 — Mo and Barry: clean, bright and the same everywhere (Mikey)
- **"Mario Bros. Wii looks so clean and smooth with its designs, and consistent … ours does still kind of look like
  it's sort of messy."** No grain, no mottling, no photographed surface on anything: smooth colour, one simple pattern
  in the ground, crisp edges between colours, the same finish on heroes, enemies and ground.
- **"Even when their game is dark, it still feels like vibrant and light."** A night or a cave is a deep blue or purple,
  never black or grey, and the heroes keep their own colours in it. (measured: 28 to 44 of 100 over 8 levels)
- **"The characters … that sort of level of detail."** A hero has a real body: legs, hands, hair, a hat, a jacket with
  buttons, a nose. Not a face on a ball.

### 29 Dec 2026 — Mo and Barry: Mikey's own pictures are the target look (Mikey)
- **Mikey supplied four pictures of a finished level, a garden background and a ladybird, and said "I want you to do it all".**
  The bar: few, big, round, glossy shapes; smooth orange earth in waves; one round grass edge; a deep blue sky; giant
  pale vegetables far behind; few plants. No leaves, soil grain or small scattered things.
- (inferred) What you play with is strong in colour, what is behind is pale. An enemy never has the colour of the
  ground behind it (the green snail became purple).

### 28 Dec 2026 — Mo and Barry: a fight you can win clean, an ending that is a film, a map with clear paths (Mikey, second playtest)
- **"You should be able to jump on his head to attack him basically at any point."** A boss's head is always open to a jump, and it never costs you a life. ~~Only when he is dazed.~~ Give the arena things to jump from (two ledges). Prove it can be done without losing a life: the test player was touched 6 times a fight, now 2, best 0.
- **"They should just become regular walls so you're barricaded in."** A shut gate is a wall you can hang on and jump off. Never move the player because they touched it.
- **"A little bit longer and more of a proper like animation rather than just the game kind of movement."** An ending is a short film (8 to 18 seconds): its own camera shots with cuts and close-ups, people who act (cheer, get a fright, reach out, shake their heads), a sound on every beat. Never the game's own jumps and the game's own camera. (`shotAt` in `lib/mb/pilfer.ts`)
- **"It's covering the pathway … and you can walk through it."** On a map nothing stands on a path, and nothing in front hides one from the camera. Check with `node tools/mb/cover.mjs`.
- **"The music does keep cutting in and out … it like gets reset by opening an item."** Music never stops, dips or starts again for a sound, a voice or a pop-up. Check with `node tools/mb/tune.mjs` (0 silences).

### 28 Dec 2026 — Mo and Barry: boss fights, endings and dangers you can see (Mikey)
- **"Either I can damage him or I can't."** Touching a boss always means one thing, and you can see which: weak spot
  open = a hit, else it hurts. Never a harmless bounce that does nothing.
- **"More like a zone, like a battle zone, which you enter. Where you can't escape from and you respawn in there."**
  Every boss room shuts behind you and has no safe ledge.
- **"I wanted more of a cutscene rather than me actually being able to do anything."** A story moment is a real
  animation: controls off, film bars, everybody in it, one clear beat after another.
- **A boss's health bar is good, but "it's not like designed in a really nice way".** His face, his name, one shaped
  bar; no plain box.
- **"Some of these obstacles are quite hard to see … because they just match the color so much."** What hurts has a
  light line round it; what only decorates is darker and duller than what you play on.
- **A big thing that falls leaves the picture.** "It should fall down into the depths where you never see it."
- **Concept pictures first, then he picks** (12 versions of one place), then it is built to match. No spending without
  a yes.

### 28 Dec 2026 — Mo and Barry: saved worlds, and a cover that covers (Mikey)
- **"Is it possible to have saved worlds? … save profiles of characters … he could join and select his character."**
  Play opens the list of worlds; a world shows its characters as rows with face, coat, lives and continues; the friend
  picks one. The corner says where it is saved ("Saved to your account" or "Saved on this device only").
- **"Loading problems, like when you're switching between the main area and the levels."** A change of place closes
  fully before anything behind it changes, and opens only when the new place is ready. Prove it with a film strip of the
  real button press, both ways, not with a timer.
- **"It's almost like I just ran through it without picking it up"** (an item, online): both screens always show the same
  things. One pot gives two, one for each of you; taken means gone on both.

### 27 Dec 2026 — Mo and Barry: looks to pick from, no phone-game buttons (Leo)
- **"Add a bunch of new texture packs u can choose from. Keep current look default tho … save and load ur preference."**
  A Settings row shows the current look's picture and name; it opens a full-screen list of pictures; a tap applies at once.
- **"Finger off movement stop movement"**: "Stop when I let go" is a switch, off by default. It never touches jumps or falls.
- **"Why am i hitting an invisible barrier halfway down"**: you are out only once you are below the picture.
- **"Settings button cant even be clicked in the game"** (28 Dec): a full-screen swipe area always sits UNDER the buttons, and Carry on is on the first screen of a pause page, also sideways. Check with a real tap (`elementFromPoint`), not by looking.
- **"One player pausing pauses for both"** (28 Dec): anything that stops one player online stops both.
- **The best prize is never reachable by the plain move beside it** (the top of the bell needs its own route).

### 28 Dec 2026 — Mo and Barry: glossy clean 3D, and nothing built out of shapes (Mikey)
- **"This is definitely the correct style"**: clean, plain, glossy 3D like the big console platformers, bright blue sky,
  no dark ink lines. Replaces the 26 Dec "dark line round what you can touch" for this game. Style only: never another
  company's characters, places, art or music.
- **"This game is clearly looking like it's being built with Claude AI … the clouds are basically just circles, the
  backgrounds like ovals … nothing looks very well designed … it doesn't look like it's built by a human that's put loads
  of effort into it."** No ball, oval or cone stands in for a real thing. A leaf has a rib, veins and a wavy edge; a tree
  is thousands of leaves on boughs; a place is a real one (a kitchen garden: greenhouse, shed, fence, farm hills).
- **How:** sculpt it in Blender with `tools/mb/art/` and hang the pictures up (`lib/mb/art.ts`). One place first, show
  it, then the rest.

### 26 Dec 2026 — Mo and Barry: the map, choosing a character, the keys (Mikey, playtest)
- **"Allowed to go within the pathway anywhere you want, and then once you step on that button or go close enough …
  you get the ability to go into the level."** A game map is walked freely, never stop to stop with arrow buttons.
  Two players are **"not like tied together"**: each walks alone, both come to the same place and both say ready.
- **"We don't like Claude style designs … we don't want these basic shapes, we want proper designs."** Every place on a
  map has its own modelled landmark that says which level it is ("maybe the design links to the levels as well"), a
  boss gets a bigger castle with its doors open, the ground rolls and the paths curve. Leaves, trees and flowers: liked.
- **"It should say something like choose your character. Maybe they're a bit highlighted, or they have like arrows
  pointing to them."** Asked after Play alone, standing in the world, never on cards.
- **"I don't know how to fire things using the keyboard."** On a computer the key is said where it is needed: in the
  pickup words, in a strip in the first places, and in the pause menu.
- **"Way jerkier than the real game."** Measure a new screen beside the game's own level before showing it: the map cost
  4.1 times a level, now 2.4. Getting hit froze the game 0.5 s twice; now no freeze (causes in `tools/mb/README.md`).

### 27 Dec 2026 — Mo and Barry on the live site (Mikey)
- **"Basically frozen. That's something that can't happen."** Entering a world took about 10 seconds with nothing moving. A wait always has something moving on it, and no single step may stop the picture (measured on software graphics: 4,297 ms before, about 145 ms after).
- **"I can't see some of the drops and the holes … wide view … probably a bit better."** A platformer shows what is coming: 17 blocks tall and 30 wide on a computer.
- **Arms go round the body, never through it**: "like a regular able-bodied person." Shoulders sit outside the body, with an elbow.
- **Stored items: "easily access, like just by pressing a button almost."** One press on the map puts it on, and you see it happen ("show you getting big, and you would go into that level big").
- **A bonus game is "a proper part of the game", not "a drawing stuck on there".** A full 3D room you run, jump and climb in. **No turns**: anyone can go at any time.
- The map may be more of an adventure and a little less sunny (he likes the change; a mild note, not a redo).

### 27 Dec 2026 — Mo and Barry on a phone: no buttons at all (Mikey)
- **"No controls ui or anything. No buttons!" / "I don't want it to be a mobile game", a console game "but you can play it on the phone."**
  Left thumb: a "very light faint small transparent" stick where the finger lands (68 px, lines at 30%), "with an option for
  it to be completely invisible too". It gives an amount, not on or off: still up to 5 points, full run at 34 and anywhere past it.
  Right thumb: swipe up jump, down slam / duck, sideways spin, tap throws, hold carries, letting go lets go.
- **"Everything should very easily and clearly do what they're supposed to without accidentally doing anything else."** One
  gesture, one action; a slow drift is nothing; the way back from a swipe is nothing. Prove it with a test of thousands of
  wobbly thumbs (0 of 20,000 made-up ones read wrong) before showing it.
- **Hold is now a real hold here** (replaces "Hold is a tap", 26 Dec, for the swipes; the old buttons keep the tap).
- The old controls stay as a switch in Settings ("keep the old settings").
- (inferred) Each move is taught once, by a moving finger and a few words, the first time it is useful, then never again.

### 27 Dec 2026 — Mo and Barry: up to four players (Mikey)
- **"Make it have up to 4 players … able to be played well."** Four people means four characters you can tell apart at a
  glance by shape and colour (Mo blue, Barry purple, Pip brown acorn, Dilly yellow flower), never one body recoloured.
- (inferred) Everything that counted "you and your friend" must hold four at 390x844 and 844x390 without scrolling:
  the lobby is 2x2 upright and one row of four sideways; lives are four short lines upright, 2x2 sideways.

### 28 Dec 2026 — Mo and Barry: nothing just appears, one theme per world (Mikey)
- **"Just completely vanishes and cuts straight away" / "kind of just appear".** Everything that comes into a level
  comes out of something you can see, and everything that ends has an ending (a burst, a roll away). Never a cut.
- **The world map is seen "more from the top down"**, not flat, not zoomed in: you see much of the land around you.
- **"Still looks very like AI design … low effort."** A world has ONE clear theme you can say in two words (Kitchen
  Garden, Ember Mountain), and the map, levels, plants and enemies all come from it. If you cannot say what an enemy
  is by looking at it, it is not done: light body, clear face, stands out from the ground behind it. (last part inferred)
- **The last level of a world is its own place**, never a copy of the one before it.
- **A fight must end the way the story says.** A boss who is in the next scene does not explode.
- **"Not sure how saving works."** If something saves by itself, the screen says so, small.

### 29 Dec 2026 — Mo and Barry, Stage 1 played (Mikey)
- **"The jumping felt pretty good. Hills, I didn't really notice. Seeing enemies felt alright … Fun … it was fine."** A hill
  has to be tall and long enough to be noticed without being told (inferred: 5 blocks or more, one early in the level).
- **"Is [it] at Mario standard? No, definitely not … The old model is still, yeah … They need the same care as the
  ladybird."** One old model on the screen makes the whole screen look old. A new look is not finished until every
  hero, creature, boss and machine in the picture is at the newest standard.
- **Every world "with obviously the same level of detail as World 1 and 2".** (inferred) Shared parts (rafts, wheels, gates,
  things that slam or roll) are made of that world's own stuff, never garden parts in a snow world.

### 29 Dec 2026 — Mo and Barry playtest findings (Mikey: "do all of them")
- **"The aim is still to create an amazing game with the exact feel and look" of a console platformer.** The end of a
  level is a celebration in the level (big letters, dance, fireworks), never a dark box with a button. (agreed finding)
- **Nothing covers the hero or the boss.** The boss bar sits at the bottom; short words sit up by the counters, and what
  an item does is said only the first two times on a device. (agreed finding)
- **Every level opens its own way, and has 2 to 4 creatures in the picture.** No two levels start alike. Each world has
  creatures of its own. (agreed finding)
- **"There's a lot of messages there that's useless stuff."** Reports to Mikey are short.

### 30 Dec 2026 — Mo and Barry: clean, consistent, vibrant even when dark (Mikey)
- **"Mario Bros. Wii looks so clean and smooth with its designs, and consistent … even when their game is dark, it still
  feels like vibrant and light … ours does still kind of look like it's sort of messy."** Measured cause: our ground was
  the loudest thing on screen (lightness 23 to 45 of 100, against about 63), with photo-like grain next to smooth toys.
- (inferred, a trial behind `?clean` on two levels, not yet approved) One colour family in the ground, a narrow light
  range, no black, no grain, shadows in a darker version of the same colour, far things paler and simpler. A hero has a
  separate head, chest, arms, gloves and boots, each one plain colour. Painter: `tools/mb/art/smooth.py`; hero:
  `tools/mb/art/heroes_c.py`.

### 26 Dec 2026 — Mo and Barry: a proper game on a phone, not a phone game (Leo)
- **"It looks like a bad cheap mobile game UI, we want a proper good game that we happen to be playing on the phone,
  not a phone game."** While you play, nothing sits in a box: small outlined lettering and icons straight on the
  picture, controls as faint outlines (jump 96 px to 74 px, the others 66 px to 54 px).
- **"Sharp clear defined simple graphics" / "the grass, Jesus Christ, just have a look."** One drawn pattern and one
  clean edge for the ground, a dark line round what you can touch, a pale background of a few big shapes. No
  photographed surfaces, no scattered random shapes.
- **"You give me some one click UI bullshit."** A mini-game is played with the character, never a card of buttons.
- **"Show me you doing it."** Send a before and after of the real screens during the work.

### 26 Dec 2026 — Mo and Barry playtest (Leo and Mikey)
- **Items must be seen and wanted at once.** "Less than half the size of a block, and a block is tiny … it should be more of a special thing, getting an item." About a block big, bright, with a glow, a pickup moment and a changed look; say what it does the first time.
- **A boss shows how close it is to losing.** A bar, plus the boss itself changing.
- **One place, five or six colours.** One palette per world; the HUD is a good size but never distracting.
- **It should feel like a game, not a website**: a map you walk, both players say ready, a real transition into a place.
- **Hold is a tap, not a press-and-hold.** Tap to start, tap to stop.
- **"Every feature should be working fully at all times."** Voice stays on until someone turns it off, and mends itself.

### 25 Dec 2026 — a game world must look rich and alive, never plain shapes (Leo, on Mo and Barry)
- **"Low effort lazy little shapes … with bad colours and shading and lighting"**, said next to Harry's games in the
  same repo; and "it doesn't feel alive enough". For any 3D world: real surface detail (photographed or painted, not
  flat colour), light coming through leaves, reflections on shiny things, shade where things meet, a clear near /
  middle / far, deep colours and no milky haze. Grass, plants, clouds and creatures move with the music and get out
  of the player's way.
- **"The enemies barely look like they're a real part of our game."** Creatures use the same materials, light and
  size of detail as the heroes and the ground, and stand on it with a soft shadow.
- Put a new still beside our best-looking game before showing it. (inferred)

### 25 Dec 2026 — game thumbnails: Roblox energy, our style (Harry)
- **"Create amazing thumbnails for all current games on there other than golden ball, think roblox developer thumbnails
  but our style."** One huge hero in a big moment, wide lens, strong depth, rich light, readable at 110 px; realistic
  football 3D, never flat icons. Each game its own colour and shape. Files: `public/home/thumbs/`, made by `tools/thumbnails/`.
- **"Put the 3 new games on the site."** Team-only games show as a "Team only" row under the public tiles
  (`components/home/TeamGames.tsx`), seen by the team and testers only, until he opens one to everyone.

### 25 Dec 2026 — THE look for the new site games: Unsaveable's night match (Harry)
- **"Unsaveable looks realllllyyyy cool."** Said of the redesign the same day the first look was thrown out. This is the
  bar for every new Knowitball game: a real place rendered in 3D (a floodlit goal, a real net, a real keeper), a TV
  score strip with slanted ends, one lime colour for the main button and your score, very few words, big plain type
  (Sofia Sans Extra Condensed for names and labels, Archivo Expanded for numbers and buttons).
- (measured) Pictures: 0.4 MB for the whole game, 11 files. All 512 label sizes (256 labels, top and side) fit at five
  phone sizes: words are sized by the real width of their letters (`lib/unsaveable/fit.ts`), never by letter count.
- Built from: `components/unsaveable/`, render sources `tools/unsaveable/look/`. The daily football IQ game uses the same look.

### 25 Dec 2026 — Onion Bag's first look: thrown out (Harry)
- **"Hate the look completely redesign it."** Said of the first Onion Bag pictures: a cartoon greengrocer's stall,
  vegetable keepers with faces, an onion for a ball, paper price labels, a striped awning, a wooden counter, thick
  black outlines. All of it goes; the rules and the players stay.
- (inferred) No mascots and no joke theme for a Knowitball game. Start from real football (a goal, a net, floodlights,
  TV graphics). For a new game, show two or three looks of the same screen BEFORE building one all the way.

### 25 Dec 2026 — Live share sits on the Admin home (Harry)
- **"put LiveShare onto the main admin section without having to go back in there myself."** The Live share
  panel is the first thing on the Admin home (components/admin/live/LiveSharePanel.tsx): one line of words,
  one green button, everything else behind "Settings". While it runs it shows only what is needed now: the
  line to paste (until a chat is connected), Claude's last answer, the changes asked for with a picture.
- (inferred) A share keeps going between pages, like a recording. It uses the recorder's pill, the one pill
  style; the two sit one above the other. Above it, for 6 seconds, what Claude just said. The bubble is as
  wide as a phone allows (358 of 390 px measured; it was 208 before).

### 24 Dec 2026 — the playtest report: rest, the daily goal, the story screens (Harry)
- **"Rest should be automatic - let's not confuse players/ make things long when they don't need to be."**
  No Rest button, no trip to bed: you are always rested (RUL-UI-016). A step the player must remember
  that only makes the game longer goes.
- **The daily goal: "should be on the home screen not in the actual game - like a video showing what goal
  they need to score".** A small moving tile on Home opens the film; score it in a real match that day for
  the reward (RUL-UI-017).
- **Career-over screen: "this could look less ai". Breaking News: "this page needs a complete revamp".**
  Print looks (a front page, a cover), no rays, glow rings, gold shimmer or scan-lines, your own player
  instead of a stranger's face (RUL-UI-018).

### 1 Dec 2026 — Stats, Shop, Training, Store move to the League page's look (Mikey)
- **"The best design for consistency is the league table area"; "stats pages ... the shop ... are very different from everything else."** Concepts were drawn first (artifact "Screen Style Concepts"), nothing built until he chose. Picked: **Stats = B** (your card stays the hero with this season and career in a glass panel beside it; the League tab bar under it; everything below is glass panels with amber headings), **Contract and Achievements = the glass-panel concepts**, **Shop = C** (levels, Buy and "you'll have £x left" on the page under the item, no pop-up sheet), **Training = A** (stadium backdrop, not the green pitch), **Store = B** (picture cards two across, League tab bar). Build kit: `ClubCard` + `SegTabs` + `CardTitle` + `youRowStyle` (the League's own parts), so it matches by construction.
- **"Go back to the previous design for the shop ... just go back to exactly how it is right now."** Every restyle now keeps a frozen original and a one-word switch: `lib/star/screenLooks.ts` (`"new"` | `"old"` per screen), originals in `components/star/legacy-ui-2026-12/` (README). Do this for any future restyle he might want to undo. Not a Settings row (RUL-UI-001).
- **"I believe last time it had some sort of blur ... causing a lot of lag ... same design but without that."** No live `backdrop-filter` in the glass skin (FACT-UI-030). Never add one to a career screen.
- **"For the store, the star pass and energy do change to that. I think it's reputation and money, so that should still be the same."** The Shop and Store top bars keep the Fame + Money bars (RUL-UI-009).
- (inferred) Shop price buttons are green like every main button (the concept's choice, he did not say otherwise). Not touched: Star Pass, Locker, the phone, Sponsors, Ownership, Settings, the seven Back buttons.

### 28 Nov 2026 — the speed test: just play, never page by page (Harry)
- **"I don't like how our speed tester works - like it forces you to play each page - I want to just play
  the game for say 10 mins and u save all findings needed - maybe have a guided/non guided test."** A test
  tool never walks the player screen by screen. One tap to start, then normal play; a tiny red dot with a
  timer is the only thing on screen (it moves itself off buttons, scores and the pitch); a guided version
  is a checklist that ticks itself, any order, every item skippable. The findings come at the end, as one
  plain card (grade, top 5 slowest moments with the screen, slowest loads) and as text for Claude.
  (components/star/SpeedTest.tsx; the old step-by-step Lag test is kept as "Old lag test".)
- (measured) The dot has no CSS animation: a pulsing dot cost a software-graphics phone about 1 fps; it
  blinks with its once-a-second timer instead.

### 28 Nov 2026 — our trophies, feet on the grass, a Continue with depth (Harry, main menu feedback)
- **"Remember to use our trophies and not real life ones."** Always use Knowitball's own trophy designs, never
  real-life trophies (Harry, 28 Nov 2026). Our designs are the trophy cabinet's shapes made in code
  (`lib/star/home3d/trophyGeo.ts`: cup, jug, ball, globe, boot, plaque, star; which trophy is which shape and
  metal: `lib/star/home3d/trophies.ts` trophyShape / trophyMetal). Flat: `components/star/menu/OurTrophy.tsx`;
  held in 3D: a cut-scene prop with `design` (props3d.ts). The photo set in `public/star/trophies/`
  (`trophyArt`, `TrophyImage`) is real-world shapes: do not use it on anything new. (Older screens still use it:
  they move over when next touched.)
- **"Not all of them are feet on the grass, a few of them are good."** A figure standing in a scene stands ON the
  ground line with a contact shadow, at a believable size next to what is beside it, never floating over the
  stands. Read the foot line off the picture (its lowest solid pixel), never a guessed offset; place the
  background by its own grass line so there is pitch under the feet on every tier and phone height.
- **"I think the continue doesn't rlly fit the aesthetic of everything else, should have some depth. It's close."**
  Buttons over a rich lit scene get depth in the title's gold-trophy style: a bevelled gold frame with a lit
  top edge, an inner shadow, a raised gold bar on a lip, a few px of thickness and a soft shadow onto the scene,
  a shine on press. Not gaudy, still readable. Three options were shown (A bevelled frame, B tilted plate,
  C trophy plaque); A was built. Load / New career / Settings match it.

### 28 Nov 2026 — the opening, then Tap to start, then a main menu that matches your career (Harry, 14:05)
- **"Yes that intro is great [the app icon's motion graphic], then click to get into
  the main menu with load/play etc. … I'd love a dynamic start screen that matches
  where your career is. Based on club/achievements."** The icon is the opening
  (pick.ts FIRST_LOAD_LOOK); after its last beat it holds with "Tap to start"; the
  menu (components/star/menu/) is in the intro's look (black to golden hour, Anton,
  gold) over a scene read from the save: five tiers (no save = the icon's cup;
  non-league or trial = a floodlit ground at dusk; Football League = a stadium at
  golden hour; Premier League = the packed golden stadium; a Golden Ball = the
  stadium at night with gold light), your club's colours (light, two banners,
  scarves) and your trophies on a lit plinth. Data-driven, never per club.
- (inferred, from the build brief) Continue is one tap into Home; the menu never
  adds more than the one Tap to start; Back/Escape always gets out; no save =
  New career is the gold button. Stills: scratchpad main-menu set.

### 27 Nov 2026 — loading screens match where you are going (Harry, 22:3x)
- **"Loading screens must match the section you're going into … several options
  per section so it doesn't get old."** One system (components/star/loading/,
  lib/star/loading/pick.ts): a match → the matchday programme ("the match day
  programme": three covers built from the real fixture) or the tunnel in the
  walk-out cut scene's look ("a cut-scene vibe if you use it as loading": no
  input); a 3D place → ~~keepie-uppies ("keepie-uppies look good") over~~ (gone 30 Dec, RUL-UI-023) a real still
  of that place, several lights (day, sunset, night, rain, lamp, neon); training →
  the coach's drill board; the award nights → the gala; the first load → the
  game's opening. Never the same one twice in a row.
- **Random quiz questions: "not sure that's gonna work."** Dropped.
- **A plain moving bar: "that's dead."** Real progress only, shown quietly (a
  small ring by the words), never a bar.
- Waits are often 1–2 s: a screen must look finished at once and never need a
  tap. Keepie-uppies keep themselves up; "Tap as it lands" is offered only after
  4 s. (inferred from "waits are often too short to do an action")
- **"Make sure the 3D looks really good if we do anything like that."** The
  backdrops are stills of the game's own 3D, with the stand-in people taken out
  (a figure in someone else's kit is not you); no live 3D runs while loading.

### 20 Nov 2026 — decision screens: all three, each for its job (Harry, 15:35)
- **"I love the sims round bar to decide what to interact on and then the telltale
  for actual conversing … random events where the other person forces the
  interaction … there's a use for the football mix too, maybe press conferences,
  training stuff, dilemmas."** The event's data names its screen
  (`LifeEvent.screen`): `telltale` (slow, grey world, the speaker in colour, a
  clock, "… Say nothing" is an answer and what the clock picks), `dial` (Humble /
  Calm / Confident / Fiery, who is listening, "… No comment"), else the plain
  card. Tapping a person = the round menu (components/star/life/RoundMenu.tsx).
- (from the proposal, kept as rules) "X will remember that." only when a memory
  was really written; no invented "% of players" number, only the squad's own
  ("7 of your 11 team-mates…") and your voice this season; the clock is rare
  and has Normal | Long | Off per device; reduced motion drops the zoom/drift.
  Stills: the scratchpad decision-build set; test page /star-life-dev.

### 13 Nov 2026 — the Team board tab: who is active now, work first (Harry)
- **"This can be improved visually, where is the live now/active now?"** Said
  of the Team board tab on a computer (three equal cards, mostly white space).
  A board about people says who is live first: an Active now strip on top and
  a state beside every name (green pulsing dot = live). The rule is one small
  function, lib/teamRoom/activeNow.ts.
- (inferred, from the build brief) The point of a card comes first and
  biggest (current work), the chart is slim; finished work folds to a quiet
  ticked line; cards keep their own height (no card stretched to match a
  taller one); an empty card says one useful line; no wide empty strip.
  Stills: docs/stills/team-board-tab-v2/ (before-* and after-*).

### 12 Nov 2026 — the public home: the game first, then a Friv grid (Harry, recording)
- **"This is one of the worst home screens I've ever seen."** / **"Road to the
  Golden Ball is like the main thing on the site. Play now."** The home leads
  with the game: a real picture, one plain line, a big Play now.
- **"A Friv style … a notable loading screen … then we have our games kind of
  laid out."** Other games are square picture tiles, one each; a short loading
  picture (about 1 s, skippable, once per session). The old Friv was
  "information overload": keep it clean.
- **"I don't think we should have all of these at the top."** On the home the
  site bar is slim: no strip of game links (the tiles do that job).
- **"Try the beta, sign up … buy it on Steam or download it on the App
  Store."** Nothing is sold yet, so: a beta email box, and the stores as
  "Coming soon" tags that are not links. Never invent a store link, a price,
  a player count or a review.
- Built as three looks on /home-new-dev for him to pick from (FACT-UI-022);
  the live home is unchanged until he picks. Stills: docs/stills/public-home/.

### 12 Nov 2026 — the Team room: two looks, its own board, a tab for every channel (Harry)
- **"Midnight slate and Light C as dark/light mode."** Picked from the four
  option pictures (docs/stills/team-room-options/). Dark = Midnight slate
  (warm greys, one green), Light = Light C (green paper, white cards, a dark
  green channel list: the admin's Knowitball look). The room follows the
  device's own dark / light setting until you tap ☀ / ☾ beside your name
  (per device; Auto | Dark | Light under Me). Paint only, in tokens
  (components/teamRoom/roomLook.css): never a look-specific layout.
  Measured (scripts/team-room/contrast.mjs): 5,604 texts, 23 screens x 2 looks
  x 2 sizes, lowest 4.5:1, 0 under 4.5:1. A faint row (the /commands chips at
  55% see-through) failed at 2.4:1: faint is done with a colour, not opacity.
- **"Just use one of those ESPN-like profile pictures … something football
  related for each of us."** Faces are club-style crests (Harry green with a
  ball, Mikey blue with a star, Leo violet with chevrons); bots get round
  badges. No letter-in-a-ring faces and no emoji as a bot's face.
- **"None of this page other than the activity pushes and the current work is
  being used."** The Team board inside the room shows only pushes a day,
  current-work bars and a small notes box. Cut a screen to what is used.
- **"Each page gets its own custom stuff."** Every channel has its own tabs and
  opens on its own first one (lib/teamRoom/channels.ts CHANNEL_TABS). A tab
  that does nothing is not shown; an empty channel says in one line what it is
  for and how to use it.
- **"By clicking on him I shouldn't get a chat … the patch bot is a bot."** A
  bot's page says whether it is really posting, what it does, when it runs,
  has Run now and its switch. A bot that does nothing is not in the list.
- **"Notifications should be asked when we first come in … the auto should be
  on."** Asked once per device, Turn on is the green button (a browser only
  lets a site ask from a tap). Per-channel mute stays on the channel's 🔔.
- Phone bottom bar: Chat · Board · Me · Activity (was Home · DMs · Activity ·
  You; DMs are in the list). (inferred from the picked option pictures)

### 12 Nov 2026 — THE admin look: "A for admin home and C for the rest" (Harry)
- Picked from option pictures (docs/stills/admin-look-options/sheet-390.png,
  sheet-1440.png): **"A for admin home and C for the rest — however I think we
  can do one more pass over and improve it a lot."** Built as the look
  "Knowitball" (`house` in lib/adminLook.ts), the one everyone starts on. The
  four older looks stay on the Look switch as skins (RUL-UI-007). Stills:
  docs/stills/admin-look-built/.
- **Admin home (/admin) = A**: calm tiles, greys, one green, no glows, no
  game-tab row (the menu already lists the games). It fits one phone screen
  (844 px page on a 390×844 phone, was 916) and nothing sits under the chat
  bubble.
- **Every other admin page = C**: a dark green side menu (a dark green top bar
  on a phone, the menu behind Menu), green-tinted paper, a list of links is
  ROWS with the count in one right-hand column (a game's home: one row per
  group). Group pages keep a picture on every card. Pages with no side menu
  (the Broadcast frame) get the same green as a top bar.
- **The one-more-pass rules, for anything added to the admin** (written at the
  top of components/admin/shell/houseTokens.css):
  one font family; type 12 / 14 / 16 / 20 / 24 px; spacing 4 / 8 / 12 / 16 /
  24 / 32; corners 6 px on controls and 8 px on boxes; one button (outline,
  the main action green); green only for the current page, the main action
  and a good status; no tracked-capital labels; no violet; no pills (the
  recorder pill is the one pill); small text at least 4.5:1.
  Measured on the five pictured pages at 390 and 1440 px: lowest text
  contrast 5.16:1, 0 texts under 4.5:1, 0 pills, 0 tracked-capital labels.
  Measure again with `node scripts/admin-look/shots.mjs http://localhost:3000`.
- **Supersedes, for the admin's default look only**: 20 Oct "the default look
  on the admin should be the clean light"; 19 Oct "Broadcast is the default"
  and "Look C (Broadcast) for the RBD admin pages on a computer"; 19 Oct
  "admin home = tile grid AND list behind a grid/list toggle" (in this look a
  game's home is always rows; the toggle shows only in the older looks);
  20 Oct "Bento … the count in a white pill" (counts are plain numbers here).
  Still standing: one layout for every look's pages, the one back arrow top
  left, the hub at /admin, a picture on every group-page card, the chat
  bubble bottom left, functional first.
- (inferred) The green menu is on the admin home too, not A's grey menu: one
  frame for the whole admin ("the admin feels like one app"). Say if the home
  should have the grey menu from picture A.

### 1 Nov 2026 — Glass stadium is a new UI option and the default (Harry)
- **"Go for glass stadium as a new UI option (make it default)."** Settings →
  Screens → **UI look: Glass | Pitch**, default Glass (`lib/star/uiSkin.ts`,
  `components/star/ui/glassLook.css`, root class `.star-skin-glass`). Glass:
  the blurred day stadium behind every career screen, dark-frost glass cards
  and buttons, white type, frosted top and bottom bars, a glowing green PLAY.
- **For the Glass look only**, this overrides the 1 Oct "green pitch, lighter
  rather than dark" ruling and the "no rounded / no drop shadow / square
  bars" rulings (P73, P85, P87, P106, P107). The Pitch skin keeps all of them.
- **"Do this for any page also that has the old ui (sponsors/achievements)."**
  Every `<Screen>` page (Sponsors, Achievements, Trophy Cabinet, Fame,
  Contract talks, Investments …) takes the same glass; club-colour glows are
  neutral glass in this look (they turned Settings dark red).
- The frost is dark (deep blue-slate), never white-on-white: white text must
  read over the bright sky.
- Prototype: `docs/stills/full-ui/L3-*.png`; built: `docs/stills/glass-built/`.

### 25 Oct 2026 — headers and volleys: no arrow, straight to the ball (Harry)
- **"When I said get rid of the arrow animation, what I literally meant was
  skip straight to the ball-hitting animation that we had with the headers,
  where you just click on the ball. Not make a whole new game up."** /
  **"This is complete overkill."** A small ask is built small: remove the one
  step he named, keep everything else. Never answer "remove X" with a new
  mini-game.
- **"It's just about maybe clicking the ball at the right time, in the right
  place, so that your movement still matters."** Built (lib/star/airTap.ts):
  the cross comes in once, then the old "Head it?" ball screen with its ring;
  the side of the ball you hit aims it.
- **"The camera is zooming in, players are staying the same size, and the
  penalty box is getting gargantuanly bigger."** No late zoom on a chance:
  the camera stays as the build-up left it, the men stay their size.

### 12 Nov 2026 — the admin feels like one app: a hub at /admin (Harry, recording)
- **"There should be a home page for the admin … the team board being the home
  page of the admin doesn't really make sense … we have no kind of hub."**
  /admin is the admin home: one big tile per area (Team → the team room, Road
  to Ballon d'Or, Website games, Studio, Marketing, Videos) and a SMALL "what
  changed" (live site dot + last 4 pushes). Every way into the admin lands
  there. "Admin home" is the first line of the side menu. Replaces the 20 Oct
  rule that the Team board is the admin's home. The tierlist Site content page
  moved from /admin to /admin/site-content. (app/admin/AdminHub.tsx, ADMIN_HUB)
- **"I press back, takes me to here" (out to knowitball.co.uk).** No back
  inside the admin leaves it: every back chain ends at /admin; only the hub's
  own arrow and "Back to Knowitball" go to the site. The room's ⌂ goes to /admin.
- **"If I click on any other page … this recording will stop."** The recorder
  lives above every page (components/admin/recorder/RecorderProvider.tsx, in
  app/layout.tsx); a pill "● Recording 12s · Stop" sits bottom centre on every
  page (bubble owns bottom left, the eye bottom right).
- **"I don't like how some of them have images on the front, some of them
  don't."** Every card on a group page has a picture: its still
  (lib/adminPreviews.ts), else the same drawn tile (group colour, icon, name).
  Hub tiles all use the same drawn icon square, no mix of photos and icons.
- **Marketing board: the Video link never opens GitHub** (it can't play big
  files): ▶ Video plays the card's upload from R2; else "Video: not uploaded yet".

### 25 Oct 2026 — the Team room is Slack's layout, full screen (Harry)
- **"It should just be a home icon rather than a whole column … the sidebar
  comes out too far while open and needs to be closable."** Inside the Team
  room there is no admin menu: one ⌂ in the channel list's header goes back to
  the admin home. The list is 220 px (drag 180–320, double-click = 220), a
  green « in its header (or Ctrl/⌘+Shift+D) closes it, ⌂ » in the chat's
  header opens it, remembered per device. Phone: the list slides over 80%
  (max 300 px); ✕, a tap outside or a swipe left closes it; bottom tabs Home ·
  DMs · Activity · You. (components/teamRoom/ChatPage.tsx, room.css)
- Channels replace the separate sections: 9 presets (#general, #ideas, #todo,
  #bugs, #health, #patch-notes, #connectors, #marketing, #context), renamable,
  never deleted. Red number only for @mentions and DMs; other new = bold.
- Plain messages, no bubbles: 15 px on 22 px lines, 36 px faces (Compact 20
  px), 16 px on a phone; a run from one person shows one face; hover bar
  😀 💬 🔖 ⋯ on a computer, tap for actions in line on a phone.
- **"The bug bot in this picture works really cool, I like that for ours."**
  #bugs posts are report cards: labelled fields and two wide buttons, Hand to…
  (outlined) and Mark fixed (filled green).
- In the room the page guide's eye sits top right; the rightmost top bar keeps
  56 px free for it (bottom right covered Send; inferred).

### 23 Oct 2026 — the Team chat is a Slack-style workspace (Harry)
- **"Channels with all of the tools and things we already have available in
  team board … reactions, threads, private DMs, a bot that automatically
  uploads patch notes into a patch notes channel and @'s everyone."** Team →
  Chat is channels (components/teamRoom/ChatPage.tsx): a channel list on the
  left (on a phone a full-screen list behind ☰, per the chooser rule), each
  channel carries its tool as a tab under its name (Messages | tool | 📌), a
  thread opens on the right (full screen on a phone). On a phone the big
  "Team chat" title steps aside so the channel fills the screen (inferred).
- A tapped message shows its actions IN LINE under it, not floating: the
  floating strip covered the words and ran off the screen on your own
  messages at 390 px (seen in the build stills, 23 Oct).

### 20 Oct 2026 — the Team area is the admin's home (Harry) — SUPERSEDED 12 Nov 2026 by the hub at /admin (above)
- **"The team area should be the default home area, and it should open on
  Team board, and have its own tab on the left."** Every way into the admin
  (Admin in the site menu, Settings → Admin pages, the admin slide-out, the KIB
  Admin app via /admin/home, ← on a game's home) lands an admin on
  /admin/team, Team board. "Team" is the FIRST line of the side menu, a solid
  bar while you are in it; inside it the menu lists Team board, Team chat,
  Ideas, My to-do, Patch notes, then one line per game; no game tab is lit.
  In a game the menu is Team, the game's home, its groups, as before. Testers
  have no Team area and keep the game home. `TEAM_HOME`, `adminHomeFor`,
  `backFor(path, role)` in lib/adminRegistry.ts. Same layout in all four skins.

### 20 Oct 2026 — every domestic cup gets its own screen (Harry)
- **"The Lower League Trophy needs its own screen like Mikey's FA Cup one (and
  the international ones)."** A cup is not a long list on the League page.
  League → Table → a cup's tab shows where it stands for you (headline, the
  round-by-round road, Open); Open is the cup's own screen
  (`components/star/CupScreen.tsx`): your road, Mikey's "Road to the Final"
  bracket from the last 16, every round's results (edge arrows between
  rounds), who is still in it, and "The draw" replays the latest draw. One
  screen for the FA Cup, League Cup and the Trophy, in each cup's own colour
  (`lib/star/competitionLook.ts`). Reuse the round-up's Board and Bracket,
  never a copy. The Trophy's round 1 tab went from a 56-row list (about two
  phone screens) to one 844 px screen. (Applying it to the FA Cup and League
  Cup too is inferred from "like the FA Cup one".)

### 20 Oct 2026 — one layout, four skins; one back arrow; the chat bubble (Harry)
- **"Redo all of the other looks … right now it's like they're different skins.
  In reality, I want everything to look the same, but with a different kind of
  skin … They can't just click Clean light and suddenly I'm on a different admin
  page with a different layout."** The admin Look (Broadcast, Bento, Ops room,
  Clean light) changes paint only: colours, fonts, corners, surfaces. Every look
  has Broadcast's layout (group tiles home, group pages of picture cards, side
  menu, game tabs). Paint lives in tokens: `--sk-*`
  (components/admin/shell/skin.css) for the home and group pages, `--bc-*` +
  components/admin/broadcast/skins.css for every BroadcastPage. **Never add a
  look-specific layout.** In the light looks a page's own dark tiles stay
  dark and stay readable: the ink guard (broadcast/inkGuard.ts) gives dark
  boxes light words and fixes words that vanish. Measured with a contrast
  audit at 390 px in Clean light: about 320 words under 2.6:1 on 12 pages
  before the guard → 0 to 3 a page after (most of those are clipped rows).
- **Bento group cards must read** (Harry: hard to read): dark words on a pale
  tint of the group's colour, the count in a white pill.
- **Back arrow: "Always top left … always the same."** One component
  (components/admin/BackArrow.tsx), 16 px in on a computer, 12 px on a phone,
  skinned per look. It goes to the page's group (a group page → its game's
  home). BroadcastPage, the admin shell and the slim AdminTopBar (pages with no
  frame) carry it; never draw a page's own back link. A screen inside a page
  may pass `back={() => …}` to step back one screen.
- **Team chat bubble: "fixed at bottom left on every page … as long as, if it
  is covering something, I can still press it."** 40 px, bottom left (right of
  the side menu on a computer), only the round button takes taps, fades to 40%
  and lets taps through while you scroll or drag, half see-through over a
  control. The page guide's eye never takes top left (the arrow) and sits
  above the bubble when a page puts it bottom left.

### 19 Oct 2026 — key controls never below the fold (Harry)
- **"I heavily dislike when ui is off the screen that could be very easy to
  press on the screen."** On Infinite Highlights at 1440×900 the Next button
  and the chance name sat under the tall pitch. The main controls (chance
  name, flag, Prev / Play / Next, and Save / Commit on a phone) now sit in a
  dock ABOVE the pitch, pinned to the top while you scroll. Pin at the TOP,
  not the bottom: the match counts top bars and sizes the live pitch under
  them, so a top dock never covers the ball. A sticky SIDE column must carry
  `data-side-column`, or the match mistakes it for a top bar.

### 19 Oct 2026 — the Team room and the admin side menu (Harry)
- **"We need to be able to close the side tab."** On a computer, « at the top
  of the admin side menu folds it to a 64 px strip of icons (remembered per
  browser); » opens it again.
- **"Don't like this big block between them."** The thick dark scrollbar
  between the side menu and the page is gone; the menu scrolls without one.
- **Team room parts sit in a top toggle AND in the side menu**: "this top
  toggle happens when u enter the team board from the side menu - actually
  all of these could be on the side menu too". Board | Ideas | Chat | To-do.
- **"Use Higgsfield wherever needed for all UI"**, and he wants to try a third
  admin look beyond Ops room / Clean light because "even the groups on the
  side, it's a bit hard to see everything".
- **Picked from 8 Higgsfield looks: "D and F are my picks"** — D Broadcast
  (midnight blue, floodlights, slanted TV bars) and F Bento (a soft colour per
  group, friendly icons). Both go on the admin Look switch; every group visible
  at once. Pictures: docs/handoffs/2026-10-19-admin-looks/.
  Built 19 Oct: Broadcast is the default; both show all 12 groups on one
  computer screen (page 934 px tall in a 900 px window).
- **D and F are for the admin pages only.** "It's not every screen in D and
  F (that is just for the admin page). I meant the actual UI of every game
  like how the play area looks good — the inside of every area needs work."
  ~~The Play Area is the standard the inside of every game is brought up to.~~
  Narrowed the same day: **"forget about the site games and everything JUST
  the admin for road to ballon dor."** The pass is the inside of every Road to
  Ballon d'Or admin/test page (lib/adminRegistry.ts, section rbd), brought up
  to the Play Area (/star-play-dev). Not the game screens, not other games.
  ~~Built that way: Retirement screens rebuilt in the Play Area's dark-card
  look.~~ Harry, same day: **"the before looks way better — I don't know why
  we are basing inside pages on the play area when that's one of the pages
  that needed re doing — I just meant the entrance to it was good, this page
  is fine."** Reverted. The Play Area's inside is NOT the standard; the bold
  game-style Retirement page (big caps title, yellow labels, chunky coloured
  buttons) is fine as it is. Ask what the bar is before restyling an admin page.
- **Look C (Broadcast) for the RBD admin pages on a computer**: "C for pc cos it
  takes up the screen and looks cool"; "each screen should fit what it's about
  and scale perfectly on pc and phone". Two Higgsfield options per page:
  https://claude.ai/artifact/AM271hrdJEP56voyAoZ6zW ("these are starting to look
  a lot better").
- **One full page per group, not one jumbled home**: "we could just have a
  separate page in full for each sub set of admin pages — I like that idea
  rather than a jumbled home page." Admin home shows the groups; each group
  opens its own full page of its admin pages.
- **Picks from the options page (19 Oct)**: admin home = option 1 (tile grid)
  AND option 2 (channel-guide list) behind a grid/list toggle; a group's own
  page = option 1 (picture cards); Retirement screens = option 2 ("I like this
  style a lot": careers rail + journey cards with pictures and PLAY); Real
  moments = option 2 (list + big replay, "sickkk"); Goal videos = option 2 only
  "if it can actually edit the highlights in some way functionally", else leave.
  Real Goals = option 2 (featured goal + rails).
- **Admin pages are functional first** (Harry, 19 Oct): "how are these admin
  pages — remember these are functional first". A restyle keeps every control
  and what it does; a mock-up that drops or fakes a function is wrong. And a
  new admin page must be quick to make: one registry line puts it on the home,
  its group page and the side menu; the shared Broadcast frame gives it the look.
  **How:** one line in lib/adminRegistry.ts + wrap the page in `<BroadcastPage>`
  (components/admin/broadcast/BroadcastPage.tsx: Panel, PanelGrid, Btn, Pill).
  scripts/admin-look-guard.mjs runs in `npm run build` and fails a new RBD
  admin page that skips the frame; its NOT_YET list only shrinks.
- **Test pages vs admin tools** (Harry, 19 Oct): "we need to differentiate what
  are test pages for us to test new features and what are admin pages for
  features we have and like and are tuning." `TEST_PAGES` in
  lib/adminRegistry.ts; group pages show Admin tools first, then Test pages.

### 18 Oct 2026 — admin pages get real design (Harry)
- **"I like the idea of the grouped admin … but it's not the UI I was
  imagining."** Said of the overview page's drawn phone mock (dark/amber
  cards, search, chips). The grouping stays; the look does not.
- **"The team board has to be its own full page with fully made UI."** Not a
  card on the admin home and not a plain list: its own designed page.
- **"Make a bunch of UI on Higgsfield — I want it to look and feel really good
  even inside the admin pages."** Admin and dev pages get the same design care
  as player screens. Design on Higgsfield first, show the options, build the
  chosen one. "Admin is just for us" is no longer a reason to skip design.
- **Picked: "the ops room looks really cool"** (design B) — built as the
  admin look, with Clean light (D) behind a switch ("let's build ops board and
  clean light with a toggle"). `components/admin/shell/`.
- **"This is too much for an admin page — focus on simplicity", then "keep
  pictures, just simpler than these".** Rich cinematic art banners were too
  much; one flat line-art icon per group (public/admin/icons) is right.
- **"As long as when you hover over it, it says what it is."** Every icon,
  tag and owner letter carries a hover label (`title`).

### 18 Oct 2026 (third pass) — the transfer window keeps the Home look
- **Colour, but in the Home screen's style, not another screen's.** The
  Deadline Day version: "you did not really stick with the design style of
  the homepage … it should be more of the same type of design style as the
  home page". Use Home's tiles (dark glass lit from the top in one colour,
  coloured edge), ScreenShell and the bottom bar. A special screen's look
  (Deadline Day) stays on that screen.
- **A grade's colour says how good it is**: S a strong positive green, A a
  lighter green, B yellow, C orange, D red.
- **A list you pick from is A to Z**, unless asked otherwise.
- **Don't show a label that promises something the game doesn't do.** "Star
  man / First team" became how keen the club is (Desperate, Very keen, Keen,
  Interested) with a four-step bar.

### 18 Oct 2026 (later) — the transfer window, second pass
- **A chooser's list is a full-screen page, never a sheet.** The bottom
  sheets for League and Club were "very horrible to look at … it should be a
  pop-up that covers the whole page". ✕ goes back with nothing changed; a
  pick goes back with the pick shown.
- **Don't show a number the next screen is about** (the offered wage in the
  club list: "should be hidden from the user until they actually start the
  negotiation").
- ~~**Too black and white is dull**: "a bit more colour … the vibe of the
  deadline day screen".~~ Replaced by the third pass above: colour in the
  Home style.
- **A season grade is a letter** (S, A, B, C, D), not "Great"/"Crazy": "a
  classic lettering system … makes you think, I need to get an A next season".

### 18 Oct 2026 — the transfer window is New Star Soccer's screen
- **"Just use the New Star Soccer system for now. And create that perfectly
  with the same design style that we've been using for most of the stuff on
  the home pages."** From a screenshot of NSS's "Desired Transfer": three big
  rows, Nation → League → Club, each opening its list, then "Negotiate
  contract with …", ✕ / ✓ at the bottom. My first drawing (every club in one
  long scrolling page, grouped by league) was "quite messy … requires you to
  scroll, probably, a lot". The main screen does not scroll; only a list
  opened from a chooser may (`components/star/TransferHub.tsx`).
- A league chooser only lists leagues where a club is interested; a club
  list shows a European tag (NSS's "(CHAMPS)").

### 14 Oct 2026 — menus open on the tap's own frame (Harry)
- **"There are too many animations in the menus. If I click on something, it
  should just go straight in."** A tap shows the next screen at once: no fade,
  slide, rise, stagger, zoom, scale-in, delayed reveal or wait before going on.
  Measured at 390×844 (dev server, tap → screen still): Home → Settings
  3485 → 392 ms, Settings → Home 3433 → 360, Home ↔ Stats 873/966 → 54,
  Phone 1348 → 90, a phone app 667 → 164, League 944 → 192.
- **What this means when building:**
  - `kit-rise` / `kib-rise` / `RiseIn` no longer animate (kept as names so old
    code compiles). Do not add a new entrance to a menu, list, tab or screen.
  - A tab or arrow tap on swipe pages jumps; only a finger that dragged the
    page part-way gets a 140 ms settle.
  - Phone apps open without the icon zoom; no icon stagger; a badge pops only
    when its count changes while you watch.
  - Dropdowns (league mini-table, shop menus) just appear. Bars start at
    their value; they only glide when the value changes.
  - No `setTimeout` between a tap and the next screen (the contract "signed"
    stamp held 1.3 s; the 3D doors faded 350 ms — both gone).
- **Still allowed:** press feedback on the button itself, 80 ms or less
  (`kib-press`, `kit-btn` are 70 ms); progress bars that show real work; a
  value that changes while you look (count-ups, a can filling the bar); idle
  loops that do not hold anything back; in-match play and cut scenes.
- **Moments, not menus, keep their reveal** — they use `kit-reveal`, never a
  menu: awards night (`SeasonAwardsScreen`, `BallonDor`), the signing
  (`TransferSigning`), post-match money (`PostMatch`), deadline-day and
  knockout/play-off roundups (Mikey asked for the bracket animation, 8 Oct),
  the cup draw, the vote ceremony, the call-up. If Harry calls one of these a
  menu, it loses its reveal too.

### 14 Oct 2026 — texture packs are a picture dropdown (Harry)
- **"I think texture packs should have its own drop down where you can see a
  preview image."** Settings → Texture pack is a button showing the current
  pack's picture and name; tap opens a sheet (bottom on a phone, centred on a
  wide screen) with one row per pack: picture, name, one line, a tick on the
  current one. Choosing applies at once. The pictures are the real 3D match
  (same chance, same camera, golden hour, `?pack=<id>`), 288×201 WebP, 2–13 KB
  each (`public/star/texture-packs/`). The list reads `TEXTURE_PACKS` +
  `TEXTURE_PACK_PREVIEW` (lib/star/style3d/texturePack.ts), so a new pack shows
  up by itself. A choice with a look to it gets a picture, not a word (inferred
  for other look settings).

### 13 Oct 2026 — shop playtest (Harry)
- **A can is about the size of a boot or a watch on its page** ("way too big on this
  page"): the Showroom can went 581 → 348px tall at 390×844.
- **No wild effect round a product** ("the can shouldn't have this wild thing around
  it"): the Elite can's baked lightning aura was masked off the picture.
- **Every place you own has a way in.** "How do I actually access my home?" — My home
  sits on Home's bottom strip and on the shop's Homes category.

### 9 Oct 2026 — the shop has no front page (Harry)
- **"WHY THE HELL IS THE SHOP STILL NOT DONE????"** He liked "Showroom swipe +
  Feed" and called the framed-card grid "horrendous"; earlier: "70% of this
  isn't even the shop". So the shop opens straight into the Showroom (one item
  full screen, swipe sideways for items, up/down for categories). No framed
  tiles anywhere. Sponsors, Casino, Store and the 3D shop are small doors at the
  end of the category rail.
- **Every way in lands on the Showroom**: Home's Shop swipe/tab, the boots
  warning, the cans button, the phone step, the 3D shop's Back.
- **A hero picture must have real detail.** The flat Blender boots read as "a
  plain white blob"; the boots are now Higgsfield product shots (one per level).
- **Nothing may sit on a buy button.** The dev-bench eye covered "★650"; on the
  bench the buy row now leaves the corner free.

### 8 Oct 2026 — Settings is the "hybrid" (Harry)
- ~~**Version on top: Classic | Standard | Preview**~~ (superseded: the Version picker went, FACT-UI-014; RUL-UI-001), one tap sets every New |
  Old switch (`lib/star/gameVersions.ts`; names in one constant). "Custom"
  once a row is changed by hand, with Undo. A new look goes into Preview
  first; Classic is always every old option.
- **First screen, no scrolling at 390×844**: Version, then Full screen,
  Sound, 3D quality, Skip the line-up. Everything else is a folded group
  (Match, 3D world, Screens, Career & saves), one open at a time.
- **Developer tools are their own tab**, testers and admins only.

### 8 Oct 2026 — play-off brackets (Mikey)
- **A knockout is shown as a bracket, mirrored like a cup "Road to the Final"
  graphic**: side A left, side B right, final and trophy in the middle. When a
  round finishes, "the lines growing and attaching and then becoming a new
  fixture": scores pop, the loser fades, the winner's line grows and his crest
  slides into the next tie (`components/star/PlayOffRoundup.tsx`). Shown before
  each of your play-off matches. No league positions on the crests ("it
  doesn't need to say what position in the league they finished at").
- **Cups and Europe: a results board after every round you play, and the
  16-club bracket from the last sixteen** (`KnockoutRoundup.tsx`). Two-legged
  ties show the aggregate big and the legs small; "aet", "pens 4–3" and a ✅
  on the side that won on penalties. Europe's league phase ends with the table
  splitting: top 8 to the round of 16, 9th–24th into the play-off, the rest out.

### 5 Oct 2026 — post-match relationships are bars, not numbers (Mikey)
- **No "+10" chips after a match.** The boss/team/fans row shows three bars at
  their real values; when that beat arrives each slides to its new value,
  going green if it rose and red if it fell. No number beside it. The old chip
  showed the raw table number, which was about three times what the bar moved.

### 5 Oct 2026 — the phone's Back button (Mikey)
- **The phone gets a Back button on the right, like an Android phone's** —
  "that white thing at the bottom… it's not very noticeable." On every phone
  page: in an app it goes to the home screen; on the home screen it puts the
  phone down. Replaces the home pill (strikes "Closing it is the home bar" in
  the 1 Oct screens review below).
- **A button in a corner must look like it belongs there.** The first version
  (a white pill) "doesn't fit that screen properly because the phone has curved
  corners… looks like you've just stuck it on there." Fix: the same tile as the
  game's bottom bar (DashboardShell's NavBtn), in the right third of the bar,
  padded clear of the curve. "It should be the same style as the rest of the
  things."
  ~~Then, same day: "maybe you don't have it contained in a box… just nicely
  placed on the right." Superseded:~~ **No box: a bold icon + word on the bar,
  Home on the left (to the phone's home screen, dimmed when already there),
  Back on the right.**
- **The phone's league table is zoomed in**: "it doesn't need to show all of
  the clubs… show the top 10, then scroll down." Rows about twice the height
  (14.5px type, 22px badges); about ten clubs fill the screen.

### 1 Oct 2026 — football screens, the title, the league page (v0.23 W7)
- **"When it's in the training or drills or match, we definitely use the pitch
  kind of UI."** (P92) Training, the drills and the match chrome are green with
  chalk lines in BOTH looks: wrap them in `ui/PitchScope.tsx`, never a second
  stylesheet. The canvas is not touched.
- **Title screen: "this whole pitch with the football, the name of it, the
  background's like a net. Our guy should be standing … on the left."** (P82)
  Net behind, pitch under, a ball at his feet, the menu flush to the right
  edge, no store badges. "I don't want you to just look at NSS and do exactly
  what it is": our own Anton wordmark and club-colour light, slanted buttons.
- **"We could do this fixture page with the league, and you have a bell, like
  maybe in the middle somewhere … straight in, no yap at all."** (P90) The
  League screen is one page (`MatchWeek.tsx`): edge arrows flip Results ·
  Fixtures · Table · Scout · Awards · Squad; bottom bar Back · 🔔 · Play. The
  bell is the middle of the bar and opens the live-score clubs.
- **Play as ▾ sits on the line-up animation** (it opens the position choices
  and stops the auto-kick-off while open). Inferred from P91/P93 (the line-up
  replaced the match-day page, which used to hold the picker).

### 1 Oct 2026 — tutorials are pointers, not cards (v0.23, "HUGE UPDATES" review)
- **A tutorial is small pop-ups with a hand pointing at the real thing, in order**
  (P7, P67, P68): "Home", "your player", "star rating", "energy", then "Go to
  training", which you must press. Never a "This is Home" card. Use
  `components/star/PointerTour.tsx` and put steps in `lib/star/tours.ts`; mark a
  target with `data-tour="name"`. A "?" in the header replays a screen's pointers (P42).
- **No hidden numbers, no explaining sentences** (P4, P5, P12, P13, P15, P51):
  no "+N Star Points", "1 to 100", "never goes down", "A session: 30 energy ·
  3 tries". The star points breakdown lives in the Star Pass, shut until the
  tutorial is done.
- **After a match the order is:** star bar rises, match rating, relationships,
  pay, achievements one at a time; Continue is shut until all are seen (P27).
- **News is a headline and one line** (P28) — but on its own full-screen page, TV-style (Harry, 1 Oct 2026, v0.23): an animated BREAKING NEWS band on top, a scrolling ticker band along the bottom, the picture (face + crest), tap to continue. "Some stuff clean, some stuff a bit not clean": crisp type and layout, crooked bands, a torn headline strip, scan-lines. Not a small pop-up over Home.

- **1 Oct 2026 (HUGE UPDATES review, v0.23): the game must feel like an app, not a
  website.** Four rulings, all built as shared pieces in `components/star/ui/`, so
  use them rather than drawing your own:
  - **One heavy font everywhere** (P105: *"this font is so much better … use this
    font across everything"*). Anton, set once in `ui/flat.css` on `.star-root`
    for headings, buttons and every `font-black`/`font-extrabold` label, in both
    looks. Plain `font-bold` sentences stay in the page font so a paragraph is
    readable.
  - **No floating pills** (P73, P87: *"I don't like the floating pill effect of
    everything … that's so AI"*). A panel is flat: full width, square edges,
    fading into the page. Use `FlatPanel` (`ui/Flat.tsx`), not a rounded card on
    grey. The Pitch look's card is see-through grass with no drop shadow (P106).
  - **Square bars** (P85, P107: *"squares with very clear, maybe even animated,
    progress"*). `StatBar` and `SquareBar` are square, outlined and ticked.
  - **A top HUD** (P80, P81, P86: *"the pills at the top change based on what
    screen you're in … but your energy never leaves"*). `TopHud` (`ui/TopHud.tsx`)
    in the shell; which cells show per screen is `HUD_SPEC`. Energy is in every
    one, with its can: USE when you hold one, BUY (opens the cans shop) when not.

### 1 Oct 2026 — screens review (Harry, "HUGE UPDATES", P39-P97)
- **Never stack tab rows.** Stats had three (Stats·Home·Shop, Season·All·Records,
  Stats·Contract·Status): "that is bloated". Now one row: a League arrow at the
  left edge, a Home arrow at the right edge, "‹ Season ›" between them. Edge
  arrows ("an image, the little word") are `ui/Nav.tsx`. The Premier League
  mini-table left Stats (Home has it, League has the full table).
- **A page that is a list has no title and no Back button on it.** "The style
  doesn't need to be there and back doesn't need to be there." Back / the page's
  own switch / Home are a fixed bottom bar (NSS: Back / Lifestyle / Buy), and the
  top HUD carries money and energy. Style's first item moved from 302px to 173px
  down a 390x844 phone. "My stuff" went (a 3D home replaces it later).
- **Relations cards carry no text** — a face, one word, a square animated bar
  with the number on it, a play button, a "?" that says one line ("a good
  relationship with the team means you'll get more chances during a match").
  An empty slot is blacked out, not hidden (NSS's girlfriend and sponsors).
- **The phone is a phone.** Closing it is the home bar (tap or swipe up), not a
  "✕ CLOSE PHONE" pill. The red dot shows only while something is unread and
  clears once read. Apps you do not have are blacked out; an empty page is
  blacked-out slots, not a blank.
- **Pre-match is an animation, not a page.** Play → the line-up draws in and
  kicks off by itself → the match; a prompt only if energy is low when you press
  Play. The black "KICK OFF" panel is a pitch. Energy-mode icons run green,
  yellow, red (red the most intense).
- **Energy never leaves**: the top HUD is on the shop pages, Store, Casino and
  Settings too. Run-up options live under "Play style", not in Settings' middle.

### 1 Oct 2026 — "findable" means the first screen
- **A thing made easier to find has to be on the first screen without
  scrolling** (from "fix the new problems": the Sponsors strip sat under the
  cans, below the first screen of a 390x844 phone). Measured before choosing
  a spot: under the next-match card it ended at 778px against the Play
  button's top at 772px — 6px short, so it would have been cramped. It went
  into the hero as a pill opposite 3D / 2D (294–326px). Measure, don't guess.

### 30 Sep 2026 — sponsors, fame and Home
- **Never show the exact amount needed to unlock something — show a bar.**
  Harry, on "Needs Icon (80 fame)": *"I don't like the idea that we tell them
  exact amounts that are needed. To me that kind of just kills the game…
  I'd rather a progress bar than 'you need 80'. That makes them kind of want
  to work towards it."* Name the level ("Needs Icon"), draw how far you are,
  leave the number out.
- **A feature people can't find is a broken feature.** "How do I even get
  there? … That feels quite hidden away." If a screen matters, it gets a way
  in from Home, not only from a menu two taps deep.
- **A card cut in half by the bottom bar is "jarring".** Said of the KIB cans
  on Home. Keep a card short enough that it reads as whole, not a title with
  its contents chopped off (cans + energy went from 303px to about 130px).

### 30 Sep 2026 — the shop (review of Mikey v0.7)
- **The four shops come first.** "Probably should do these four first instead
  of those two … this makes them seem like small things." KIB Cans, Boots,
  Style, Sponsors are big picture tiles at the top of the Shop page; Store and
  Casino sit under them. Each tile carries a live line (cans owned, boot
  matches left, fame from stuff, deals signed).
- **A level is a thing, not "L1".** "What is a level one sports car? …
  broken down motorbike, normal car, Tesla, sports car, Lamborghini … actual
  images of each one … instead of L1, L2, L3." Every level of every Style
  item has its own name and its own drawing (lib/star/lifestyleLevels.ts,
  components/star/StylePicture.tsx). Generic names, never real brands.
- **"You should always be able to see how much fame stuff is giving you."**
  Fame is on every card and in a strip at the top of Style, and it is the
  real share of your fame — not the item's raw status number.
- **"Way too long."** A list of rows with five price buttons each became a
  3-wide grid of picture cards; the detail is in a sheet you tap open.
  Measured at 390 wide: the longest Style tab 1,663 px → 686 px.
- **"A little place where you can see all your stuff."** My stuff: boots,
  cans and everything owned, each with its fame and seasons left.
- **Boots: "like a gallery, like I'm in a shop … hover over a shoe and buy
  it."** A swipeable lit shelf of drawn boots; tap one for all five levels.
  The walk-around 3D shop he described is NOT built — a much bigger job.
- **Holiday is its own group** (p7): jet, villa, island. Level 5 should
  "unlock something crazy" — the slot is shown as "to be decided" until a
  real reward is designed; never invent one quietly.

### 30 Sep 2026 — the signing, training sessions, the 3D/2D pill (Harry, Mikey v0.7 review)
- **A form to read is not a moment.** On the paper contract: "The contract
  showing the real terms is really cool… this isn't that interesting… have them
  sat down together and then you show him actually signing the contract… tap and
  you would sign." Keep the real numbers, but stage them: your player and the
  manager at a desk, the terms big on the contract (club, seasons, wage), tap →
  the pen writes → handshake → Continue. About 2.6 s, Skip always there
  (`components/star/SigningScene.tsx`).
- **A screen that only repeats what the next one says goes.** The FA Youth Cup
  newspaper after the offer: "that's useless, that page." Removed from the
  signing flow; the component stays.
- **Limits are shown, not counted out in words.** Training sessions: "it should
  be only seen through energy… as you click on a training, it should say you
  have no more sessions this week. It shouldn't just say '1 out of 2 sessions
  remaining.'" Sessions are charge cells (⚡); at zero the cards still answer a
  tap with one final pop-up, "No more sessions this week".
- **A switch must change what is right next to it.** "16, the 2D flick doesn't
  work here" — the 3D/2D pill on the Home hero flipped every match figure but
  not the hero beside it. Now it flips the hero too. (inferred: "flick" = the
  flip pill; there is no drag-to-spin on Home.)
- **A stand-in that says it is a stand-in reads as broken.** The spin page's
  back view: "on the back does not work." The back is now the same drawn man
  from behind (name + number, back of the head), not a separate flat drawing.

### 1 Oct 2026 — New UI Home layout and a lighter pitch
- **Home keeps the top bar, star/energy block and bottom arrows; the player area goes back to the earlier structure**: goal behind, player standing lower-left, Reputation / Fame / Goals / Assists to his right. "The actual structure of where the player is standing … that is how we want it to look." No league table, no tab row.
- **"The general vibe should be the green pitch style. Also, make everything a lighter version … rather than everything being so dark."** The pitch variables in `components/star/ui/pitchLook.css` are one step lighter (stripes #2c8a4b/#257a41, page vignette 18%); option B (two steps lighter) is in the 1 Oct stills. White text stays only on greens at or below 62% lightness.
- **Phone with every app open = an old save** (no `unlocks`); a new career greys the seven store apps.

### 25 Sep 2026 — training levels
- **Level 1 of every training game opens on a how-it-works card.** "A very
  short, small tutorial or pop-up… doesn't have to be many words, just
  something that tells you how it works." A small drawing, three one-line
  steps, the star rule (1st ★★★ · 2nd ★★ · 3rd ★), one "Let's go" button
  (`components/star/TrainingIntro.tsx`).
- **Vision counts you in: 3, 2, 1, GO — picture hidden until GO,** with
  "Pick the free pass" under the number. Before every try, not only the first.
  Judge both at `/star-dev/media-lab?training=vision&level=1`.

### 24 Sep 2026 — energy-mode icons
- **Low / Medium / High are icons, not words.** From Mikey's three concept
  images: a split ring with a lightning bolt breaking through it — red Low,
  amber Medium, green High. "Instead of saying what it is, it should just use
  these icons… design new icons based upon these concept images." Drawn as
  vector (`components/star/EnergyModeIcon.tsx`); 2 · 4 · 6 sparks show the
  level without colour. The chosen one glows; the others dim.
- First pass at 34px was too small and the thin bolt read as a black line —
  46px and a chunky two-tone bolt fixed it. A thin shape under a thick
  outline disappears at phone size.

### 23 Sep 2026 — the social feed posts
- **Posts look like real social media, not cards.** Verbatim: the posts "are
  all boxed with curved things… what I want is how it is in the concept image
  where it actually looks like social media, where they just integrate nicely."
  No box: posts run edge to edge with a hairline between them, picture in a
  left column, name + tick + handle + time on ONE line, a full action row
  (replies, reposts, likes, views, share). Measured on 7 sample posts: 1,413 px
  → 1,239 px at 390 wide.
- **No category labels on posts.** "Some of them currently are labeled as back
  page or stats or club, which is unnecessary." Who posted it is enough.
- **A stat box or award card is an attached picture.** "If you want wording,
  then it will be at the top. And then below, it will be kind of like that same
  type of image thing." Words first, the graphic under them like a photo.
- Judge posts at `/star-dev/media-lab?feed` — the real post component with
  fixed sample posts.

### 23 Sep 2026 — the page guide (the eye)
- **"There should be an information panel on every single page in the admin
  sections: just a little eye on how to use whatever's currently on the page…
  the same UI across everything."** Every admin/dev page carries the same eye
  button (bottom-right unless it would cover a control) opening one panel:
  what the page is, every button by its on-screen label, where saving goes,
  whether it commits to the repo, where it shows up in the game. One look,
  one data file — see the `admin-page-guide` skill. This is where explanation
  lives on a dev tool, so the tool itself can stay picture-first.

### 21 Sep 2026 — Infinite Highlights, second pass
- **"The actual infinite highlights page should also have the editor tools in
  there."** Seeing a broken chance and being able to fix it are one job, not
  two screens. If a review tool can show you a fault it should let you correct
  it on the spot — flagging and then hunting for the same chance in another
  tool is the gap. Drag, + Team-mate, + Opponent, Remove and Save are now on
  the highlights screen, the SAME code the gallery runs
  (`components/star/EditableFrame.tsx`, `lib/star/scenarioEdit.ts`).
- **One editor, not two.** Same ruling as "one generator, one renderer",
  extended to editing. The drag/hit-test/add/remove/save code was lifted out
  of the gallery page rather than copied into the second one — a second copy
  drifts, and this build has been burned by exactly that before. Proved by
  rendering the pre-refactor gallery beside the new one: the version screen
  and a real add+drag came out **byte-identical** (same PNG sha256, same
  localStorage record).
- **A control only appears when there is something to do with it.** Save and
  Discard show up the moment a picture is edited and not before; "revert to
  the generated chance" only on one that has been saved.

### 21 Sep 2026 — Infinite Highlights
- **"A test that measures the wrong path passes; a person flicking through a
  hundred real chances catches it in a minute."** Said after a camera change
  shipped broken, signed off on a measurement of the wrong code path and only
  caught when he played it. The ruling this sets for any review tool: optimise
  for how fast someone can SEE a hundred of the thing, not for features. One
  big Next, arrow keys, swipe, one tap to flag.
- **A review screen must run the real generator, not a copy of it.** Extended
  from "render the real thing, never a mock-up" (20 Sep) to cover how the
  thing is MADE, not only how it is drawn. Infinite Highlights and the
  gallery's Simulate both go through `nextHighlight`/`nextSim`
  (lib/star/gallerySim.ts) and both draw through `paintMarked`
  (lib/star/scenarioFrame.ts) — one generator, one renderer, or the tool can
  agree with itself while disagreeing with the game.
- **A ring goes on the body the fault names.** Measured: 4 of the fault
  strings ("defender standing on you", "defender piled on the ball", "you are
  off screen", "the pass target is off screen") were falling through to a ring
  on the BALL, which points at the wrong thing on screen. Each rings its own
  culprit now.

### 21 Sep 2026 — the admin nav panel
- **"Have that somewhere on the screen on PC, more so than mobile."** The one
  stated exception to phone-first below. Admin/dev tooling is judged on a
  desktop, so the edge tab is desktop-only and absent on a phone rather than
  shrunk — a floating element on a phone collides with the games' own corner
  buttons. This does NOT loosen phone-first for anything players see.
- **"If I'm on the scenario page, I can easily get back to the homepage, and if
  I'm on the homepage, then I can easily get back to the scenario page."** Every
  admin/dev destination in one list, reachable from every page including the
  immersive ones that hide the normal nav. Getting out has to be as easy as
  getting in.

### 21 Sep 2026 — the gallery, second pass
- **"Across formations… is kind of irrelevant."** Verbatim: *"it should be a
  toggle to even show it right now because it's taking up 60% of the screen
  and it doesn't actually even work. You can only see 3 formations. It doesn't
  change anything… for now it would make more sense to have that space be the
  simulate random option or just nothing there."* Measured: on a 1280-wide
  screen the strip owned the whole right column — 60% of the width — by
  default. It is now behind a toggle, OFF, and the space is the Simulate
  button. NOT deleted: he wants it back later.
- **"I should be able to add more than 10."** A fixed grid size is a cage. Any
  grid of seeded versions gets a "+ Add version" tile and remembers the count.
- **A dev tool that only lets you MOVE things is half a tool.** Verbatim:
  *"you can't add teammates, you can't remove opposition, add opposition.
  There are a few bits of the editing tool missing."* If a screen lets you drag
  a thing, it should also let you add one and take one away.
- **"I just need an output."** On Simulate, verbatim: *"all the simulate should
  do is simulate one screenshot or one scenario, as if a player was playing the
  game… Right now, unless that is what you're saying, which doesn't sound like
  it is, I don't need a bunch of data. I just need an output."* A run counter,
  a fault tally, a hit rate — none of it goes on screen. Measurements belong in
  the hand-back report. The screen shows the picture.

### 21 Sep 2026 — the gallery rebuild
- **"It's literally just a scenario gallery."** The front page is three things and
  nothing else: 11-a-side, 5-a-side, Scenario Builder. No preamble, no
  explanation, no note about what the page is for.
- **Text is the enemy.** The page measured **25,836 px at 390 px wide** — about
  31 phone screens, most of it prose. Before/after pixel height is the metric
  for "is this simpler", and it must go in the report.
- **"Appleified."** The reference is the App Store *Today* tab: one full-bleed
  picture per card, one short title on the card, the content IS the card rather
  than a caption about it.
- **Drag-to-edit stays.** Asked whether it was part of the clutter: *"No, I think
  the drag-to-edit is not the problem on that page."* It is a feature, keep it.
- **A fault is a ring on the thing that is wrong**, not a paragraph under the
  picture. At most one line of red text.

### 20 Sep 2026 — judging shapes
- **Render the real thing, never a mock-up.** A card showing a scenario must run
  the same drawing code the game runs. A second, approximate renderer will
  quietly disagree with the game and the disagreement will be invisible.
- **Seed everything.** A picture must be identical on every refresh. Never
  `Math.random()` in anything a person is asked to judge, or they cannot point
  at what they saw.

### Standing rules are in the Brain — do not re-derive these
- Show, do not describe, anything with a size or a shape: RUL-ALL-008 (use
  the `show-options` agent).
- No fluff, no preamble, no praise, no tour of the code: RUL-ALL-003.
- English only, no coder words: RUL-ALL-002. Name things the way they appear
  on screen (file paths in brackets once, only if needed).
- Decide, don't toggle: a new look is THE game, no new New/Old row
  (RUL-UI-001); unfinished work lives on a `/star-*-dev` page (RUL-UI-002);
  existing switches stay until each is decided (RUL-UI-003); "Preview" only
  when asked in those words (RUL-UI-004). The decided look/setting rows are
  FACT-UI-001 to FACT-UI-015.
- Phone first. Desktop is the afterthought.

## Before you hand back

- Screenshot at **390x844** and report the full-page pixel height of every screen,
  before and after.
- Zero console and page errors. Say so explicitly, or say what they are.
- Say plainly what you could NOT do and why. A gap stated is fine; a gap hidden
  is the thing that gets caught later.
- **Then update "The rulings" above** with anything new they said.

### 1 Oct 2026 — v0.23 review with Mikey (v0.23.1, look and navigation)
- **The heavy font is for titles and big numbers only** (P14, P58, P78: "the all
  bold text, I think no … for the league and fixtures I like the normal font").
  Supersedes the "one heavy font everywhere" ruling above. Headings, `.sk-display`,
  `.sk-num`, and any black-weight text 16px+ are Anton; lists, tables, buttons and
  labels are the normal font (ui/flat.css).
- **Star rating and energy are one smooth glowing liquid bar** (P8, P15, P96): no
  ticks, rounded ends, glows, animates on change. One component (`ui/LiquidBar.tsx`);
  SquareBar and StatBar draw it. Supersedes the "square bars" ruling.
- **The HUD shows the relevant bar per screen** (P13): `HUD_SPEC` in ui/TopHud.tsx.
  Relations: happiness; Style: reputation; energy always.
- **Bottom-left is Home** once Achievements has opened (P26, P60); Achievements is
  a small link on Home. Bottom arrows are small and dim (P9, P81).
- **Bolts run yellow, orange, red** (Low, Medium, High) (P31) - no green.
- **Every main page has a "?"** (P62). Settings: small one-line on/off rows (P61).
  The line-up skips on any tap, or never shows with Settings → Skip the line-up.


## Play areas: the important buttons stay on screen (Harry, 19 Oct 2026)
On Infinite Highlights he had to scroll to reach NEXT and the chance name, below a tall pitch.
*"I heavily dislike when ui is off the screen that could be very easy to press on the screen."*
On any play/test screen with a pitch, the main controls (Next, Prev, Play/Stop, Save/Commit,
flag) must be visible without scrolling at 1440×900 and on a phone: size the pitch to the screen
height, or pin the controls. Check with a screenshot at 1440×900 that nothing key is below the fold.

## Broadcast admin home keeps side tabs (Harry, 19 Oct 2026)
"the home ui needs work on broadcast as there should still be side tabs". The Broadcast look's
admin home must keep the side list of groups (it was hidden on board looks). Built 19 Oct: every
look shows the current game's groups in the side menu (slanted bars on Broadcast, the current one
lit with an amber edge); on a phone they sit behind ☰ Menu, on a computer « folds them to icons.

## The admin is split by game (Harry, 19 Oct 2026)
"stuff on the wider website should be on a completely different tab than road to ballon dor stuff
— remember we may be a production company that makes a lot of games". One tab per game across the
top of every admin page (Road to the Golden Ball | Website games | Studio); inside a tab you only see
that game's groups, pages and search. A new game = one line in GAMES (lib/adminRegistry.ts).

## Every 3D area is full screen; only the camera angle changes (Harry, 3 Dec 2026)
**The ruling:** every 3D area and every 3D drill fills the whole phone screen. The only thing that may change
between them is the camera angle. Walking always works. Write-up: `docs/plans/MOVEMENT_AND_FULLSCREEN.md`.

"even in the 3D training area, I don't want any area like this to not be full screen. You want immersion
across everything. The only thing that can probably change is the angle of the camera. And even then, having
some drills be fully first person, over the shoulder, wider."
- A 3D view is never a box on a page. It fills the phone screen; the title, the words and the buttons sit over
  it (the pattern: `components/star/life/ModeFrame.tsx`; a 3D room behind words: `OfficeMoment` in
  `components/star/ManagerMoments.tsx`). A menu that leads into a 3D place sits over that place's picture.
- Drills get a camera choice, one shared helper (`lib/star/three3d/drillView.ts`, the round camera button):
  First person, Over the shoulder, Wide. A drill says which it allows. The camera is the only thing that changes.
- "There's a lot of bugginess in the walking around ... you can't even click to move anymore." Every walk-around
  place has a tap, the stick and the keys, and a tap anywhere on the picture walks you that way (never nothing).
  Prove it with `node scripts/star-sandbox/tap-to-move.mjs`, and read the "taps that walked you" column.

## The match's look: Big match (Harry, 28 Dec 2026)

"nah I prefered b I think" (B of four pictures: today, The Rec, Big match, Storybook), after "I don't like the current texture pack".
- Rich natural green with stripes you can just see. Never neon, never olive, never television static in the grass.
- Bright afternoons with hard sun shadows; lamp-lit grass under a dark blue night. Never gloomy (RUL-3D-014), never over-bright men.
- Boards are calm: navy, small white names. Nothing behind the goal may shout louder than the goal.
- Big clubs get full stands. A small club's ground looks small.
- The ball is small and matt, and nothing lies across its front on the kick screen ("way to big", "extremely glossy").
