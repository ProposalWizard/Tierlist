# ✅ Everything Left
Every feature and moment in Road to the Golden Ball, and everything outside it, in the order a player meets it. **343 items in 22 groups.** Made on 3 Dec 2026 from a full read of the game's code.

**How to use it**
• One message per item. Go top to bottom.
• React ✅ when the item is finished and we are both happy.
• React 🛠️ when it needs work, and start a thread on the message to say what.
• React ❌ when we decide to cut it.
• Each item also says what we have said about it, what is good, what is bad and a first step. Some have a picture.

**Colours**
🟢 in the game · 🟡 half built · 🔴 switched off or removed · ⚪ not built · ❔ not checked yet

**Groups**
A Before anything shows (4) · B The opening (6) · C Signing in (4) · D How saves work (11) · E Main menu (8) · F Making your player (6) · G The trial (13) · H The offer and the signing (6) · I First time on Home (6) · J The Home screen and the bars (5) · K Before a match (5) · L The match (62) · M After a match (7) · N Every page, one by one (28) · O Competitions through a season (13) · P The end of a season (11) · R After five seasons, and the end of a career (8) · S Cut scenes (32) · T 3D (36) · U Unlocks and progression (29) · V Things that run across every screen (8) · W Outside the career game (35)

## A · Before anything shows (4)
What decides whether a player gets in at all.

- [ ] 🟢 **A1 Beta lock page.** In 'coming soon' or 'closed beta' mode, people without access see a lock page, not the game. It is asleep while the site is set to live. There is no code box inside the game itself. *Look at: Do we launch locked? Does the lock page look right?*
- [ ] 🟢 **A2 The game's address.** Players use /road-to-the-golden-ball. The old addresses forward to it. *Look at: Is this the final name and address?*
- [ ] 🟢 **A3 Game fills the whole screen.** The site menu and footer are hidden, and Add to Home Screen opens it like an app. This affects every screen. *Look at: Phone, tablet and computer all fill properly.*
- [ ] 🟢 **A4 Old look / New look.** The old career screens are kept frozen as a backup. New is the default. *Look at: Do we keep the old look at launch or remove it?*

## B · The opening (6)
The first ten seconds.

- [ ] 🟢 **B1 Opening animation (the logo moment).** The app icon comes alive: stadium lights, a push in on the cup, confetti, then the title. Tap to skip after 1 second. There is no separate studio logo screen and no intro video. *Look at: Is this the opening we want? Do we want a Knowitball logo first?*
- [ ] 🔴 **B2 Trophy-lift openings.** Two other openings are still in the files but switched off. *Look at: Delete them or use one?*
- [ ] 🟡 **B3 Crowd cheer under the opening.** It only plays if the page was already tapped, so a first visit is almost always silent. *Look at: Do we want sound on the opening at all?*
- [ ] 🟢 **B4 'Tap to start'.** The opening holds on its last frame until a tap, then fades to the main menu. *Look at: Wording and feel.*
- [ ] 🟢 **B5 'Loading career…' screen.** A plain text screen under the opening while sign-in and the save are checked. *Look at: Should it ever be visible? It is plain.*
- [ ] 🟢 **B6 Music at the start.** Game music is off by default and silent during set-up. The trial plays a practice track when music is on. *Look at: Should music be on by default? Menu music?*

## C · Signing in (4)
Who is allowed to play, and how.

- [ ] 🟢 **C1 'Sign in to play' wall.** On the live game a signed-out visitor sees only a card and a Google sign-in button. *Look at: Is a sign-in wall right for launch, or should people play first?*
- [ ] 🔴 **C2 Guest play.** A Play button that makes a hidden account, then 'Save your career' prompts later. Built, but switched off by a site setting. *Look at: Turn it on for launch?*
- [ ] 🔴 **C3 Ad landing pages.** Pages that skip the menu and drop a new player straight into the trial. They need guest play on. *Look at: Needed for the marketing plan?*
- [ ] 🟢 **C4 Playing signed out (developers and the phone app).** A local-only save that never goes online. It cannot reach the live site. *Look at: Nothing to do unless the phone app ships.*

## D · How saves work (11)
This runs under every screen. Worth one sitting on its own.

- [ ] 🟢 **D1 Saving on the device.** Every change is written at once to the phone or browser. *Look at: Play, close, reopen: is everything there?*
- [ ] 🟢 **D2 Saving online.** The save goes up 3 seconds after a match or season change, otherwise at most once a minute, and at once when the page is closed. Failed uploads retry, with a 'Couldn't save online' bar. *Look at: Test on bad signal.*
- [ ] 🟡 **D3 Server checks on saves.** The server refuses an upload built on an old copy. A cheat check compares money, skills and trophies with the last trusted save, but for now it only writes a log. *Look at: When do we switch the cheat check from log-only to blocking?*
- [ ] 🟢 **D4 Phone copy against online copy.** On load the newer one wins. If both moved on, a screen asks which to keep, or to keep both. The one not kept is backed up for 30 days. *Look at: Play on two devices and see the question.*
- [ ] 🟢 **D5 Save warning bars.** Three bars: could not save on this device, open on another device right now, and saved elsewhere since you opened it. *Look at: Wording and look.*
- [ ] 🟢 **D6 Three save slots.** Three careers, with cards for saves made on another device. *Look at: Is three right? One note in the code still calls the database change pending when it has been run.*
- [ ] 🟢 **D7 Old saves.** Saves from before accounts are claimed by the first account to open them. Very old version-1 saves are not loaded. Missing fields are filled in on load. *Look at: Do any real players have a save that breaks?*
- [ ] 🟢 **D8 Delete and reset.** Deleting keeps a backup and puts a retired career in the Hall of Fame. Backups can be restored or downloaded. *Look at: Delete one and bring it back.*
- [ ] 🟢 **D9 'Move my saves' code.** A copy-and-paste code, because on an iPhone the browser and the Home Screen app keep separate saves. *Look at: Can a normal player follow it?*
- [ ] 🟢 **D10 Coming back where you left off.** Only some screens are restored after a refresh: the trial, the offers, free agent and the end-of-season screens. *Look at: Refresh on every screen and note where it sends you.*
- [ ] 🟢 **D11 Admin test career.** A slot with everything unlocked that is never uploaded. *Look at: Admins only. Fine as is?*

## E · Main menu (8)
Start, load, next.

- [ ] 🟢 **E1 Main menu background.** With no save it is the cup picture. With a save it changes with your career: five levels by division and trophies, club colours, a trophy shelf and your player holding his best trophy. *Look at: Look at all five levels.*
- [ ] 🟢 **E2 Main button: New career or Continue.** A first-timer sees New career. A returning player sees a card with name, club, season, age and stars. *Look at: Wording and card layout.*
- [ ] 🟢 **E3 Load.** Opens the save list. If every slot is full, New career says 'All saves in use'. *Look at: Full-slots case.*
- [ ] 🟢 **E4 Settings from the menu.** This device's settings only: full screen and Move my saves. *Look at: Every row, one by one.*
- [ ] 🟢 **E5 Hall of Fame.** Retired careers, with a count. *Look at: Look with 0, 1 and several careers.*
- [ ] 🟡 **E6 Tutorial link.** With no save it starts a new career. With a save it replays the Home pointer tour. There is no separate tutorial screen. *Look at: Do we want a real tutorial?*
- [ ] 🟢 **E7 Credits.** One sheet: 'Made by Harry, Mikey and Leo'. *Look at: Add music, tools and photo credits?*
- [ ] 🟢 **E8 '3D isn't running' notice.** Checks the device and shows a flat drawn player on the menu when 3D is not available. *Look at: Test on an old phone.*

## F · Making your player (6)
New career, step by step.

- [ ] 🟢 **F1 Step 1: 'Who are you?'.** First and last name, optional nickname, and nationality with search. England is chosen by default. *Look at: Name limits, rude names, every nation's flag.*
- [ ] 🟢 **F2 Step 2: 'Your style'.** Skin tone, hair style, hair colour, preferred foot (permanent) and squad number. *Look at: Does every choice show on the player everywhere?*
- [ ] 🟡 **F3 Step 3: 'Your photo'.** Take or upload a photo with a face scan. Photo faces are switched off everywhere, so the photo is never shown, but the step is still asked. *Look at: Remove the step, or bring photo faces back?*
- [ ] 🟡 **F4 Step counter.** Most players see 'Step 1 of 2' on both of the first two screens. The fix exists but sits behind a switch that is off by default. *Look at: Turn the fix on for everyone.*
- [ ] 🔴 **F5 Choices that were removed.** Club, division, position (always striker), age (always 16) and league are gone. There is no difficulty choice. *Look at: Are we happy with striker only and no difficulty?*
- [ ] 🟢 **F6 'Start Career'.** Makes a career with no club and starts the trial. Only League and Play are open at first. *Look at: Is it clear what happens next?*

## G · The trial (13)
Five drills, then a scout.

- [ ] 🟢 **G1 Trial frame.** Dark green page, scoreboard strip, the pitch, two caption lines and progress dots out of 5. Exit leaves to the website. *Look at: Look and wording.*
- [ ] 🟢 **G2 Drill 1: free kick.** One strike over a wall with a keeper. Uses the real match engine. *Look at: Too easy or too hard for a first touch of the game?*
- [ ] 🟢 **G3 3-2-1 countdown between drills.** A 'Next up' card. No score is shown. *Look at: Pace.*
- [ ] 🟢 **G4 Drill 2: through the gate.** One ball through two cones, no keeper. *Look at: Is it fun?*
- [ ] 🟡 **G5 Drill 3: take him on.** A first-person run past waves of defenders. A note says the first-person duel should only be on a test page, so the two disagree. *Look at: Keep it in the trial or swap it?*
- [ ] 🟡 **G6 Drill 4: find the pass.** Five quick picks of the free man. It draws its own picture and does not use the match engine. *Look at: Move it onto the real engine?*
- [ ] 🟢 **G7 Drill 5: penalty shoot-out.** Rigged so it is always level and you take the last, winning kick. If you miss, the scout still comes. *Look at: Is the rigging obvious?*
- [ ] 🟢 **G8 How-to cards.** A teaching card on each drill the first time, remembered on the device. *Look at: Read every card.*
- [ ] 🟢 **G9 Trial-day events.** Banners such as a sharper keeper or an extra man in the wall. Two are for show only. *Look at: Worth keeping?*
- [ ] 🟢 **G10 Refreshing during the trial.** Progress is never lost. From the third reload the football quietly gets harder. *Look at: Is that fair, and should the player be told?*
- [ ] 🟡 **G11 Scoring, pass and fail.** Scores are worked out but never shown, and you cannot fail. You are placed 50/50 in National League North or South whatever you do. *Look at: Big one: the trial result changes nothing for a new player. Is that what we want?*
- [ ] 🟢 **G12 Tester skip panel.** Skip a drill or the whole trial. Testers and admins only. *Look at: Hidden from real players.*
- [ ] 🟢 **G13 'A scout has spotted you'.** A full-screen card, tap to carry on. *Look at: Should this be a cut scene?*

## H · The offer and the signing (6)
Scouting ends here.

- [ ] 🟢 **H1 The manager's verdict.** Full screen: a scout in front of floodlights, lines that appear one tap at a time, and one button, 'Accept & sign', at a fixed £35 a week. *Look at: Words, look, and whether one fixed offer is right.*
- [ ] 🔴 **H2 Wage talks.** Switched off for a new career. Still used for later trials and old saves. *Look at: Should a new player negotiate?*
- [ ] 🔴 **H3 Offers newspaper, 'no contract', youth team and free-agent life.** A new career never reaches these, because the first trial always gives exactly one club. *Look at: Keep, cut or bring back?*
- [ ] 🔴 **H4 Loan straight after signing.** Cannot happen on a new career, which always signs in non-league. *Look at: Keep for later seasons?*
- [ ] 🟢 **H5 Signing scene.** Live 3D: you and the manager at a desk, the contract slides over, tap to sign, a stamp, a handshake. A drawn version shows if 3D fails. It runs on its own code, not the shared cut-scene system. *Look at: Watch it on a phone. Move it onto the shared system?*
- [ ] 🟢 **H6 Club data loads at signing.** The real squad and the league's squads load in the background. *Look at: What does the player see on slow signal?*

## I · First time on Home (6)
The first minute as a signed player.

- [ ] 🟢 **I1 Breaking news.** 'YOUNGSTER SIGNS FOR <club>'. *Look at: Look and wording.*
- [ ] 🟢 **I2 Home screen, first look.** Top bar with stars, energy, money and age. Next match, a small table, your player on a pitch, energy cans and the bottom bar. *Look at: Is it clear what to tap?*
- [ ] 🟢 **I3 A team-mate's old boots.** 'Have my old boots', with 5 games left in them. *Look at: Does it land as a story moment?*
- [ ] 🟢 **I4 Welcome pointer tour.** Points at the energy bar, then tells you to tap Play. It cannot be skipped. *Look at: Should it be skippable?*
- [ ] 🟢 **I5 Locked tabs.** Training opens after game 1, Phone after game 2, Shop after game 3, Stats after your first goal. A small note says why each is locked. *Look at: Is this the right order and pace?*
- [ ] 🟢 **I6 League first-visit pointer.** 'Your league. Win matches to go up the table.' *Look at: When exactly does it show?*

## J · The Home screen and the bars (5)
What you see between every match.

- [ ] 🟡 **J1 Home screen.** Next match panel, four stat tiles (Rep, Fame, Goals, Assists), the league dropdown, a 'Needs you' chip, your player, the boots line and the energy cans. A 'transfer window opens in N weeks' line is passed in but never drawn. *Look at: Every tile and what it opens. Decide on the window line.*
- [ ] 🟢 **J2 Swipe pages: Stats · Home · Shop.** Swipe or use the small edge arrows. Shop jumps straight into the shop. *Look at: Does swiping feel right on a phone?*
- [ ] 🟢 **J3 Bottom bar.** League, Training, Home, Phone, Play, with lock hints and badges. The same bar sits on every full screen. *Look at: Order, icons, badges.*
- [ ] 🟢 **J4 Top bar.** Name, age, money, the help '?', the Settings gear, energy and cans, and the Star Pass opener. Shown on every full screen. *Look at: Is anything missing or too small?*
- [ ] 🟢 **J5 Pop-ups that land on Home.** Pointer tours, breaking news, unlock announcements, story beats, new-move guides, achievements, records, the energy-back toast, the star-rating-up card, manager news, the captain moment and the set-piece chat. *Look at: Can several stack up at once? Order and pace.*

## K · Before a match (5)
From pressing Play to kick-off.

- [ ] 🟢 **K1 Press Play.** An energy prompt shows if you are low. Then the line-up animation, then kick-off. Sim and Settings buttons sit in the corner. *Look at: The whole run on a phone.*
- [ ] 🟢 **K2 Team sheets and the versus screen.** Both line-ups, then a versus screen with its own Kick Off. 'Skip the line-up' in Settings jumps past it. *Look at: Real names, faces, kit colours.*
- [ ] 🟢 **K3 Not picked: watch from the stands.** When you are not in the squad you watch. There is also a bench moment. *Look at: Is it boring? How long?*
- [ ] 🟢 **K4 Youth and loan pre-match.** Youth and loan placements use a separate pre-match screen. *Look at: Still reachable in a normal career?*
- [ ] 🟢 **K5 Sim a match.** Skips playing, goes straight to the result and skips the feed. *Look at: Are simmed results fair compared with played ones?*

## L · The match (62)
How it works: most of the ninety minutes is played out of sight, minute by minute. When the ball reaches you, the game cuts to a 'chance' that you play. Every football screen runs the same one match engine. Review in this order: the hidden ninety, each kind of chance, keeper and defenders, camera, feedback, the end.

- [ ] 🟡 **L1 Kick-off card, time of day and weather.** The tunnel picture and kick-off time are in. Weather and pitch state are behind Leo's switch, so off. *Look at: Turn weather on?*
- [ ] 🟢 **L2 First-match coaching lines.** The first chance and each new move get one line of help. The header and volley lines cannot show now. *Look at: Read each line as a new player.*
- [ ] 🟢 **L3 Controls: phone and computer.** Phone: drag back beside the ball, then tap where to hit it. Computer: W A S D or arrows, Shift to sprint. A side-by-side computer layout exists only on a test page. *Look at: Play both. Do we want the computer layout?*
- [ ] 🟢 **L4 The hidden ninety minutes.** Possession, territory and momentum, minute by minute. It decides when a chance comes to you. *Look at: Do matches feel like real matches?*
- [ ] 🟡 **L5 Which kind of chance you get.** An even mix of kinds. A mix based on real football data is written but not used. *Look at: Use the real mix?*
- [ ] 🟢 **L6 One chance guaranteed each half.** On Medium or High energy. *Look at: Enough chances per match?*
- [ ] 🟢 **L7 Energy modes and tired kicks.** Low, Medium, High. Energy drains and tired kicks are worse. *Look at: Is the choice clear to a player?*
- [ ] 🟢 **L8 Half-time.** A pause where you can drink a can for energy. *Look at: Anything else to do at half-time?*
- [ ] 🟢 **L9 Substitutions.** You can be taken off when tired, or come on late with guaranteed chances. *Look at: Fair? Explained?*
- [ ] ⚪ **L10 Yellow and red cards.** No code for cards was found in the match. *Look at: Do we want cards and bans?*
- [ ] 🟢 **L11 Fouls while you aim.** A defender closes you down. About 1 in 3 is a foul, giving a free kick or a penalty. *Look at: Too many fouls?*
- [ ] 🟢 **L12 Added time and late pressure.** Added time, and more pressure late on. *Look at: Feel.*
- [ ] 🟢 **L13 Other scores during your match.** Scores from other games pop up. *Look at: Same as N9.*
- [ ] 🟢 **L14 Running commentary screen.** The match as a stream of lines, cutting to the pitch when the ball reaches you. *Look at: Read a full match of lines for repeats.*
- [ ] 🟢 **L15 Chance: one-on-one.** Drag to aim, then the contact screen. *Look at: Play 10.*
- [ ] 🟢 **L16 Chance: tight angle.** In the game. *Look at: Play 10.*
- [ ] 🟢 **L17 Chance: long range.** In the game, with no special rules on purpose. *Look at: Play 10.*
- [ ] 🟢 **L18 Chance: cutback.** In the game. *Look at: Play 10.*
- [ ] 🟢 **L19 Chance: byline cross.** You cross for a team-mate. *Look at: Play 10.*
- [ ] 🟢 **L20 Chance: through ball.** In the game. *Look at: Play 10.*
- [ ] 🟢 **L21 Midfield pass and build-up.** Pictures with no goal in them. A forward pass comes back to you 92% of the time, a sideways or back pass 60%. *Look at: Is passing fun or filler?*
- [ ] 🟢 **L22 Corners.** A team-mate takes them until your Technique and Vision both reach 70. *Look at: Is 70 the right bar?*
- [ ] 🟢 **L23 Free kicks.** Wall, keeper on his line, run-up. A ball into the very top corner beats the keeper about 4 times in 5. *Look at: Play 10.*
- [ ] 🟢 **L24 Penalties.** Fixed camera, the keeper reads your kick, a run-up nudge. A team-mate takes it live when you are not the taker. *Look at: Play 10.*
- [ ] 🔴 **L25 Headers.** Removed 30 Nov 2026 at Mikey's request; all the code is kept. A header chance is swapped for a cutback or tight angle before you see it. They did not work when removed: you never saw the crosser (500 of 500), and the strike screen opened before the ball arrived. Harry, 28 Nov: 'never worked with WHEN you hit the ball'. *Look at: Pick the way to hit it. Recommended: tap, hold, release. Then fix the crosser and camera, and switch back on.*
- [ ] 🔴 **L26 Volleys.** Removed the same day. Same faults, plus the ball hangs still in the air with no build-up, and volleys scored too often (24 in 100 at Aerial 60). *Look at: Pick the way to hit it. Recommended: a landing ring. Then switch back on.*
- [ ] 🟡 **L27 Five ways to hit a ball in the air.** Four are playable on a test page (landing ring, aim first, swipe, tap-hold-release). The fifth, a pro camera, is not built. Harry has not picked. *Look at: Play all four and pick.*
- [ ] 🔴 **L28 Aerial stat and the header drills.** The Aerial stat is hidden on the player card and Stats. The 2D Head & Volley drill and the 3D Headers & Volleys drill are hidden. The kit man's short throw was never built. *Look at: Comes back with headers and volleys.*
- [ ] 🟡 **L29 Top-down dribble.** In the game after game 4. It does not seem to use the new legs and stamina bar yet. Dribbling with a thumb stick is on a test page only. *Look at: Put the dribble on the same legs as the run.*
- [ ] 🟢 **L30 The run after your pass.** The move plays on after you pass. Your team-mate shoots or gives it back. Stamina bar on your legs. *Look at: Play 10 and judge the camera.*
- [ ] 🔴 **L31 Live chances.** You take the last pass as it arrives. Off, admin only. *Look at: Turn on?*
- [ ] ⚪ **L32 Defending.** Your player never defends in a match. *Look at: Do we want defending moments?*
- [ ] ⚪ **L33 Playing as a keeper.** No keeper career. The only keeper game is in the casino. *Look at: Not for launch?*
- [ ] ❔ **L34 Captain's orders to runners.** In the engine. Could not tell when the player is offered it. *Look at: Find it in a match.*
- [ ] 🔴 **L35 Four moves waiting for an update.** Power shot, knuckleball, skill moves and one-twos are built but not released. The power shot screen belongs to a deleted page. *Look at: Release each or cut.*
- [ ] 🟢 **L36 Keeper brain.** He positions himself while you aim. Stronger with a higher rating. *Look at: Beatable but not silly?*
- [ ] 🔴 **L37 Keeper catches and dives (the picture).** Behind Leo's switch, so off. *Look at: Turn on?*
- [ ] 🟡 **L38 Nine gameplay switches left on Old.** Keeper pro, ball physics, shots pro, knuckleball and power shot, match flow, shot power, contact field, team-mate shots, keeper feel. Each has a New version that was never chosen. *Look at: Decide each: New, or delete it.*
- [ ] 🟢 **L39 Defenders.** Press, block, clearances, offside. *Look at: Do blocks look right?*
- [ ] 🟢 **L40 Aiming.** The drag to aim. The spread cone is drawn only in the test area. *Look at: Show the cone to players?*
- [ ] 🟢 **L41 Contact screen.** Where you hit the ball. A ball at your feet bobbles 35% of the time on close chances. A ball-in-the-air version is off. *Look at: Is the bobble fair?*
- [ ] 🟢 **L42 Outcome names.** How each result is named: goal, saved, blocked, wide and so on. *Look at: Read the list.*
- [ ] 🟢 **L43 2D match view.** New view, zoom framing, a 20° tilt, Style A players. *Look at: Final?*
- [ ] ⚪ **L44 Match camera that follows the action.** Still the old one until the rebuilt camera lands. Harry, 28 Nov: a 'big issue'. *Look at: Rebuild the camera. High priority.*
- [ ] 🟢 **L45 Smooth camera into a chance.** On by default since 22 Oct. *Look at: Watch 20 chances.*
- [ ] 🔴 **L46 Replay of the moves before a chance.** Off. Test pages only. *Look at: Wanted?*
- [ ] ⚪ **L47 Replay after a goal.** No instant replay inside the match was found. *Look at: Wanted?*
- [ ] 🟡 **L48 Your player shown on every chance.** In the game, but marked 'still to be re-agreed with Harry'. *Look at: Agree it.*
- [ ] 🟢 **L49 Pop-ups.** A goal shows a scoreboard that rolls over. Everything else is a TV caption. *Look at: Final?*
- [ ] 🟡 **L50 Voice calls and big moments.** A late-goal voice call is wired in. Big moments are behind Leo's switch. *Look at: Turn big moments on?*
- [ ] 🟢 **L51 Match sounds.** Kick, net, whistle, crowd swell, roar, button sounds. *Look at: Do any sound fake?*
- [ ] 🟢 **L52 Vibration.** In the game. An iPhone in the browser cannot vibrate. *Look at: Nothing to do.*
- [ ] 🟢 **L53 Extra time and the penalty shootout.** Played live. A keeper who learns your habits is on a test page only. *Look at: Play a shootout.*
- [ ] 🟢 **L54 Two-legged ties.** League Cup semi-final and European knockouts on aggregate. *Look at: Is the aggregate score always shown?*
- [ ] 🟢 **L55 Match rating.** Your mark out of 10 and man of the match. *Look at: Does a quiet game score fairly?*
- [ ] 🟢 **L56 Goal recordings.** Every goal is recorded on the device and used for the feed. Goals from matches you did not play are made up to match. *Look at: Storage on a phone over 20 seasons.*
- [ ] 🟡 **L57 Five-a-side.** Test page only. The last copy of the engine still to move over. Its test fails today (measured). *Look at: Port it or cut it.*
- [ ] ❔ **L58 Casino Goalie Mode.** Its own ball, not the engine. No decision on whether that is allowed. *Look at: Decide.*
- [ ] 🔴 **L59 Story games that play football.** Built 29 Nov, off with stories. Nobody has seen them on a phone. *Look at: Waits on life stories.*
- [ ] 🟡 **L60 Balance numbers and the Tune tool.** The tuning page and tuner proposals. One database table is still not created. *Look at: Run the pending change. Read the proposals.*
- [ ] 🟢 **L61 Match test pages.** Thirteen test pages, all on the one engine. *Look at: Keep which?*
- [ ] 🟡 **L62 Tests.** 30 match tests run today: 29 pass, five-a-side fails. Last full count found was 408 of 414. *Look at: Find and fix the 6.*

## M · After a match (7)
Full time to back on Home.

- [ ] 🟢 **M1 Post-match screen.** Score, your rating, the star bar, relationship changes, boots worn out, Player of the Match and Player of the Month, achievement toasts. The roadmap says Mikey wants to look at it. *Look at: Mikey's review.*
- [ ] 🟢 **M2 The feed after a match.** The social feed shows if there is fresh media and you own a phone. Then a fixed order of checks runs: Deadline Day, knockout round-up, tournament table, cup draw, European draw, play-off round-up, season over, call-up, contract offer, then Home. *Look at: Play ten matches and note every screen in between.*
- [ ] 🟢 **M3 Deadline Day round-up.** Every club's ins and outs when a window closes. *Look at: Look and length.*
- [ ] 🟡 **M4 Mid-season contract offer.** Triggered by form or a star milestone. An office scene, then a higher-or-lower card game that moves the wage. The roadmap says the card game can be worked on. *Look at: Is the card game the right way to set a wage?*
- [ ] 🟢 **M5 Manager sacked, new manager.** A banner on Home and a message. *Look at: Does it happen too often?*
- [ ] 🟢 **M6 Captaincy.** Earned over time, with a bonus per match and an armband scene once. *Look at: When is it earned?*
- [ ] 🔴 **M7 Injuries.** Switched off. *Look at: Bring back, and how?*

## N · Every page, one by one (28)
Each page needs its own look. They share one bar and one style, so judge that across all of them together.

- [ ] 🟡 **N1 Stats page.** Player card plus five tabs: Stats, Records, Achievements, Contract, Goals. The Goals tab only shows behind Leo's update switch. *Look at: Turn the Goals tab on?*
- [ ] 🟢 **N2 Player card.** Your card at the top of Stats. *Look at: Look and what it shows.*
- [ ] 🟢 **N3 Records.** Your bests (furthest goal, fastest goal, scoring run, caps) and the Hall of Fame records to chase. *Look at: Are the targets reachable?*
- [ ] 🟡 **N4 All seasons and history.** The seasons list and trophy cabinet live in Stats. A newer 'all seasons' screen exists but only on a test page. *Look at: Use the new one or delete it.*
- [ ] 🟢 **N5 Contract.** Your contract paper with a renew button. *Look at: Is every clause clear?*
- [ ] 🟡 **N6 Achievements.** A full screen and a Stats tab, plus the 'first steps' list. The roadmap says filling it out is still to do. *Look at: Write the full list.*
- [ ] 🟡 **N7 Trophies screen.** The screen exists but no button in the new look opens it. Trophies show in the Stats cabinet and in the garden. *Look at: Add a way in or remove it.*
- [ ] 🟢 **N8 League page.** One page with a picker for every league, both cups, the Lower League Trophy, Europe, the shields, your nation, world ranking and tournaments. Tabs: Table, Results, Goals, Assists, History. *Look at: Every competition in the picker.*
- [ ] 🟢 **N9 Live-score alerts.** Tick clubs and their goals pop up during your match. *Look at: Useful or noisy?*
- [ ] 🟢 **N10 The Phone.** A flat phone first, then a 3D phone in your hand inside your house. Apps: Social, Kickabout, Relationships, Squad, Fixtures, Messages, Shop, Store, Casino, Sponsors, Owner, Garden, Your house, Settings, App Store, Scout report. *Look at: Open every app.*
- [ ] 🟡 **N11 Social feed.** Posts after each match, likes, and a browse view. Several upgrades (football Twitter, better videos, commentators, Goal of the Month) sit behind Leo's switch. *Look at: Which upgrades go live?*
- [ ] 🟡 **N12 Messages.** Made fresh each time: agent, manager news, physio when energy is low, Mum, sponsor offers, scout report. Some lines are fixed and repeat every week. *Look at: Write more lines so they do not repeat.*
- [ ] 🟢 **N13 Fixtures and results app.** Your fixtures on the phone. *Look at: Dates and cups all shown.*
- [ ] ⚪ **N14 Calendar.** There is no calendar screen. Dates only show on the next match, the fixtures app and the phone clock. *Look at: Do we want one?*
- [ ] 🟢 **N15 Training page.** Skill cards, sessions left this week, a Gym button and a drive-to-training button. The drive is off unless a device setting is on. *Look at: Is training worth doing each week?*
- [ ] 🟢 **N16 Training drills.** Pick a level (30 per skill) and play the drill on the real engine. *Look at: Play every skill's drill. Do 30 levels feel different?*
- [ ] 🟡 **N17 Relations page.** Boss, team and fans bars, the week, Rest, and three small games. The roadmap says it waits on Mikey's review. *Look at: Mikey's review.*
- [ ] 🟢 **N18 Rest and energy.** Rest costs a day and gives energy. Days between matches bring energy back. *Look at: Is energy a real choice or a chore?*
- [ ] 🔴 **N19 Life events and dilemmas.** 22 written dilemmas, switched off. A newer 'living world' is also off and only on in the admin test career. *Look at: Big decision: which system, and when.*
- [ ] 🔴 **N20 Press conferences.** Built, switched off. *Look at: Bring back?*
- [ ] 🟡 **N21 Sponsors.** Offers arrive by message. Sign or decline, with objectives and an advert-shoot game. Haggling over the fee is switched off. More sponsor types are only ideas. *Look at: Turn haggling on? Which new types?*
- [ ] 🟡 **N22 Shop.** Cans, boots, lifestyle, sponsors, the Store, the casino and the 3D shop. The phone breaks after two seasons. The pictures are home-made and need replacing. *Look at: Prices and the new pictures.*
- [ ] 🟢 **N23 Store.** Daily specials, run-ups, accessories, boosts and Coins. *Look at: What is worth buying?*
- [ ] 🟡 **N24 Star Pass.** 100 levels. The rewards are placed on an admin page, and the roadmap says they still need deciding. *Look at: Decide every level's reward.*
- [ ] 🟢 **N25 Casino.** Slots, cards, horse racing, buying a horse, bets, a scandal that can ban you, and a 3D casino. Web only. *Look at: Is gambling right for our audience and the app stores?*
- [ ] 🟡 **N26 Owner (power and politics).** Reputation, the rule book, investments, a boardroom (buy stakes, kits, stadium), and votes. The roadmap says it was built in one sitting and never played on a screen. *Look at: Needs a proper play and probably a rebuild.*
- [ ] 🟢 **N27 Settings.** Full screen, sound, music, vibration, 3D quality, skip the line-up, transition clips, match options, camera, look, saves, an Updates tab and a tester tab. *Look at: Go down every row and decide keep or remove.*
- [ ] 🟡 **N28 Goal replays.** A list of your recorded goals. Admin only for now. *Look at: Open it to players?*

## O · Competitions through a season (13)
What is played, and how you see it.

- [ ] 🟢 **O1 League season.** Your fixtures, with every other result played. *Look at: Do tables look believable?*
- [ ] 🟢 **O2 FA Cup, ten rounds.** Each league joins at its real round. Known limit: a club in Europe's play-off round gets two extra midweek games close together. *Look at: Play a full cup run.*
- [ ] 🟢 **O3 League Cup.** In the game. *Look at: Draws and dates.*
- [ ] 🟢 **O4 Lower League Trophy.** Seven rounds, with two weeks' wage as the prize. *Look at: Is it worth playing?*
- [ ] 🟢 **O5 Cup draw reveal.** A 'run the draw' screen, only for draws you are in and only up to the last sixteen. *Look at: Feel and length.*
- [ ] 🟢 **O6 Knockout round-up.** Results board, bracket and the European table. *Look at: Readable on a phone?*
- [ ] 🟡 **O7 Europe.** Champions League and Europa League: a league phase, then knockouts. The Conference League is named in notes but is not in the picker. *Look at: Is the Conference League played?*
- [ ] 🟢 **O8 Shields and super cups.** Community Shield and Super Cup. Season 1 is fixed as Arsenal v Man City and PSG v Aston Villa. *Look at: Fine as is?*
- [ ] 🟢 **O9 The world season.** Every other league and cup is played round by round and finished at season end. There is a switch to play it all at the end if it lags. *Look at: Does it slow the game on a phone?*
- [ ] 🟡 **O10 International duty.** Call-up or snub at the breaks. If you are not picked you watch your nation on TV. The roadmap once called this a huge job never properly added. *Look at: Play two breaks and judge it.*
- [ ] 🟢 **O11 Summer tournaments.** Squad, group table and the knockout road. *Look at: Play one through.*
- [ ] 🟢 **O12 Play-offs.** A bracket before each play-off match and after your run. *Look at: Every division's rules.*
- [ ] 🟢 **O13 Promotion and relegation.** Read from the world tables. The bottom four of the regional leagues are forced to move club. The old 'divisions changed' screen was removed. *Look at: Do we want a screen that shows who went up and down?*

## P · The end of a season (11)
From the last match to the next season.

- [ ] 🟢 **P1 'End of Season' button.** You end the season yourself from Home. *Look at: Is it obvious?*
- [ ] 🔴 **P2 'Your season' video.** A season reel. Only behind Leo's switch, so players go straight to the awards night. *Look at: Turn it on?*
- [ ] 🟢 **P3 Golden Ball night.** A host, three podiums, the winner, then the top ten. 3D when the phone can, drawn when not. Only a top-flight season can put you on the shortlist. *Look at: Watch it in both versions.*
- [ ] 🟡 **P4 Season awards.** Golden Boot, assists, Golden Glove, Player and Young Player of the Season, Team of the Season, and every league and cup winner. A 3D awards night exists behind Leo's switch. *Look at: Turn the 3D night on?*
- [ ] 🟢 **P5 Summer transfer window.** League, then club, then talks. Your season gets a letter from S to D, and each club shows how keen it is. Not built on purpose: transfer requests, scouts, agents, loans, promises, moves abroad, club budgets. No January moves. *Look at: Which of the missing pieces do we want?*
- [ ] 🟢 **P6 Wage talks.** Talks in weekly wages. A club that walks away is off the list until next summer. *Look at: Fair and fun?*
- [ ] 🟢 **P7 Signing scene for a transfer.** The 3D signing again at your new club. *Look at: Different enough from the first one?*
- [ ] 🟢 **P8 Forced move after relegation.** When your club drops out of the playable leagues you must move. *Look at: Is it explained?*
- [ ] 🟢 **P9 What changes between seasons.** Age goes up, skills age, sponsor fees and lapses, loyalty money, the board's verdict, wage up or down a quarter on promotion or relegation, the contract runs down. *Look at: Tell the player what changed?*
- [ ] 🟡 **P10 Contract runs out.** With no seasons left you are sent to a renewal. If the club is not interested, nothing follows: no release and no free agency was found. *Look at: Possible dead end. Needs a test and a fix.*
- [ ] 🟢 **P11 Loan ends.** The loan ends at the season change. *Look at: Reachable at all?*

## R · After five seasons, and the end of a career (8)
The long run.

- [ ] 🟢 **R1 Your ageing.** From 30, pace, power and heading drop 1 a season. From 34, 3 a season. Technique, vision and free kicks never drop. It is simple. *Look at: Do we want a proper ageing curve?*
- [ ] 🟢 **R2 The world ages.** Other players age, retire at 35 to 41 and are replaced by young players. *Look at: Does the world still look right after 10 seasons?*
- [ ] 🟢 **R3 Things that run out or repeat.** The phone lasts 2 seasons, boots wear out, sponsor deals lapse, the Star Pass stops at 100, training stops at level 30, message lines repeat. *Look at: What is there to do in season 10?*
- [ ] 🟡 **R4 Money across a whole career.** Wages grow through renewals, transfers and promotion. The roadmap still lists 'check money across a whole career' as open. *Look at: Run a 20-season money check.*
- [ ] 🟢 **R5 Final-season warning.** Shown after season 19's Golden Ball night. *Look at: Wording.*
- [ ] 🟢 **R6 Retirement at season 20.** Final whistle, a farewell invite, team sheets, a guard of honour, the farewell match, and a standing ovation. There is no early or voluntary retirement. *Look at: Watch the whole farewell. Allow retiring early?*
- [ ] 🟢 **R7 Career overview.** Verdict, seasons, trophies and a share link. *Look at: Is the share picture good enough to post?*
- [ ] 🟢 **R8 Hall of Fame and starting again.** Every retired career, then New career. *Look at: Reason to play a second career?*

## S · Cut scenes (32)
How they work: every new cut scene is a written script (place, people, props, timeline) played by one 'director'. Scripts are hand-made or generated from a game moment. Big fact: none of the generated scenes is wired into the game yet. What plays in the game today is older one-off scenes.

- [ ] 🟡 **S1 The cut-scene system itself.** One director plays any script, in any art style. A generator turns a game moment (signed, scored, retired) into a scene using story beats and camera rules. Same moment, same scene every time. *Look at: Decide which moments get a scene in the game first.*
- [ ] 🔴 **S2 Nothing generated is wired in.** All 18 kinds of game moment are marked 'not wired'. Generated scenes only play on test pages. *Look at: Biggest cut-scene decision: wire them in, one by one.*
- [ ] 🔴 **S3 Hand-made benchmark scenes (7).** Contract signing, goal celebration, trophy lift, walk-out, press conference, The Icon (a mentor), farewell. Test pages only. The walk-out's stills are used as a match loading screen. *Look at: Watch all seven. Which are good enough to use?*
- [ ] 🔴 **S4 Signed.** Generated scene for your first contract or any move. The game uses the older 3D signing instead. *Look at: Replace the old signing or keep it?*
- [ ] 🔴 **S5 Scored.** Generated scene for a goal that matters. *Look at: When should it play?*
- [ ] 🔴 **S6 Won a trophy.** On the pitch, or on the awards stage for the Golden Ball and Golden Boot. The game shows drawn trophy screens instead. *Look at: Wire in for cup and league wins?*
- [ ] 🔴 **S7 Promoted.** Reuses the trophy lift. *Look at: Needs its own scene?*
- [ ] 🔴 **S8 Debut.** Today the game shows nothing special on your debut. *Look at: Wire in.*
- [ ] 🔴 **S9 Walk-out before a final or derby.** Generated tunnel and walk-out. *Look at: Wire in.*
- [ ] 🔴 **S10 Rivalry stare-down.** Generated. *Look at: Wanted?*
- [ ] 🔴 **S11 Press conference scene.** Generated. The game's drawn press screen is also never triggered. *Look at: Decide with press conferences (N20).*
- [ ] 🔴 **S12 Award presenter scene.** Generated. *Look at: Use for monthly and season awards?*
- [ ] 🔴 **S13 Airport arrival with your agent.** Generated. *Look at: Use on transfers?*
- [ ] 🔴 **S14 Injured.** Generated, but injuries are switched off. *Look at: Waits on injuries.*
- [ ] 🔴 **S15 Dropped.** Generated. Today the game uses the manager's 3D office. *Look at: Keep the office?*
- [ ] 🔴 **S16 Manager sacked.** Generated. Today only a news post appears. *Look at: Wanted?*
- [ ] 🔴 **S17 Transfer request.** Generated, but the game has no transfer requests. *Look at: Waits on a transfer-request feature.*
- [ ] 🔴 **S18 Record broken.** Generated. Today a pop-up appears. *Look at: Wanted?*
- [ ] 🔴 **S19 Retired.** Generated farewell in the stadium. The game uses the older guard of honour and ovation. *Look at: Which is better?*
- [ ] 🔴 **S20 Mentor advice.** Generated, but there are no mentors in the game. *Look at: Do we want mentors?*
- [ ] 🟡 **S21 Relegated.** Has no story of its own; it borrows the press-conference plan. *Look at: Write its own scene.*
- [ ] 🔴 **S22 Story cut scenes: sixteen everyday scenes.** Driving on the phone, the car park, dressing room, sofa, canteen, pub, tunnel, physio room, doorstep, kit room, touchline, park, a handshake and more. All built. They belong to life stories, which are off. *Look at: Wait on the life-stories decision (N19).*
- [ ] 🔴 **S23 Story milestone scenes.** The anthem at a first cap, the legend's handshake, your number retired, the testimonial walk-out, the guard of honour. Built, test pages only. *Look at: Use any outside life stories?*
- [ ] 🟡 **S24 Open-top bus.** The bus is parked and drives nowhere, one street, a simple crowd. *Look at: Finish or drop.*
- [ ] 🟡 **S25 Statue unveiling.** A simple bronze figure, not your body. No stadium front. *Look at: Finish or drop.*
- [ ] 🔴 **S26 Transition clips.** Garden to your car, out of the car at training, garden to your front door. Off by default. *Look at: Turn on, or too slow?*
- [ ] 🔴 **S27 Story talks in 3D.** Face-to-face talks that can lead into a cut scene. Off because stories are off. *Look at: Waits on life stories.*
- [ ] 🟢 **S28 Older one-off scenes still in the game.** The 3D signing, the manager's office, Golden Ball night, the guard of honour and ovation. These are not on the new system. *Look at: Move each to the new system, or leave?*
- [ ] 🔴 **S29 Goal celebration run.** Your run to the corner after a goal. Behind Leo's switch, so off. *Look at: Turn on?*
- [ ] 🔴 **S30 Highlight comedy inserts.** Short gags for highlight videos. Test page only. *Look at: Marketing only, or in the game?*
- [ ] 🟢 **S31 Drawn animations.** Boot coming out of its box, the drawn signing for phones without 3D, the vote ceremony, the cup draw reveal. *Look at: Is the vote ceremony ever reached?*
- [ ] ❔ **S32 Scenes saved from the Scene generator.** Edits are saved and reach the game only once approved. We could not tell whether any have been kept. *Look at: Open the Scene generator and look.*

## T · 3D (36)
How it works: every 3D place is its own scene with one shared set of people, one look ('Look H') and quality levels that drop on weaker phones. When 3D cannot run, a drawn version shows instead. Review places first, then people, then phone speed.

- [ ] 🟢 **T1 3D signing with the manager.** After the trial and at every transfer. The 3D Area page still calls it 'Prototype'. *Look at: Is it final quality?*
- [ ] 🟢 **T2 Manager's office.** Contract talks, manager news, being dropped, the captain's armband. *Look at: Look and length of each moment.*
- [ ] 🟢 **T3 Garden.** Home → Garden. The same footballer as the shop. Team-mates on the bench. A drawn garden is the fallback. *Look at: What is there to DO in the garden?*
- [ ] 🔴 **T4 Garden levels 2 to 5 and horse riding.** Built, switched off. Riding's effect on training is also off. *Look at: Turn on?*
- [ ] 🟢 **T5 Your house.** Rooms, wardrobe and mirror, trophy cabinet, cars outside, a bathroom mirror for shave and trim. The home you own sets the house. *Look at: Walk every home level.*
- [ ] 🟢 **T6 The 3D phone.** An eye-blink into the phone in your hands, with the real phone screen on its glass. *Look at: Fast enough to use every time?*
- [ ] 🟡 **T7 Walk-around shop.** You only browse there; buying happens in the normal shop. *Look at: Let players buy inside the 3D shop?*
- [ ] 🟡 **T8 Shopping street.** The shop, a car showroom, a clothes shop and the barber. Marked 'phase 1'. *Look at: What is phase 2?*
- [ ] 🟢 **T9 Barber's.** Haircuts on your own head, beard, pay, the mirror. Hair grows back over time. *Look at: Every cut on every head.*
- [ ] 🟢 **T10 3D casino.** Roulette, slots, blackjack and horse racing at the tables. Hidden in the phone app. *Look at: See the casino decision (N25).*
- [ ] 🟢 **T11 3D training drills.** Two Touch, Free Roam, Headers & Volleys, Wembley, Pace Sprint, Crossbar Challenge. From the garden's training gate. They use their own physics. *Look at: Play each. Which stay?*
- [ ] 🟡 **T12 Gym.** At the club and at home. It changes nothing in your career, and the screen says so. *Look at: Give it an effect or remove it.*
- [ ] 🔴 **T13 The drive to training.** Your car, the street, a call on the way, then the training ground. Switched off. *Look at: Turn on?*
- [ ] 🔴 **T14 Training compound.** Car park, reception, canteen, pitches, staff. Only reached through the drive, which is off. *Look at: Goes with the drive.*
- [ ] 🟡 **T15 Neighbourhood map.** Roads and houses from real English street data. Three of six area types built. Stadium and casino placed but not drawn. *Look at: Finish or park.*
- [ ] 🔴 **T16 World kit, story places, karting.** People who use things (sofa, fridge, a visitor), story locations and karting. Test pages only or off with stories. *Look at: Park until life stories are decided.*
- [ ] 🔴 **T17 The career match in 3D.** Off unless the player turns it on in Settings. It only draws what the 2D match decides. *Look at: Is it good enough to be a real option?*
- [ ] 🔴 **T18 3D dribble runs.** Removed on 12 Oct 2026. Dribbling is top-down. *Look at: Delete the leftover code?*
- [ ] 🔴 **T19 Real-goal recreations and full-match replay in 3D.** Test pages only. Used for marketing videos. *Look at: Marketing tool only?*
- [ ] 🟢 **T20 Star Pass podium.** Spin a reward. *Look at: Feel.*
- [ ] 🟢 **T21 Card headshots.** Faces for player cards made from the 3D model. *Look at: Do they look right?*
- [ ] 🟢 **T22 People.** One skeleton for everyone, cel-shaded bodies, made-up managers and fans. *Look at: Hands, proportions, variety.*
- [ ] 🟡 **T23 Hair, head shapes and people presets.** New modelled hair and head shapes exist as presets only. They are not in the game's pool of people. *Look at: Put them in the pool.*
- [ ] 🟡 **T24 Face system.** Each person their own face, with emotions. Bench only. Mouths moving to sound is not done. *Look at: Bring into the game?*
- [ ] 🔴 **T25 Photo faces.** Switched off for everyone. Every head is the drawn one. *Look at: Final answer, or revisit?*
- [ ] 🟡 **T26 Women.** Three bodies (woman, older woman, girl). Test page only. Not hooked into cut scenes. *Look at: Needed for family and crowd scenes.*
- [ ] 🟡 **T27 Kits and flags.** Real club colours and 211 nation kits. Only 86 of 211 nations have a drawn flag. *Look at: Draw the other 125 flags?*
- [ ] 🟢 **T28 Animations and motion capture.** The clip pipeline. Rule: no body part may pass through another. *Look at: Watch every clip for clipping.*
- [ ] 🟢 **T29 The look ('Look H').** One light and colour pass for all 3D. Fixed. *Look at: Still happy with it?*
- [ ] 🟡 **T30 Quality levels on phones.** Three levels, a governor that drops quality when slow, a frame meter. The starting table per phone is empty until we have real-phone samples. *Look at: Test on real cheap phones and fill the table.*
- [ ] 🟢 **T31 Fallbacks when 3D cannot run.** A 'no 3D' notice and flat versions of the garden, casino, phone and Home player. It rebuilds itself quietly. *Look at: Test on an old phone.*
- [ ] 🟢 **T32 Model sizes.** Models are packed small and a size check runs in the build. A shared model cache is built but off. *Look at: Turn the cache on?*
- [ ] 🟢 **T33 Fixed sizes rule.** Every man is 1.63 m, keeper and goal to the same scale, locked by a test. *Look at: Nothing to do.*
- [ ] 🟡 **T34 Speed recorder.** Records how fast the game runs for team accounts. Its database table is not created yet. *Look at: Run the pending database change (needs Harry's yes).*
- [ ] 🟢 **T35 3D admin tools.** The Scene Editor (camera and light, Approve, Commit to game) and the Scene generator. Two 3D Area cards are ideas only: 'Boss meeting and phone unboxing' and 'Match view, Blender players'. *Look at: Build the two ideas?*
- [ ] ❔ **T36 Sixty test pages.** Sixty /star-…-dev test pages exist. Not all were opened. *Look at: List them and delete the dead ones.*

## U · Unlocks and progression (29)
How you grow from day one to retirement. Read from the rules in the code, not from playing a career.

- [ ] 🟢 **U1 The first unlock chain.** Home and Training are open first. Two drills unlock League, Stats and Play. Opening the League gives the first achievement. The first game opens the Shop and Relations. *Look at: Is the order right for a new player?*
- [ ] 🟡 **U2 Match moves open one at a time.** Headers and volleys after game 3, steer at Pace 60, sprint at Pace 65, dribble after game 4. Power shot, knuckleball, skill moves and one-twos 'wait for an update'. Headers and volleys are also on the switched-off chance list. *Look at: Finish the four waiting moves. Sort out headers and volleys (see L).*
- [ ] 🟢 **U3 Six skills.** Pace, power, technique, vision, free kick, aerial. Each starts at 40. *Look at: Enough skills? No traits exist.*
- [ ] 🟢 **U4 Training is the only way to grow a skill.** 30 levels per skill, three tries, 1 to 3 stars. All 90 stars takes a skill to 100. Matches give no skill points. *Look at: Big design question: should matches grow you too?*
- [ ] 🟢 **U5 Overall rating.** From skills plus trophies, honours, records and career stats. *Look at: Does it feel fair?*
- [ ] 🟢 **U6 Star rating 1 to 100 and Star Points.** Points from minutes, wins, goals, assists and good ratings, times the competition (National League ×1 up to Champions League ×5). Poor runs can take it down. *Look at: Speed of climb in season 1 and season 5.*
- [ ] 🟢 **U7 The XP Book.** The admin page where every points amount is set. It has its own ideas list not in the game yet. *Look at: Read the ideas list.*
- [ ] 🟡 **U8 Star Pass rewards.** 100 levels, a big reward every 10th. The reward for each level is still to be decided. *Look at: Same as N24.*
- [ ] 🟢 **U9 Money and wages.** A week's wage is paid at the weekend game. First contract is a fixed £35 a week. *Look at: Same check as R4.*
- [ ] 🟢 **U10 Market value.** From rating, age, potential and a small club tilt. It anchors contract talks. *Look at: Believable numbers?*
- [ ] 🟢 **U11 Boots.** 7 boot types, 5 levels each, with stat boosts and wear. *Look at: Are boosts too strong or pointless?*
- [ ] 🟢 **U12 Lifestyle items.** About 25 items with 5 levels each: phone, console, watches, chains, motorbike, cars, jet, penthouse, stable, villa, estate, island. *Look at: What does owning them DO, beyond fame?*
- [ ] 🟡 **U13 Shop pictures.** Now stills made from the 3D shop's own models. Professional pictures in one style are still listed as not started. *Look at: Good enough, or still redo?*
- [ ] 🟡 **U14 Cars.** Your best car is driven in the drive and transition clips, which are off. So it only shows outside the house and in the showroom. *Look at: Goes with the drive decision.*
- [ ] 🟢 **U15 Homes.** The home you own sets which 3D house you live in. A starter flat first. *Look at: Price steps.*
- [ ] 🟡 **U16 Store: accessories, celebrations, wearables.** In the game. A bought celebration only plays behind Leo's switch. *Look at: Players can buy a celebration that never plays.*
- [ ] 🟢 **U17 Fame, six levels.** Unknown, Local Name, Rising Star, National Name, Global Star, Icon. From big moments and what you own, not from playing well. *Look at: Should playing well add fame?*
- [ ] 🟡 **U18 Reputation.** Trust from the people who run football. Only used by the Owner app. *Look at: Goes with the Owner rebuild (N26).*
- [ ] 🟢 **U19 Sponsor slots.** Slots grow with fame, 1 up to 5. Weekly fee, targets, renewal. *Look at: Fee sizes over a career.*
- [ ] ❔ **U20 President of a governing body.** Code exists. Could not tell whether any screen reaches it. *Look at: Find or delete.*
- [ ] 🟡 **U21 Gems and paid items.** Database tables and spending exist. No payment provider was found. *Look at: Are we selling anything at launch?*
- [ ] 🟢 **U22 Achievements.** Checked once each, in four tiers. *Look at: Same as N6.*
- [ ] 🟡 **U23 Records.** Measured against real Premier League numbers only. *Look at: Records for lower leagues?*
- [ ] 🟢 **U24 Club badges.** Drawn for all 248 clubs, 118 with a symbol. A professional version is listed for later. *Look at: Good enough for launch?*
- [ ] 🟡 **U25 Relationships.** Manager, team and fans. Each has a small game. A plan for three manager choices is decided but not built. *Look at: Build the manager choices?*
- [ ] 🟢 **U26 Captaincy rule.** Team relationship 78+, manager 70+, good overall, 15+ appearances. *Look at: Too hard or too easy?*
- [ ] 🟡 **U27 International call-ups.** Four breaks a season, a chance-based pick. *Look at: Same as O10.*
- [ ] 🔴 **U28 Things with no effect.** Gym, horse riding and injuries are all switched off, so they change nothing. *Look at: Decide each.*
- [ ] ⚪ **U29 No plan for season 1, season 5 and the end.** No written plan was found of what a player should own, earn and be rated at each stage. *Look at: Write it together. This sets every price and reward.*

## V · Things that run across every screen (8)
Do these as groups, not page by page.

- [ ] 🟡 **V1 One look for every page.** The League look is on Stats, Shop, Training and Store. There is a glass skin and a pitch skin. Set-up and the trial use their own green look. *Look at: One style for all pages, including set-up and the trial.*
- [ ] 🟡 **V2 Back buttons.** Most screens remember where you came from. Some still go straight to Home. *Look at: Press Back on every screen.*
- [ ] 🟡 **V3 Loading.** A loading curtain and the opening. Some screens show nothing while they download. *Look at: Slow-signal test on every screen.*
- [ ] 🟢 **V4 Help tours and lock hints.** A '?' tour on every screen and a note on each locked tab. *Look at: Read every tour.*
- [ ] 🔴 **V5 Leo's update switch.** 19 features and 21 bug fixes that are off for every player by default: celebrations, goal videos, season video, awards night, weather, commentary voice, football Twitter and more. The fixes include coming back where you were after a refresh. *Look at: Biggest single decision: go through all 19 and switch each on or bin it.*
- [ ] 🟢 **V6 Old look kept as a backup.** The old career screens are frozen and selectable in Settings. *Look at: Remove at launch?*
- [ ] 🟢 **V7 Blank-screen guard.** A screen that cannot be built sends you Home. *Look at: Nothing to do unless it fires.*
- [ ] 🔴 **V8 Screens that exist but cannot be reached.** The divisions-changed screen, press, dilemmas, transfer request, the old life screen, and separate casino game screens. *Look at: Delete or revive each.*

## W · Outside the career game (35)
The rest of the site, the app, and the things players never see.

- [ ] 🟡 **W1 Homepage and All games.** Live. A new home sits on a test page in three looks, waiting for a pick. The whole-site look plan is not built. *Look at: Pick a look.*
- [ ] 🔴 **W2 Rankings and Blind Rankings.** Paused: a 'paused' page shows in their place. *Look at: Bring back, or remove?*
- [ ] ❔ **W3 Vote tierlists.** Could not tell whether the pause covers them. *Look at: Open one on the live site.*
- [ ] 🟡 **W4 Tierlist maker.** Built. Editing after publishing is not built. *Look at: Still wanted?*
- [ ] 🟡 **W5 PL Draft.** Built. Daily Draft, chemistry and ranked boards sit behind the New look switch. One database change is pending. *Look at: Turn the extras on?*
- [ ] ❔ **W6 Multiplayer and American draft.** Built. Only the back end was seen. *Look at: Play a room with two people.*
- [ ] ❔ **W7 Draft Challenge.** Looks like a test page. *Look at: Keep or delete.*
- [ ] 🟢 **W8 Tic Tac Toe daily.** Built. A streak view sits behind the New look switch. *Look at: Turn the streak on?*
- [ ] 🟢 **W9 Ten-A-Ball (trivia).** Built. *Look at: Fresh questions?*
- [ ] 🟢 **W10 Squad builder.** Built. *Look at: Quick look.*
- [ ] ⚪ **W11 Manager mode.** No page was found. *Look at: Is it still a plan?*
- [ ] 🟡 **W12 Fans FC.** Shows 'Coming soon' until its database change is run. *Look at: Run the database change (needs Harry's yes).*
- [ ] ⚪ **W13 Ballon d'Or winners mode.** Data only. No page. *Look at: Build?*
- [ ] 🟢 **W14 Accounts, profile, site XP.** Sign-in, username, profile, objectives. *Look at: Sign up as a new person.*
- [ ] 🔴 **W15 Guest accounts and ad landing pages.** Built, off unless a setting is on. The live setting was not seen. *Look at: Needed for adverts.*
- [ ] ❔ **W16 Closed beta.** Four launch modes, a queue and codes. The default is 'live'. Could not tell whether its database changes are run. *Look at: Check the live mode and the tables.*
- [ ] 🟢 **W17 Tester links.** Built. *Look at: Nothing to do.*
- [ ] 🟢 **W18 Discord.** Invite, helper bot, patch notes posting, set-up script. *Look at: Are the two settings in Vercel set?*
- [ ] 🟢 **W19 Patch notes.** Built. *Look at: Nothing to do.*
- [ ] 🟡 **W20 Team room and bots.** Built. The AI bots and phone notifications each need a key set. *Look at: Set the keys or leave off.*
- [ ] 🟡 **W21 Marketing and publishing.** Library, Post, Publish, Results, Studio, Uploads. YouTube posts stay private until Google approves. TikTok is not in it. *Look at: Connect accounts. Part of the marketing plan.*
- [ ] ❔ **W22 Admin pages.** About 25 admin pages. Not every one was opened. *Look at: Open each and delete the dead ones.*
- [ ] 🟢 **W23 Analytics.** PostHog and Google Analytics, only after a player accepts cookies. *Look at: Do we look at the numbers?*
- [ ] 🔴 **W24 Error reporting (Sentry).** Wired in but no project exists, so it does nothing. *Look at: Create the project before launch.*
- [ ] 🟡 **W25 Pending database changes.** Pending: speed recorder, limits, draft records. Unknown: Fans FC, beta queue, beta codes, rate limits, site settings. Casino: do not run. *Look at: Go through the list once with Harry.*
- [ ] ❔ **W26 Nightly backup.** Built. Needs a secret set. *Look at: Confirm a backup exists from last night.*
- [ ] 🟡 **W27 Install on a phone from the website.** Half done. No offline mode for the game. *Look at: Needed if there is a real app?*
- [ ] 🟡 **W28 The phone app.** iPhone and Android wrappers exist: offline, saves on the phone, no sign-in, no casino. Could not tell whether it is in the stores. *Look at: Store plan and dates.*
- [ ] 🟡 **W29 Search and share pictures.** Site map and titles are built. Share pictures made per page are not. *Look at: Build share pictures for careers?*
- [ ] 🟡 **W30 Rate limiting.** Built on 13 routes. It allows everything until its database change is run. *Look at: Run it before launch.*
- [ ] 🟢 **W31 Legal pages and cookie box.** Privacy, terms, cookies. *Look at: Read once before launch, and for gambling.*
- [ ] 🟢 **W32 Credits.** Built. *Look at: Every free asset listed?*
- [ ] 🟢 **W33 Sound and music.** Sound effects, 11 original music tracks (off by default), the Sound Board. *Look at: Music on by default?*
- [ ] ⚪ **W34 Accessibility.** Reduced motion is respected. No other review has been done. *Look at: Text size, colour contrast, one-hand play.*
- [ ] ⚪ **W35 Old to-do list on the site.** Still open: mobile drag and drop for tierlists, Google Ads, Combined XI, match predictions, player ratings, homepage sort, loading skeletons, Draft traits, more sponsor types, storage clean-up. *Look at: Keep, or cut the lot?*
