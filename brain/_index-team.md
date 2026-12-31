# Brain index team
ID | summary | tags
FACT-TEAM-001 | next build needs about 6.5 GB; package.json gives it 6 GB of heap (node --max-old-space-size=6144). A Vercel deploy that fails with no other clue may be out of memory again: build locally with no NODE_OPTIONS to check. | deploy,team
FACT-TEAM-002 | The Patch bot posts each new patch note once in #general naming the two who did not write it; comments ride "[pn:version]" in one thread; the post moves to #patch-notes when all three have read it. No new table. | data,process,style,team
FACT-TEAM-003 | The Team room has two looks: Dark = Midnight slate, Light = Light C. It follows the device until you tap the sun/moon beside your name (per device). Faces are club-style crests. | ui,team
FACT-TEAM-004 | Every Team room channel has its own tabs and opens on its first one (CHANNEL_TABS). #today is a channel: a check-in is a "[#today]" message, /today words writes one. Me and Team board are views inside the room. | team,style
FACT-TEAM-005 | [SUPERSEDED] Five Team room bots (Patch, Bug, Health, Today, Jobs). Each posts once however often it is asked, has its own page with Run now, and only bots that do their job are listed. Health and Today can be switched off. | team
FACT-TEAM-006 | Nine Team room bots. Patch, Bug, Health, Today and Jobs post as before and can be @ed in any channel; each answers once, in a thread, by plain rules. Claude and Harry, Mikey and Leo bot are AI. | team,style
FACT-TEAM-007 | The Team room's AI bots (Claude, Harry bot, Mikey bot, Leo bot) only answer, are off until ANTHROPIC_API_KEY is set in Vercel, and stop at 20 pounds a calendar month. | team,style
FACT-TEAM-008 | [SUPERSEDED] Live share (Admin → Videos) can talk back, "Claude, …" gets an answer out loud in the browser; the Claude chat waits silently and reads the whole session once, when "plan" is said or the share stops. | admin,process,style,team
FACT-TEAM-009 | Live share starts on the Admin home, keeps running between pages, answers out loud, and hands spoken changes to one Claude chat, which makes them and puts them live only after "push it live". | admin,process,deploy,style,team
FACT-TEAM-010 | Claude Code chats have their own "Talk to Claude" button (web and desktop, beta since 15 Dec 2026). Its pages don't say it can see a screen, so use Live share when Claude has to watch. | process,team
PRO-TEAM-001 | Push means merge Harry into main after tsc, both guards, the tests and npm run build pass, once the team reviewed the patch notes. | team,process,deploy
PRO-TEAM-002 | [SUPERSEDED] Patch notes order: stills on the page, push, publish; then film the gameplay clips; never hold the push for a video. | process,rule,deploy
PRO-TEAM-003 | Pictures as they come in: builders save each still at once, and the lead sends each new still to Harry with a caption. | process
PRO-TEAM-004 | Build approved changes straight onto the Harry branch; prototype first only for things Harry has to judge by eye. | team,process
PRO-TEAM-005 | Clear disk space before every new build: remove old agent worktrees, git worktree prune, delete old folders, check df -h. | process
PRO-TEAM-006 | Builders check light: ONE quick check per change (loads, no console errors, one still); Harry judges 3D on his phone. | three-d,process
PRO-TEAM-007 | Ship patch notes alone: node scripts/patch-notes/ship.mjs <versions> --pr makes a patch-notes-only PR to main; feature code waits for Harry's push. | process,deploy
PRO-TEAM-008 | Patch notes order: stills on the page, ship the notes with ship.mjs, publish; push the feature when Harry says; then film clips. | process,deploy
PRO-TEAM-009 | Before shipping a patch note, run scripts/patch-notes/squeeze-media.sh <version> (clips CRF 30, stills JPEG ~80%); the patch-notes folder must stay under Vercel's 250 MB route cap. | process,rule
PRO-TEAM-010 | Every video (short, long or picture) goes through the Knowitball Hub connector: add it, mark who is working on it, keep its note to four lines (Why, Now, Next, Files), put each new cut up as a new version; nothing is posted without a person's yes. | process
RUL-3D-018 | "The 3D roadmap: Unreal with Blender as the workshop for people and movement, Unreal films for fixed story scenes, and a full Unreal or Unity game as the final destination, decided by a small test." | three-d,process,team
RUL-3D-019 | [SUPERSEDED] "3D match camera distance: aim from the middle view so you see the whole chance, then move in close as the ball is played; no switch." | three-d,team
RUL-3D-020 | "No paid 3D models or animations: use free ones whose licence allows a commercial game, or make our own. Do not look at or suggest paid packs." | three-d,ui,team
RUL-3D-021 | "Keep the current 3D models: no complete rebuild. Fix sizes, and make cut scenes, faces, clothes and logic steadier. The shared plan for every chat is SHARED_WITH_OTHER_CHATS.md." | three-d,process,team
RUL-3D-022 | "3D match and kick cameras stay far back: on the kick your player is at most 28% of a phone picture's height, and the ball never swells up." | three-d,rule,team
RUL-3D-023 | [SUPERSEDED] "3D match players: real heights (about 1.81 m), the slim body with smaller heads, no outline, rounded shading and smooth edges; no switch." | three-d,team
RUL-3D-024 | "One set of 3D models everywhere: the original match bodies and heads in every match, career and story. Work goes on faces, hair, animations, clothes, environments, effects and lag." | three-d,career,team
RUL-3D-025 | "The 3D match ball is 1.35 times real size, 16% of a man's height: between 1.05 (too small) and the old 1.6 (too big). Mini Soccer Star is the feel to learn from." | three-d,team
RUL-3D-026 | "Never a bald skull with a painted beard, or laid-on hair with a stepped hairline, on any 3D person. Only heads with hair and beard sculpted in, like the original heads." | three-d,rule,team
RUL-3D-027 | "Most chances are standing ones, dribbles are rarer. A ball at your feet stays still on the kick screen; headers, volleys and first-time shots start looking at where the ball comes from and you time it, always seen from your player." | ui,team
RUL-3D-028 | "Kick screens change with the ball (still, rolling, bouncing, high, low, a cross you track until you hit it), harder ones more often in higher divisions. The view is a little wider and you can turn your head, further with a better Vision." | team
RUL-3D-029 | "Match camera default: a little closer and lower than the half-way-out one, and every player can change distance and height in Settings. Story mode follows Mini Soccer Star much more (energy, career moments); the career keeps its own rules." | ui,career,team
RUL-3D-030 | "Faces: many more looks, each head only on people it suits (features, hair and skin from the nation), sculpted hair options, long hair that moves, and one person looks the same in every match, cut scene, walk and menu." | ui,team
RUL-3D-031 | "The 3D match camera is framed like Score! Hero and Mini Soccer Star: behind you, low, long lens, goal big, a strip of crowd. The 2D match keeps the NSS view from above, with the new kick screen." | three-d,team
RUL-3D-032 | "Every player always somewhat faces the ball: chest within 60 degrees when not running elsewhere, head towards it; not while shielding, turning or celebrating." | team
RUL-3D-033 | "Dribbling is built again, one dribble for the match and training: seen from behind you, read a man and beat him with a flick, 4 to 8 seconds, ends in a shot, cross, pass or foul. Harry plays it on the test page before the match gets it." | ui,team
RUL-3D-035 | "Match players must never read skinny or blocky: original body, no outline, filled out about 2 cm below the neck to replace what the outline gave. Any change to how they are drawn is shown zoomed in beside the old one first." | rule,team
RUL-3D-036 | "Every change to a head, hair, body or clothes is measured before it is shown: before and after from four sides through scripts/lookcheck (outline, thinner or fatter, holes, loose bits, torn edges), then looked at by eye." | ui,team
RUL-3D-037 | "All eight balls that come to you go into real matches, mixed by division: more corners, cut-backs and driven crosses higher up, fewer rolling and bouncing balls. The number of chances stays the same." | team
RUL-TEAM-001 | [SUPERSEDED] Deploy only when told: commit and push to the Harry branch freely, merge to main only when Harry says push. | team,rule,deploy
RUL-TEAM-002 | [SUPERSEDED] Every deploy comes with patch notes; Harry decides each time whether to push now or see patch notes first. | process,deploy,team
RUL-TEAM-003 | Progress updates every 5 minutes on every task, with % and time left on every bar and the token/weekly usage block. | process,team
RUL-TEAM-004 | No forced new chats: after about 3 hours of chat, add one line that it could be a good time to restart. | process,team
RUL-TEAM-005 | Patch notes never link the Vercel test build; mostly stills, a short after clip only for gameplay and animation. | process,rule,team
RUL-TEAM-006 | [SUPERSEDED] Patch-note version keys must be unique: search the data file for the number on BOTH branches first. | team,rule
RUL-TEAM-007 | Jobs for the team go in team/jobs.json and arrive by push, never SQL. | team,rule,deploy
RUL-TEAM-008 | Branches are per-person: this session develops on Harry; never push to another person's branch. | team,rule,deploy
RUL-TEAM-009 | Build slowly and correctly: deep plan first, then build one piece at a time, each checked and signed off. | team
RUL-TEAM-010 | Don't write "needs Mikey's yes" on patch notes. | team,process,style
RUL-TEAM-011 | Perfection with efficiency: cut effort where it doesn't change the outcome; never cut the page layout. | rule,team
RUL-TEAM-012 | The change list goes out before the push, every time, naming shared files (page.tsx, types.ts, tailwind config). | deploy,team
RUL-TEAM-013 | Mikey's STAR_ROADMAP.md is his own list; in Harry's sessions Harry sets the order. | team
RUL-TEAM-014 | The everyday model, at medium or high effort, for common tasks; the top model for making things (features, hard problems, UI). | team
RUL-TEAM-015 | Subagents follow the same split: pass the model; the everyday model for star-playtest, video breakdowns, reviews. | process,team
RUL-TEAM-016 | Update 1 Oct: the everyday model at medium effort for recordings and building artifacts; the top model for logic tasks. | team
RUL-TEAM-017 | Playtest videos: the everyday model does the breakdown; the top model does the analysis and the answers. | process,style,team
RUL-TEAM-018 | Patch notes are made automatically as each build finishes and go onto the site straight away; the inbox notifies everyone of unread ones. | process,team
RUL-TEAM-019 | Deploy only when told: merge feature code to main only when Harry says push; patch-notes-only PRs made by ship.mjs go to main at once. | rule,deploy,team
RUL-TEAM-020 | Every deploy's patch notes are already live, shipped on their own first; Harry still decides when the feature itself is pushed. | process,deploy,team
RUL-TEAM-021 | In Mikey's chats, write or update patch notes only when Mikey says "create patch notes"; never on your own, not even at a deploy. | team,process,rule,deploy,style
RUL-TEAM-022 | In Mikey's chats, never run a playtest unless Mikey asks; when one would really help, recommend it in one line and stop. | team,process,rule
RUL-TEAM-023 | Everything goes on the admin page, always: every patch note and every update to one is shipped to the site and checked live; an update is marked (updatedAt + updateNote) so it shows UPDATED, moves to the front and is unread again. | admin,process,team
RUL-TEAM-024 | "Only give people todos if it is actually needed; if someone needs to do something, tell Leo first (no team/jobs.json from a Leo chat without his OK)." | team,process
RUL-TEAM-025 | Feedback on a patch note is answered on that same patch note page (a follow-up section with before/after), never a new artifact. | process,rule,style,team
RUL-TEAM-026 | Big tasks: do every step that needs no approval first; leave anything that may ask Mikey to tap Allow (artifact publish, connector call) until the end. | team
RUL-TEAM-027 | When Mikey asks to measure, report or discuss something, report back and do not change the game; build only what he asks to be built. | team
RUL-TEAM-028 | "Every patch note: author, real date and time, every update with time and where, its own number (no base shared with anyone's, search all branches), a menu name saying what it is about, and the one standard page; checked by rules.mjs." | team,process
RUL-TEAM-029 | Leo's chats: start with a plan as progress bars (steps, time each, % done), update them and the admin board often; end every task with yes/no lines (works? patch notes made/updated? live on admin page? merged into the game?), then at most 5 lines; ask for every approval together at the start or end. | admin,team,process,deploy
RUL-TEAM-030 | A Team room bot never changes anything. A person's bot turns a bigger ask into a card only its owner can Accept; Accept adds one job to the owner's own to-do for their own Claude chat. | team,process,rule
RUL-TEAM-031 | Propose designs to Harry throughout, tell him if Higgsfield is ever used, and show updates every 5 mins using images and visuals. | three-d,team
RUL-TEAM-032 | Tell Harry when the connector for Supabase is needed, before starting a task that needs it (the connector is linked to another project, not Knowitball). | team
RUL-TEAM-033 | Put all images and videos into this chat, even with the test pages. | ui,process,team
RUL-TEAM-034 | One topic, one patch note (Leo's chats): a job keeps ONE patch note that is updated each round (updatedAt, updateNote, a new updates line, a new round section on its page, newest first) until the job is finished; only the next job gets a new number. | team,process
RUL-TEAM-035 | "Segmented patch notes" is a named OPTION (the live board page), asked for by that name; normal patch notes stay the default. | process,team
RUL-TEAM-036 | In Leo's chats, no patch notes on the admin page; the write-up is a private artifact linked in the chat. | admin,team,process,style
RUL-TEAM-037 | A change asked for in a live share goes live with the quick checks: the guards, the type check and the tests that use a changed file; every test runs once when the share is over. | team
RUL-TEAM-038 | Finished work goes onto Harry the same hour and unfinished work is copied to GitHub every 15 minutes; make builders' folders only with save-work.mjs new. | team
RUL-TEAM-039 | Nothing goes live while one is red: run every automatic check (npm run test:star) before every go-live, and fix the game or the out-of-date check, never skip one. | rule,team
RUL-TEAM-040 | Harry's Everything Left walkthrough: every task that changes a screen gets its own page named after the task code (A1, B2), a tab per screen, each with Phone and Computer pictures. | team
RUL-UI-020 | "Between levels story mode shows a level map in the Mini Soccer Star / Candy Crush style: one winding road, numbered matches with up to three stars, one big Play. No rest screen, no energy bar, no menu of what to do with your days." | team
