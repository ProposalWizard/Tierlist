# Brain index ui
ID | summary | tags
FACT-UI-001 | Settings keeps only real player preferences (sound, full screen, 3D quality, faces, names) and the Settings UI Old/New row. | three-d,ui
FACT-UI-002 | Decided, no toggle: to see or bring back an old option, read the files at ebe02ad; old stored values are ignored. | ui
FACT-UI-003 | Chances: the team's drawn chances only, everywhere; the New chance library and the Generator were DELETED. | team,ui
FACT-UI-004 | [SUPERSEDED] Chance mix: the basic even mix; the Kane drawings were deleted with the StatsBomb data (19 Oct 2026). | ui
FACT-UI-005 | [SUPERSEDED] Animations: New; Clearances: always on; Keepers New/Old row kept, default New. | ui
FACT-UI-006 | Dribble: top-down in every match with team-mates to pass to; the first-person duel is on /star-dribble-dev only. | admin,team,ui
FACT-UI-007 | [SUPERSEDED] Match camera (action fit): Old until the rebuilt camera lands. | ui
FACT-UI-008 | [SUPERSEDED] 2D match: match view New, chance framing Zoom, wide chances Old, camera angle 20 degrees, 2D players Style A, ball New. | ui
FACT-UI-009 | Your player is shown on EVERY chance (Mikey, 20 Oct), moved clear of the ball; still to be re-agreed with Harry. | team,ui
FACT-UI-010 | Shot spread cone: drawn in the test area only (lib/star/testArea.ts). | ui
FACT-UI-011 | 3D world decided: garden New, house New, 3D look H, shop player New, motion Mocap, signing 3D, drill controls Auto. | three-d,ui,economy
FACT-UI-012 | Screens decided: badges, all seasons, Ballon d'Or night, home, shop and ovation New; drawn players Shaded. | career,economy,ui
FACT-UI-013 | [SUPERSEDED] Rows that stay: full screen, sound, 3D quality, skip the line-up, Keepers, Match view 3D, player names, UI Old/New, v0.15 test box. | three-d,ui
FACT-UI-014 | Cut scenes: people and camera New, no row; the Version picker went; the rows left live in lib/star/lookRows.ts. | ui
FACT-UI-015 | Faces: photo faces OFF for everyone, every head is the drawn one (PHOTO_FACES); face editors hidden until the photo revamp. | ui
FACT-UI-016 | [SUPERSEDED] A new career opens its match moves one at a time (headers and volleys after game 3, steer at Pace 60, sprint at Pace 65, dribble after game 4); power shot, knuckleball, skill moves and one-twos wait for an update. | career,ui
FACT-UI-017 | Mikey's Broadcast pop-ups (scoreboard for a goal, TV caption for the rest) are the only match pop-ups; no setting, the Classic and Arcade words are gone. | team,ui
FACT-UI-018 | [SUPERSEDED] Players reach the game at /road-to-ballon-dor; /star-dev forwards there, and the page's code stays in app/star-dev/. | admin,ui
FACT-UI-019 | The phone app is a separate packed build of the game only (mobile/): offline, saves on the phone, no sign-in, no casino; the website is unchanged. | economy,ui
FACT-UI-020 | The game is named Road to the Golden Ball, its award the Golden Ball; players reach it at /road-to-the-golden-ball. | ui
FACT-UI-021 | The admin's default look is "Knowitball": calm tiles on the admin home, a dark green menu and rows everywhere else; the four older looks stay as skins. | ui,admin
FACT-UI-022 | The new public home is on the test page /home-new-dev in three looks (a Stadium night, b Friv Classic, c Clean arcade); the live home is unchanged until Harry picks. | ui
FACT-UI-023 | Whole-site plan (Leo, 24 Nov 2026, not built): every public page gets the home's cream/green look and one frame (green top bar with one menu, a game bar, green footer); old games refreshed; Draft in three waves. Today only the home and All games have that look (home.css overrides). | ui,team
FACT-UI-024 | The New look preview: an admin-only switch (Admin → New look, or ?look=v2 / ?look=off) shows the new site look on that device only, Light (cream) or Dark; public pages only, never the game or admin. All Tailwind colours read CSS variables whose normal values are Tailwind's own. | ui,admin,rule
FACT-UI-025 | Behind the New look switch (usePreview): Daily Draft (same spins for all by UK date, first-season points ranked by /api/draft/daily via draft_runs.event_key "daily:<date>:", first per player), Draft spot ratings + best spot, Tic Tac Toe today-first + streak + Share, Ten-A-Ball topics + bests + Share; Rankings run past the pause for the tester (middleware.ts). | ui,career
FACT-UI-026 | PL Draft (New look switch): every draft is Ranked (full era, 3 re-spins, ratings shown) for one of three Hall of Fame boards (Normal, Prime, Chemistry with Normal ratings) or Custom (history only); FIFA-style Chemistry (lib/draft/chemistry.ts, up to +3 each, ~6-10 pts a season at 33); the Chemistry board needs supabase/migrations/draft_records_chemistry.sql run (PENDING). | ui,career,data
FACT-UI-027 | [SUPERSEDED] When the browser gives the page no WebGL, the game says so once per visit (bottom notice with the fix steps) instead of silently showing the flat garden, shop and house. | economy,ui
FACT-UI-028 | [SUPERSEDED] The 3D notice checks 2.5 s after the game opens and every 2 minutes; it shows when the browser has no WebGL OR has fallen back to slow software drawing. Laptop-chip GPUs (AMD Radeon(TM) Graphics, Intel UHD/Iris) open on Medium, not High. | three-d,ui
FACT-UI-029 | [SUPERSEDED] When the browser draws 3D the slow software way, the garden, casino, 3D phone and the 3D player on Home/title show their flat drawn versions; automated browsers keep 3D (?soft3d=flat tests it, ?soft3d=3d overrides). The 3D notice sits above the cookie box. | three-d,economy,ui
FACT-UI-030 | The career game's glass skin has no live blur at all: every backdrop-filter was removed and one rule turns it off for everything under .star-skin-glass, inline styles too; panels keep their dark tint over the already-blurred stadium picture. | career,ui
FACT-UI-031 | Keepers: the New keeper is the only keeper; both Keepers New/Old rows are gone and the old keeper is deleted. Animations New, clearances always on. | ui
FACT-UI-032 | Chance mix: a striker gets the real mix (about 52 deep, 26 mid-range, 12 close, 10 headers and volleys in 100); wingers and midfielders have their own; play style tilts it. | ui
FACT-UI-033 | Rows that stay: full screen, sound, 3D quality, skip the line-up, Match view 3D, player names, UI Old/New, v0.15 test box (Keepers is gone). | three-d,ui
FACT-UI-034 | 30 new chance drawings (9 cutbacks, 7 crosses, 8 through balls, 6 corners) are in the game but not yet picked by Harry; one line per set in NEW_DRAWINGS takes it out. | ui
FACT-UI-035 | Gems for real money are built but off: a Gems tab in the Store, Stripe checkout and webhook, refunds and the Golden Pass; they switch on only once two Stripe keys are in Vercel and star_gems_shop.sql has run; no rewarded adverts are built. | economy,ui
FACT-UI-036 | Every career has an invented rival you chase in goals and the Golden Ball vote; if you win a major trophy and outscore him that season, you always finish above him in the vote. | career,ui
FACT-UI-037 | The 3D notice is one small line under the main menu title (or in the gap on Home), with How to fix and a cross; steps are worded for iPhone, Android or computer. It checks 2.5 s after the game opens and every 2 minutes; on other screens it waits. | three-d,ui
FACT-UI-038 | [SUPERSEDED] Every phone, Low 3D quality and slow software drawing too, makes the main menu picture of your 3D player once and keeps it; the drawn man stands in after 6 s, and stays only with no WebGL or after two page deaths. The garden, casino, 3D phone and Home player are still flat on software drawing. | three-d,economy,ui
FACT-UI-039 | 2D match look is final: view New, framing Zoom, 20 degrees; corners, crosses, cutbacks and tight angles stay side-on to the end; penalties upright; one match camera. | ui
FACT-UI-045 | Match feel (the freeze, flash, thud and buzz on a kick) is simply the match for everyone; its New/Old switch is gone and an old "Old" choice on a phone is ignored. | ui
FACT-UI-046 | Match moves open one at a time in a new career (headers and volleys after game 3, steer Pace 60, sprint Pace 65, dribble after game 4); power shot (Power 60), Call for it (Vision 60), step-over (Technique 65) and knuckleball (Power 70, Technique 60) open at the stat in every career. | career,ui
FACT-UI-060 | [SUPERSEDED] Every phone with a graphics chip, Low 3D quality too, makes the main menu picture of your 3D player once and keeps it; the drawn man (your skin, hair, drawn face) stands in after 6 s, and stays with no WebGL, on slow software drawing, or after two page deaths. | three-d,ui
FACT-UI-061 | Main theme pick is Under the lights (card B6); we need to work on more custom music. | ui
FACT-UI-062 | The launch name of the game is Road to the Golden Ball. | ui
FACT-UI-063 | How play first works: a guest's careers stay in the browser and move into the account on sign-in, whatever it already holds; the golden card asks after the first win, the first season or Today's goal, once a session at most. | career,ui
FACT-UI-064 | [SUPERSEDED] The new Settings (account and saves first, four one-tap switches, four groups, Team tools for the team only) is built in three looks and OFF until Harry picks; one line in lib/star/settings/look.ts puts it in the game. Every setting keeps its saved value. | ui,team
FACT-UI-065 | Remove trial letter - have either trailer or One kick randomly pop up in Coming soon and Closed beta; the trailer more based on the 2D game and newer animations; the gate one could work with some changes. | ui
FACT-UI-066 | "Game music is parked: MUSIC_IN_GAME = false in lib/star/gameMusic.ts, so no game track plays and no screen offers music (Settings, menus, sound question, season reel). Crowd, kicks, effects, cut-scene beds, story mode and the opening are not touched." | ui,career
FACT-UI-067 | The main menu is your own 3D player from behind, moving, at the place your career has reached (five places), with one line of small buttons at the bottom; three layouts on /star-menu-dev, the switch is MENU_DESIGN in lib/star/menu/career/line.ts. | three-d,career,admin,ui
FACT-UI-068 | Settings is the new page for everyone (main menu, in a career, over a paused match); picture tiles, with your own ground behind the account and saves pages. The old Settings screens and the third look are gone. | ui,career
FACT-UI-069 | "The opening's music is the grand piano piece: OPENING_MUSIC = \"piano\" in lib/star/loading/introSound.ts. Choir, terrace drums and the first one are kept beside it. It plays although game music is parked (FACT-UI-066), and fades when the menu comes." | ui
RUL-UI-001 | [SUPERSEDED] Decide, don't toggle: a new look or gameplay change is built as THE game, with no new New/Old row in Settings. | ui
RUL-UI-002 | Unfinished work lives on a test page (a /star-*-dev page), not behind a switch in the real game. | ui,admin
RUL-UI-003 | Existing switches stay until someone decides each one; never delete one unasked. | rule,ui
RUL-UI-004 | "Preview" (game version) is used only when someone asks for it in those words; otherwise a change goes straight into the game. | rule,ui
RUL-UI-005 | Harry's changes go straight into the game when he says push: no new New/Old row, no Preview entry. | deploy,ui
RUL-UI-006 | "No scroll wheel inside a screen: just show it and you scroll down; never add a scroll wheel unless Mikey specifically says." | team,rule,ui
RUL-UI-007 | Decide, don't toggle, EXCEPT skins: a whole-UI skin (e.g. Glass stadium) may be a Settings choice; gameplay and single-feature looks still get no New/Old row. | ui
RUL-UI-008 | The 3D phone: Phone tab = eye-blink into a 3D phone in your hands (the phone UI on it); Home goes to Home, Put phone away leaves you in your 3D house; today's Showroom shop moves onto the 3D phone, the menus get a new plain unified shop. | three-d,economy,ui
RUL-UI-009 | [SUPERSEDED] Every page has the relevant stats as the top 2 bars, in the Home bar style (3D icon over the bar): shop fame + money with a dollar bill icon; phone level + money; relations happiness + rep. | three-d,economy,ui
RUL-UI-010 | [SUPERSEDED] The menu shop is B (big picture + thumbnails) on G1 (the 3D store blurred behind frosted glass), no pitch background, SHOP at top middle, money up where fitness is, age and stars not needed on this page. | three-d,economy,ui
RUL-UI-011 | Money should be £ instead of dollars (£ pounds): the shop goes into the game, the Owner app gets Money + Reputation, the Sponsors fame pill goes. | economy,ui
RUL-UI-012 | The original blink was better (one quick half-blink, ~0.8 s); the houses and 3D space need cleaning up, sticking to the style but making it clean; driving from here to training/matchday is wanted. | three-d,ui
RUL-UI-013 | Red Dead Redemption hair idea (hair and facial hair grow over a szn, style it in your bathroom, go to a barbers), a training centre food hall where teammates naturally go about their day, random events; bit by bit, mobile and PC. | team,ui
RUL-UI-014 | Any change to the site's look must pass the readability check (scripts/site-look/contrast.mjs) on every public page, light and dark, signed out AND signed in, phone and computer, before it ships; never only signed-out pictures. | ui,rule
RUL-UI-015 | Stats (with Records, Achievements, Contract), Shop, Training and Store wear the League page's look (Mikey picked Stats B, Shop C, Training A, Store B); each screen's frozen original is in components/star/legacy-ui-2026-12 and one word in lib/star/screenLooks.ts brings it back. | ui,economy,team
RUL-UI-016 | Rest is automatic in the career: there is no Rest button or trip to bed, every gym session counts as rested, and nothing a player must remember to do should make the game longer. | career,rule,ui
RUL-UI-017 | The daily goal lives on Home as a short film of the goal to score, never inside the match; score it in a real match that day and the day's reward is paid. | process,rule,ui
RUL-UI-018 | Breaking News must not look AI-made: a sports front cover with one huge word on the stand and YOU, the same player as on Home, in front of it; no glows, no scan-lines, no round portrait of a stranger. | ui,rule
RUL-UI-019 | Road to the Golden Ball is play first: sign-in is offered, never forced, and the game gives reasons to sign in once you are playing. | rule,ui
RUL-UI-021 | No music in the game for now; every tune and the idea are kept, because it may come back later. The opening film keeps music, but new music. | process,ui
RUL-UI-022 | Settings uses the Picture tiles look; the account and saves page, and every saves screen, use Your ground, and all saves screens match the new Settings. | ui
RUL-UI-023 | The keepie-uppies loading screen is gone; every 3D place loads behind a still picture of itself with its name and the small ring. | three-d,ui
