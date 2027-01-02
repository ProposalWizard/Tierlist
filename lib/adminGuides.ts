/**
 * ADMIN PAGE GUIDES — the words behind the little eye on every admin/dev page.
 *
 * One entry per route. `components/admin/PageGuide.tsx` draws them, always in
 * the same order and the same look, so a guide reads the same everywhere.
 *
 * KEEP THIS CURRENT. Whenever a button, a save path or a commit path on one of
 * these pages changes, change its entry here in the same change — a guide that
 * describes last month's buttons is worse than none. See
 * .claude/skills/admin-page-guide/SKILL.md for how to write an entry.
 *
 * House rules for the words (Harry and Mikey don't write code):
 *  - Button labels EXACTLY as they appear on screen, symbols included.
 *  - Plain English. No code words, no file paths — except in `dev`, the one
 *    small "For developers" line at the bottom.
 *  - Say where things go: this browser only / shared with everyone
 *    (and which Supabase table) / committed into the code.
 *  - If something depends on a migration or a setting that may not be done,
 *    say so in `needs` rather than pretending it works.
 */

export interface GuideButtonGroup {
  /** A sub-heading when a page has several screens or panels. */
  group?: string;
  /** [label exactly as on screen, what it does] */
  items: [string, string][];
}

export interface AdminGuide {
  /** The page's name as it appears in the admin menu. */
  title: string;
  /** One line: what this page is for. */
  what: string;
  buttons: GuideButtonGroup[];
  /** Where anything you do here is kept. */
  saving: string[];
  /** Leave out (or empty) when nothing here commits — the panel then says so. */
  commit?: string[];
  /** Where the work on this page ends up for players, if anywhere. */
  inGame: string[];
  /** Migrations / env settings this page relies on that may not be done yet. */
  needs?: string[];
  /** The one line for developers: files and API routes. */
  dev: string;
}

// ── Shared wording, so the same thing is said the same way on every page ──

const SCENARIO_SAVE_SHARED =
  "Save writes the picture to the team's shared scenario list (Supabase table star_scenarios). Everyone sees it straight away in the Scenario Gallery, Simulate and Infinite Highlights.";
const SCENARIO_NOT_IN_GAME_UNTIL_COMMIT =
  "A saved scenario is NOT in real matches yet. Real matches only use scenarios that have been committed to the code.";
const SCENARIO_TABLE_NEEDED =
  "The star_scenarios table must exist (supabase/migrations/star_scenarios.sql). If it doesn't, the page shows a red dot or red line and saves stay on this device only.";
const COMMIT_HOW = [
  "Commit writes the scenario into the game's scenarios file (authoredScenarios.json) directly on the main branch, through GitHub.",
  "Vercel rebuilds the live site from main every time — it takes a minute or two. Until then the page still shows the old status; don't press Commit again.",
  "A commit also saves the same copy to the shared list, so the two never disagree.",
  "Needs an admin sign-in, and GITHUB_TOKEN set in Vercel. Without the token you get a red \"Commit to repo is off\" message and nothing is committed.",
];
const GITHUB_TOKEN_NEEDED =
  "GITHUB_TOKEN set in Vercel's environment variables — without it every Commit button refuses (and says so).";
/** The Tuning panel (components/star/TuningSessionPanel.tsx) — the same on the
 *  gallery, Infinite Highlights and Infinite Match. */
const TUNING_PANEL_GROUP = {
  group: "Tuning panel",
  items: [
    ["Tuning · what you've seen this session", "Folded to one line. Tap to open: what the chances you've seen this session add up to — the mix of chance types, how many start up the pitch, how many come down your wing, chances a match and the longest wait (the last two from Infinite Match only). The count is shared by the gallery, Infinite Highlights and Infinite Match in this browser tab."],
    ["feels: about right / a lot / a little", "Each line against the DRAFT fun ranges (lib/star/funTargets.ts, first guesses). The green band on the bar is the range, the tick is you. Under 5 chances it says \"too few to tell\"."],
    ["Start the count again", "Empties this session's count. Notes are not touched."],
    ["Say what feels off: chips / your own words / Send", "Tap any chips (too many cutbacks, too many crosses, not enough chances, never on my wing, too easy, too hard) and/or write a line, then Send. It is saved with the page, the chance on screen, the league, the seed and the time."],
  ] as [string, string][],
};
const TUNING_NOTES_SAVING =
  "Tuning panel: the session count stays in this browser tab only. Notes go to the shared table star_tuning_notes; until that table exists they say \"Saved on this device only\" and are sent with the next note that gets through. Read them in the terminal: npx tsx scripts/tuning-notes.mts (also printed by scripts/tuner-proposals.mts). Nothing is committed and nothing in the game changes.";
const TUNING_NOTES_NEEDED =
  "For notes to reach the team: run supabase/migrations/star_tuning_notes.sql (PENDING). The terminal needs SUPABASE_SERVICE_ROLE_KEY to read them (admin-read).";

export const ADMIN_GUIDES = {
  // ════════════════════════════════════════════════════════════════════
  //  ADMIN
  // ════════════════════════════════════════════════════════════════════

  "/admin": {
    title: "Admin home",
    what: "The front of the admin: Live share (talk to Claude about what is on your screen), one big tile per area (Team, Road to the Golden Ball, Website games, Studio, Marketing, Videos) and a small panel of what changed. Admin in the site's menu, the KIB Admin app and every back arrow inside the admin end up here. Testers see only their tiles (no Team, no Marketing).",
    buttons: [
      { group: "Live share (admins only)", items: [
        ["Start live share", "The browser asks which screen, window or tab to share, then for the microphone. Use Chrome or Edge on a computer. From then on, talk: say \"Claude, …\" (or \"… Claude?\", or \"Jarvis\") and it answers out loud. Straight after an answer you can go on without its name. Say \"stop\" to cut it off. It only watches and talks; it can't click on your computer."],
        ["Copy for Claude", "Copies one line. Paste it into a new Claude chat. That chat makes the changes you ask for out loud, says when each is done and shows you a picture. It puts one on the live site only when you say \"push it live\". Say \"plan\" and it writes up the whole session. Talking works without this chat; changes don't."],
        ["The changes under it", "Every change you asked for, and where it is: passed on, being made, made (not live yet), live, or stuck."],
        ["Or type to Claude / Send", "Shown when the microphone is off or blocked. A typed line is always answered."],
        ["● Live · Stop (bottom of every page)", "The share keeps going when you move to another page of the site: this pill shows it, and Claude's last answer with its picture for a few seconds. Reloading the page ends it, so the browser asks first."],
        ["Stop", "Ends the share. The browser's own Stop sharing bar does the same. It ends by itself after an hour."],
        ["Delete", "Shown after Stop. Deletes every picture and every line of that share."],
        ["Settings", "Who is sharing, the microphone (Hear me), whether it answers out loud (Talk back), which of your computer's voices it uses (Hear it plays it), this month's spend, and the page where the team can watch."],
      ] },
      { group: "Tiles", items: [
        ["Team", "Opens the Team room (channels, DMs). Admins only."],
        ["Team board / Patch notes (under Team)", "Open the Team board, or the Patch notes, straight away."],
        ["Road to the Golden Ball · Website games · Studio · Marketing", "Open that game's own home, with its groups. The number is how many pages it has that you can open. Marketing is admins only."],
        ["Videos", "The screen recorder: record your screen and voice, straight to Drive."],
      ] },
      { group: "What changed (admins only)", items: [
        ["The dot and line", "Green: the live site is up to date. Amber: a new version is going out now. Red: the last deploy failed (the site keeps running the version before). Read from GitHub about once a minute."],
        ["The rows", "The last four pushes from Harry, Mikey and Leo (merges left out), newest first."],
        ["Team board ›", "The full picture: every push, pull request and patch note."],
      ] },
      { group: "Around the page", items: [
        ["← (top left)", "Here only, it leaves the admin for the site. On every other admin page the back arrow leads back towards this page."],
        ["Admin home (first line of the side menu)", "This page, from any admin page."],
        ["Back to Knowitball (bottom of the side menu)", "Leaves the admin for the site."],
      ] },
    ],
    saving: ["The tiles save nothing. A live share saves small pictures of your screen and what was said, until you press Delete. Anyone with its 6-letter code can open them. The full list is in the eye on the Videos page."],
    inGame: ["Nowhere. This is the front door to the tools."],
    dev: "app/admin/page.tsx (who may open it), app/admin/AdminHub.tsx, app/admin/adminHub.css · Live share: components/admin/live/* (LiveShareProvider in app/layout.tsx keeps it running between pages) · lib/adminRegistry.ts ADMIN_HUB, adminHomeFor, backFor · /api/admin/team (what changed) · app/admin/home/page.tsx (old front door, now also sends here)",
  },
  "/admin/new-look": {
    title: "New look",
    what: "Try the new Knowitball look (the home's cream and green, or its dark option) on the real site, on this device only. Everyone else sees today's site.",
    buttons: [
      {
        group: "The switch",
        items: [
          ["On / Off", "Turns the new look on or off for this device."],
          ["Light (cream) / Dark", "Which version of the new look you see."],
          ["The page links", "Open each public page to check it in the new look."],
        ],
      },
      {
        group: "On every page while it's on",
        items: [["● New look", "Bottom-left. Tap for Light, Dark or Turn off."]],
      },
    ],
    saving: ["This device only (a small cookie). Nothing is shared and nobody else's site changes. Sign out or another device: off."],
    inGame: ["Public pages only (home, games, Draft, Tic Tac Toe, Ten-A-Ball, sign-in, profile …). The game's own screens and admin pages never change."],
    dev: "lib/siteLook/look.ts (cookie, scope, boot script) · lib/siteLook/palette.ts (colour settings) · tailwind.config.ts · app/site-look.css · components/SiteLook.tsx · ?look=v2|off&theme=light|dark (admins only)",
  },
  "/admin/site-content": {
    title: "Site content",
    what: "Run the live site's content: tierlists, categories, vote tierlists, blind rankings, the daily games, objectives, cards and feedback. This page was /admin until 12 Nov 2026; /admin is now the admin home. Reach it from Website games → Tierlists.",
    buttons: [
      {
        group: "Top of the page",
        items: [
          ["🏅 Golden Ball Beta", "Opens the admin-only Golden Ball career game."],
          ["⚽ Scrape Data", "Opens Scrape / Import (player data from SoFIFA)."],
          ["👥 Players DB", "Opens the Players database editor."],
          ["Export Backup", "Downloads a JSON copy of all tierlist data to your computer. Changes nothing."],
        ],
      },
      {
        group: "Tabs",
        items: [
          ["Tierlists", "Every published tierlist. Edit or delete them."],
          ["Categories", "Rename, reorder (↑ ↓), delete or Add categories, and choose how each is sorted on the homepage (Most recent / Highest views / Most liked / Manual — pin specific tierlists)."],
          ["Vote Tierlists", "\"+ New Vote Tierlist\", \"Convert from Tierlist\", Manage, Activate / Deactivate (show or hide it on the site), Delete."],
          ["Blind Rankings", "\"Convert Tierlist to Blind Ranking\" — makes a 10-slot blind ranking from a tierlist and links them."],
          ["Tic Tac Toe", "Make and schedule the daily grids (Daily Queue, Live / Hidden, difficulty, Save Puzzle). In the Daily Queue a laptop drags rows to reorder; a phone gets ↑ ↓ buttons on each row instead (dragging doesn't work on a touch screen)."],
          ["Ten-A-Ball", "Make and schedule Ten-A-Ball puzzles (Create Puzzle, Bulk paste names)."],
          ["Objectives", "\"+ Add New Objective\", edit conditions, Published / Draft, \"🔎 Audit Objectives\" to find broken ones."],
          ["Cards", "\"+ Upload Cards\" to the card library, then Save All."],
          ["Feedback", "What players have sent in. \"↻ Refresh\" re-loads it."],
        ],
      },
      {
        group: "Editing a tierlist (Edit)",
        items: [
          ["Title / Category / Additional Categories", "Name and where it's filed on the site."],
          ["Upload new cover / Crop cover / Remove upload", "Change the cover photo, or click any image below to use it as the cover."],
          ["Linked Vote Tierlist / Linked Blind Ranking", "Connect the matching community versions."],
          ["+ Add tier to top / + Add tier to bottom", "Edit the tier rows, their labels and colours."],
          ["+ Add Images", "Add pictures. Drag to reorder — on a phone, press and hold a picture for a moment, then drag (a quick swipe just scrolls). The small buttons on each picture crop it, set it as cover, or remove it; on a phone the red × is always showing, on a laptop it appears when you hover."],
          ["Face detection ON / OFF", "Auto-centre players' faces in their thumbnails."],
          ["Save Changes", "Nothing above is saved until you press this. Cancel throws it all away."],
        ],
      },
    ],
    saving: [
      "Everything is saved straight to the live database (Supabase) and shows on the real site immediately — no deploy needed.",
      "Tierlist and vote-tierlist edits only save when you press Save Changes.",
      "Images go into Supabase Storage (the tierlist-images bucket).",
    ],
    inGame: [
      "This is the real site: homepage, Find a Tierlist, vote pages, blind rankings, the daily Tic Tac Toe and Ten-A-Ball, and players' objectives.",
    ],
    dev: "app/admin/page.tsx · components/AdminPanel.tsx · components/TicTacToeAdmin.tsx, TenableAdmin.tsx, admin/ObjectivesAdmin.tsx, admin/CardLibraryAdmin.tsx · /api/admin/*",
  },

  "/admin/clubs": {
    title: "Club Data",
    what: "Every club in the game, and every piece of information the game uses about it, so you can see what's missing.",
    buttons: [
      { items: [
        ["All divisions", "Shows one division (or the Step 3 clubs waiting, or the European lists) instead of every club."],
        ["All information / Gaps in: …", "Shows one kind of information only, and only the clubs where it's missing or guessed."],
        ["Search a club", "Narrows the list to clubs whose name contains what you type."],
        ["Only clubs with gaps", "Hides clubs that have everything."],
        ["Download spreadsheet", "Downloads what's on screen as a spreadsheet file (opens in Excel or Google Sheets)."],
        ["A coloured box", "Green: you gave it. Blue: researched (hover to see the source page). Amber: the game is making it up. Red: nothing at all. Hover (or long-press) to see why."],
        ["Only researched values", "Shows only clubs with researched (blue) boxes, so you can check them."],
        ["The number under each column", "How many clubs have that piece of information, out of the clubs it applies to."],
        ["Clubs | International", "International shows every nation in the game: its flag, and its real home and away kit (shirt, second colour, pattern, shorts, socks), with the Wikipedia page it came from."],
        ["International → Flag box", "Green: the game draws this flag. Amber: no drawing yet, so it shows two bands in the kit colours."],
      ] },
    ],
    saving: [
      "Nothing to save: this page only reads. To fill a gap, give the information in chat (or a club sheet) and it's added to the game's data in the code.",
      "Blue boxes come from research (2 Oct 2026, mostly Wikipedia club pages). They only ever fill empty boxes: anything you've given wins. League titles and cups count national competitions only.",
      "International kits come from each national team's Wikipedia kit box (13 Oct 2026: the current, mostly 2026 World Cup, kits). Each one was read off the real kit picture and checked by eye. To change one, say so in chat.",
    ],
    inGame: [
      "Everything here is what the game uses: kits on the pitch, stadium names, club size in transfers and prestige, rivalries in the news, managers on the team sheet.",
    ],
    needs: [
      "Badge pictures are read from the shared club badge table. If it can't be read, that column says so for every club rather than guessing.",
    ],
    dev: "lib/star/data/clubAudit.ts (the checks), lib/star/data/clubProfiles.ts (the club sheets, built by scripts/club-data/build_club_profile_data.py from lib/star/data/sources/).",
  },
  "/admin/badges": {
    title: "Club Badges",
    what: "Every club's drawn badge in one grid, with the symbol its own data gave it (a fox for the Foxes) and why. Redo any badge that looks wrong.",
    buttons: [
      { items: [
        ["All divisions", "Shows one division (or the European lists) instead of every club."],
        ["Every badge / With a symbol / Ball or star / Changed here", "Shows only badges that got a symbol, only the plain ones, or only the ones you changed on this device."],
        ["Search a club", "Narrows the grid to clubs whose name contains what you type."],
        ["New | Old", "New shows the drawn badges. Old shows what the Old look shows in the game: the real crest if one is saved, else the club's initials. This only changes this page, not your Settings."],
        ["Copy changes (N)", "Copies your changes as text, to paste in chat so a good one can be put into the game for everyone."],
        ["Undo all", "Takes every change on this device away (asks first)."],
      ] },
      { group: "Each badge", items: [
        ["The blue word", "The symbol it shows (or ball, star, nothing)."],
        ["The grey line", "Why: the nickname or club name the symbol came from, \"no symbol in the data\", or \"changed here\"."],
        ["↻ Pattern", "Moves to the next pattern (stripes, halves, band, chevron, sash, quarters, hoops, plain)."],
        ["Data: … (the drop-down)", "Picks the emblem: what the data says (shown after \"Data:\"), a ball, a star, nothing, or any of the symbols."],
        ["Undo", "Puts that one badge back to what the data gives it."],
        ["Amber border", "This badge has been changed on this device."],
      ] },
    ],
    saving: [
      "Changes save instantly, in this browser only. Nobody else sees them, and they are lost if this browser's data is cleared.",
      "The game on this same device shows your changes too, so you can judge a badge in place. Use Copy changes to send them in chat.",
      "The symbols themselves come from the club data automatically — nobody has to tick them off. A club only gets one when its data clearly names something.",
    ],
    inGame: [
      "Every club badge in the game under Settings → Look → \"Club badges: New\" (team sheets, tables, cup draws, the phone).",
    ],
    dev: "lib/star/badgeSymbols.ts (drawings + the word table + SYMBOL_OVERRIDES), lib/star/clubBadge.ts (the badge), lib/star/badgeOverrides.ts (device changes, key star-badge-overrides), components/star/ClubBadge.tsx.",
  },
  "/star-retirement-dev": {
    title: "Retirement screens",
    what: "The end of a career without playing one: the final-season warning, the final whistle, the career overview, the Hall of Fame and the game's own Stats page, on made-up careers or a save from this browser. Pick a career on the left (top on a phone); every screen is a picture card, and its ▶ Play button opens it. A greyed card has nothing to show for that career.",
    buttons: [
      { group: "Pick a career", items: [
        ["Legend / One club / Journeyman / Lower leagues / Quiet one", "A made-up 20-season career of that shape: every season's numbers, who won what, trophies, transfers, money and things bought."],
        ["Version ◀ ▶", "The same shape with different numbers."],
        ["Your saves on this device", "A real save from this browser. It is only read: retiring here retires a copy, never the save."],
      ] },
      { group: "The screens, in order", items: [
        ["1. After season 19: final season", "The warning after the season-19 Golden Ball night, before the transfer window. Continue comes back here."],
        ["2. After season 20: the final whistle", "The end after the season-20 Golden Ball night. Hang them up opens the career overview."],
        ["3. The career overview", "The end-of-career screen, as in the game. Flip its seven pages with the arrows at the top, or swipe."],
        ["Hall of Fame / New career / Menu", "The bar under the overview, as in the game. Here: Hall of Fame opens the made-up Hall; the other two come back here."],
        ["4. The Hall of Fame", "One made-up career of each shape. Tap one for its overview. Remove here only goes back: nothing is stored."],
        ["The share card (the picture)", "The picture Share picture makes, at the size it is shared. Make the picture opens the real share sheet."],
        ["In the game: the Stats page", "The game's own Stats page on a career 12 seasons in: season by season, the cabinet, the chart, per club."],
      ] },
      { group: "The farewell match", items: [
        ["Invite (Play or Skip)", "The farewell after the final whistle: your XI, the Rivals XI and why they are there. Play it opens the team sheets; Skip goes to the overview."],
        ["Team sheets", "The two elevens, as before any match. Kick Off opens the guard of honour."],
        ["Guard of honour · 3D / · drawn", "The walk-out: both teams in two lines clapping. 3D as the game shows it; drawn is what a phone that can't run 3D sees. Kick off › skips it."],
        ["Standing ovation · 3D / · drawn", "Off at 85': the camera circles you, the ground stands, two team-mates and two rivals stop you for a hug, a dap-up or a pat, the substitute hugs you on the line. 3D as the game shows it (Settings → Look → Standing ovation: New); drawn is what a phone that can't run 3D sees. Skip › ends it."],
        ["Full time (made-up 4–3)", "The farewell's last screen, with a made-up score. Hang them up opens the overview with the farewell line on it."],
        ["The match itself", "Not here: it is the real match. In the game, Dev Skip to the end of season 20, then Hang them up."],
      ] },
      { group: "The Golden Ball night", items: [
        ["You win · 3D / You come 2nd · 3D", "The ceremony as the game shows it (Settings → Look → Golden Ball night: New): the host at his lectern, the final three walk up one by one as he calls each name, \"And the winner is…\", the name, the golden ball over him, confetti, then your place. Skip › goes to the result page."],
        ["Not in the top three (7th) · 3D", "The shorter night: the three walk up together, the winner is named, then \"You finished 7th\"."],
        ["… · drawn", "What a phone that can't run 3D sees: the same night on a drawn stage."],
        ["The result page after it", "Your season, the winner and the top ten, as after the ceremony. Continue comes back here."],
        ["Old (the countdown cards)", "The Golden Ball screen as it was (Settings → Look → Golden Ball night: Old)."],
      ] },
      { group: "Season awards", items: [
        ["Season awards (last season)", "The awards screen after a season: the trophies, the Golden Boot and the other awards, and the Team of the Season, worked out from the picked career's last season. Each face is a headshot shot from the 3D model (the drawn head shows until it is made). Continue comes back here."],
      ] },
      { group: "Online", items: [
        ["Head to head", "The made-up legend (left, yours) against the career picked above (right): one bar per number."],
        ["Compare with a friend", "Type a friend's code or paste their link, pick one of your careers. Needs the database (the code is looked up)."],
        ["Share link sheet", "The Share link sheet over the overview. Signed out it says to sign in; signed in it makes the code."],
      ] },
    ],
    saving: ["Nothing is saved. A real save is read, never written, and the Hall here is made up. Share link (signed in) does make a real code in the database."],
    inGame: [
      "Every screen here is in the game. The warning shows after season 19, the final whistle after season 20 (a career is 20 seasons).",
      "Hang them up on the final whistle opens the farewell invite (once per career), then the overview.",
      "The Golden Ball night is shown at the end of every season (New: the ceremony, then the result page; Old: the countdown cards).",
      "The overview replaced the old end screen. The Hall of Fame is on the title screen. Every season is on the Stats page.",
      "Share link and Compare: on the end screen and in the Hall of Fame. A shared career opens at /legend/CODE, no sign-in.",
    ],
    dev: "app/star-retirement-dev/page.tsx; screens components/star/CareerEnd.tsx, CareerOverview.tsx, HallOfFame.tsx, StatsTabs.tsx, Farewell.tsx, LegendShare.tsx, ShareCard.tsx; the farewell lib/star/farewell.ts, guardOfHonour.ts, farewell3d.ts, the ovation ovation.ts, ovation3d.ts, ovationLook.ts; sharing lib/star/legendShare.ts, app/api/star/legend, app/legend/[code]; numbers lib/star/careerOverview.ts; the made-up careers lib/star/retirementPreview.ts; the Hall lib/star/hallOfFame.ts; the Golden Ball night components/star/BallonDorNight.tsx, lib/star/ballonDorNight.ts, ballonDor3d.ts, ballonDorNightLook.ts; the season awards components/star/SeasonAwardsScreen.tsx (lib/star/seasonAwards.ts computeSeasonAwardStats); the faces on the award cards components/star/Headshot3D.tsx, lib/star/headshot3d/.",
  },
  "/star-guest-dev": {
    title: "Guest accounts",
    what: "Playing Road to the Golden Ball without signing in. Play first (ON): anybody plays at once, the career stays in their browser, and signing in moves it into their account. Guest accounts (OFF) are the older way: a guest gets a hidden account that saves like a real one; later, Save with Google keeps the same account so nothing is lost. Also the ad landing pages at /play/… that drop a player straight into a ready-made career. This page shows every screen at phone size.",
    buttons: [
      { group: "The switch", items: [
        ["Play first ON / OFF", "Whether players may start without signing in. Off again: NEXT_PUBLIC_PLAY_FIRST=off in Vercel."],
        ["Guest accounts ON / OFF", "Whether this build also makes a hidden account for each guest. OFF = the /play/ pages are not found; play first still works."],
        ["Bot check (Turnstile)", "Whether the robot check before a new guest is set up. Not set up = guests are made without it."],
        ["You right now", "Signed out, a guest account, or a real account."],
      ] },
      { group: "Ready to switch on?", items: [
        ["The list", "Every step before guest play can open, in order, with today's answer: Done, To do, or Check by hand where the site can't see the setting. It only reads. It changes nothing."],
        ["Guests so far", "How many guest accounts were made and how many saved with Google. Shows once the database step has run."],
        ["Play now screen", "The game's signed-out screen. Play now makes a real guest account only while Guest accounts is ON."],
        ["Career saved · XP line on Home", "The card on the main menu right after a guest signs in, and the small line on Home when Knowitball XP is paid. Samples: nothing is given."],
      ] },
      { group: "Try it for real", items: [
        ["Start a guest account", "Makes a REAL guest account in Supabase for this browser. Greyed out while the switch is OFF. Fails politely until Supabase's \"Allow anonymous sign-ins\" is on."],
        ["Save with Google", "Turns the guest account you are on into a real Google account (same account, nothing lost). Needs Supabase's \"Allow manual linking\" on."],
        ["/play/league-two-striker · /play/wonderkid", "Opens that ad landing page as a player would see it."],
      ] },
      { group: "The pictures", items: [
        ["Ad landing pages", "Each landing page in a phone. The player types their own name (filled in with the ad's name to start). Its button makes a guest account, records which ad it came from, and starts that player's trial. Here the button does nothing."],
        ["Save your career", "The golden card with one button and one reward, in four versions: after the first win, after the first season, after Today's goal, and when the Google account is already taken. Here the buttons do nothing."],
        ["First club (custom start point)", "The club the trial's scout offers, for each ad, drawn with the real manager-talk screen. An ad with a start point (league-two-striker: League Two) always offers a club from that league; the others use the normal roll."],
      ] },
    ],
    saving: [
      "The pictures save nothing.",
      "Start a guest account makes a real account in Supabase (shared). Its careers save like any account's (the star_careers table).",
      "Which ad a guest came from is saved on the account itself and, once guest_accounts.sql is run, in the account_campaigns table.",
    ],
    inGame: [
      "Play first ON: the game's sign-in screen has a gold Play now button first, with Sign in with Google under it. A browser with an account's saves on it shows Google first and a quiet Play without signing in. Settings → Account and saves has a Sign in with Google card at any time.",
      "The /play/<name> pages are the links to put in TikTok and Instagram ads.",
      "While the launch switch says Coming soon or Closed beta, the game and the ad pages show the lock page to guests, even with guest play on. It opens by itself with the open beta.",
      "Guests see Save your career on Home only, at most once a session: after the first win (once), after the first season (once), and after Today's goal (once a week at most).",
      "Signing in: every career they played comes along, the one being played stays open, 2 energy cans once per account, and the Knowitball XP earned so far. All 3 saves full: they pick one to put away, and can bring it back for 30 days.",
      "A guest counts as signed out everywhere else: no tierlist making, no username, no buying in the shop, no XP, objectives, draft records or tic-tac-toe scores.",
    ],
    needs: [
      "Vercel: NEXT_PUBLIC_GUEST_ACCOUNTS=on, then redeploy. Unset = off.",
      "Supabase → Authentication: \"Allow anonymous sign-ins\" ON and \"Allow manual linking\" ON.",
      "Human check: a Cloudflare Turnstile site key in NEXT_PUBLIC_TURNSTILE_SITE_KEY (Vercel), and its secret key in Supabase → Authentication → Bot and abuse protection (Attack Protection) → Turnstile. Site key first, then the secret.",
      "supabase/migrations/guest_accounts.sql (PENDING, not run): keeps guests out of team, community and leaderboard tables, records campaigns, and tidies idle guests each night.",
    ],
    dev: "app/star-guest-dev/page.tsx, ReadyList.tsx (lib/guest/ready.ts, app/api/admin/guest-ready); switch lib/guest/config.ts; start/upgrade lib/guest/start.ts, captcha.ts, moveSaves.ts, campaignCareer.ts; campaigns lib/campaigns.ts; landing app/campaign/[campaign] (middleware.ts rewrites /play/<slug>); prompt components/guest/GuestSavePrompt.tsx, GuestPlayButton.tsx; hooks in app/star-dev/page.tsx; app/auth/callback/route.ts (guest_link=taken); SQL supabase/migrations/guest_accounts.sql; plan docs/plans/2026-10-25/guest-accounts-plan.md.",
  },
  "/star-awards-night-dev": {
    title: "Season awards night",
    what: "The season's awards read out in a small hall: the host calls each award, the three nominees show, then the winner walks up from his table and lifts the trophy. Made-up results: you win 2 of the 5 (Golden Boot, Player of the Season) and lose 3.",
    buttons: [
      { group: "The menu", items: [
        ["Other names ▶", "The same results with other made-up rivals."],
        ["3D / Drawn", "Which room ▶ Play the night uses: 3D as the game shows it, or drawn (what a phone that can't run 3D sees)."],
        ["▶ Play the night", "The night on its own. At the end (or Skip all) it opens the awards page; Continue comes back here."],
        ["As the game shows it", "Exactly what the game will show: the night (3D when this device can), then the awards page."],
        ["The awards page after it", "The season awards page on its own (trophies, awards, Team of the Season)."],
      ] },
      { group: "During the night", items: [
        ["Tap anywhere / Next award ›", "Goes straight to the next award."],
        ["Skip all", "Ends the night and opens the awards page."],
      ] },
    ],
    saving: ["Nothing is saved."],
    inGame: ["Not yet: the game will show this night at the end of each season, in place of going straight to the season awards page (wired in by Leo's season-end chat). On a phone that can't run 3D it shows the drawn room."],
    dev: "app/star-awards-night-dev/page.tsx; the screen components/star/SeasonAwardsNight.tsx (AwardsCeremony); the plan lib/star/awardsNight.ts (tests/star/awardsNight.mts); the 3D room lib/star/awardsNight3d.ts and its screen lib/star/awardsNightScreen.ts; the three nominees lib/star/seasonAwards.ts (SeasonAwardStats.nominees). Stills: window.__awardsNight.seek(t).",
  },
  "/star-intl-dev": {
    title: "International world",
    what: "Every national team's competitions played out from August 2026 — Nations Leagues, qualifiers, the Euro, World Cup, Copa América, AFCON, Asian Cup, Gold Cup, OFC Nations Cup, friendlies — without playing a career.",
    buttons: [
      { items: [
        ["Played up to Aug (year) (top of the Nations list)", "Plays the world from August 2026 to 1 August of that year."],
        ["Search nations / a nation in the list", "Picks whose page is shown: flag, FIFA ranking, real home and away kits, last results, tables and matches. The screens below use that nation too. On a phone the list sits above the page."],
        ["A row in FIFA ranking", "Picks that nation, the same as the list."],
      ] },
      { group: "The screens (picture cards, ▶ Play)", items: [
        ["Called up / Left out", "The squad announcement as the game shows it, with that nation's last two matches as the sample. Continue comes back here."],
        ["Country page", "Stats → Country as the game draws it, for a new Arsenal career of the chosen nation with the national manager's bar at 62. Back comes here."],
        ["On duty (League)", "The League tab while you're away with your country (picked for its first break, one international played): its group table, results, fixtures and squad."],
        ["Watched on TV", "Not picked for the first break, Premier League: the screen after watching your nation's first match of it."],
        ["Country page after a season", "Stats → Country after a whole 2026/27 season, always picked, so Tables, Matches, Scorers, Ranking and Who won are full. Takes a few seconds to play."],
        ["On duty at a tournament", "Two seasons on, two group games into the summer 2028 tournament (Euro for England): the League tab at the tournament. Says so if that nation didn't qualify."],
        ["Golden Ball after a season", "The Golden Ball result after 2027/28, with your international goals counted. The other clubs' players are made up, with big nations' nationalities."],
        ["The card pictures", "Each card draws the real screen for the nation you picked, shrunk. The three slow ones (a season played first) show the flag until you point at the card."],
      ] },
    ],
    saving: ["Nothing is saved. The world here has no career in it (no player results, no real-player strengths)."],
    inGame: [
      "The same world runs inside every career. Your nation's call-ups come at each international window and before each tournament; Stats → Country shows the manager bar, the ranking, your tables, your matches and Who won; Relations shows the national manager.",
    ],
    dev: "app/star-intl-dev/page.tsx; the world lib/star/intl (world.ts, replay.ts, build.ts, engine.ts, uefa.ts, conmebol.ts, concacaf.ts, caf.ts, afc.ts, ofc.ts, worldCup.ts, friendlies.ts, realData.ts, hosts.ts, windows.ts, nations.ts); your career on it lib/star/intl/career.ts; screens components/star/CallUpScreen.tsx, IntlWorldPanel.tsx.",
  },
  "/star-real-moments-dev": {
    title: "Real moments",
    what: "Real match positions in our engine, from free-licensed data (cleared for a paid game, with credit). Fully real: every shot and corner of 7 Bundesliga / 2. Bundesliga 2022/23 matches (DFL tracking), 20 A-League 2024/25 matches (SkillCorner tracking) and 10 university matches in Japan (SoccerTrack v2 tracking), all 22 players where they really stood. Real shot, placed defenders: every World Cup 2018 / Euro 2016 shot (Wyscout): the shot is real, the other players are placed by the game's own rules. Each is drawn as a chance in the game's camera and playable in the real match. It is also where you choose which real moments the game may serve (Settings → Full highlights rebuild → Real moment highlights).",
    buttons: [
      { group: "Filters", items: [
        ["Fully real shots / Fully real corners / Real shots, placed defenders", "Which set to show, with how many there are. Every row says Fully real or Real shot, placed defenders."],
        ["Every kind / One-on-one / In the box / Tight angle / Long range / Free kick / Corner", "Which chance kind the moment was put in. \"In the box\" is a close shot with defenders in the way."],
        ["All / xG under 8% / 8–50% / Over 50%", "How likely the real shot was to go in (DFL's own number for DFL shots; our model fitted on 45,287 Wyscout shots for the rest). Not shown for corners."],
        ["Goals only / Led to a goal", "Only shots that went in for real (corners: only corners whose move ended in a goal)."],
        ["Search players, matches", "Only moments whose player, match or competition has these words."],
        ["In the game: All / In game / Left out", "Fully real shots only: every one, only those the game may serve now, or only those it may not."],
      ] },
      { group: "In the game (left)", items: [
        ["The count", "How many fully real open-play shots the game may serve, by kind (one-on-one, tight angle, long range). In a match, about 1 in 10 open-play chances is one of them."],
        ["Commit marks to the game", "Writes every mark not yet in the code into data/realmoments/picks.json on main (a real git commit; needs GITHUB_TOKEN). Greyed out when every mark is already in the code."],
      ] },
      { group: "The list (left; under the picture on a phone)", items: [
        ["A row", "Picks that moment: it shows big on the right. A small picture, the player and minute, the match, the kind and xG, which kind of picture it is, and (fully real shots) In game or Left out, with \"(by hand)\" when someone marked it."],
        ["More", "Shows 24 more."],
      ] },
      { group: "The picked moment", items: [
        ["The picture", "Red = defenders, green = keeper, blue = team-mates, YOU = the real shooter (or corner taker), with the ball at his feet. Only people inside the camera are kept."],
        ["▶ Play / ■ Stop", "Plays the real match on that picture, or goes back to it. Nothing is counted or saved."],
        ["Next to the game's own", "Puts a chance the game made of the same kind beside the real one, with its own Play."],
        ["In the game: yes / no", "Whether the game may serve this moment, and why: in automatically (passes every check), left out automatically (and the check it fails: a header, a set piece, not all 22 on the pitch …), or marked by hand. Corners and placed shots are never served."],
        ["Use in game / Don't use / Automatic", "Marks this moment. Use in game: the game may serve it even if a check left it out. Don't use: never. Automatic: back to the checks. Saves at once, for everyone (or on this device only until the table exists; it says which)."],
      ] },
    ],
    saving: [
      "The moments are read from data/realmoments/ (tracked.json, tracks.json, wyscout_shots.json) each time the page opens.",
      "A mark saves at once to the shared table star_real_moments_picks, which every game reads on top of the committed file, with no deploy. It also keeps a copy on this device. Until the table exists, a mark stays on this device only (and counts in the game on this device), and the page says so.",
      "Commit marks to the game writes them into data/realmoments/picks.json on main (a real commit) and into the table.",
    ],
    inGame: [
      "On for everyone, no switch. About 1 in 10 open-play chances is a real moment marked In game here: the ball and every man where they really stood, with the real 4 seconds before it as the build-up (a tap skips it).",
      "To see one at once while testing: add ?realmoments=every to the career's or Infinite Match's address: every open-play chance of those kinds is then a real one (never stored).",
    ],
    needs: ["The star_real_moments_picks table (supabase/migrations/star_real_moments_picks.sql). Until it is run, marks stay on this device only. Commit needs GITHUB_TOKEN."],
    dev: "app/star-real-moments-dev/page.tsx, GamePicks.tsx; lib/star/realMoments/ (types, shots.ts scenarioForShot / scenarioForCorner, track.ts buildUpOf / trackLeadIn, picks.ts, pickStore.ts); lib/star/fhr/realMomentHighlights.ts (which moments, serving, the build-up), realMomentToggle.ts; lib/star/chanceMaker.ts (step 1b); lib/star/leadInGen.ts careerBuildUp; app/api/star/real-moments/route.ts, app/api/star/real-moment-picks/ (+ /commit); data/realmoments/ (README, picks.json); scripts/realmoments/ (extract_tracking.py, extract_wyscout.py, soccertrack_compact.py, extract_soccertrack.py); credit lines in data/opendata/LICENCES.md and lib/star/dataCredits.ts; tests/star/realMoments.mts, realMomentHighlights.mts.",
  },
  "/star-real-shots-dev": {
    title: "Real shots (test)",
    what: "Real shots on our pitch, playable in the real match, from free-licensed data. Fully real (581): every shot of 7 Bundesliga / 2. Bundesliga matches (DFL tracking) and 20 A-League matches (SkillCorner tracking), every player where he stood. Real shot, placed defenders (2,905): every shot of the 2018 World Cup and Euro 2016 (Wyscout): the spot, who, how and what happened are real; the other players are placed by the game's own rules. Each card says which it is.",
    buttons: [
      { group: "Layout (top right)", items: [
        ["🗺️ Shot map", "Filters on the left, a map of every shot that passes them in the middle (tap a dot), and the picked shot big on the right with its Play button. Every shot is listed below as rows. On a phone the filters fold into a Filters (n) button."],
        ["▦ Cards", "A total of the shots and a goals bar, the filters as a row of drop-downs, then a grid of shot cards. Same shots, same buttons. The page remembers which layout you used last (on this device)."],
      ] },
      { group: "Tabs", items: [
        ["Shots", "The list of real shots, each with its picture and Play button."],
        ["Moving highlight", "Only shots with a real build-up. ▶ Watch the move: the match radar follows the move, then the real match replays it in its own picture (2D or 3D: the 3D | 2D button in the match bar). Fully real: the ball and every player move where they really moved for the 4 seconds before the shot. Placed: the last real passes at the real timing, the others moving from their team's shape. Then the shot is yours, live, from exactly there. ↺ Again replays it; ■ Stop closes it. The replay is recorded positions, not physics."],
        ["Ours vs real", "Four bars per chance kind: shot distance, defenders between ball and goal, nearest defender, keeper off his line. Real = the fully real shots of that kind (tracking); Ours = 200 of the game's own chances of that kind."],
      ] },
      { group: "Filters", items: [
        ["Picture", "Both kinds, Fully real (tracking) or Real shot, placed defenders."],
        ["Competition", "Bundesliga 2022/23, 2. Bundesliga 2022/23, A-League 2024/25, World Cup 2018 or Euro 2016."],
        ["What happened", "Every shot, Goal, Saved, Off target, Blocked or Other (A-League shots only say goal or not: they are Other unless they went in)."],
        ["How it came", "Any way, Open Play, Free Kick, Penalty or Corner."],
        ["Chance of a goal (xG)", "Any xG, under 8%, 8–30% or over 30% (DFL's own number for DFL shots; our model fitted on 45,287 Wyscout shots for the rest)."],
        ["Search", "A player or team name."],
        ["More", "Shows 20 more."],
      ] },
      { group: "Each shot", items: [
        ["The map (Shot map)", "Each dot is a shot, where it was struck, coloured by what happened (green goal, yellow saved, orange blocked, grey off target, white other). Tap one to show it in Shot details."],
        ["The picture", "Our pitch from above, goal at the top. Yellow = the shooter, white = ball, red = opponents, green = keeper, blue = team-mates. Filled = where they really stood; rings = placed by the game's rules. The dashed line is where the shot went."],
        ["Fully real / Placed defenders tag", "Which kind of picture it is."],
        ["▶ Play this shot", "Plays the real match on that picture at the top of the page: the shooter is YOU. Nothing is counted or saved."],
        ["■ Stop", "Closes the match."],
      ] },
    ],
    saving: ["Nothing saves. The shots are read from data/realmoments/ each time the page opens."],
    inGame: ["Nowhere yet. The data is cleared for the game (with the credit lines at the bottom of the page); the Full Highlights Rebuild is meant to use it."],
    dev: "app/star-real-shots-dev/page.tsx, MovingHighlight.tsx (radar + EnginePlay inside components/star/Match3DLayer.tsx); lib/star/realMoments/ (shots.ts kindForShot / scenarioForShot / the measures, leadin.ts leadinTrack for passes, track.ts trackLeadIn for tracking); lib/star/leadIn.ts (the lead-in CanvasMatch replays); app/api/star/real-moments/route.ts; data/realmoments/; scripts/realmoments/; tests/star/realMoments.mts, leadIn.mts, leadInTvCamera.mts.",
  },
  "/star-real-goals-dev": {
    title: "Real Goals (test)",
    what: "A little game of real goals (Leo, 18 Oct 2026). Every non-penalty goal of the 2018 World Cup and Euro 2016 (232) and, since 20 Oct 2026, of the 2017/18 Premier League, La Liga, Serie A, Bundesliga and Ligue 1 (4,393 more), all from Wyscout's free data; since 22 Oct 2026 also 61 famous 'Bangers' from 2010-2025 that WE drafted from public record (match reports; free data stops at 2018), each marked so. All played in the real match: the real move is replayed first, then the shot is yours. Score it, and the closer your ball crosses the line to where the real one went, the more stars. Wyscout has nobody's position off the ball, so the defenders and keeper are placed by the game's own rules.",
    buttons: [
      { group: "Top", items: [
        ["★ total (top right)", "On the home: every star you have on every path. Inside a path: that path's stars out of its own total."],
        ["Daily Real Goal #n · PLAY TODAY'S GOAL", "One real goal a day, the same for everyone (it changes at midnight UK winter time / 1am summer time: UTC). Score it (★ or better) to keep your streak: 🔥 days in a row, and your best. Miss a day and it starts again at 1. Kept on this phone only; no leaderboard. Its stars do not count on the paths. The order is a fixed list (lib/star/realGoalDaily.ts DAILY_LIST, 121 days to 20 Feb 2027): add new goals at the end only."],
        ["Path tiles", "One tile per path: World Cup & Euro (the old level map, its stars kept), Premier League, La Liga, Serie A, Bundesliga, Ligue 1 (2017/18, 50 goals each: Matchday 1 → Autumn → Winter → The run-in → Title decider), Worldies 17/18 (the 50 hardest league goals: 18-35 m, a 6% chance or less, into a corner or high; Long shots → Impossible) and Bangers (all 61, Classics → Goal of the decade). Each shows your stars on it. Tap one to open it; ‹ All paths goes back. Each path has its own stars and gates: stars from one path never open another."],
        ["The big card · PLAY IT", "Inside a path: the next level to play (the first open level without three stars). Its picture shows where the real goal went in (green dot). PLAY IT opens it."],
        ["🗺️ Levels", "The home (daily card + path tiles), then inside a path its levels as rows, one row per stage, 10 goals each (Bangers 13), easiest first (difficulty: the chance of a goal from our model, distance, a top corner, a header). ‹ › move a row along (on a phone, swipe it). Each card: level number, where the real goal went in, scorer and minute, who it was against, your stars, ▶ to play. A level opens when the one before it has a star; a stage opens at 6 / 15 / 26 / 38 of that path's stars (Bangers 8 / 20 / 34 / 49)."],
        ["🔎 All 4,625 goals", "Every goal, searchable by player, team, match, stage or date. The chips under the search show one competition at a time (All, Bangers, World Cup 2018, Euro 2016, Premier League, La Liga, Serie A, Bundesliga, Ligue 1), with how many goals each has. The league goals load a moment after the page (the count shows … until then); they are in this list only, not the level map. A league goal shows its match date where a tournament goal shows its round. The famous ones (Pavard v Argentina, Ronaldo's free kick v Spain, Kroos v Sweden, Shaqiri's overhead kick, Bale v Slovakia…) are first. More shows 20 more. The page remembers which of the two you had open."],
      ] },
      { group: "Playing a goal", items: [
        ["The header", "The real score just before the goal, the minute, who you are and the body part."],
        ["👻 Ghost on/off", "The real goal's ball, drawn faint on the pitch: a dashed line along its flight and its shadow, and a pale ball running it on a loop while you aim. Once you strike, it races your ball. Wyscout has where the ball was struck and which part of the goal it went in (low / middle / high × left / centre / right), so the ghost aims at that part's middle and the arc is drawn the shape the strike suggests."],
        ["▶ Build-up on/off", "On: the real move is replayed first (every pass and carry at the real time, up to 14 s), then the shot is yours. Off: straight to the shot."],
        ["🎥 TV / Behind him / Side-on", "The 3D camera (3D | 2D button in the match bar): the TV view, low behind the shooter, or turned side-on. Kept only while this page is open; your own camera lock comes back when you leave."],
        ["The match", "The real match. The real sides' names and kits (nations, and the 98 league clubs in their 2017/18 colours), the scorer's and the conceding keeper's real names: never the test club. You strike as an elite finisher (power 85, technique 95, curl boots), clear weather, nobody closes you down. Strike it along the real goal's line (within 60 cm across, 55 cm up, inside the posts) and nobody blocks it and the keeper does not save it. Off the line it plays as normal."],
        ["The result", "Goal or not, the % like the real goal (100% on the spot, 85% at 45 cm off, 60% at 80 cm), the stars (★ a goal, ★★ 60%+, ★★★ 85%+), and a picture of the goal mouth with the real spot (green) and yours (blue). ↺ Again: the same chance comes back, just shoot. Next level → once you have a star."],
        ["Drafted from public record (pink line, Bangers only)", "This goal is not from licensed data: we wrote it from the match report named in its source. The scorer, minute, score and how it was struck are checked; the shot spot, where it went in and the passes are placed by hand from the description."],
        ["✕", "Closes the goal."],
      ] },
      { group: "🛠 Fix a banger (admin, bottom of the page; ?fix=1 opens it)", items: [
        ["The list", "Pick a banger (✎ = you changed it on this phone). Its facts, source and notes show under it."],
        ["The pitch", "Goal at the top. Drag ⚽ (where it was struck) or a numbered dot (where each pass or run starts). The pink line is the shot."],
        ["Where it went in", "The goal mouth as the shooter sees it: drag the dot to where it crossed the line."],
        ["Play it ▶", "Plays the banger with your changes, at the top of the page."],
        ["↺ Undo this goal's fixes", "Puts this banger back as it is in the file."],
        ["⬇ Download bangers.json", "Saves the whole file with every fix on this phone applied (xG worked out again). Put it in data/realmoments/ and commit it to make the fixes stick for everyone."],
      ] },
    ],
    saving: ["The new paths' stars (localStorage star-real-goals-paths-v1), the daily streak (star-real-goals-daily-v1) and banger fixes not yet downloaded (star-real-goals-banger-fixes-v1) are kept in this browser only. Nothing commits to the repo from this page: a banger fix sticks only when someone puts the downloaded file in data/realmoments/ and commits it.", "Your World Cup & Euro stars and best % per goal are kept in this browser only (localStorage, star-real-goals-progress-v2; the old v1 stars were for the earlier, licensed goals (removed 19 Oct 2026) and are not carried over). Nothing goes to the database or the repo."],
    inGame: ["Nowhere yet. This is a test page."],
    dev: "app/star-real-goals-dev/page.tsx + BangerFixer.tsx; lib/star/realGoalPaths.ts (paths, Worldies, per-path stars); lib/star/realGoalDaily.ts (daily list, streak); data/realmoments/bangers.json (scripts/realmoments/build_bangers.py from scripts/realmoments/bangers_drafts/); lib/star/realGoals.ts (levels, stars, accuracy, kits, names, ghost, build-up) and lib/star/realGoalView.ts (what the match is handed); CanvasMatch's `realGoal` prop (drawing only, TEST_ONLY in scripts/one-engine-guard.mjs); canvasEngine.ts Scenario.realLane (the real lane, off by default); data/realmoments/wyscout_shots.json + wyscout_goals.json (scripts/realmoments/extract_wyscout.py); the league goals in data/realmoments/wyscout_league_<england|spain|italy|germany|france>.json (scripts/realmoments/extract_wyscout_leagues.py); tests/star/realGoals.mts and tests/star/realGoals/ (harness, measure, buildup).",
  },
  "/star-goals-gallery-dev": {
    title: "Career goals",
    what: "The Stats → Goals page with a made-up career: every goal with its minute, opponent, competition and season, a small picture, and its video when this browser has it. Also the Hall of Fame's Best goals.",
    buttons: [
      { group: "Career", items: [
        ["80 goals · 4 seasons", "A made-up career of 80 goals. About one in three has a made video kept in this browser; a few say their video is on another phone; the rest were never recorded."],
        ["600 goals", "A 20-season legend's worth of goals, to check the list stays quick."],
        ["Old save", "A save from before goals were listed: the gentle empty page."],
        ["Hall of Fame", "The career as the Hall of Fame keeps it: only its best 10 goals, in the Best goals list. ✕ closes it."],
      ] },
      { group: "The goals", items: [
        ["All / Best 10 / ▶ Videos / a competition", "Which goals to list. All is grouped by season, newest first. Best 10 is the ten that go into the Hall of Fame."],
        ["A goal", "Plays its video when this browser has it (pick the camera on top), else shows its facts card. ✕ closes it."],
        ["☆ on a goal / ★ Favourites (Leo's \"Better end of season\" part on)", "☆ keeps a goal as a favourite (★). The ★ Favourites tab lists them, with ▶ Play reel: a video of just your favourites. On this page the favourites are kept on the page only; in the game they go into the career save and their videos are never deleted from the phone."],
        ["▶ on a picture", "This goal's video is on this phone."],
      ] },
    ],
    saving: [
      "Nothing touches a career save. The made videos are kept in this browser only, in the same place the game keeps goal videos (the newest 80 are kept).",
    ],
    inGame: [
      "Stats → Goals (the sixth chip) in the career shows the same list for your own goals, from 22 Oct 2026 on.",
      "Hall of Fame → open a career → Best goals shows its best 10.",
    ],
    dev: "app/star-goals-gallery-dev/page.tsx; components/star/CareerGoalsGallery.tsx (gallery, BestGoalsList, BestGoalsSheet); the log lib/star/goalLog.ts; the Hall trims it in lib/star/hallOfFame.ts slimCareer; made videos lib/star/goalClip/synth.ts; tests tests/star/goalLog.mts.",
  },
  "/star-goal-clips-dev": {
    title: "Goal videos",
    what: "Score a chance in the real match and watch the goal back as a video from three cameras, then save it. The same recordings the post-match feed plays.",
    buttons: [
      { group: "1 · Score one", items: [
        ["Penalty / One-on-one / Free kick / Cut-back", "Which chance you get. The keeper is weak (25) and the weather clear, so a goal comes quickly."],
        ["New chance", "A fresh chance of the same kind."],
        ["Drag back from the ball, then tap the ball", "The real match's own kick. Every goal is recorded frame by frame, exactly as a career match records it."],
      ] },
      { group: "2 · Recordings on this device", items: [
        ["A goal in the list", "Picks that recording. The newest goal is picked by itself."],
      ] },
      { group: "3 · Watch it", items: [
        ["TV / Behind the goal / Fan in the stand / TikTok edit", "Who posts it. TV is the club's and the league's cut (live, then two replays from other cameras); Behind the goal is pages and papers; Fan in the stand is a fan's or a team-mate's phone video; TikTok edit is meme pages and TikTok accounts (tall, slows right down for the strike, big captions)."],
        ["Cut: 1 / 2 / 3", "Each account cuts its goals one of these ways (which one is fixed by its name), so two accounts rarely post the same video. TV cut 1: behind the goal + spider-cam; 2: pitch-side low + behind the goal; 3: spider-cam + behind the goal."],
        ["▶ (on the picture)", "Plays the video. It is made on this phone in the background as soon as the post comes near the screen, so in the feed it is usually ready (and playing) by the time you reach it."],
        ["Speaker (bottom left of the video)", "Sound on or off for every goal video: the crowd, the kick, the net, the commentator's call and the co-commentator over the replay (not on the fan's phone video, which has only the crowd). Remembered on this device. The sound is inside a saved video too, where the browser can make it."],
        ["Save video", "On a phone: the share menu (Save Video puts it in Photos). On a computer: a download. If the video is not made yet, it is made first; then tap Save video again."],
      ] },
    ],
    saving: [
      "Recordings are kept in this browser only (the browser's own database), never in the career save and never online. The newest 80 are kept, plus any saved as a goal replay.",
      "Saved videos go wherever you save them: Photos, a message, your downloads.",
    ],
    inGame: [
      "After a match, a post that looks like a video now plays the real goal: the club's post with the TV camera, pages with the camera behind the goal, fans with a phone in the stand.",
      "A post with no goal recorded (a meme, a missed penalty, a match you skipped) shows a picture with no play button.",
      "Settings → Goal Replays (admin) plays the recording too, so a replay is always the same goal.",
    ],
    needs: [
      "A browser that can make video (iPhone iOS 16.4 or later, Chrome, Edge, Firefox on a computer). Others show the plain picture with no play button.",
    ],
    dev: "app/star-goal-clips-dev/page.tsx; recorder lib/star/goalClip/recorder.ts (fed by CanvasMatch's onGoalClip); format track.ts; cameras cameras.ts; drawing scene.ts, render.ts; cuts edit.ts; the file encode.ts (WebCodecs + mp4-muxer / webm-muxer); storage store.ts (IndexedDB); the post components/star/media/GoalVideo.tsx.",
  },
  "/star-season-reel-dev": {
    title: "Your season video",
    what: "The video a player sees at the end of every season, before the awards: every goal of the season, the goal of the season slowed down, and the season's numbers. Here on a made-up season, so you can watch it without playing one.",
    buttons: [
      { group: "1 · The season", items: [
        ["Club", "Whose colours and badge the video uses."],
        ["Goals: 20 / 8 / 1 / No goals", "How many goals the made-up season has. No goals shows the title and the end card only."],
        ["Recordings on this phone: Every goal / Some / No recordings", "Which goals have a recording. A goal with none (played on another phone, or simulated) shows as a drawn card with a mini pitch instead of video (Better end of season On: a made stand-in video of that goal)."],
        ["Lost clips", "The season Leo saw: some goals say they were recorded but the recording is on another phone, some were never recorded, and one goal is in the list twice. Off: drawn cards and a goal twice. On: every goal once, each with a video."],
        ["Trophies won: None / 1 / 3", "The trophies on the end card."],
      ] },
      { group: "2 · Watch it", items: [
        ["Better end of season: On / Off (as before)", "On = Leo's update part \"Better end of season\": every goal plays, tap to skip, ☆ favourites, milestone cards, Goal of the Season picked from your ☆ then the fans' votes. Off = the reel exactly as before."],
        ["▶ Play the reel", "Opens the reel full screen, exactly as the player sees it."],
        ["▶ Play my favourites", "Shows once you have tapped ☆ on a goal in the reel: the reel of your favourite goals only. The favourites are kept on this page only, never in a save."],
      ] },
      { group: "The reel", items: [
        ["Tap the video", "Pause or play. At the end, plays it again. Better end of season On: tap the right two thirds for the next goal, the left third to go back (to the start of this goal, or the goal before); hold to pause; ← → keys on a computer, Space pauses. The bars at the top are one per goal."],
        ["☆ Save (right side, Better On)", "Keeps the goal on screen as a favourite (★ Saved). Tap again to take it off. In the game this goes into the career save."],
        ["Skip (top right)", "Leaves at once. Reads Continue once the reel has finished. Back here on this page."],
        ["Speaker", "Sound on or off: the crowd, the commentator over the goal of the season, and a music bed. The same switch as every goal video, remembered on this device."],
        ["Save video", "Makes the video file on this phone (a count while it does), then opens the share menu (Save Video on an iPhone) or downloads it. If the phone asks, tap Save now."],
        ["Continue", "Leaves the reel."],
      ] },
    ],
    saving: [
      "Nothing is saved. The made-up goals' recordings are made on this page and kept in this browser only.",
      "A saved video goes wherever you save it: Photos, a message, your downloads.",
    ],
    inGame: ["At the end of every season, before the awards: Your season. Every goal you scored that season, in order."],
    needs: ["A browser that can make video for Save video (iPhone iOS 16.4 or later, Chrome, Edge). The reel itself plays everywhere."],
    dev: "app/star-season-reel-dev/page.tsx; the screen components/star/SeasonReel.tsx; plan lib/star/goalClip/reel.ts (tests/star/seasonReel.mts); drawing reelRender.ts; sound reelAudio.ts; file reelEncode.ts. Goals come from career.goalLog (lib/star/goalLog.ts).",
  },
  "/star-relgames-dev": {
    title: "Relationship games",
    what: "Every relationship game from the relationships revamp, on a made-up player, so you can try each one without playing a career up to it.",
    buttons: [
      { items: [
        ["Games list (left)", "Each game with a picture of its first screen and the bar it moves. Tap a row to see it in Preview; tap ▶ on the row to play it straight away."],
        ["▶ Start (Preview)", "Opens the picked game. The manager opens a picker of 3: Penalties, Office talk, Extra session. Back or Continue returns here. (Day off is gone: happiness is now the average of boss, team and fans.)"],
        ["Moment: made captain / Moment: dropped to the bench", "Shows what the manager says when he gives you the armband, or drops you to the bench (in his office; the same words on a plain card if Settings → Look → Talk to your manager is Old). Continue returns here. The bench reason follows the bar level and form: 20 = he is not happy with you, Out of form = your form."],
        ["Before the game → 20 / 50 / 75 / 90", "The level of every bar before the game, so you can see what a win pays at each level. The bars on the list show it."],
        ["Before the game → In form / Ordinary / Out of form", "Your last match rating. Office talk uses it: out of form, one question tests how you take a bad game; in form, whether it went to your head."],
        ["Before the game → Starting / On the bench, trusting / demanding / rotational", "Only used by the old manager talk, which is no longer in the game. Office talk reads the manager's playing style off his name instead."],
        ["Fixed in the game", "The games' own numbers (kicks, questions, shots, fans, what a win pays), read from the game's files. Shown only: change them in the code."],
        ["Last game (Preview)", "What the last game returned: won or lost, and the change."],
      ] },
    ],
    saving: ["Nothing is saved. It is a test player that resets when you leave."],
    inGame: ["Relations (boss, team, fans) and the Sponsors screen (the advert, on each deal)."],
    dev: "app/star-relgames-dev/page.tsx; the games are components/star/relgames/, their rules lib/star/relationships.ts, lib/star/bossPenalties.ts, lib/star/bossTalk.ts and lib/star/bossSession.ts.",
  },
  "/star-talk3d-dev": {
    title: "Story talks in 3D",
    what: "Story beats in their real 3D places: the person walks up to you on the training ground, in the compound's canteen, in your house; a video call with you in your car; a text in your house; a phone call leading to a meeting; a talk that turns into a cut scene; the gaffer's tactics board. Stories stay off in the real game.",
    buttons: [
      { group: "The list (right)", items: [
        ["Den walks up (training ground)", "The kit man's first beat: he walks over the training ground to you, then talks."],
        ["The canteen", "The compound's own 3D canteen; you walk up to him."],
        ["At home", "Your real 3D house; your dad is round and you walk up to him."],
        ["Video call while driving", "It rings over you in your 3D car on the road; then him in 3D in his office filling the phone, your camera's tile in the corner."],
        ["The gaffer's office", "The manager's office stage that already existed, inside a story."],
        ["The tunnel", "Their centre half walks up to you, over your shoulder."],
        ["Phone, then meet", "A call first; Continue opens the next beat of the same story, in person."],
        ["Talk → cut scene (hand-over)", "Answer him and the same scene becomes a cut scene: the camera takes over, nobody moves. A stand-in handshake until the real cut scenes are in."],
        ["Left back: the tactics board", "Say yes and you really play left back next match."],
        ["A text, at home", "A letter / text reaching you: you in your 3D house with it."],
        ["📱 Texts, in the car", "The story's texts on the 3D phone in your hand, pushed in big; his messages arrive one by one, you tap a reply bubble. Played in the car for the test."],
        ["📱 Texts, on the sofa", "Your sister's texts on the 3D phone in your 3D house. \"Leave it on read\" is saying nothing."],
        ["📞 A call", "It rings in your hand; Answer and it goes to your ear; the talk is a transcript on screen, your answers under it. \"Let it ring\" is saying nothing."],
        ["🎥 FaceTime", "His live 3D picture on the phone's glass, big; the transcript under it."],
        ["📰 A post on the feed", "The feed app: the post, then his message under it."],
        ["📞 A call, in the car", "It rings in your hand in the car; Answer and you're on speaker."],
      ] },
      { group: "The phone (left)", items: [
        ["An answer", "Your reply. In 3D the camera turns to you once you answer."],
        ["Continue", "The next screen, or back to the list."],
      ] },
    ],
    saving: ["Nothing is saved. A sample career, new each time the page loads."],
    inGame: ["Nowhere yet: stories are off in the real career (lib/star/life/flag.ts)."],
    needs: ["The phone beats (texts, calls, FaceTime, posts) never need 3D: without it the phone is the same, over a soft picture of where you are (lib/star/life/phoneScene.ts picks the kind; components/star/life/StoryPhone.tsx draws it; tests/star/lifePhone.mts). A phone that runs 3D; without it a beat shows no picture. Women have no 3D body yet: their place is 3D, without her. Some places have no 3D room yet (the kit room, a pub, a hotel…): no picture (docs/plans/TALK_3D_PLAN.md)."],
    dev: "app/star-talk3d-dev/page.tsx; places lib/star/life/places.ts (+ tests/star/lifePlaces.mts); the 3D talk lib/star/life/talk3d.ts (a script for the cut-scene director, imported not edited; withCutScene is the hand-over) and components/star/life/TalkWorld3D.tsx; the office: components/star/Office3D.tsx (read-only); every place in 3D LivePlace3D.tsx (Home3D, the world kit's compound/canteen/reception/gym, Drive3D, all read-only); video calls VideoCall.tsx; the story phone (texts, calls, FaceTime, posts on the 3D phone in your hand, job P) StoryPhone.tsx + lib/star/life/phoneScene.ts; screens GameScreens.tsx; wired in StoryPlayer.tsx. Stills: scripts/life/talk3d-shots.mjs, phone stills scripts/life/phone/phone-shots.mjs. Plan: docs/plans/TALK_3D_PLAN.md.",
  },
  "/star-story-mode-dev": {
    title: "Story mode",
    what: "Half Each, the story that is its own mode: play it like a player, or jump straight into any chapter or any one scene.",
    buttons: [
      { group: "Play it", items: [
        ["Play (your own save)", "The real thing, from its cover, exactly as the main menu opens it."],
        ["From the start (not saved)", "Chapter 1, without touching your save."],
        ["Plays itself", "Watches like a film: it answers after a second and every chance goes in."],
        ["The chapters page", "The chapter cards with a made-up save, halfway through."],
        ["The endings page", "The five endings with two of them found."],
        ["The score cards", "The card before every match, one after the other. Tap the card for the next one."],
        ["The sounds", "Every sound and piece of music in the story, to listen to."],
        ["The people", "Everybody in the story stood side by side in one light, six at a time. Tap for the next six."],
      ] },
      { group: "The sounds", items: [
        ["Scene 1 as it plays (and the others next to it)", "Plays that scene's sound with its words, at reading speed, without pictures. The button turns into Stop."],
        ["Play / Stop", "One sound on its own. Places go round until you stop them (you may hear the join here: the game hides it)."],
      ] },
      { group: "Each chapter", items: [
        ["Play the chapter", "Starts at its first scene. Nothing is saved."],
        ["A scene's name", "Starts at that scene and carries on from there."],
      ] },
      { group: "While it plays", items: [
        ["Tap", "The next line (or go past a silence). Lines also go on by themselves."],
        ["An answer", "Your reply. If there is a clock, doing nothing picks for you."],
        ["The two bars, top right", "Stop for a moment: carry on, sound on or off (the game's own sound setting), start the chapter again, or leave."],
      ] },
    ],
    saving: ["Play (your own save): on this device, by itself, at the start of every scene. It is a separate save: your career is never touched.", "Everything else on this page: nothing is saved."],
    inGame: ["Main menu, Story."],
    dev: "app/star-story-mode-dev/page.tsx (addresses at the top of the file); components/star/storyMode/ (StoryMode, ScenePlayer, player.ts, Pages, StoryStage, storyMode.css); lib/star/storyMode/ (save.ts, stage.ts, marks.ts, cast.ts, sound.ts; the script in script/*.txt → scripts/story-mode/build.mts → book.json, run.ts plays it, check.ts checks it). Tests: tests/star/storyMode.mts, storySave.mts. Pictures: scripts/story-mode/film.mjs. How to write it: docs/story-mode/HOW_TO_WRITE_IT.md.",
  },
  "/star-stories-dev": {
    title: "Stories",
    what: "Every story in the book, playable start to finish on the game's own story screens, with a map of the whole story that lights up as you play. Tap a story and it plays: no settings first. Stories stay off in the real game.",
    buttons: [
      { group: "The grid", items: [
        ["Search stories", "Finds a story by its title, its words, its club or its id."],
        ["Every tier / Every stage / Every club / Every shape", "Shows only one tier (the colour on the card's edge), one stage of a career, one club, or one story shape."],
        ["New tonight", "Only the stories that came into the game on the newest day."],
        ["Has a game / Has a cut scene", "Only stories with a mini-game, or with at least one cut scene."],
        ["No ending seen", "Only stories you have not finished yet on this phone."],
        ["On the map", "Only stories that put a place on the driving map: for a while (a studio for a screen test) or for good (the kart track, the cage pitch, your mural)."],
        ["🗺 On the map: … (on a card)", "Opens the drive's own full map with that story's place standing on it and picked: its name, its deadline for a place that is there for a while. A made-up town; nothing is saved. ✕ Stories goes back to the grid."],
        ["Broke", "Only stories that broke on this phone (a red dot: it crashed or stopped; an amber dot: a note, like a 3D place with no picture)."],
        ["A story card", "Plays it. The icons say what is in it (⚽ game, 🎬 cut scene, 📱 phone, 🧍 3D talk). 🏁 2/4 is the endings you have seen of all its endings."],
      ] },
      { group: "Playing a story", items: [
        ["The scene (top)", "The real story screens: the 3D talk in its place, the phone, the tactics board, team sheet and contract, mini-games (they fill the screen), cut scenes, letters and invitations. Answer as in the game."],
        ["The map (bottom)", "The whole story as a tree: every beat, talk, phone, game screen, mini-game, cut scene, result and ending as a node (endings show what they change). Lines are answers. Your path lights up gold as you play; at a choice the answers split out in colour with their words. Green ticks are parts you played before. Tap any node to play from there; tap a played one to go back to it. Pinch or ＋ － to zoom, ⤢ to fit."],
        ["The time card", "Between beats: \"Three weeks later →\" / \"Next season →\" goes there at once. \"Or\" lists the other things that could come next (a side beat, a repeat, letting an offer pass, an objective met or missed)."],
        ["←", "Back to the grid."],
        ["↻", "Plays the story again from the start in the same test career."],
        ["↶ Back one", "Goes back to your last answer so you can pick a different one."],
        ["⑂ Others", "Every answer at the last choice (or here): its words, where it goes, its cut scene, what it changes. \"Play this one →\" plays it; \"↩ Come back to where you were\" returns."],
        ["▶ Walk", "The story plays itself with the first answer each time (games by the dice). Press again to stop."],
        ["⁂ Every", "Plays every branch one after another: each answer at least once, going back to the last answer not tried yet, until there are none."],
        ["⇥ Beats", "Jump straight to any beat of the story."],
        ["≡ Log", "What each answer changed: bars, people, memories, the scrapbook, unlocks, items, promises; and the time that passed."],
        ["⚙ Career", "The test career the story plays in, made to suit it (league, club, age, season, caps, fame, Europe, captain, a partner, an injury). Change any of it and press Restart with these."],
        ["⇕ / 🗺 / ▣", "Bigger scene, just the map, or both."],
        ["This broke here", "A screen that crashed or a story that stopped shows which part (its id) and why, instead of a blank screen. Skip on, go back one answer, or leave."],
      ] },
    ],
    saving: ["Only on this phone: which endings and parts of each story you have seen, and which stories broke. Nothing reaches a career or the database."],
    inGame: ["Nowhere yet: stories are off in the real career (lib/star/life/flag.ts)."],
    needs: ["A phone that runs 3D for the 3D talks; without it a talk shows no picture and the map notes it."],
    dev: "app/star-stories-dev/page.tsx (the grid only: reads public/star/stories/index.json from scripts/life/story-index.mjs, never the book) and Player.tsx (loaded when a story is tapped, next/dynamic, client only); rules lib/star/life/storyPlay.ts (the test career for a story, what comes next, time jumps; test tests/star/storyPlayer.mts); the map lib/star/life/storyMap.ts + components/star/life/StoryTree.tsx; screens from StoryPlayer.tsx (StoryScreen, useStory); \"New tonight\" from git in the same index; headless run of every story scripts/life/story-play-all.mjs (window.__sp), report docs/plans/story-play-report.md.",
  },
  "/star-life-dev": {
    title: "Living world",
    what: "Phase 1 of the living world on a sample career: every person remembers what you did, events fire for a reason and come back later, and you can spend time with team-mates. Off in the real game until Harry says.",
    buttons: [
      { group: "The phone (left)", items: [
        ["People", "Who you know, in groups (dressing room, club staff, family, agent, press). Each person has three bars (Respect, Bond, Grudge, 0 to 100) and the last thing he remembers. The top card is the team bar: fall out with one man and the whole room takes sides."],
        ["Tap a person", "Opens what he remembers (up to 6 lines; the dots are how strong: 3 never fades) and, for a team-mate, the three social actions."],
        ["Chat", "Free, once a week per person. He brings up something he remembers if he can, else a line about the week. Bond +1 to +3; a man holding a grudge may blank you."],
        ["Go for a drive", "Needs a car. Costs 1 day. Plays a drive with him in the passenger seat; what he says follows your car."],
        ["A day at the races", "His bond 25 or more. Costs 1 day, 0.3 weeks of your wage and 4 energy. The bets are real: lose and the money is gone."],
        ["An event's buttons", "Your choices. A grey chip is what it costs; a red chip says why you cannot pick it. 'Follow-up' means an earlier choice brought this back; a yellow 'remembers' strip is a memory coming back."],
        ["Continue", "Back to People, or to the next thing that happens this week."],
        ["Test tools", "Only in full screen: back to the test page."],
      ] },
      { group: "Kit man story (Events v2): A hundred balls in the dark", items: [
        ["▶ Start: 19, a bad Saturday", "A fresh sample (19, rated 6.1 last match) arriving at training: Den is on pitch two and his round menu has the gold Stay out bubble, today only."],
        ["The gold bubble", "Opens the talk: four rounds or more, no clock (he is in no hurry). Your answers move his mood; 'Was I that bad?' and silence are real answers; walking away is an ending."],
        ["Den's hundred", "The real match engine (EngineFeature, training's strike picture, your club's kit). Ten balls, each one different (shown in two words before it comes): rolled square, from the right, a tight angle, the edge of the box, the volley, further out, and a keeper for the last three. A ball counts when it crosses the line inside a small target: under 1 m, within 1.4 m of a post. Ten each; the last is double or nothing (twenty, or ten off); a hundred is the most. Den counts the total (his voiced lines), notices a streak, and says what went wrong after a miss. 'Roll' plays it by the dice (a device that cannot run it): a normal finisher (technique 60-65) rolls a median 6-7 of 10."],
        ["Jump time", "Next morning (the gaffer, on the dial), Saturday (score and the note in your boot), Next Thursday (the standing 'The hundred' bubble), Season end, and +1/+3/+8 seasons: a skip plays your Thursdays by the dice and stops when the story has something for you (the kit room door, 'I'm finishing in May', his night, the kid)."],
        ["Switch club", "Moves you to another club: Den rings from the old club's landline and his night clashes with your new club's sponsor dinner."],
        ["Voices", "Den and the gaffer speak the lines that have a clip (public/star/life/voice/hundred-balls): beat 1, the gaffer's beat 2, the note's penalties line and most of Thursdays; the rest is text. The game's sound setting turns them off."],
        ["📱 Phone", "Promises (what, who, when; kept and broken) and Stories (the quest log: the beats as dots, Den's clock, the next step and when)."],
        ["Nothing is saved", "The story lives in this sample career only; the real game does not read it (LIFE_IN_CAREER is false)."],
      ] },
      { group: "Simple mode", items: [
        ["▶ The first thing that ever happens", "Shows the one-time message a player gets before his first event: what these are, and that Simple mode in Settings turns them off. Let things happen plays the event; Just the football turns Simple mode on and nothing starts."],
        ["Arrive at training", "The same moment again with the message already answered: with Simple mode on, nothing happens."],
        ["Simple mode", "The switch itself (this device's real setting). The line under it counts the weeks your stories have waited; turn it off and every promise, offer and visit is as far away as when you left."],
      ] },
      { group: "The phone: a Telltale moment", items: [
        ["The grey, slow world", "The other person (or the world) has forced the moment: the picture slows and goes grey, the man you answer keeps his colour. The bench picture stands in for the 3D world."],
        ["The white bar", "The clock. It shrinks to the middle, amber under 40%, red under 20%. When it runs out you said nothing, and that is an answer with its own result."],
        ["A line (Honest, Lie, Fiery …)", "Say it. The word on the right is how it sounds. On a computer: keys 1 to 4."],
        ["… Say nothing", "A real answer. On a computer: Space."],
        ["Continue", "Goes on. On a computer: Enter. Above it: what happened and how many of your own 11 best team-mates would have done the same (worked out from their characters on this phone, not from other players)."],
        ["↻ X will remember that", "Shows only when the answer wrote a memory. The chips are every number that moved."],
      ] },
      { group: "The phone: the tone dial", items: [
        ["The dial (Humble, Calm, Confident, Fiery)", "Drag or tap it to choose how you say it; a dotted part means this event has no answer in that voice. On a computer: ← and →."],
        ["You will say", "The line that goes with that voice."],
        ["Who is listening", "A guess at how the boss, the fans, the dressing room and the person in front of you take it. A guess, not a promise."],
        ["… No comment", "A real answer with its own result. On a computer: Space."],
        ["Say it", "Says the line. On a computer: Enter. Then How it landed (the bars move), In your dressing room (team-mates who would have said it your way) and Your voice this season."],
      ] },
      { group: "The phone: the round menu", items: [
        ["The six bubbles", "Friendly, Banter, Football, Business, See you, Mean. Tap one for its lines; See you closes. On a computer: keys 1 to 6, Esc goes back, right-click closes."],
        ["The plate over his head", "His mood and his Bond and Respect bars. After a line, his answer shows in a white bubble and the change floats up."],
        ["A line (▲ Bond, ▲ Respect, ▲▼ Risky, ▼ Bond)", "What it is likely to do. Risky can go either way; his mood changes the odds. Small talk moves only his numbers, never your bars."],
      ] },
      { group: "Decision screens", items: [
        ["The pills / The car park / The photo / The late call", "Opens that event in its Telltale screen. The other Telltale events (the shirt, the midnight call, May's reckoning) open from the list when this career has their people."],
        ["Mixed zone / The hamstring / The agent", "Opens that event on the tone dial."],
        ["Talk to a team-mate", "Opens the round menu on a team-mate over the bench picture."],
        ["Decision clock: Normal / Long (x2) / Off", "How long the Telltale clock runs. Off keeps the slow, grey moment with no clock. Kept on this device."],
        ["As the event says / Plain card for all", "Which screen asks an event: the one its data names, or the old card for every event (to compare)."],
      ] },
      { group: "The week", items: [
        ["▶ Play a week", "The week turns (a day count back, a week's money, a match result rolled), then the director looks at each moment of the week: the walk-out, after the match, arriving at training, the evening, driving. Most weeks are quiet; at most 2 events a week."],
        ["+10 weeks", "Jumps ten weeks with nothing happening, so a follow-up comes due."],
        ["Last match: Won / Drew / Lost and the ratings", "What the director thinks your last match was. Some events only fire after a loss or a bad rating."],
      ] },
      { group: "How each talk is shown (3D, phone, game screens)", items: [
        ["Left back: the tactics board", "Opens the left-back story's first beat on the gaffer's magnet board. Say yes and your magnet moves to left back: you really play there next match, then go back."],
        ["Dropped: the team sheet", "The sheet on the dressing room door, your line from the real team selection. The gaffer's 'you're not starting' puts you on the bench for the next match."],
        ["The last contract", "Your real contract. Signing his one year changes your wage and seasons left."],
        ["A moment in a match", "A beat in the middle of a match, over the scoreboard and the minute."],
        ["Any beat / Open this beat", "Pick any story and beat (each says 3d, phone or screen) and open it now, starting the story if needed."],
        ["Screens and phone", "On: screen beats show their game screen and phone beats show as messages. Off: everything on the old stills."],
        ["3D talks", "On: every scene in its real 3D place (the person in it, or you with your phone). Off: no picture (never a drawn one). The 3D page is /star-talk3d-dev."],
        ["The line under it", "What the screens really changed: the position you play, next match's pick and your contract. 'Saturday' plays a match and counts them down."],
      ] },
      { group: "Stories with a game", items: [
        ["▶ Miss it / The board / Bet you can't do fifty / Fastest in the squad", "Starts that story now at training (its first beat), whatever its start rules say. Miss it: the penalty is the next Saturday, so press Saturday after the talk in the car."],
        ["The penalty", "One penalty on the real match engine with a keeper and your run-up. Drag back from the ball and let go. You aim it: missing on purpose is your own aim. Scored is a win for the story."],
        ["The gym board", "The gym's plank (or the bench press, if you said \"The bench.\") against his record on the whiteboard: 26 s braced, or 8 reps with 6 lowered slowly. Press and hold anywhere on the dark pad (or Space). Beat it and your name goes on the board."],
        ["Keep-ups", "The 3D kickabout: tap as the ball drops to your foot; you step under it yourself. One go, up to a hundred. Her count is rolled and shown at the end; beat it to win."],
        ["Forty metres", "A sprint race on your legs. Press on GO (before it is a false start), then hold to sprint, let go to run. Your sprint bar can never be fuller than your energy, so a tired man fades."],
        ["▶ First to three / Over the physio bed / Captain for the day / Can you give us a lift? / Wednesday fives", "Job D2's six stories: starts each at its first beat, like the row above. Every game fills the screen. In the ones on the pitch, Stop and the story's line sit above the picture and the score below it, so nothing covers the play."],
        ["The 1v1", "First to three against the club legend on the training pitch. Your goes are one-on-ones on the real match engine (him the one defender, a keeper). His goes are rolled against your pace and power and shown in words."],
        ["Head tennis", "First to eleven over the physio bed in the dressing room. Each header is the match engine's own header (no keeper, no goal). Clear the bed and keep it inside the posts' width: he heads it back about six times in ten, less near a corner."],
        ["The charity match", "Forty minutes at the ground: four of your chances on the real match engine, the rest of the game rolled. The score counts your side's goals."],
        ["The drive", "About a minute: hold to drive, let go to brake, stop for red, tap ◀ / ▶ to pull out round the parked van. The kid only talks when you are stopped or slow. On time, no red light and no bump is a good drive."],
        ["Five-a-side", "Two halves of three chances each at the leisure centre cage, on the real match engine trimmed to five a side (no penalty box). The other goals are rolled. The goal is still full size: a smaller goal needs a new engine dial."],
        ["✕ Stop / 🎲 Roll", "Stop is a real result (the story's own line). Roll plays it by the dice instead, as a device that cannot run the game would."],
        ["URL", "?story=<arc id> starts a story, &beat=<beat id> opens that beat (e.g. ?story=arc-the-race&beat=rce-1-race)."],
      ] },
      { group: "Key items (job S)", items: [
        ["🗝 Open the pocket", "Your key items: the one you pick turns in 3D at the top, with a hint of what it might be for (never the answer) and where it stands: in your pocket, it fits something now, or used. Also on the People page (🗝 Key items)."],
        ["Give a key", "Puts that key item in the pocket as its story would (the brass key from On commentary, the ball bag from A hundred balls in the dark, the stopped watch). +1 season moves the career a season on, so a key's wait can pass."],
        ["Story: the old club room", "Opens the story the brass key belongs to: \"Show him the key\" only shows when you hold it; using it opens the old club room for good."],
        ["Moment: the key turns / the watch at the door", "The moment a key opens its room, played in 3D in the room as it was before. The room is unlocked as the door goes in (or the plate goes on your chair)."],
        ["The garden corner (tap the bag)", "Den's corner in your garden. Tap the ball bag: with the bag in your pocket, his hundred opens as a drill on the real match engine."],
        ["Walk in", "Once unlocked: walk round the old club room or the legends' lounge."],
        ["URL", "?keys=fresh|ready|used gives all three keys (just now, a season ago, already used); &pocket=<key id> opens the pocket on one (&still=1 holds the 3D); ?keymoment=key|watch plays a key's moment."],
      ] },
      { group: "A moment, now", items: [
        ["After a match … Season end", "Asks the director at that one moment. It may say nothing happened: that is the rules working (budget, cooldowns, a reason to fire)."],
      ] },
      { group: "Open any event", items: [
        ["The list and Open", "Opens one event straight away, skipping the week's budget and cooldowns. Its people must still exist in this career."],
        ["The dice / Outcome 1, 2, 3", "Which outcome plays when a choice has chances (e.g. the 20% crash). The dice = the real odds."],
        ["Games: the dice / Win / Lose", "The result of a choice's test (the crossbar, your horse)."],
      ] },
      { group: "Sample career", items: [
        ["Lived-in (30 weeks played)", "The sample after 30 weeks played with random choices: people met, memories written, follow-ups waiting."],
        ["Brand new", "The sample before anything has happened."],
        ["A follow-up waiting", "A team-mate crashed your car two weeks ago; he is waiting with an envelope (the follow-up and a memory coming back)."],
        ["Car: No car / Level 2 / Level 4, Owns a horse", "Starts the lived-in sample again with that car and horse."],
        ["Full screen", "The phone fills the screen, for looking at it on a phone."],
      ] },
      { group: "The other panels", items: [
        ["Waiting to come back", "Every follow-up an earlier choice set up, and when it is due."],
        ["The numbers", "How big the living world is in the save, the team bar and what a match would read from it, and whether it is on in the real game."],
      ] },
    ],
    saving: ["Nothing is saved. The sample starts again when you reload the page.", "The decision clock setting is kept in this browser only."],
    inGame: ["Nowhere yet: it is off in the real career (lib/star/life/flag.ts) until Harry says. Phase 2 wires the moments into the game and adds the legend, the star pass story stops and more events."],
    dev: "app/star-life-dev/page.tsx; screens components/star/life/ (PeoplePage, EventCard, LifeFace, life.css; decision screens Telltale, ToneDial, RoundMenu, DecisionParts, decision.css); decision data lib/star/life/decision.ts (which screen, tones, clock setting, who is listening, the squad line, your voice) and roundMenu.ts (the round menu's API for the 3D world); stills public/star/life/; system lib/star/life/ (types, cond, people, facts, director, resolve, social, sim, migrate, validate, flag); the book lib/star/life/book/events.json; tests/star/lifeEvents.mts; soak scripts/soak/lifeSoak.mts. Design: docs/plans/living-world-design-2026-11-20.md. Events v2 (the kit man arc): talks lib/star/life/talk.ts, arcs arcs.ts + arcBook.ts (book/arcs/hundred-balls.json), promises promises.ts, checker validateArcs.ts, test tests/star/lifeArcs.mts; screens StoryPlayer, StoryCards, ActivityHost (the drills on EngineFeature), StoryModes (penalties on EngineFeature, the gym board from lib/star/gym/games.ts + lib/star/life/gymBoard.ts, keep-ups on Play3D + lib/star/play3d/keepUps.ts, the sprint from lib/star/life/sprint.ts on lib/star/legs.ts; test tests/star/lifeModes.mts), StoryModes2 (the 1v1, head tennis, the charity match and five-a-side on EngineFeature with lib/star/life/storyGames.ts; the drive lib/star/life/drive.ts), every game in the full-screen ModeFrame; stills public/star/life/kitman/ (people drawn on /star-life-dev/portrait?id=<preset>). Design: docs/plans/living-world-events-v2-2026-11-20.md.",
  },
  "/admin/star-xp": {
    title: "XP Book",
    what: "Every amount of XP the career gives, on one page. Change a number, tick it off as checked, or leave a note on what should change. New achievements, records, awards and milestones go in New ideas.",
    buttons: [
      { group: "Top bar", items: [
        ["In a match / Multipliers / Trophies / Awards / Achievements / Records / Milestones & status / New ideas", "Shows that part of the book. \"3 to check\" counts the items not yet marked Confirmed or Change it."],
        ["Save", "Saves every amount, check and note for everyone. Lights up once something has changed."],
        ["Reset amounts", "Puts every XP amount back to what the code ships with. Your checks, notes and ideas stay. Nothing is saved until you press Save."],
      ] },
      { group: "Each row", items: [
        ["The number box", "The XP it pays (or the multiplier, or a %). Type a new amount."],
        ["Was … in the code", "Shows when your amount is different from the code's."],
        ["Not checked / Confirmed ✓ / Change it", "Tap to move it on. Change it opens a note box: write what should change and it gets built from that."],
        ["Easy / Medium / Hard / Legendary / Own amount", "Achievements only: which level it pays (Bronze, Silver, Gold, Legend on the player's list), or Own amount to type its own XP."],
      ] },
      { group: "New ideas", items: [
        ["+ Add an idea", "A new achievement, record, award or milestone: its name, how you get it, and the XP it should pay."],
        ["Delete", "Removes an idea."],
      ] },
    ],
    saving: [
      "Save writes everything to the shared XP Book row (Supabase table star_xp_config). Every career uses the amounts the next time it loads.",
      "Saving needs an admin sign-in. Without one, or without the table, it says \"Saved on this device only\" and only this browser's game uses the change.",
      "A level a player already has never goes down when you lower an amount: their best is kept. A raise shows straight away.",
      "Ideas pay nothing until they're built. Achievements and records themselves (what unlocks them) are in the code; this page sets what they pay.",
    ],
    inGame: ["The star bar and every XP number in the career: the after-match XP card, the Star Pass breakdown, and the level you're on."],
    needs: ["supabase/migrations/star_xp_config.sql must be run in the Supabase SQL Editor for Save to reach everyone. Until then the page says \"shared save not set up\"."],
    dev: "lib/star/xpConfig.ts (DEFAULT_XP, xp(), setXpConfig), lib/star/xpStore.ts, app/api/star/xp-config/route.ts. lib/star/starPoints.ts reads every amount through xp(). app/star-dev/page.tsx calls refreshXpConfig() on load.",
  },
  "/admin/star-pass": {
    title: "Star Pass Rewards",
    what: "Every reward in one catalogue, by type, and which reward sits at which Star Pass level. A reward can go on any level from 1 to 100.",
    buttons: [
      { group: "Reward types (left)", items: [
        ["Penalty run-ups / Free-kick run-ups / Celebrations / Wearables / Boots / Balls / Vehicles / Other", "Shows that type of card in the catalogue. The number is how many cards it has. On a phone they sit at the top of the catalogue."],
      ] },
      { group: "Tiers", items: [
        ["Rookie / Pro / Star / Legend / Icon", "The 100 levels in five tiers of 20. Each card shows some of its rewards and how many of its levels have one."],
        ["Edit tier", "Opens that tier's levels below. \"Editing\" marks the open one."],
      ] },
      { group: "The open tier", items: [
        ["Level squares", "Picks a level. Gold squares already have a reward. The next card you tap goes on the picked level."],
        ["On the road", "Every level in this tier that has a reward, plus the one you picked. Tap a row to pick it."],
        ["↑", "Moves this reward up one level (swaps if that level has one)."],
        ["↓", "Moves this reward down one level (swaps if that level has one)."],
        ["✕", "Empties the level."],
      ] },
      { group: "Catalogue", items: [
        ["Tap a card's picture", "Puts it at the picked level (taking it off any level it was on). Tapping another card replaces it."],
        ["👁", "A big preview. 3D ones can be dragged to spin and tapped to zoom."],
        ["Idea / Designed / In game", "The card's status. Tap to move it on: idea, then designed, then in game."],
        ["Lv 10", "Shows which level the card is on."],
        ["+ Idea", "Adds a card for something not built yet: a name and a line about it. It shows as a 💡 until it's built."],
        ["Delete", "Only on idea cards: removes it (and empties its level)."],
      ] },
      { group: "Top bar", items: [
        ["Save", "Saves the layout for everyone. Lights up once something has changed."],
        ["Reset", "Puts back the five test rewards at levels 5 to 25 and empties the rest. Nothing is saved until you press Save."],
      ] },
    ],
    saving: [
      "Save writes the layout (levels, idea cards, statuses) to the shared Star Pass row (Supabase table star_pass_config). Every career's Star Pass reads it the next time it opens.",
      "Saving needs an admin sign-in. Without one, or without the table, it says \"Saved on this device only\" and only this browser sees the change.",
      "The cards themselves (pictures, 3D, what you get) are in the code. Making a new design is a build job; this page only chooses and orders them.",
    ],
    inGame: [
      "The Star Pass (tap the star rating in the top bar): a podium stands at every level that has a reward, and at level 100. Levels with nothing show no podium. Reach the level and a Claim button appears, with a red dot on the star.",
      "Claim plays the reveal, then the reward goes into the Locker (the Locker button on the Star Pass). Run-ups and accessories are used in matches; cars, balls and sunglasses are kept for when the avatar is ready.",
    ],
    needs: [
      "The star_pass_config table (supabase/migrations/star_pass_config.sql). Until it is run, the game uses the five test rewards built into the code and Save stays on this device.",
    ],
    dev: "app/admin/star-pass/page.tsx · lib/star/rewardCatalogue.ts · lib/star/starPassStore.ts · lib/star/starPassClaim.ts · app/api/star/star-pass/route.ts",
  },
  "/admin/xp": {
    title: "XP & Rewards",
    what: "The rewards players unlock as they level up — card frames, manager titles and trophies — plus a read-out of the XP numbers.",
    buttons: [
      {
        items: [
          ["Rewards", "The list of unlockable rewards, grouped into Card Frames, Manager Titles and Trophies."],
          ["+ Add Reward", "Opens a form for a new reward; Create Reward saves it."],
          ["Edit / Delete", "On each reward. Edit opens it; Save Changes saves it."],
          ["XP Curve", "Read-only table of how much XP each level (1–50) needs."],
          ["XP Awards", "Read-only list of how much XP each action gives (winning a draft, creating a tierlist, login streaks…)."],
          ["Admin (top line)", "Opens the Team board, the admin's home."],
        ],
      },
    ],
    saving: [
      "Rewards save straight to the live database (Supabase table rewards) and apply to every player immediately.",
      "On a local test build the list still loads but is read-only: saving needs the site's database key, and an amber note says so. Any other problem (not signed in, not an admin, the table missing) is said in plain words in the red box.",
      "The XP curve and XP awards are set in the code, not here — ask for a code change to alter them.",
    ],
    inGame: ["Players' profiles and level-up unlocks across the whole site."],
    dev: "app/admin/xp/page.tsx · /api/admin/xp/rewards · lib/xp.ts",
  },

  "/admin/custom-clubs": {
    title: "Custom Clubs",
    what: "Invent a whole club from scratch — name, kit, badge, stadium, a squad of made-up players and a lineup.",
    buttons: [
      {
        items: [
          ["Clubs list: New club name… + Add", "Creates a new club."],
          ["Clubs list", "Tap a club to edit it on the right (below on a phone)."],
          ["Delete club", "Top right of the Edit club panel. Deletes the club (and its badge link)."],
          ["Kit & badge", "Stadium name, home and away colours, and Upload badge. Save changes saves it."],
          ["squad", "Its players. \"+ Create a new player\" or tap one to edit: name, rating, positions, age, nationality, face, and potential (Ordinary / High Potential / World Class). Save saves him."],
          ["lineup", "The same squad builder as the Squad Builder page: tap a player, tap where he goes."],
        ],
      },
    ],
    saving: [
      "Everything saves straight to the live database: the club in custom_clubs, its players as real rows in sofifa_players (this season's edition), its badge in club_logos, its lineup in star_lineups.",
      "Badges are uploaded to Supabase Storage.",
    ],
    inGame: [
      "A custom club only enters the career game when it's voted into a competition through the Rule Book (Custom Clubs section) in /star-dev.",
    ],
    needs: [
      "The custom_clubs table (supabase/migrations/custom_clubs.sql) and the star_lineups table (star_lineups.sql). If creating a club fails, a missing table is the likely cause.",
    ],
    dev: "app/admin/custom-clubs/page.tsx · /api/admin/custom-clubs, /api/admin/custom-clubs/players",
  },

  "/admin/football": {
    title: "Football Data",
    what: "The Wikidata football database behind the Tic Tac Toe game — browse clubs and players, build and save grids, and import data.",
    buttons: [
      {
        items: [
          ["Browse", "Search clubs and players; tap a club for its squad (Show All-Time for everyone who ever played there), tap a player for his career. \"Re-fetch from Wikidata\" refreshes one player's career."],
          ["TTT Helper", "Type 3 row and 3 column clubs/countries, then Generate Grid to find the answers. Give it a title and difficulty and press Save Puzzle to add it to the Tic Tac Toe puzzles. Check tests whether one player fits."],
          ["Database", "Refresh Stats, \"Import from Wikidata\" (or Resume from a year), Import one player by his Wikidata id, Fix Missing Careers, and Clear All Data (wipes the whole football database — careful)."],
          ["Admin (top line)", "Opens the Team board, the admin's home."],
        ],
      },
    ],
    saving: [
      "Everything writes straight to the live database: football_players, football_clubs, football_careers, football_countries.",
      "Save Puzzle writes to tictactoe_puzzles — it becomes a real puzzle.",
    ],
    inGame: ["The daily Tic Tac Toe game checks answers against this data."],
    dev: "app/admin/football/page.tsx · /api/admin/football/import, /players, /leagues · /api/tictactoe",
  },

  "/admin/football/players": {
    title: "Players",
    what: "Every player in the SoFIFA database, one row per player with every FIFA edition under it — fix names, ratings, positions and potential.",
    buttons: [
      {
        items: [
          ["Search", "Find players by name, club, position or edition."],
          ["☆ High Potential / ☆ World Class", "Tags the player's FC 27 edition as a wonderkid (★ when on). Tap again to take it off."],
          ["Click a name / positions / OVR", "Edit it in place. Your value is kept even if the data is re-scraped."],
          ["Edit (per edition)", "Club, league, potential, age and attributes. Save Changes saves; Close closes."],
          ["Clone", "Copies the player into another year, optionally with a new rating, club or positions. Move does the same and deletes the old year."],
          ["Delete", "Deletes that one edition."],
          ["Admin / Football Data (top line)", "Admin opens the Team board, the admin's home. Football Data opens the football data page."],
        ],
      },
    ],
    saving: ["Every change writes straight to the live database (sofifa_players) and is used by the games straight away."],
    inGame: [
      "PL Draft, the Star Career squads and team sheets, and anything else that shows real players.",
      "The wonderkid tags drive the Star Career's wonderkid growth, transfer fees and media hype.",
    ],
    needs: [
      "High Potential needs high_potential.sql run; World Class needs world_class_potential.sql. Until then the tag buttons can't save.",
    ],
    dev: "app/admin/football/players/page.tsx · /api/admin/football/player-search, /data-stats",
  },

  "/admin/football/pl-clubs": {
    title: "PL Clubs",
    what: "A read-only list of which clubs the PL Draft has for which season.",
    buttons: [
      {
        items: [
          ["By Season", "Every season, with the clubs in it."],
          ["By Club", "Every club, with the seasons it has."],
        ],
      },
    ],
    saving: ["Nothing — this page only reads."],
    inGame: ["These are the club-seasons the PL Draft spins from."],
    needs: ["It's faster once draft_club_seasons.sql is run (it works without it, just slower)."],
    dev: "app/admin/football/pl-clubs/page.tsx · /api/draft/clubs",
  },

  "/admin/football/scrape": {
    title: "Scrape / Import",
    what: "Get player data from SoFIFA into the database, one FIFA edition at a time, plus club and league logos.",
    buttons: [
      {
        items: [
          ["Test SoFIFA Connection", "Checks the server can reach SoFIFA."],
          ["Load DB Stats", "Shows how many players each edition has (Database Coverage)."],
          ["Normalise Attributes (non-FC26)", "Rewrites every older edition's attributes into the FC 26 format, a year at a time. Asks first."],
          ["Debug: Test 1 Player Update", "Tries that rewrite on one player only."],
          ["Edition buttons (Scrape from SoFIFA)", "Scrapes one edition (2–5 minutes). Yellow = running, green = done, red = failed."],
          ["Import (Import from File)", "Upload a CSV/JSON made by the Python scraper when SoFIFA blocks the server. Tick \"Clean import\" to delete that edition's old rows first."],
          ["Import Logos", "Paste club and league logo lists and save them."],
        ],
      },
    ],
    saving: [
      "Players write straight to the live database (sofifa_players). Your own manual fixes (names, positions, ratings) survive a re-import.",
      "Logos write to club_logos and league_logos.",
      "Player photos are NOT done here — they come from the local Python scripts.",
    ],
    inGame: ["Every game that shows real players and crests: PL Draft, Road to the Golden Ball."],
    dev: "app/admin/football/scrape/page.tsx · /api/admin/football/scrape-sofifa, /import-sofifa, /import-logos, /normalize-attributes",
  },

  "/admin/patch-notes": {
    title: "Patch Notes",
    what: "Every version of the patch notes, readable inside the site.",
    buttons: [
      {
        items: [
          ["Patch-note pictures in Cloudflare (card at the top)", "Copies every patch-note picture and clip (about 2,360 files, 215 MB) into Cloudflare R2. It runs by itself on the live site every 5 minutes (a Vercel timed job), so nobody has to press anything; the bar shows how far it is and refreshes every minute. Move faster now (with Stop) runs it from this tab too; files already there are skipped. Works on the live site only (the keys are in Vercel). Done = nothing left to move."],
          ["Version list", "Tap a version to read it. The small H / M / L faces show who has read it (bright = read; the author counts as read). On a phone a red dot = you haven't read it yet."],
          ["Read by H ✓ read · M wrote it · L not yet", "Who has read this version. Only versions from 18 Oct 2026 on count towards \"to read\"; older ones show faces but never nag."],
          ["Read and understood", "Say you have read and understood this version. Press again (✓ Read and understood) to take it back. Not shown on your own patch notes."],
          ["💬 Notes", "Opens a short notes thread under this version. Add a note; ✕ deletes your own. The author gets a red number on Patch notes in the Team room."],
          ["❝ Pick lines (in Notes)", "Lists every headline of this version. Tap the lines your note is about; they are quoted at the top of the note (✕ takes one out)."],
          ["❝ Quote my selection (in Notes)", "Shows after you select some words on the page or in Text. Adds them as a quote."],
          ["@Mikey / @Leo / @Harry / @all (in Notes)", "Adds an @ to your note. That person gets it in their 🔔 Inbox and, with phone notifications on, a buzz (@all = the other two)."],
          ["🔔 Inbox (top right)", "The patch notes you haven't read yet, from 20 Oct 2026 on (older ones never show), newest first, plus notes under a patch note that @ you (Mentions). The red number is how many. Tap a patch note: it opens and counts as Read and understood. Tap a mention: that version opens with its notes showing. ✓ marks one read without opening it; Mark all read clears the list. Only Harry, Mikey and Leo see it."],
          ["Page", "The version's artifact exactly as it was published, pictures and all. Kept in the code, so it works even if the link changes."],
          ["Text", "The same notes as plain data, in the site's own style."],
          ["Harry's notes", "Only on versions Harry has reviewed: his spoken notes from his recordings (likes, concerns, questions), each with the video and timestamp. Written in by Claude, not typed on this page."],
          ["Open the original artifact ↗", "Opens the shareable page on claude.ai for that version, if it has one."],
        ],
      },
    ],
    saving: [
      "The notes themselves don't save here. New patch notes are added by Claude as part of shipping a change.",
      "Read and understood and the notes under a version save to the shared database at once (team_acks, team_notes), so the other two see them. Until supabase/migrations/team_room_v2.sql runs they stay on this device only, and the page says so (then an @ in a note can't buzz anyone or reach their Inbox).",
      "The Inbox has no table of its own: a patch note leaves it when you say Read and understood (or open it from the Inbox), and a mention leaves it when you open that version's notes. Both are the same saved receipts (team_acks).",
      "The Cloudflare move (timed job or Move faster now) writes to the R2 bucket (R2_BUCKET, folder patch-notes/, layout in docs/r2-layout.md), never the repo or the database. Once a picture is there, the page shows it from Cloudflare (a link that works for an hour); until then it comes from the site, so nothing breaks half way.",
      "An UPDATED version (green tag, and a green line at the top saying what changed) is one that changed after it went up. It moves to the front, counts as unread again for everyone (reading the old version doesn't count for the update) and buzzes again as \"Updated patch notes\". Your Read and understood on it is per update.",
      "A new patch note on the site buzzes everyone but its author once (one buzz per person, however many notes are new; only notes from the last 3 days). The site sends it the first time one of the three opens an admin page after the deploy. Who has been buzzed for which version is kept in each person's sign-in account, so no SQL.",
    ],
    commit: ["New entries live in a file, not the database. Each build ends with its patch notes going to main at once in a patch-notes-only pull request (scripts/patch-notes/ship.mjs), without the feature code; they appear after that deploys. Each version's page and pictures are copied into patch-notes/ in the repo."],
    inGame: ["Admin only. Players never see this page."],
    needs: ["supabase/migrations/team_room_v2.sql (PENDING) for read ticks and notes to be shared. Run after team_room.sql."],
    dev: "app/admin/patch-notes/PatchNotesArchive.tsx · media move: app/admin/patch-notes/MediaSyncPanel.tsx, /api/admin/patch-notes/media-sync (timed job: vercel.json crons), lib/patchNoteMedia.ts, lib/patchNoteMediaServer.ts · Inbox list: lib/patchNoteHeadlines.json (scripts/patch-notes/build-headlines.mjs) · lib/patchNotesData.ts · lib/patchNotePages.ts · lib/patchNoteReviews.ts · patch-notes/ · read ticks: components/teamRoom/PatchReceipts.tsx, lib/teamRoom/extras.ts · Inbox: components/teamRoom/InboxBell.tsx, lib/teamRoom/inbox.ts · quotes: lib/teamRoom/patchQuote.ts · buzz: /api/admin/team/notify {patches:true} and {table:\"team_notes\"}",
  },

  "/admin/sound-board": {
    title: "Sound Board",
    what: "Every game sound in one list: what it is, where the game plays it, and a way to swap in a new one.",
    buttons: [
      {
        items: [
          ["Group pills (top)", "Jump to that group of sounds."],
          ["Sound name / Edit", "Opens the Edit sound panel for that sound: on the right on a computer, under the row on a phone. Replace, ▶ Original and Put the original back are there."],
          ["▶", "Plays the sound as the game plays it now. If you replaced it, this plays your upload. Tap again (■) to stop."],
          ["Replace / Replace again", "Choose a sound file from your phone or computer (mp3, wav, ogg, m4a or webm, under 2 MB). It uploads at once. Players hear it from the next time they load the game."],
          ["▶ Original", "Only on a replaced sound. Plays the sound that came with the game, so you can compare."],
          ["Put the original back", "Only on a replaced sound. Removes your upload. The game goes back to the sound that came with it."],
          ["Replaced (gold tag)", "This sound has an upload on it."],
          ["Not in the game yet (grey tag)", "The sound file exists but the game does not play it. Kick, net, crowd, keeper and whistle: the match still makes its own sounds. A replacement saves, but nobody hears it until the game is changed to play that file."],
        ],
      },
    ],
    saving: [
      "Shared with everyone, at once. An upload goes to the site's public image storage (folder sfx-overrides) and a small list says which sounds have one.",
      "There is no Save button. Each upload or \"Put the original back\" saves as soon as you press it.",
      "If two admins change sounds in the same second, one change can be lost. Check the gold tags afterwards.",
    ],
    inGame: [
      "The nine sounds marked as in the game: button taps, confirm, money in, star bar, star rating up, achievement, phone post, breaking news, energy can.",
      "Sounds play in the New UI only, and only with Settings → Sound effects switched on.",
      "A device that has the game open keeps playing the old sound until it reloads.",
    ],
    needs: [
      "Nothing to run. There is no database table for this. It needs the public storage bucket (tierlist-images) and SUPABASE_SERVICE_ROLE_KEY set in Vercel, like the other admin uploads.",
      "If the list cannot be read, the game plays the sounds that came with it. Nothing breaks.",
    ],
    dev: "app/admin/sound-board/SoundBoard.tsx · app/api/star/sfx-overrides/route.ts · lib/star/sfxCatalog.ts (the list of sounds) · lib/star/sfx.ts (reads the overrides) · public/sfx/",
  },

  "/admin/star": {
    title: "Game home",
    what: "Every admin and test page, split by game: one tab per game across the top (Road to the Golden Ball, Website games, Studio). Inside a tab you only see that game's groups and pages. The admin itself opens on the admin home (/admin), which has a tile for each game. Testers see only the pages they can open.",
    buttons: [
      { group: "Game tabs (across the top of every admin page)", items: [
          ["🔔 Inbox (top right)", "The patch notes you haven't read yet, from 20 Oct 2026 on (older ones never show), newest first, plus notes under a patch note that @ you (Mentions). The red number is how many. Tap a patch note: it opens and counts as Read and understood. Tap a mention: that version opens with its notes showing. ✓ marks one read without opening it; Mark all read clears the list. Only Harry, Mikey and Leo see it."],
        ["Road to the Golden Ball", "The career game's groups and pages. This is /admin/star."],
        ["Website games", "PL Draft, Tierlists, Site XP + Tic Tac Toe and the old tests. Opens /admin/star/game/web."],
        ["Studio", "The team: Team board, Patch notes, Videos, Research, App plan, Tester access. Opens /admin/star/game/studio."],
        ["The number on a tab", "How many pages that game has (that you can open)."],
      ] },
      { group: "Top", items: [
        ["← (top left)", "The one back arrow, in the same corner on every admin and test page. Here (a game's home) it goes to the admin home. On a group page it goes to the game's home; on any other admin page to that page's group. Only the admin home's own arrow leaves for the site."],
        ["Search … pages in (game)", "Type part of a name or what a page does. Searches this game only. While you search, the matching pages show as rows under their group."],
        ["All / Harry / Mikey / Leo", "Show everyone's pages, or only one person's, in this game."],
        ["Saves real data", "Only pages whose buttons change things other players see."],
        ["Grid / List", "Only in the four older looks: the game's groups as big tiles or one row each. Kept on this device. In the Knowitball look the groups are always rows, so the switch is not shown."],
      ] },
      { group: "Cards", items: [
        ["A group tile", "Opens that group's own page (its admin tools first, then its test pages)."],
        ["A card (on a group page)", "Opens that page. The letter is its owner. \"Saves real data\" / \"Writes the code\" say what its buttons save."],
        ["Old tests", "Website games tab. Old test pages that are kept but not used day to day."],
        ["Clear", "Shows when a search or filter matches nothing; puts everything back."],
      ] },
      { group: "Side menu", items: [
        ["Admin home (first line)", "The admin home: a tile for each area and what changed."],
        ["Team", "The Team area: Team board, Team room, Patch notes. Opens on the Team board. Admins only."],
        ["(Game) home", "This game's home page."],
        ["The game's groups", "Every group of the game you are in, the one you are on lit up. Each opens the group's own page. On a phone they are in ☰ Menu (Team first); on a computer « folds them to icons."],
        ["Videos", "How to hand Claude a screen recording. The same in every game."],
        ["Knowitball / Broadcast / Bento / Ops room / Clean light", "The admin look. Knowitball is the one everyone starts on (a dark green menu, pale paper, lists as rows). The other four are older skins: the same pages, different paint (Broadcast dark blue, Bento a soft colour per group, Ops room near-black and green, Clean light white). Every admin and test page follows it. Kept on this device."],
        ["Admin mode", "On: the admin side menu sits on every page of the site, opened on the admin pages for the page you are on. Off: it hides. Kept on this device."],
      ] },
    ],
    saving: ["Nothing here saves anything shared. The look and Admin mode are kept in this browser only."],
    inGame: ["Nowhere. This is the front door to the tools."],
    dev: "app/admin/home/page.tsx (the old front door: now sends everyone to the admin home, /admin; the KIB Admin app opens there) · lib/adminRegistry.ts TEAM_HOME, adminHomeFor, backFor · app/admin/star/page.tsx (first game) · app/admin/star/game/[game]/page.tsx (other games) · app/admin/star/g/[group] (a group's page) · app/admin/star/AdminHome.tsx · lib/adminRegistry.ts (GAMES = the tabs: a new game is one line there, then its groups say game: \"<key>\"; GROUPS; ADMIN_PAGES) · components/admin/shell/* · components/AdminNavPanel.tsx (the side menu on other pages, also one game at a time) · lib/adminLook.ts",
  },
  "/admin/research": {
    title: "Research",
    what: "Every research write-up we have made (Football Manager, highlights, 3D and so on), one card each, newest first.",
    buttons: [
      { group: "Page", items: [
        ["←", "Back to the Research group page (Studio tab)."],
        ["All / (a topic)", "Show every write-up, or only one topic's. Shows only when there is more than one topic."],
        ["A card / Read ↗", "Opens that write-up in a new tab. The coloured line is its topic; the date is when it was made."],
      ] },
    ],
    saving: ["Nothing. The list is part of the code: a new write-up is one line in the list file, added by Claude."],
    inGame: ["Nowhere. It is for the team."],
    dev: "app/admin/research/page.tsx · lib/research.ts (RESEARCH: one line per write-up; topic, date, by) · registered in lib/adminRegistry.ts (group research, Studio)",
  },
  "/star-aerials-dev": {
    title: "Headers and volleys",
    what: "A test page: five ways to decide WHEN and HOW you hit a header or volley (Harry, 28 Nov 2026: \"the headers and volleys system just has never worked with WHEN you hit the ball\"), side by side with the old ball screen, on the real match. Also one aerial move forced at a time.",
    buttons: [
      { group: "1 · How you hit it", items: [
        ["Old: ball screen", "The old way: the cross comes in, then the Head it? / Volley it? screen opens with its ring and you tap the ball."],
        ["1 · Landing ring", "A ring on the pitch closes onto where you meet the ball. Drag back (anywhere) to aim and set power, let go as the ring goes green. Early: under it. Late: off its edge."],
        ["2 · Aim first", "Tap where in the goal (the dashed box) while the cross is in the air. Your man meets it himself; his Aerial sets how good his timing is."],
        ["3 · Swipe through", "Swipe through the ball as it reaches the white ring: the swipe's direction aims it, its speed is the power, off the middle glances it."],
        ["4 · Tap, hold, release", "Press in the blue UP zone of the bar to take off, hold to wind up (orange), let go on the green HIT line. Where your thumb is across the screen aims it."],
        ["5 · Pro camera", "Not built yet: three drawn frames of a first-person view, and what it would take."],
        ["Bot numbers", "Goals per 100 at Aerial 30 / 60 / 90 and clean hits, from scripts/aerial/control-measure.mts with an assumed average thumb (not people), next to the game's ground shots."],
      ] },
      { group: "2 · The chance", items: [
        ["Header chance / Volley chance", "Which chance plays. Picking the other kind while a move is forced goes back to Random."],
        ["Replay", "The same chance again, from the cross."],
        ["New chance", "A fresh chance of the same kind."],
        ["With its build-up / Just the cross", "With: a chance the match serves, after its own build-up, as in a career. Just the cross: a made-up chance that starts as the ball is crossed."],
      ] },
      { group: "3 · The move", items: [
        ["Standing header / Jumping header / Diving header", "Forces that header on every header chance, and plays a header chance now."],
        ["Chest volley / Front volley / Side volley / Bicycle kick / Scorpion kick", "Forces that volley move on every volley chance, and plays a volley chance now."],
        ["🎲 Random (game picks)", "No force: the game picks the move from the ball's height and angle, your Aerial and your Technique, as in a career."],
      ] },
    ],
    saving: ["Nothing. The way you hit it and the forced move live on this page only and are cleared when you leave. Nothing commits to the repo."],
    inGame: ["The game uses none of these four now: you just tap the ball, no ring (career, highlights and the Aerial drill). The moves are the game's own (career, highlights, the Head & Volley drill)."],
    dev: "app/star-aerials-dev/page.tsx · lib/star/airControl.ts (setTestAirControl, the timing rule, each idea's strike, AIR_CONTROL_NUMBERS) · components/star/AirControlLab.tsx (the marks and the input) · components/star/CanvasMatch.tsx (airLabNow, airLabFrame, airLabStrike) · lib/star/airLive.ts (the cross's clock and the camera) · lib/star/aerialMoves.ts (setTestAerialMove) · scripts/aerial/control-measure.mts · tests/star/airControl.mts · docs/plans/AERIALS_OPTIONS_2026-11-28.md",
  },
  "/star-live-chances-dev": {
    title: "Live chances",
    what: "Chances where the last pass is still coming to you: time the strike as it arrives. On this page only; the game is unchanged unless the switch is on in Settings → Updates.",
    buttons: [
      { group: "Switches", items: [
        ["Live: On / Off", "On: the pass keeps coming and you time the swing. Off: the game as now (the ball waits at your feet)."],
        ["With build-up / No build-up", "With: the chance's real build-up plays first. No: a made-up pass from the nearest team-mate."],
        ["Kick screen: On / Off", "On: letting go is the moment you meet the pass, then the normal kick screen opens: tap where on the ball (sides curl, bottom chips, top drives). Off: letting go is the kick."],
        ["After a chance: a new one / the same one, live", "What plays when a chance ends: the next chance, or this one again from its build-up. Never a still copy."],
        ["Every kind / a kind", "Which chances to play. Penalties, free kicks, corners, headers and volleys are never live."],
      ] },
      { group: "Play it", items: [
        ["Next chance", "The next chance the match serves."],
        ["↺ Again", "The same chance again."],
        ["The ring on the grass", "Where you meet the pass. White: not yet. Yellow: in reach. Green: sweet."],
        ["Drag, then let go", "Aim from the ring. Letting go is the swing."],
        ["Quick flick from the ring", "Your one touch per chance, the way you flick (longer = heavier). Run onto it and finish. In a one-on-one the keeper rushes you: round him and he is beaten, at him and he smothers it."],
      ] },
      { group: "Your stats", items: [
        ["Technique / Pace / Vision / Power sliders", "Pretend to be any player. Technique: the clean zone, early reach, how clean your touch is. Pace: late reach and your run after a touch. Vision: how much time and slow motion you get. Power: the strike."],
        ["A young player (45) / Good (70) / World class (92)", "All four stats at once."],
        ["From the stats / By hand", "From the stats is how the game plays. By hand opens the dials below, over the stats."],
      ] },
      { group: "Dials (By hand only)", items: [
        ["Time for the pass to reach you", "Real seconds from the hand-over to the ball at your feet."],
        ["Slowest slow motion", "How slow the pass may run to give you that time."],
        ["Sweet zone / Reach (early) / Reach (late)", "The metres either side of the spot for a clean strike, and how far you can still reach it."],
        ["Roll slows by", "How fast a missed ball slows."],
        ["Reset to the game's", "Back to the numbers the game uses."],
      ] },
    ],
    saving: ["Nothing. The switch and dials live on this page only and reset when you leave."],
    inGame: ["Only when \"Live chances\" is on, on that phone (off by default): Settings → Match (admins) or Settings → Updates. In the game the timing comes from your real stats (tired legs count), never this page's sliders."],
    dev: "app/star-live-chances-dev/page.tsx · lib/star/liveChance.ts (plan, ball, swing read; setLiveTest) · components/star/CanvasMatch.tsx (stepLive, liveSwing, liveMiss, startLiveMadeUp) · tests/star/liveChance.mts · scripts/film/live/livecheck.mjs",
  },
  "/star-story-match-dev": {
    title: "Story matches",
    what: "The football of the story mode: seventeen short matches, forty-one kicks, each one a set chance on the real match in 3D. Play a whole match from its kick-off card, or one kick.",
    buttons: [
      { group: "The list", items: [
        ["Play the match", "From the kick-off card to the final score, as the story plays it."],
        ["74' pass: Jamie, pass", "One kick on its own: the minute, its short name, who you are and what kind of kick it is. It stops after that kick."],
        ["You told the referee / You kept quiet", "What you did in the story before the last match of the final. It changes that match's score only (2-2 or 1-1 as it opens)."],
        ["Play it again", "The last match once more. The line above it says how each kick went, as the story will hear it."],
      ] },
      { group: "In the address", items: [
        ["&career=1", "After a kick's address: the same chance as a career match draws it. Add &matchbody=new or &matchbody=old to see the men each way."],
      ] },
      { group: "In a match", items: [
        ["Drag back from the ball, let go", "Aim and power, as in the game. A bad foot swings the arrow about: let go as it comes past where you want it."],
        ["Tap the ball", "Where you strike it. Under it lifts it; a bad foot gets further under than you meant."],
        ["LEFT / RIGHT", "Only where the story gives you the choice. Left is quick and worse; right is your good foot, and somebody comes at you while you wait for it."],
        ["Go again", "Once a match, after a miss: the same kick again."],
        ["Carry on", "On with the match. The story goes on either way."],
        ["Tap a card", "Skips the kick-off card, the cut between two kicks and the final score."],
        ["✕", "Back to this list (on this page only)."],
      ] },
    ],
    saving: ["Nothing. This page puts \"Match view 3D\" on while a match is open and puts your own choice back when you leave."],
    inGame: ["In the story mode, between the scenes."],
    dev: "app/star-story-match-dev/page.tsx · components/star/storyMode/match/ (StoryMatch.tsx, frameTap.tsx, finger.ts) · lib/star/storyMode/match/ (moments.ts the kicks, foot.ts the feet, score.ts the scores, teams.ts, ground3d.ts the grounds) · tests/star/storyMatches.mts (?m=derby1&moment=boo opens one kick)",
  },
  "/star-mss-dev": {
    title: "Mini Soccer Star look",
    what: "The real match in 3D with the Mini Soccer Star shot flow, one switch for each part. The parts that helped are in the game now; the switches change this page only.",
    buttons: [
      { group: "Switches", items: [
        ["As in the game: On / Off", "On: the match exactly as a career plays it, and the switches below wait. Off: the switches below decide."],
        ["Full window: On / Off", "The pitch fills the whole window, as a career match does on a computer, a tablet or a phone on its side. Next chance and Close full window sit at the top left. On an upright phone nothing changes."],
        ["Kick screen: On / Off", "The \"where do you strike it\" screen shows the 3D pitch from the ball, looking down the way you aimed: the goal, keeper and stands past the ball. Off: the old sky picture."],
        ["Slow flight: On / Off", "After the strike the ball travels a little slower (85% speed), so a curl can be seen."],
        ["Ball arc and bend: On / Off", "A shot arcs higher and bends further than a real ball, so the curve reads at a glance. Only the picture changes: the ball comes back onto its real path at the goal line, so every save and goal is the same."],
        ["Keeper dive: On / Off", "The keeper lunges faster and every dive throws him off the ground, flat out. Where he goes and whether he saves is unchanged."],
        ["Defender closes in (slow): On / Off", "While you choose where to hit the ball, the man closing you down keeps coming, in slow motion. If he gets to you before you strike, the chance is lost (tackled or fouled). This page turns defender pressure on."],
        ["Power % and dotted fan: On / Off", "While aiming, the power shows as a number at the arrow's tip and a dotted fan shows how wide the shot can go."],
        ["Coach hints: On / Off", "A bubble tells you what to do (aim, then where to tap on the ball) for your first three chances, with a pointing hand."],
        ["Clear / Rain / Snow", "Weather drawn in the 3D pitch. The match itself is not changed."],
        ["Target bar, Rewind, Share, Save picture", "Three chances make a match: two goals win, one draws. After a miss you can Rewind (two a match). After a goal you can Share or Save a picture of the goal moment. All on this page only."],
        ["Kick feel: On / Off", "As you strike: a low thump (when match sound is on), a very short freeze, a small camera shake and a spinning ball. Results are unchanged."],
        ["Celebration finish: On / Off", "After a goal the camera cuts to the crowd as the celebration ends. Winning the three-chance match shows MAN OF THE MATCH."],
        ["Swerve trail: On / Off", "A white line stays in the air behind a fast ball, so a curl is easy to see."],
        ["Goal moment: On / Off", "On a goal: the posts glow, a word sits above the net (Curve Goal, Lob, Screamer, Tap-in or GOAL) and confetti falls."],
        ["Celebration close-up: On / Off", "After you score, the camera comes in on you while you celebrate, then eases back."],
      ] },
      { group: "Play it", items: [
        ["Every kind / a kind", "Which chances to play. Penalties, corners and throw-ins are left out; free kicks are in."],
        ["Next chance", "The next chance the match serves."],
        ["↺ Again", "The same chance again."],
        ["Drag, then let go", "Aim from the ball and let go, as in the game."],
      ] },
    ],
    saving: ["Nothing. The switches live on this page only and reset when you leave. This page puts \"Match view 3D\" on while it is open and puts your own choice back when you leave."],
    inGame: ["In the 3D match: the game camera, the full window, the kick screen, the swerve trail, slow flight, the camera shake and ball spin, the keeper's quicker dive, the glowing posts and confetti, the celebration close-up and the coach's lines for your first three chances. Not in the game: the target bar, Rewind, Defender closes in, the bigger arc and bend, the power number and dotted fan, this page's weather, the celebration finish and the word above the net."],
    dev: "app/star-mss-dev/page.tsx · lib/star/style3d/mss/ (flags.ts the switches and MSS_GAME, what the game has on; ribbon.ts and fx.ts the drawing, shotKind.ts the word, celebCam.ts the celebration close-up) · lib/star/style3d/gameCam.ts (the camera) · components/star/Match3DLayer.tsx (the full window)",
  },
  "/star-weather-dev": {
    title: "Weather and pitch",
    what: "Try wind, rain and a bad pitch on the real ball before any of it goes into the game. The real game is unchanged.",
    buttons: [
      { group: "The day", items: [
        ["☀️ Clear / 💨 Windy / 🌧️ Rain / ⛈️ Heavy rain", "The weather. Rain: the ball skids on after a bounce and rolls further. Heavy rain: a slow, wet pitch."],
        ["The wind circle (tap a dot)", "Where the wind blows to. Up is towards the goal you attack. The yellow arrow shows it; longer = stronger."],
        ["Wind slider", "Wind speed, 0 to 20 m/s (a breeze is about 5, a strong wind 10, a gale 17)."],
        ["A club's home pitch…", "Sets the pitch to that club's own pitch: Premier League perfect, small lower-league grounds poorer."],
        ["Pitch slider", "Pitch quality by hand, very poor to perfect."],
        ["Normal / ☀️ Dry spell", "A dry spell bakes a bad pitch: less bounce, slows fast, at worst the ball stops dead. No effect on a perfect pitch."],
        ["Tame (recommended) / Harsh (first build)", "How hard a bad pitch is on the ball. Tame: it runs almost as normal, then grabs and stops at a crawl (14 in 100 normal passes die short on the worst dry pitch, 6 on a clear day). Harsh: the first build (87 in 100 die short), to compare."],
        ["Pre-match line", "What the pre-match screen would say, e.g. \"Pitch: poor, dry\". Shown on this page only."],
      ] },
      { group: "Shot and pass lab", items: [
        ["Ground pass / Driven shot / Lofted pass / Long ball", "Which strike to fly."],
        ["Clear | These conditions", "The same strike from above on a clear day and in your conditions, at the same scale. White = in the air, yellow = rolling, red dot = first bounce, dashed = the clear day. The wind arrow sits on the side the ball is not blown to."],
        ["Side picture", "Height against distance: dashed clear, yellow now."],
        ["Measure 200 of each", "Flies 200 of every strike (slightly different each time) and shows the average change against clear."],
        ["Ball: Old / New", "Which ball the lab uses. It starts on the ball your Settings use."],
      ] },
      { group: "Play it", items: [
        ["▶ Play it", "Plays chances from the real match in the conditions above."],
        ["■ Stop", "Stops the match. Change a dial, then Play again."],
        ["← (top left)", "Back to the Match group page."],
      ] },
    ],
    saving: ["Nothing. The dials live on this screen only and reset when you leave."],
    inGame: ["Nowhere yet. The career still plays in its own weather (clear, windy, rain, heavy pitch) with no direction to the wind and no club pitch. Moving this into the game is a later decision for Leo and Harry."],
    dev: "app/star-weather-dev/page.tsx · lib/star/weatherLab.ts (dials → conditions, the lab) · lib/star/pitchWeather.ts (wind, skid, grab) · lib/star/pitchQuality.ts (each club's pitch) · tests/star/weatherFingerprint.mts (proof the real ball is unchanged) · scripts/weather/measure.mts",
  },
  "/star-tournament-dev": {
    title: "Tournaments",
    what: "Draw and play a whole Euros or World Cup in seconds, on the real tournament code.",
    buttons: [
      { group: "Page", items: [
        ["European Championship / World Cup", "Which tournament to draw."],
        ["Your nation (box, with its flag)", "The nation you play for; it says if they did not qualify."],
        ["New draw", "A fresh draw of the groups."],
        ["Play matchday 1–3", "Plays the next round of group games."],
        ["Play to the final", "Plays every match left, through the knockouts, to a winner."],
        ["Reset", "Back to the draw."],
        ["← (top left)", "Back to the Real data group page."],
      ] },
    ],
    saving: ["Nothing. It reads and writes only this screen."],
    inGame: ["The same tournaments a career plays in international football."],
    dev: "app/star-tournament-dev/page.tsx · lib/star/tournament.ts",
  },
  "/squad-builder": {
    title: "Dream XI builder",
    what: "Build a dream XI in any formation. An old test: no game uses it yet.",
    buttons: [
      { group: "Page", items: [
        ["Formation", "Picks the shape of the team."],
        ["Drag a player", "Puts him in a position."],
      ] },
    ],
    saving: ["This browser only."],
    inGame: ["Nowhere yet. Kept for a possible Dream XI game."],
    dev: "app/squad-builder/page.tsx · components/SquadBuilder.tsx",
  },
  "/admin/videos": {
    title: "Videos",
    what: "Record your screen and voice here. When you stop, the recording saves itself for the team (kept 30 days, no Google needed) with a line to paste to Claude, and a copy goes to your Drive if Drive is connected. Admins also get Live share, the same one as on the Admin home, with everything that was said under it.",
    buttons: [
      { group: "Record", items: [
        ["🔔 Inbox (top right)", "The patch notes you haven't read yet, from 20 Oct 2026 on (older ones never show), newest first, plus notes under a patch note that @ you (Mentions). The red number is how many. Tap a patch note: it opens and counts as Read and understood. Tap a mention: that version opens with its notes showing. ✓ marks one read without opening it; Mark all read clears the list. Only Harry, Mikey and Leo see it."],
        ["Harry / Mikey / Leo", "Who is recording. Goes in the file name. Remembered on this device."],
        ["What is it about?", "A few words for the file name, e.g. keeper dive feels slow."],
        ["Record screen", "The browser asks which screen, window or tab to share. Pick the game. Your voice records too if the microphone is on."],
        ["Microphone", "On = your voice is in the recording. The browser asks once."],
        ["Stop", "Ends the recording and saves it by itself: first to team storage (nothing to connect, works for everyone), then a copy to your Drive if Drive is connected on this device. The browser's own Stop sharing bar does the same."],
        ["● Recording 12:34 · Stop (bottom of every page)", "While you record you can leave this page: the recording keeps going on every admin and test page, and this pill shows how long it has run. Stop ends it from anywhere. After Stop it says Saving · 40% / Saved; tap it to come back here. A full reload of the page (F5, or typing an address) still ends a recording: the browser stops sharing."],
        ["Connect Drive", "Only shown if team storage is not connected on this site (then Drive is the only place to save). Google asks once on this device to let the site add files to your Drive. After that, each recording saves itself. Google gives the site a key for one hour at a time: within the hour nothing asks; after it, pressing Stop (or Save to Drive) gets a fresh key from Google without the Allow box. The box only comes back if Google needs it (signed out of Google, or access removed)."],
        ["Recorded on your phone? Upload the file", "Pick a video from this device; it saves to team storage the same way a recording does."],
      ] },
      { group: "After a recording", items: [
        ["Copy for Claude", "Copies \"Watch this recording: <link>\" to paste into a Claude chat. The link is a Knowitball link that works for Claude with no sign-in, for as long as the recording is kept."],
        ["Also save to Drive", "Small button, shown when the recording is saved but there is no Drive copy. Puts a second copy in your own Google Drive; Google asks to allow it the first time on this device. Nothing nags you to do this."],
        ["Save again", "Shown only if saving to team storage failed (for example the connection dropped). Tries again."],
        ["Save to Drive", "Shown instead of Also save to Drive when the recording is not in team storage."],
        ["Open in Drive ↗", "The copy in your Drive, once it is there."],
        ["Send to Marketing", "Admins only. Puts the recording into the Marketing tab's private video storage (the Uploads page), not linked to a card, ready to open in the editing suite. Limits: 500 MB a recording (the Uploads page itself takes up to 4.9 GB a file)."],
        ["Open in Studio", "Shown once Send to Marketing has finished: opens the recording in Marketing → Studio."],
        ["Download", "Saves the video to this device instead."],
        ["Open the Breakdowns folder ↗", "Harry's Drive folder where every breakdown is saved."],
      ] },
      { group: "Recent recordings", items: [
        ["kept 30 days", "Not a button. Every recording is deleted 30 days after it was saved, by itself, unless its Keep is on. Each row says how many days it has left."],
        ["Play", "Plays that recording right there. Close shuts it."],
        ["Copy link for Claude", "Copies \"Watch this recording: <link>\" for that recording."],
        ["Keep", "On = this recording is never deleted. Off = it goes 30 days after it was saved (at once, that night, if it is already older). Anyone on the team can switch it."],
      ] },
      { group: "Live share (admins only)", items: [
        ["Start live share", "The browser asks which screen, window or tab to share, then for the microphone. Use Chrome or Edge on a computer. From then on, talk: say \"Claude, …\" (or \"… Claude?\", or \"Jarvis\") and it answers out loud. Straight after an answer you can go on without its name. Say \"stop\" to cut it off. It only watches and talks; it can't click on your computer."],
        ["Copy for Claude", "Copies one line. Paste it into a new Claude chat. That chat makes the changes you ask for out loud, says when each is done and shows you a picture. It puts one on the live site only when you say \"push it live\". Say \"plan\" and it writes up the whole session. Talking works without this chat; changes don't."],
        ["The changes under it", "Every change you asked for, and where it is: passed on, being made, made (not live yet), live, or stuck."],
        ["Or type to Claude / Send", "A typed line, as if you had said it. It is always answered."],
        ["● Live · Stop (bottom of every page)", "The share keeps going when you move to another page of the site: this pill shows it, and Claude's last answer with its picture for a few seconds. Reloading the page ends it, so the browser asks first."],
        ["Stop", "Ends the share. The browser's own Stop sharing bar does the same. It ends by itself after an hour."],
        ["Delete", "Shown after Stop. Deletes every picture and every line of that share."],
        ["What was said", "Not a button. The last eight lines, yours and Claude's."],
        ["Settings", "Who is sharing, the microphone (Hear me), whether it answers out loud (Talk back), which of your computer's voices it uses (Hear it plays it), this month's spend, and the page where the team can watch."],
      ] },
    ],
    saving: [
      "Team storage first: Cloudflare R2, private, folder recordings → harry / mikey / leo, named date-what-length. The video goes from your browser straight to storage, not through the site. Shared with everyone on the team: it shows under Recent recordings on every device. Nothing to connect.",
      "Kept 30 days, then deleted by itself once a night, unless Keep is on. Keep is an empty marker file beside the recording. Limits: 500 MB a recording, 40 recordings and 5 GB a person a day.",
      "That person's Claude chats break a new recording down the next time they are messaged, without pasting anything (scripts/hooks/recordings-hook.mjs). The link for Claude needs no sign-in: anyone who is handed the link can watch that one recording while it exists.",
      "The Drive copy (only when Drive is connected): your own Google Drive, folder \"Knowitball screen recordings\" → a folder for whoever is picked under Who is recording (the site makes them the first time), named \"date · who · what it is about (length)\". The file is set to \"anyone with the link\" so Claude can fetch it. You can move the main folder anywhere in Drive; the site still finds it.",
      "The Drive copy goes from your browser straight to Google. Only a recording that reached Drive but NOT team storage has its name and link kept by the site (dev_recordings table; needs dev_recordings.sql run once).",
      "Drive needs NEXT_PUBLIC_GOOGLE_CLIENT_ID on the site. Without it there is no Drive copy; team storage still works.",
      "Drive's one-hour key and a note that Drive was allowed are kept in this browser only (nothing on the server).",
      "Send to Marketing: the file goes from your browser straight into the Marketing video storage (Cloudflare R2, private). It needs the R2 settings in Vercel; without them it says \"Storage not connected here\".",
      "Live share: once a second, when the screen changed, a small picture (720 px wide) goes to public storage (tierlist-images → live/<code>/), with what was said (transcript.json), how it is going (state.json) and what your Claude chat said back (say.json, with its pictures). The newest 300 pictures (about 5 minutes) are kept, and the one that goes with each thing you said. No table. Anyone with the code can open them while they exist; Delete removes them all.",
      "Claude's side: npx tsx scripts/live-watch.mts <code.key> stays silent while you play and talk, and wakes the chat only for a change you asked for, for \"plan\", and at the end. The key in the pasted line lets that chat talk back into that one share, nothing else. scripts/live-ship.mjs puts a change on the live site: only that change, on top of the newest live version, after the checks.",
      "Talk back: your question, up to 4 pictures (one is a film strip of the last few seconds) and the last lines said go to the AI service with the Team room's key. Nothing of it is kept except the month's spend, one row in team_bot_posts (live-tally). Its own limit is £5 a month (TALK.capGbp in lib/liveTalk.ts).",
    ],
    inGame: ["Nowhere."],
    needs: [
      "Team storage needs the four R2 settings in Vercel (the same ones Marketing uploads use). Without them the page falls back to Drive or Download and Recent recordings says storage is not connected.",
      "The 30-day clean-up needs CRON_SECRET in Vercel (the nightly backup needs it too). Without it nothing is ever deleted.",
      "Live share needs SUPABASE_SERVICE_ROLE_KEY on the site (it is there for the other admin uploads). Without it, Start shows \"the site has no storage key\".",
      "Talk back needs ANTHROPIC_API_KEY in Vercel (the same one the Team room bots use). Without it the switch is greyed out and says so.",
    ],
    dev: "app/admin/videos/* (RecordingsList.tsx = Recent recordings) · components/admin/recorder/RecorderProvider.tsx (the recording itself, mounted once in app/layout.tsx, and the pill) · lib/recording.ts (recorder, Drive upload and kept key, names; tests/star/recording.mts) · lib/recordings/{store,server,client}.ts (R2 keys, the link token, 30-day rule; tests/star/recordingStore.mts) · /api/dev-recordings (GET list, POST Drive-only note) + /upload, /upload/done, /keep, /watch (the link for Claude: redirect to a one-hour signed R2 link), /claim + scripts/hooks/recordings-hook.mjs (auto-read) · /api/cron/recordings (clean-up, vercel.json) · docs/r2-layout.md · the breakdown: scripts/screen-video/, .claude/skills/screen-video/SKILL.md · Live share: components/admin/live/* (panel, pill, LiveShareProvider in app/layout.tsx), lib/liveShare.ts (pure; tests/star/liveShare.mts), lib/liveShareBrowser.ts, lib/liveShareStore.ts, lib/livePass.ts, /api/admin/live-share (+ /say, the build chat talking back) · Talk back: lib/liveTalk.ts and lib/liveTurn.ts (pure: what was meant for it, when to answer; tests/star/{liveTalk,liveTurn}.mts), lib/liveTalkBrowser.ts, lib/live{Ear,Eye,Voice}.ts, /api/admin/live-share/talk · the chat's side: scripts/live-{watch,where,shot,ship}, scripts/tests-for.mjs",
  },
  "/admin/videos/live": {
    title: "Live share",
    what: "Watch a live share that someone started on the Admin home or the Videos page: the newest picture of the shared screen, what was said, and the changes asked for, every 2 seconds.",
    buttons: [
      { group: "On this page", items: [
        ["(nothing to press)", "It reads by itself every 2 seconds and says Ended when the share stops."],
        ["For a new Claude chat", "The same line that Copy for Claude copies. Paste it into a Claude chat to connect that chat to this share. Only one chat should be connected."],
      ] },
    ],
    saving: ["Nothing. This page only reads the pictures and lines the sharer's browser sends to public storage (tierlist-images → live/<code>/)."],
    inGame: ["Nowhere."],
    needs: ["SUPABASE_SERVICE_ROLE_KEY on the site, as for Live share itself."],
    dev: "app/admin/videos/live/[code]/* · reads <storage>/live/<code>/state.json, transcript.json, say.json, f000001.jpg… (lib/liveShare.ts) · a Claude chat uses scripts/live-watch.mts instead",
  },
  "/admin/team": {
    title: "Team board",
    what: "The Team area. Since 12 Nov 2026 the admin opens on the admin home (/admin), whose Team tile leads here. Board: what Harry, Mikey and Leo are doing (pushes, pull requests, live bars, patch notes). Team room (25 Oct 2026): Slack's layout in our colours, full screen with no admin menu: a channel list on the left (9 preset channels: #general, #ideas, #todo, #bugs, #health, #patch-notes, #connectors, #marketing, #context, plus any you add), the chat in the middle, a thread on the right. Ideas and To-do are channels now (#ideas carries the idea board, #todo the jobs). Patch notes: every version. Testers have no Team area; they go to the game home instead.",
    buttons: [
      { group: "Side menu (Team area)", items: [
        ["Admin home (first line)", "The admin home: a tile for each area and what changed. Admin in the site's top menu, the KIB Admin app and ← on a game's home all open there now."],
        ["Team (lit)", "The Team area, second line of the side menu on every admin page."],
        ["Team board / Team room / Patch notes", "The Team area's views, under Team. Team room opens the full-screen room (old links to Ideas or To-do open it on #ideas or #todo). A red number on Team room = @mentions and private messages for you only; other new messages just show bold inside the room."],
        ["Games: Golden Ball / Website / Studio / Marketing", "Each game's home (its groups and pages). The game tabs across the top do the same; in the Team area none of them is lit. Marketing (our videos) shows for Harry, Mikey and Leo only, never for testers."],
        ["Videos", "How to hand Claude a screen recording."],
        ["← (top left)", "Back to the admin home (it used to leave for the site)."],
        ["« (top of the side menu)", "Folds the side menu to a strip of icons on a computer. » opens it again. On a phone the menu is ☰ Menu, Team first."],
        ["🔔 Inbox (top right)", "The patch notes you haven't read yet, from 20 Oct 2026 on (older ones never show), newest first, plus notes under a patch note that @ you (Mentions). The red number is how many. Tap a patch note: it opens and counts as Read and understood. Tap a mention: that version opens with its notes showing. ✓ marks one read without opening it; Mark all read clears the list. Only Harry, Mikey and Leo see it."],
      ] },
      { group: "Team room: the channel list (left)", items: [
        ["⌂ (top left of the list)", "Back to the admin home (/admin, a tile for each area). Inside the room there is no admin menu, only this."],
        ["« (green, top right of the list) · Ctrl/⌘+Shift+D", "Closes the list so the chat fills the screen. ⌂ » at the top left of the chat opens it again. Remembered on this device (your phone and laptop each keep their own)."],
        ["The list's right edge (grey bar)", "Drag to make the list narrower or wider (180 to 320 px; it starts at 220). Double-click it: back to 220. Remembered on this device."],
        ["🔍 Search ⌘K (or Ctrl/⌘+K anywhere in the room)", "A small box: type a few letters to jump to a channel, a person (their DM) or a message with those words. ↑ ↓ pick, Enter goes, Esc closes."],
        ["🔔 Activity", "@mentions you haven't seen, points waiting on you, new private messages, and replies in threads you wrote or replied in (last 3 days). Red number = how many are for you."],
        ["🔖 Later", "Messages you saved with 🔖. Kept on this device only. ✕ takes one off."],
        ["✓ Tasks", "Opens #todo. The number is your open jobs (typed and pushed)."],
        ["▾ Starred · Channels · Direct messages · Bots", "Tap a heading to fold it (remembered on this device). Starred channels (⋯ → Star) sit at the top."],
        ["A channel", "Opens it. Bold name = new messages there. Red number = messages that @ you (or say @all / @everyone). Nothing else gets a red number."],
        ["+ Add channel", "Type a name, Add. Everyone sees it at once. Needs team_room_v3.sql; until it runs a short note says so in place."],
        ["Direct messages (Mikey / Leo / Harry)", "A private chat with one person: only the two of you can read it (the database's own row rules). Green dot = has the room open now; empty ring = away."],
        ["Bots (Patch bot, Bug bot, Health bot, Today bot, Jobs bot, Claude, Harry bot, Mikey bot, Leo bot, each with a BOT tag)", "The bots that post or answer here, with a line on the last thing each did. Tap one to open THE BOT'S PAGE (not a chat): whether it is really posting, what it does, when it runs, Run now, the last 5 things it did, and its switch."],
        ["Your name (bottom of the list)", "Opens You: your phone/computer buzzes and the message look (Clean or Compact)."],
      ] },
      { group: "Team room: a channel (middle) and a thread (right)", items: [
        ["# name and its topic (top bar)", "The channel you are in. On a phone, ☰ (top left) or a swipe right from the left edge slides the list in over 80% of the screen; ✕, a tap on the dark strip or a swipe left closes it. Its red number = things for you elsewhere."],
        ["H M L 3 · N bots", "Everyone on the team is in every channel; bright faces have the room open now. N bots = bots that post in this channel."],
        ["⋯ (top bar)", "Rename the channel (presets can be renamed, never deleted; needs team_room_v3.sql), Star it (top of the list, this device), or copy a link to it."],
        ["The tabs under a channel's name", "Each channel has its own tabs and opens on its first one (see \"Team room: every channel's own tabs\" below). Messages is always there, so every channel can be talked in. A link to a message opens Messages."],
        ["Messages (no bubbles)", "Face, name and time over the words, full width. A run from one person within 5 minutes shows one face; hover shows the time. Your own messages look the same as everyone else's."],
        ["Hover a message (computer): 🙂 💬 🔖 ⋯", "🙂 react (👍 ✅ 👀 🔥 ❌; needs team_room_v3.sql), 💬 reply in a thread, 🔖 save for Later, ⋯ more. On a phone, tap the message (or ⋯) to show every action in a row under it: React, Reply in thread, Save for later, Pin, Make a task (copies it into your #todo jobs), Copy link, Delete (your own)."],
        ["N replies · last reply 10:04", "The message's thread. Tap it to open the thread on the right (full screen on a phone). Esc or ✕ closes it."],
        ["Also send to #channel (under the reply box in a thread)", "Tick it and your reply shows in the channel too, with a line saying it replied to a thread."],
        ["The thread's left edge (grey bar)", "Drag to make the thread narrower or wider (320 to 560 px; it starts at 380). Double-click: back to 380. Remembered on this device."],
        ["Phone: Home · DMs · Activity · You (bottom)", "Home = the channel you were in (tap it again for the list). DMs = your private chats. Activity = things for you. You = buzzes and look."],
        ["You → Message look: Clean | Compact", "Clean: 36 px faces, 15 px words. Compact: 20 px faces and less space. This device only."],
      ] },
      { group: "Team room: people, status and buzzes", items: [
        ["The dot on a face", "Green = has the room open and used it in the last 10 minutes. Empty ring = away (idle 10 minutes, or the tab hidden or closed). Red with a bar = do not disturb (buzzes paused). Amber = busy on a schedule."],
        ["Hover a face or a name (tap it on a phone)", "After half a second, a little profile: their dot, their status and when it clears, the time for them, their last push, and Message (their DM). On your own: Update status."],
        ["🎬 after a name · back at 5", "Their status emoji (hover for the words). \"back at 5\" = a schedule is on; nothing is expected from them until then."],
        ["You → Update status", "Pick an emoji, type a few words, choose Clear after (1 hour, today, this week, never), Save status. Clear takes it off. Everyone sees it beside your name."],
        ["You → Pause buzzes", "Do not disturb for 30 minutes, 1 hour or until 9 tomorrow: no phone or computer buzz, and your dot is red for the others. Resume ends it early."],
        ["You → Schedules", "A status that repeats by itself: an emoji and words (Uni, Work, Gym), the days (M T W T F S S) and the times. While it is on your dot is amber, your name says back at 5, and buzzes wait (untick Pause buzzes while it's on to keep them). Your schedules are listed under it; ✕ removes one. Up to 8."],
        ["🔔 (a channel's top bar)", "Buzz me for this channel: Every new message, Only @mentions (the start for most channels), or Off (it still goes bold). #bugs starts on Every new message, #health on Only when red. Mute for 1 hour silences it for an hour. A channel that is Off or muted shows 🔕 in the list. Your choice follows you to every phone and computer. Private messages always buzz unless you paused buzzes."],
        ["🔔 → Pop-ups on this computer", "A pop-up on this computer (like WhatsApp) when a message your 🔔 asks for comes in while the admin is open: when the tab is hidden, or you are in another channel. The browser asks Allow notifications? once. With phone notifications on for this computer, the push does it instead (so you never get two), and it also works with the tab closed."],
      ] },
      { group: "Team room: the Patch bot (12 Nov 2026)", items: [
        ["Patch bot's post in #general", "When a new patch note reaches the site, the Patch bot posts it in #general: its title, one line, and it names the two people who did NOT write it (\"@Mikey @Leo please review\"). It posts once, however many times the site is asked. \"posting…\" beside its name = the note is out but the site has not written the post yet (at most 15 minutes, or until one of us opens an admin page)."],
        ["Read and understood (on the post)", "The same tick as on the patch note itself. The three small faces show who has read it."],
        ["Open (on the post)", "Opens that patch note."],
        ["💬 Reply in thread · N replies", "Opens the note's thread on the right (full screen on a phone). Every comment on that patch note lives there, wherever it was typed."],
        ["Copy thread for Claude (top of the thread)", "Copies the version, who wrote it and every comment with its author as tidy text, ending with \"make the changes suggested\". Paste it into your own Claude chat. Nothing is sent anywhere."],
        ["archived (small tag) in #patch-notes", "Once all three have read a patch note (its author counts), its post and thread leave #general and show in #patch-notes. Take a Read and understood back and it returns to #general."],
        ["Comment on vX as you read… (on the patch note page)", "A box under Read by on every patch note. Type, Enter: your comment lands in that note's thread in the Team room and its author's phone buzzes. The line under it links to the thread."],
        ["A bot's page: the switch", "On or off, for everyone. Patch bot, Health bot and Today bot can be switched. Off = it posts nothing (the Patch bot posts what it missed when switched back on). Bug bot and Jobs bot show the switch greyed with the reason: one lives inside the database, the other only shows what is in the jobs file."],
        ["A bot's page: Run now", "Asks the site to do that bot's job this minute, with the site's own key (admins only). The line under the button says what it did, or why it did nothing (\"Nothing to do: every patch note is already announced\"). Pressing it twice never posts twice, except the Health bot, which posts the limits each time, marked \"asked for by Harry\". Jobs bot has no Run now and says why."],
        ["A bot's page: Nudge · Never | After 24 h | After 48 h", "The Patch bot reminds whoever has still not read a patch note, once, in #general. Starts on After 24 h."],
        ["A bot's page: See its posts in #channel", "Goes to the channel that bot posts in."],
      ] },
      { group: "Team room: messages into tasks, / commands, quick links (12 Nov 2026)", items: [
        ["＋ Add as task for Mikey (under your own message)", "Shows under a message of yours that names someone with a job in it (\"@Mikey do the thumbnail by Friday\"). Press it: the words land in Mikey's to-do as a proposal. It then reads ✓ Sent to Mikey's to-do. Nothing is sent until you press it."],
        ["Asked of you · Accept | Decline (top of ✓ Tasks)", "A proposal someone sent you. Accept: it becomes an ordinary job under Given to me. Decline: it is deleted, and it leaves the sender's Waiting for a yes. \"see the message\" opens the message it came from."],
        ["Waiting for a yes (in ✓ Tasks)", "Proposals you sent that have not been answered. ✕ takes one back."],
        ["/show · /today · /todo (faint row above the message box)", "Tap one to start typing it. /today shows one line per person: their status, open jobs and newest job. /today filming clips sets your status until midnight. /todo opens the to-do; /todo buy cones adds a job for you; /todo @Mikey film the replays sends Mikey a proposal. /show is marked soon. A line that starts with a command is never posted in the chat."],
        ["You → Quick links · ＋ Pin a page…", "Pick any admin page: it becomes a button at the top of You. Tap it to open the page; ✕ takes it off. Up to 8."],
      ] },
      { group: "Team room: Dark / Light and the crests (12 Nov 2026)", items: [
        ["☀ / ☾ (beside your name, foot of the list)", "One tap: the Team room's Dark look (Midnight slate) or Light look (Light C: green paper, white cards, a dark green list). Kept on this device. Until you tap it the room follows your phone's or computer's own dark / light setting."],
        ["Me → Dark or light: Auto | Dark | Light", "The same choice with Auto (follow the device) as a third option."],
        ["The small shields (crests)", "Each of us has a club-style crest in our own colour instead of a letter: Harry green with a ball, Mikey blue with a star, Leo violet with chevrons. Each bot has a round badge. They are drawn by the site; there are no profile photos yet."],
      ] },
      { group: "Team room: Me and the Team board tab (12 Nov 2026)", items: [
        ["Me (top of the list; your name at its foot; Me on a phone's bottom bar)", "Your own home in the room: your status, today's check-in, your to-do with proposals, what you are working on (your bars), quick links, schedules, notifications and the look."],
        ["Here | 🎬 Filming | 💼 Work | 🌙 Off | ✎ Set a status", "One tap sets your status for the others. Here clears it. Filming and Work last until midnight. Off pauses your buzzes until 9 tomorrow and shows a red dot. ✎ Set a status opens the full editor (emoji, words, clear after, pause buzzes)."],
        ["Today → Check in", "One line on what you are on today. It is posted as your message in #today and shows in everyone's Today tab. Type again and press Update to change it (your newest line of the day counts)."],
        ["Working on", "Your own current-work bars, the same ones the Team board shows. They come from the progress updates in your Claude chats; there is nothing to type here."],
        ["Notifications → Turn on pop-ups · Turn on phone notifications", "Pop-ups on this computer and buzzes on this phone, each with its own switch. To quieten one channel use the 🔔 in that channel's top bar."],
        ["Turn on notifications? (a box, the first time you open the room on a device)", "Turn on: asks the browser once, then switches on pop-ups for this computer and buzzes for this phone. Not now: closes it. It is asked once per device; change it later under Me → Notifications."],
        ["Team board (second line of the list; Board on a phone's bottom bar)", "The board inside the room (new look 13 Nov 2026). Top strip, Active now: who is live, or who was last and when. One card each: the state beside the name, pushes this week, then current work (in progress with a big %, waiting in amber with who it waits on, done folded to ticked lines: past 3 it shows 2 and +N done), then a slim chart of pushes a day for two weeks with today marked. Waiting on you sits at the top of a card when it is you. The states: Active now = the Team room is open on their device and used in the last 10 minutes (the same green dot as beside names); Working now · via Claude chat = a progress update or a push in the last 20 minutes; otherwise the status they set in Me, or Last active with how long ago (newest of update, push, message), or Away. The dot changes at once; the bars refresh once a minute. The full board (pull requests, every push) is still Admin → Team board."],
        ["Team board → Notes · Add", "A small notes box beside the cards (under them on a phone) for the three of us about the board or the admin, newest first. A note is an ordinary message kept in a quiet channel of its own, so it needs no setup; ✕ deletes your own."],
        ["Phone: Chat · Board · Me · Activity (bottom)", "Chat = the channel you were in (tap again for the list, where Direct messages are). Board = the Team board tab. Me = your home. Activity = things for you."],
      ] },
      { group: "Team room: every channel's own tabs (12 Nov 2026)", items: [
        ["#general: Messages | Pinned", "The team chat with threads; the Patch bot posts each new patch note here. Pinned lists the pinned messages."],
        ["#today: Today | This week | Messages", "Today: one card per person with their check-in for today, or \"Not checked in yet today\". Type your line and press Check in (Update changes it). Typing /today filming the replays in any channel does the same and also sets your status until midnight. This week: a grid, a row a day (Mon to Sun) and a column a person."],
        ["#ideas: Ideas board | Messages", "Type an idea and press + Add idea. 👍 N on a card is the vote: tap to add yours, tap again to take it back (hover shows who). Tap a card to move it between Ideas, Doing and Done or leave a note. By stage | By person changes how they are grouped."],
        ["#todo: Tasks | Messages", "Tasks → Mine: your to-do (add a job, tick, proposals with Accept / Decline). Tasks → Everyone: all three people's open jobs side by side, to look at; each person ticks their own. A row tagged proposal is waiting for that person's Accept."],
        ["#bugs: Open reports | Fixed | Messages", "Players' bug reports as cards (see the #bugs group)."],
        ["#health: Limits | Messages", "Limits: the Health bot's newest morning post as four lines, each with a coloured dot (database, Supabase Storage, Cloudflare R2, last night's backup; green under 75% full, amber from 75%, red from 90% or a failed backup), then History, the last 14 posts with their dots. The link at the bottom opens the Health bot's page."],
        ["#patch-notes: Archive | Messages", "Archive: every patch note since the receipts started, who has read it (bright crests), who it is waiting on, Read and Open. Messages: the posts and threads of the notes everyone has read."],
        ["#marketing: Production board | Messages", "A count of our videos at each of the seven steps (Idea to Posted) and the newest ones not posted yet, then links to the Production board, the Studio and Uploads. The counts are from the board as it was at the last deploy; the live board is the first link."],
        ["#context: Brain | Messages", "A link to the Brain's index on GitHub. Post a fact or ruling as a message; a Claude chat writes the note."],
        ["#connectors, and channels you add", "#connectors is chat only for now (nothing posts there by itself yet). A channel made with + Add channel gets Messages | Pinned."],
        ["An empty channel", "Says in one line what the channel is for and how to use it."],
      ] },
      { group: "Team room: Health bot and Today bot (12 Nov 2026)", items: [
        ["Health bot's post in #health", "Every morning at 08:00 UK: four lines with a coloured dot each (database, Supabase Storage, Cloudflare R2, last night's backup). Green under 75% full, amber from 75%, red from 90% or a failed backup. A red post buzzes whoever's 🔔 for #health allows it."],
        ["Today bot's post in #today (\"What are you on today?\")", "At 09:00 UK, Monday to Friday, it names whoever has not checked in yet. Once a day at most; nothing when all three have checked in, nothing at the weekend, never after 14:00."],
        ["Bug bot's safety net", "Each report is posted by a rule inside the database the moment it is sent. Every 15 minutes the site also looks at the last 3 days of reports and posts a card for any that has none, so #bugs still fills if that rule is ever missing. A report gets one card, never two."],
      ] },
      { group: "Team room: bots you can @, Claude, and a bot each (13 Nov 2026)", items: [
        ["Type @ in the message box: Patch bot, Bug bot, Health bot, Today bot, Jobs bot, Claude, Harry bot, Mikey bot, Leo bot (each with a BOT tag)", "The @ list now offers the bots under the people. Pick one (or type its name) and add your words: \"@Patch bot latest\". Not offered in a private DM: a bot never reads those."],
        ["A bot's answer (\"1 reply\" under your message)", "The bot answers in a THREAD under your message, as itself, within a few seconds. Tap \"1 reply\" to read it. It is worked out by the site from real data. Asked twice it answers once. It never answers another bot, or a message older than 10 minutes. With words it does not understand it still answers: one line of what you can ask."],
        ["@Patch bot 0.137 · latest · last 3 · since Monday · what did Leo ship · free kicks", "The matching patch notes: version, author, date, title, 3 to 5 lines of what changed, and an Open button to the note inside admin. An unknown version: it says so and lists the three newest."],
        ["@Bug bot open · latest · fixed", "The matching players' reports, with a button to #bugs."],
        ["@Health bot limits", "The database, Storage, R2 and last night's backup, read that minute (the same reading as its Run now), as coloured lines in the thread."],
        ["@Today bot who is in", "Who has checked in today and who has not. Asking it in #today is not itself a check-in."],
        ["@Jobs bot mine · Leo", "Your open jobs, or a named person's: pushed jobs and typed ones."],
        ["A bot's page: Ask me", "Tappable examples. Tap one and \"@Bot …\" is put in the message box in #general, ready to send."],
        ["Claude (in the Bots list)", "An AI helper. @Claude with a question in any channel and it answers in a thread. It reads the thread, the channel's last 30 messages, up to 3 matching Brain notes and the 5 newest patch notes, and gives the Brain codes it used or says \"no note yet\". IT ONLY ANSWERS: it cannot change the game, files, tasks or the database. Asked to change something, it says what it would do and that a person must do it."],
        ["Claude's page: Not switched on yet", "Shown until the site has its AI key: one Vercel setting, ANTHROPIC_API_KEY, with the three steps. Until then an @Claude gets that one line as its reply (no error)."],
        ["Claude's page: Spend this month (the bar)", "\"£3.10 of £20.00 this month\". A hard limit of £20 a calendar month: at the limit it replies \"I've hit this month's limit\" and makes no AI call. Also one answer per person every 20 seconds and 60 a day in all. Each answer is costed from the count the AI service returns; every dollar is counted as a pound, so it stops early."],
        ["Claude's page: the switch", "On or off, for everyone. Anyone on the team can switch the shared Claude."],
        ["A bot's page: Ask Claude here (the box at the bottom)", "Your own side room with that bot: type a question, it answers in line. Kept off the channel list but NOT locked: the other two could read it."],
        ["Harry bot · Mikey bot · Leo bot", "One helper each, with its owner's crest in a round bot badge. @Leo bot answers the way Leo asked it to. It is a bot, not Leo: it never accepts a task, approves anything or promises anything for Leo. They use the same AI key and the same £20 limit as Claude."],
        ["A person's bot page: Settings (only its owner can change them)", "The switch; How I should answer (up to 600 characters added to what the bot is told: a preference, never permission to change anything); Where it may answer (tap a channel to leave it out); Hand bigger asks to my Claude: Ask me first | Never. The other two see the same settings greyed."],
        ["This needs Leo's Claude. Send it? · Accept · Decline", "A bigger ask (anything that needs a change to the game, files or database, or that the AI says it cannot do) is NEVER done by the bot. It posts this card in the thread. Only Leo can press Accept or Decline; the other two see \"Waiting for Leo\". Decline: nothing is sent."],
        ["Sent to Leo's Claude · waiting · Copy for my Claude", "After Accept: one job is added to Leo's own to-do (\"🤖 For my Claude: …\"), and the card keeps the text for Leo's Claude chat (who asked what, the thread and its link, and \"wait for my yes before changing anything\"). Copy for my Claude copies it to paste into a chat. The website cannot reach into anyone's Claude account: the job waits until Leo's own chat takes it. When that chat replies, \"Leo's Claude\" appears in the thread and the card says Done."],
      ] },
      { group: "Team room: #bugs (the Bug bot)", items: [
        ["Bug report #N (a card from the Bug bot)", "A player's bug report, posted by itself the moment they send it from the site's feedback form: Title, the Page it came from (tap to open it), From (a signed-in player or not) and What they said. Everyone gets a buzz by their #bugs 🔔 (every message to start with)."],
        ["🤝 Hand to…", "Pick Harry, Mikey or Leo. The card says With Leo, and it becomes a task in their #todo (\"🐞 Bug #N: …\"). Bots join this list once they exist."],
        ["✓ Mark fixed", "Greys the card: Fixed by you, and when. Undo takes it back."],
        ["Open reports | Fixed (tabs)", "Open reports: the reports nobody has marked fixed, newest first, with Open · With me · Fixed counts. Fixed: the ones marked fixed (Undo on a card brings it back)."],
      ] },
      { group: "Chat (and the round button on every admin page)", items: [
        ["Message… @ or #", "Enter sends; Shift+Enter is a new line. Paste or 🖼 adds a picture. Type @ to pick Harry, Mikey or Leo (with phone notifications on, they get a buzz; type @all or @everyone to buzz both of the others); type # and a few letters to pick an admin page (it is added as a card)."],
        ["🔗 (link)", "Adds the page you are on as a card. Here in the Team room (the full chat) it opens the list of pages instead, because \"this page\" would be the chat itself: tap one to add it. Tapping a card in the chat opens that page."],
        ["⌖ (point) · 👉 Point · Shift+X", "Point at part of a page. Drag a box over it (on a phone, scroll there first), write a note, pick who, Send. It posts a card; whoever opens it gets the page scrolled to the box, outlined, with your note, until they press Got it. Shift+X works on a computer when you are not typing."],
        ["A message", "Tap: 🙂 React, ↩ Reply, 📌 Pin (anyone) or Delete (your own). The green tag is the page it was sent from — tap to go there."],
        ["Reply quote", "The grey line at the top of a reply. Tap it to jump to the message it answers."],
        ["Small H / M / L faces under a message", "Who has seen it: bright = it was on their screen in the open chat; faded = not yet. The sender is never shown. Only in #general: the database keeps one seen mark per person, so in other channels it would be wrong."],
        ["Gold edge · @ you", "A message that names you or points something at you."],
        ["@ Waiting on me (in Activity)", "Messages that name you that you haven't seen, and points you haven't pressed Got it on, at the top of Activity in the Team room. Tap one to go to it (its channel, and its thread if it is a reply). The round button shows a gold @ when something is waiting."],
        ["Got it (on a pointed page)", "Marks the point as seen; the sender's card shows your face lit. ✕ closes it without saying Got it."],
        ["Round chat button", "Bottom-left on every admin and test page: Chat | To-do in a box. The red number counts new messages in every channel and DM. \"# general ▾\" picks which channel the box shows (replies show in line there, quoted). 👉 Point starts point mode. Open ↗ goes to that channel in the full Team room (threads, DMs and reactions live there). On a page whose own buttons sit bottom-left (the Manager's office dialogue, the 3D signing) it sits just above them instead."],
      ] },
      { group: "To-do", items: [
        ["Add a job · for me ▾", "Your own job, or pick Mikey or Leo to give them one."],
        ["Tick box", "Done. Ticked jobs fade and leave after a day. ✕ deletes a job typed here."],
        ["from a push · Harry (small green tag)", "A job that arrived by push: a Claude chat added it to the jobs file in the code (team/jobs.json) and pushed its branch. It shows under Given to me for whoever it is for (\"all\" = each of the three) within a minute or two of the push, with no deploy and no SQL. The name is who asked for it. It has no ✕: it lives in the code, so it can't be deleted from the board. Tick it when it's done. To take one off for good, a Claude chat deletes it from the jobs file and pushes."],
        ["Copy prompt", "On a pushed job that has one: copies its prompt, ready to paste into your own Claude chat. Copied ✓ = done. If your browser won't copy, the prompt opens in a box already selected: press Ctrl+C, or hold it and choose Copy."],
      ] },
      { group: "Phone notifications (the 🔔 row at the top of To-do and Chat)", items: [
        ["Turn on phone notifications", "Turns them on for THIS phone or computer: it asks the phone's permission, then sends a test buzz. From then on you get a buzz when someone @'s you (or @all / @everyone), replies to your message, points at something for you, or gives you a job (typed on the To-do or pushed in the jobs file). Never for your own messages. Tapping the buzz opens the Team room on that message, or on the To-do. Each phone and computer is turned on separately (up to 5 per person)."],
        ["On iPhone: Share → Add to Home Screen…", "Shown instead of the button on an iPhone outside the app: iPhones only allow notifications in the KIB Admin app on the Home Screen (iOS 16.4 or newer). Safari → Share → Add to Home Screen → open KIB Admin from the Home Screen → Team → To-do → Turn on phone notifications → Allow."],
        ["Phone notifications: On · Send a test · Turn off", "On for this device. Send a test buzzes your own devices. Turn off stops them on this device only."],
        ["Notifications are blocked for this site", "You (or the phone) said no earlier. Allow notifications for KIB Admin in the phone's settings (on a computer: the browser's site settings), then reload."],
        ["Phone notifications aren't switched on yet (one Vercel setting)", "The site's private key (TEAM_PUSH_PRIVATE_KEY) isn't set in Vercel yet. Nothing breaks: chat and jobs work as before, just with no buzz."],
        ["Several buzzes from one chat", "Grouped: one line per chat thread that counts up (\"+2 more\"), not a pile."],
        ["New patch notes (buzz)", "When a new patch note reaches the site, the other two get one buzz (\"New patch notes from Harry · v0.95h\", or \"3 new patch notes to read\"). Tap it to open the newest. An @ in a patch-note note buzzes that person too."],
      ] },
      { group: "Team tab", items: [
        ["Live on knowitball.co.uk", "Whether the newest version of main finished deploying, how long ago, and what it was."],
        ["N pushes this week (under a name)", "How many times that person pushed to GitHub in the last 7 days, on any branch, from GitHub's own push log (it names who pushed). One push can carry several changes. Other people's work that came in when main was merged is not counted. \"N+ pushes since …\" = GitHub's log (its last 300 events) does not reach back a full week. \"N changes this week\" = the log could not be read, so it counts the changes on their own branch instead. Until 20 Oct it counted only the newest 20 changes on the branch, so it never passed 20 and included work merged in from main."],
        ["Activity · pushes a day", "The same pushes, per day, for two weeks. Days GitHub's log does not reach are left empty and named under the chart (unknown, not zero)."],
        ["A push", "Opens it: the full message, when, which branch, and the patch note it went out in."],
        ["v0.55 (green tag)", "The patch note that push went out in. Grey \"no notes yet\" = not in any patch notes yet."],
        ["View all", "Shows that person's latest changes on their branch (up to 30): their own work only, not work merged in from main."],
        ["A pull request", "Opens it on GitHub."],
      ] },
      { group: "Inside a push", items: [
        ["Open in Patch notes", "Switches to the Patch notes tab on that version."],
        ["Open the full page ↗", "Opens that version's patch notes page on claude.ai."],
        ["See it on GitHub ↗", "The push itself on GitHub."],
        ["The chat that made it ↗", "The Claude chat that made the push. Only its owner can open it."],
        ["Notes", "Leave a note on the push. Its owner gets a red number on Board."],
      ] },
      { group: "Patch notes tab", items: [
        ["Patch-note pictures in Cloudflare (card at the top)", "How far the move of every patch-note picture and clip into Cloudflare is. It moves by itself on the live site every 5 minutes, so there is nothing to press; the bar refreshes every minute. Move faster now speeds it up while the tab stays open. Same card as on /admin/patch-notes."],
        ["Version list", "Every patch note, newest first. Same as /admin/patch-notes, with who has read each one, Read and understood, and notes (which can @ someone and quote lines of the note)."],
        ["N patch notes to read (on a person's card)", "How many patch notes since 18 Oct that person hasn't marked Read and understood (their own don't count). Tap to open the oldest one."],
      ] },
    ],
    saving: [
      "Board: nothing. It only reads from GitHub, through the site, and refreshes every minute.",
      "A bot's answer to an @ is a row the SITE writes with its own key (the team_bot_posts table), never your browser. Your browser only asks the site to answer, the moment your message is sent; the 15-minute timer catches one that was missed. Claude and the three people's bots write nothing but their own reply and the month's running total of spend (rows in the same table). A person's bot's settings are a row there too, and the site checks it is the owner saving. Accept on a bot's card adds one row to the owner's own to-do and nothing else. No new table and no SQL for any of this.",
      "Ideas, chat, to-dos, notes and pins save to the shared database at once and show for the other two within about a second. Admins only.",
      "Pushed jobs (\"from a push\") are read from the code on GitHub: the jobs file on main and on Harry's, Mikey's and Leo's branches, about once a minute. If two branches have the same job, the newer one wins. If GitHub can't be reached, the To-do shows the jobs built into the site at the last deploy.",
      "Ticking a pushed job saves your tick in the shared database (the same to-do table, as your own row), so it shows on every phone and computer you use and the other two can see it. Each person ticks their own: Harry ticking the lag test does not tick it for Mikey. Unticking takes it back.",
      "First visit asks \"Which one are you?\" once and saves it to your account.",
      "Channels and threads are part of the message itself too (\"[#ideas] [re:12] …\" at the front of the text), so they work for everyone with no database change, and every message from before channels is in #general.",
      "Which channels and DMs you have read is kept in this browser (like the old chat's red number). A channel you have never opened here counts from when you last read the old chat.",
      "New and renamed channels, reactions and private DMs save to the shared database at once (supabase/migrations/team_room_v3.sql). DMs: only the two people in one can ever read it, by the database's own row rules.",
      "The Health bot, Today bot and the Bug bot's safety net write rows the same way as the Patch bot (the site's own key, the team_bot_posts table). The Bug bot's check only READS the players' feedback table. A check-in in #today and a note on the Team board are ordinary chat messages (\"[#today] …\", \"[#board] …\"): no new table. Dark / Light is kept on this device.",
      "Bot posts are never saved by anyone's browser. The Patch bot's posts, its reminders and its on/off setting are rows the SITE writes with its own key (the team_bot_posts table), every 15 minutes on a timer and whenever one of us opens an admin page. The jobs bot is drawn from the jobs file the site already reads.",
      "A proposal is an ordinary to-do row whose title starts \"[ask] \": Accept takes the tag off, Decline deletes the row. No new table. Quick links are kept in your own sign-in account's details (like your 🔔 choices), so they are on every phone and computer you sign in on; no table, no SQL.",
      "A comment on a patch note is an ordinary chat message with \"[pn:0.138]\" at the front of its text, so it saves like any message and needs no database change. Moving a post to #patch-notes changes nothing in the database: where it shows follows who has read the note.",
      "Status, do not disturb and schedules save to the shared database (team_status in team_room_v4.sql), one row per person that only that person can change. The 🔔 choices save in your own sign-in account's details (no table), so they follow you to every device. List width, thread width, folded sections, starred channels, Later and the message look are kept in this browser only.",
      "Bug reports: the database itself turns each new row of the feedback table into a Bug bot post (a trigger in team_room_v4.sql); no browser writes it. Hand to… and Mark fixed save to team_bug_marks; Hand to… also adds a to-do for that person.",
      "Replies, @names, page cards and points are part of the message itself, so they reach everyone straight away. Seen faces, Got it and Read and understood need supabase/migrations/team_room_v2.sql; until it runs they are kept on the device that pressed them, and the chat says \"saved on this device only\".",
      "Phone notifications: turning them on keeps this device in your own sign-in account (no new table, no SQL), so only the site can ring it. A device the phone's push service says has gone (app removed, permission taken away) is dropped by itself. A message rings only once, only within 10 minutes of being sent, and only when its sender's phone asks. A pushed job rings each person once, only if it was added in the last day; the site notices it the next time any of the three has an admin page open (it checks once a minute), so a job pushed while nobody is on the site rings when someone next opens it.",
      "Without phone notifications switched on, an @ still shows as a gold @ on the round button and in Waiting on me.",
      "How a push is matched to a patch note: if the push names a version (\"v0.55\"), that one; otherwise the same person's next patch note that went live after the push, up to 4 days later.",
    ],
    inGame: ["Nowhere. Admins only."],
    needs: [
      "Claude, Harry bot, Mikey bot and Leo bot need ANTHROPIC_API_KEY set in Vercel (Settings → Environment Variables, then redeploy). Until then each page says \"not switched on yet: one Vercel setting\" and an @ gets that one line. The other five bots answer an @ with no key at all. The key is read on the server only: never in the code, never sent to a browser.",
      "A job a bot handed on reaches its owner's Claude chat by itself only once the chat hook is switched on (one line in the chat settings file, scripts/hooks/bot-jobs-hook.mjs; it is written but NOT switched on). Until then: the job is in the owner's to-do and the card's Copy for my Claude button copies it.",
      "The Health bot's 08:00 post, the Today bot's 09:00 ask and the Bug bot's 15-minute check all run on the site's timer, which needs CRON_SECRET set in Vercel. Without it: the Today bot and the Bug bot's check still run when one of us opens an admin page; the Health bot posts only when someone presses Run now on its page. The Health bot's real numbers also need supabase/migrations/ops_limits.sql and the R2 keys; a reading it cannot take shows as a grey dot with a Note line.",
      "The Patch bot's 15-minute timer needs CRON_SECRET set in Vercel (the same setting the nightly backup needs). Without it the timer refuses, and the bot still posts when one of us opens an admin page. Its page says which.",
      "GITHUB_TOKEN in Vercel (already set for scenario commits). Without it, or if GitHub refuses it, the board asks without a key (the repository is public): that works about 60 times an hour, and one line on the board says which happened. On a local test build the key comes from the computer running it, not from Vercel, and the line says so.",
      "The live progress bars (\"Now working on\") are step 2: one database file for Mikey to run and a shared password. Until then each card says so.",
      "Ideas, Chat and To-do need supabase/migrations/team_room.sql run once in Supabase. Until then they say so. Pushed jobs need nothing more: no SQL, no new table.",
      "Pushed jobs reach the live board only once the change that reads them is on main (deployed). After that, a push to any of the four branches shows on the live board with no deploy. They use GITHUB_TOKEN like the Board; without it GitHub still answers, about 60 times an hour.",
      "Seen faces, Got it, Read and understood and patch-note notes need supabase/migrations/team_room_v2.sql (PENDING), run after team_room.sql.",
      "Channels' new/rename, reactions, private DMs and bot rows need supabase/migrations/team_room_v3.sql (PENDING, 23 Oct 2026), run once after team_room_v2.sql. Until then: channels, threads, the patch-notes bot and the jobs bot all work; + Add channel, ✎, 🙂 React and Direct messages each show a short \"run team_room_v3.sql\" note.",
      "Phone notifications need TEAM_PUSH_PRIVATE_KEY in Vercel (set once, then redeploy). Until then the 🔔 row says \"aren't switched on yet\" and nothing else changes. No SQL.",
      "Status shared with the others, schedules, and #bugs filling itself need supabase/migrations/team_room_v4.sql (PENDING, 25 Oct 2026), run once after team_room_v3.sql. Until then your status and schedules are kept on your own device only (You says so), and #bugs → Open reports shows a short needs-setup line.",
    ],
    dev: "app/admin/team/* · app/api/admin/team/route.ts · lib/teamBoard.ts · tests/star/teamBoard.mts · plan: docs/plans/2026-10-15/teamboard.md · Team room kit: lib/teamRoom/ (config.ts = settings; extras.ts = replies, @, cards, points, receipts; channels.ts = channels, threads, reactions, DMs, bot posts, counts), components/teamRoom/ (ChatPage.tsx = the channel workspace, chat.tsx = messages + bot posts + composer, roomCounts.ts, PointLayer.tsx, PatchReceipts.tsx), supabase/migrations/team_room.sql + team_room_v2.sql + team_room_v3.sql, tests/star/teamRoom.mts + teamRoomChannels.mts · Demo (local dev, no database): ?teamroom=nov3 shows the screens before team_room_v3.sql · Pushed jobs: team/jobs.json + team/README.md (how a chat adds one), lib/teamRoom/jobs.ts (read GitHub per branch, merge by id, tick rows \"[job:<id>] …\" in team_tasks), app/api/admin/team/jobs/route.ts (cached 60 s), components/teamRoom/PushedJob.tsx, tests/star/teamRoomJobs.mts · Phone notifications (Web Push, web-push 3.6.7): lib/teamRoom/notify.ts (who + what, pure; tests/star/teamRoomNotify.mts), lib/teamRoom/push.ts (this device: permission, subscribe, devices in user_metadata.teamPush; ringAfter / ringNewJobs), lib/teamRoom/notifyServer.ts + app/api/admin/team/notify/route.ts (GET ready; POST rings from the saved row; pushed jobs rung once via app_metadata.teamPushJobs), public/admin/team-sw.js (scope /admin/ only, no fetch handler), components/teamRoom/PushToggle.tsx, keys: TEAM_ROOM.push in lib/teamRoom/config.ts + TEAM_PUSH_PRIVATE_KEY · Bots you can @ (13 Nov 2026): lib/teamRoom/atBots.ts (the sums) · atBotsServer.ts (the hands) · claudeBot.ts (CLAUDE_BOT = model, prices, cap, limits; the gate; the Brain search; tier 2) · claudeClient.ts (the one AI call) · brainBundle.json (made by scripts/brain/bundle-for-site.mjs at build) · POST /api/admin/team/bots { ask | proposal | an AI bot's settings } · /api/dev-bot-jobs/claim and /done · tests/star/teamRoomAtBots.mts · scripts/team-room/at-bots-stills.mjs",
  },
  "/admin/testers": {
    title: "Tester Access",
    what: "Make links that turn a signed-in person into a tester, switch links off, and remove testers. A tester gets the Star Career developer tools and the test pages that only play the game.",
    buttons: [
      { group: "Links", items: [
        ["Who it's for (optional)", "A short note so you remember who the link went to. Only admins see it."],
        ["New tester link", "Makes a new link like knowitball.co.uk/tester/K7Q2XM. Send it to your tester."],
        ["Copy link", "Copies that link, ready to paste into a message."],
        ["Switch off / Switch on", "A switched-off link stops working. People who already used it stay testers — use Remove for that."],
        ["On / Off (tag)", "Whether the link works right now. \"Used N times\" is how many people became testers with it."],
      ] },
      { group: "Testers", items: [
        ["Remove", "Takes tester access away from that person. It asks first. An admin who is also a tester stays an admin."],
      ] },
      { group: "What the tester sees", items: [
        ["The link", "Signed out: \"Sign in with Google\", then they come back to the link. Signed in: one button, \"Become a tester\". Opening the link alone changes nothing."],
      ] },
    ],
    saving: [
      "Shared, at once. Links are kept in the Supabase table tester_links; who is a tester is the is_tester mark in user_roles. There is no Save button.",
      "Only admins can make or change links, through the site's server. Nobody can write either table from their own browser.",
    ],
    inGame: [
      "A tester sees Road to the Golden Ball → Settings → Developer tab (add money and coins, max skills, skip ahead, switch club, captain, reputation, fame, happiness, unlock training). Goal Replays stays admins only.",
      "A tester can open every page marked for testers on the admin home (/admin/star), which shows a tester only those pages. Pages that save or commit shared things stay admins only.",
      "Any career a developer tool is used on is marked \"Tester save\" in its Settings, for good.",
      "Testers never get admin pages or anything that changes what other players see.",
    ],
    needs: [
      "Nothing: tester_access.sql has been run (5 Oct 2026).",
    ],
    dev: "app/admin/testers/ · app/api/admin/testers/route.ts · app/tester/[code]/ · app/api/tester/claim/route.ts · lib/testerLinks.ts · lib/roles.ts · lib/admin.ts (roleOf, isTester) · lib/useIsAdmin.ts (useIsTester) · components/TesterOnly.tsx · lib/star/godMode.ts",
  },

  "/admin/launch": {
    title: "Launch",
    what: "Who is playing, the one switch for the launch (Live, Coming soon, Closed beta, Open beta), the app links, and the beta queue. Only Road to the Golden Ball is ever locked; the other games stay open. Admins and testers can always play.",
    buttons: [
      { group: "The numbers", items: [
        ["Playing now / Played today / Played this week", "How many cloud saves were written in the last 15 minutes, 24 hours and 7 days. The game saves as you play, so the first one is who is playing now. A player with two save slots counts twice."],
        ["Let into the beta / In the queue / Email list", "Accounts let in by a wave or a code, accounts waiting, and people who only left an email."],
        ["Refresh", "Reads every number again."],
      ] },
      { group: "The switch", items: [
        ["Live / Coming soon / Closed beta / Open beta", "Tap one to move the whole site to it. It asks first. The green one marked \"On\" is the position now."],
        ["What each position does", "Opens the full list of what the home page and the game do in each position."],
        ["Places in the next wave + Save", "The number the home page shows in Coming soon and Closed beta (\"25 places in the next wave\"). It only changes the words; the wave you open still uses Wave size below."],
      ] },
      { group: "The page people land on", items: [
        ["Coming soon row / Closed beta row", "Which page the home shows in that position: The trailer or One kick at random (a new roll about once a minute), The tunnel, The trailer, One kick, or today's page. One tap saves it. The green one marked \"On\" is the page now. It never moves the switch."],
        ["Look at one", "Opens a page in a new tab at any time, whatever the switch says. At the bottom of it you can change to another page or to the Coming soon words."],
      ] },
      { group: "App links", items: [
        ["iPhone app / Steam", "Paste the link (it must start with https://). In the beta that is the TestFlight link or a Steam playtest link; after launch, the store page. Empty = the home says \"Coming soon\"."],
        ["Save app links", "Saves both boxes. The home page's Get the game follows within about a minute."],
      ] },
      { group: "The beta queue", items: [
        ["In the queue / Let in / Founding Players / Want news", "How many accounts are waiting, how many have been let in, how many are Founding Players (the first 100 let in), and how many ticked \"Also send me Knowitball news\"."],
        ["Joined from", "How many accounts joined from today's page, from /beta and from each of the four pages. Joins made before 28 December 2026 through Google were all filed under /beta."],
        ["Wave size", "How many people the next wave lets in. 25 to start."],
        ["Open next wave (N)", "Lets the next N people in the queue in at once. It asks first. They can play straight away, and they get an email and a \"You're in!\" notice on the site."],
        ["Next in line", "The ten people the next wave would let in, in order, with any places they gained from friends."],
        ["Waves opened", "Every wave so far: its number, how many it let in, and when."],
      ] },
      { group: "Beta codes", items: [
        ["Who it's for (e.g. creator: X)", "A short note so you remember who the codes went to. Only admins see it."],
        ["How many codes", "The number box next to it: how many codes to make at once (up to 200)."],
        ["Make codes", "Makes that many one-use codes and shows them in a green box."],
        ["Copy all", "Copies the codes you just made, one per line."],
        ["Copy", "Copies one code."],
        ["Switch off / Switch on", "A switched-off code stops working. Someone already let in with it stays in."],
        ["Ready / Used / Off (tag)", "Ready = not used yet. Used = it has had all its uses. Off = switched off."],
      ] },
    ],
    saving: [
      "Shared, at once: the position is kept in the Supabase table site_settings (row launch_mode). There is no Save button for the switch.",
      "The page people land on: shared, at once, in the same table (rows home_page_coming_soon and home_page_closed_beta; no row = The trailer in Coming soon, One kick in Closed beta).",
      "App links: shared, saved by \"Save app links\", in the same table (rows app_link_app_store and app_link_steam).",
      "The numbers are only read, never saved. In Supabase they are in star_careers (updated_at), beta_queue and beta_signups, and in one row in the view launch_numbers once supabase/migrations/launch_numbers.sql is run.",
      "The home page and the game's lock follow within about a minute (they re-read the switch at most once a minute, so the site stays cheap to run).",
      "The queue: shared, at once, in the Supabase tables beta_queue (one row per account) and beta_waves (one row per wave). Opening a wave can't be undone from this page.",
      "Codes: shared, at once, in the Supabase table beta_codes.",
      "Letting people in (a wave or a code) also sends each of them an email (needs RESEND_API_KEY in Vercel; without it no email goes and the green line says so), a Discord DM and the Beta role if they linked Discord, and for a wave one post in #announcements.",
    ],
    inGame: [
      "Home page's first screen: Live says Play now (no Beta chip, no beta box). Coming soon and Closed beta show the chip, how many places the wave has, and the Sign in with Google to join the queue button right there. Open beta says Open beta: play now, and a beta box says Sign in and play.",
      "With a page picked under The page people land on, the home page and the locked game show that page instead of today's. Each also has its own link (/beta/tunnel, /beta/trailer, /beta/kick), which goes to the home page once the game is open to everyone.",
      "A Discord button sits beside Home and All games on the home page, in every position.",
      "Road to the Golden Ball: Coming soon locks it for everyone but admins and testers. Closed beta lets in only players let in by a wave or a code. A locked player sees the home page itself, in that position's words (Harry, 5 Dec 2026).",
      "Get the game on the home page: each store with a link is a button (Get the beta app in the three beta positions, Get it here in Live); without a link it says Coming soon.",
      "/beta: signed out, \"Sign in with Google to join the queue\" (the email box is underneath as a fallback). Signed in: \"You're number N\", your invite link, \"Have a beta code?\", and once let in \"You're in! Play now\".",
      "Someone just let in sees a green \"You're in the beta!\" notice once, on any page of the site.",
      "Discord: /link connects a player's Discord to their account (a one-time link to /beta/link). /code shows their place, or \"You're in!\"; /code CODE uses a beta code. Linked players get the Beta role (and Founding Player) when they're let in.",
    ],
    needs: [
      "supabase/migrations/site_settings.sql must be run (PENDING). Until then the page shows a red line, the switch can't move, and the site uses the Vercel setting NEXT_PUBLIC_LAUNCH_MODE, or Live when that is unset.",
      "supabase/migrations/beta_queue.sql must be run (PENDING). Until then /beta only keeps emails, and in Closed beta only admins and testers can play.",
      "supabase/migrations/beta_codes.sql must be run after it (PENDING). Until then codes can't be made or used.",
      "Email: RESEND_API_KEY (a secret) and the knowitball.co.uk domain checked in Resend. BETA_EMAIL_FROM is optional (default Knowitball <beta@knowitball.co.uk>).",
      "supabase/migrations/launch_numbers.sql (PENDING, optional): adds the launch_numbers view so the same numbers show in Supabase. Nothing breaks without it.",
      "Discord: supabase/migrations/discord_links.sql (PENDING), DISCORD_BOT_TOKEN and DISCORD_LINK_SECRET (both secrets) in Vercel, and the bot's Interactions Endpoint URL set to knowitball.co.uk/api/discord/interactions after the deploy. Without them /link and /code say they aren't ready, and nobody gets DMs or roles.",
    ],
    dev: "app/admin/launch/ · app/api/admin/launch/route.ts · app/api/admin/beta/route.ts · app/api/beta/* · lib/beta/server.ts · lib/beta/queue.ts (pure) · lib/beta/gate.ts · lib/beta/launchMode.ts (pure) · lib/beta/launchModeServer.ts (60 s cache, tag launch-mode) · middleware.ts (the game's lock) · components/home/PublicHome.tsx · components/home/lock/ (the four pages) · app/beta/[page]/page.tsx",
  },

  "/admin/fans-fc": {
    title: "Fans FC",
    what: "Run Fans FC, the club our followers control: each day one vote, one match and one video. Players see it at /fans-fc.",
    buttons: [
      { group: "Today", items: [
        ["▶ Play today's match", "Plays today's match once. It asks first. The score comes from the same sim our career game uses for matches nobody plays, so the squad strength and the opponent's level decide it. Scorers are picked from the approved names. The rest of the league's games that day are played too. The result is final and shows on /fans-fc straight away."],
        ["Start day N →", "Moves the club to the next day. Only works once today's match is played. Today's vote and result stay on the page as history."],
      ] },
      { group: "Vote", items: [
        ["Question / Options", "Type the day's question and 2 to 6 answers, one per line."],
        ["+ Add today's vote", "Puts the question on /fans-fc for today. Followers vote in the TikTok comments or a Discord poll; nothing is counted here."],
        ["(the dots next to each option)", "Pick the option that won."],
        ["Where it came from", "A short note shown under the vote, e.g. \"TikTok, most-liked comment (4.1k likes)\"."],
        ["Save winner", "Shows the winner on /fans-fc with a tick."],
        ["Reopen", "Takes the winner off again."],
        ["Delete", "Takes the vote off the page (for a typo). It asks first."],
      ] },
      { group: "Squad", items: [
        ["Waiting for a check", "Names followers asked for with /join-squad on Discord. They do NOT show on /fans-fc until someone approves them."],
        ["No. (box)", "The shirt number. Two approved players can't share one."],
        ["✓ Approve", "The name shows on /fans-fc at once and can score goals."],
        ["Save number", "Changes an approved player's shirt number."],
        ["✕ Remove", "Takes the name off the page at once. It asks first. That Discord account can then ask again with a new name."],
        ["Removed (N)", "Opens the list of removed names; you can approve one again from there."],
      ] },
      { group: "Club", items: [
        ["Club name", "Empty = the page says \"Name TBD — vote on TikTok\". Type the name once the Day 1 vote is decided."],
        ["Kit colour / Second colour", "The crest and the shirt numbers use these."],
        ["Crest", "Pick one of three drawn shapes."],
        ["League name", "The name shown over the table."],
        ["Squad strength", "How good the squad is on the game's rating scale. The league's other clubs are 46 to 54. Higher = more goals and wins."],
        ["TikTok link", "Where the Follow on TikTok button goes. Empty = the button says \"link soon\" and goes nowhere."],
        ["Save club", "Saves all of the club boxes at once."],
      ] },
      { group: "Table", items: [
        ["Table", "The league so far, worked out from every match played. Fans FC is the green row."],
      ] },
    ],
    saving: [
      "Shared, at once: everything saves straight into Supabase (tables fans_fc_club, fans_fc_votes, fans_fc_squad, fans_fc_matches). There is no separate Save for the whole page.",
      "A played match can't be undone from this page.",
      "Squad names come in from Discord (/join-squad) as \"waiting\". Discord ids are kept but never shown on the public page.",
    ],
    inGame: [
      "/fans-fc: the club, Day N, today's vote, the latest result and its goals, the table, the approved squad (names only) and the Discord and TikTok buttons. It is open in every launch mode.",
      "The home page's More games grid has a Fans FC tile.",
      "Discord: /join-squad name position asks for a shirt. Played matches are posted in #announcements when the bot token is set.",
    ],
    needs: [
      "supabase/migrations/fans_fc.sql must be run (PENDING). Until then /fans-fc shows \"Coming soon — join the squad on Discord\", this page shows a red line, and /join-squad says the squad isn't open yet.",
      "Discord posts: DISCORD_BOT_TOKEN in Vercel (already used by the beta). Without it a played match is not posted; everything else works.",
      "/join-squad must be registered with Discord once (scripts/discord/register-commands.mjs).",
    ],
    dev: "app/admin/fans-fc/ · app/api/admin/fans-fc/route.ts · app/fans-fc/page.tsx · lib/fansFc/{names,votes,league,types,words}.ts (pure) · lib/fansFc/play.ts (season.ts simulateFixtureScore + leagueSquads.ts pickGoalIds) · lib/fansFc/server.ts · app/api/discord/interactions/route.ts (/join-squad) · supabase/migrations/fans_fc.sql · tests/star/fansFc.mts",
  },

  "/admin/app-plan": {
    title: "App Plan",
    what: "Everything about turning the site into iPhone and Android apps — how it works, saves, the offline app, coins and the casino, the company and testers — with the questions still waiting on Harry at the bottom.",
    buttons: [
      {
        items: [
          ["Toggles (▸)", "Open the detail under a section. Closed by default."],
          ["Open questions tick boxes", "Tick one off as you decide it. The ticks are kept in this browser only — they don't reach anyone else or the database."],
        ],
      },
    ],
    saving: ["Nothing here saves to the site. Answers to the open questions go to Claude (in chat or a recording), and the page is updated in the code."],
    commit: ["The page lives in the repo (patch-notes/pages/app-plan/) — changes appear after the next deploy."],
    inGame: ["Admin only. Players never see this page."],
    dev: "app/admin/app-plan/page.tsx · patch-notes/pages/app-plan/index.html · lib/patchNotePages.ts",
  },

  // ════════════════════════════════════════════════════════════════════
  //  STAR CAREER TOOLS
  // ════════════════════════════════════════════════════════════════════

  "/star-gallery-dev": {
    title: "Scenario Gallery",
    what: "Every chance the game can hand you, as a picture you can drag, judge, save for the team and put into the game.",
    buttons: [
      {
        group: "Home",
        items: [
          ["11-a-side", "The chance types from real matches (one-on-one, corner, free kick…)."],
          ["Tuning & Commit", "Everything saved but not yet in the game, and any rules proposed from Tune corrections."],
          ["Number on each tile", "11-a-side: how many chance types. Tuning & Commit: how many things are waiting."],
          ["Red dot (top right)", "Saving or committing is switched off. Tap it to read why."],
          ["\"… saved, not committed\" bar", "A shortcut to Tuning & Commit when something is waiting."],
        ],
      },
      {
        group: "The grid",
        items: [
          ["Type chips (e.g. One-on-one · 3/8)", "Pick a chance type. The numbers are the same for everyone: in the game / saved. 3/8 = 8 saved, 3 of them committed and used by real matches. On 5-a-side they count cards you've marked on this device."],
          ["Scenario Builder", "Mikey's hand-build tool (same as its own page) — see that page's eye."],
          ["A card", "Opens it. Green ✓ / red ✕ = your mark. Red dot = it breaks a rule. Blue border = unsaved drags."],
          ["+ Add version", "Another fixed version of this type (up to 60). The count is remembered on this device."],
        ],
      },
      {
        group: "A card",
        items: [
          ["The picture", "Drawn exactly as Play will show it: same size, same club kits (the real ones Play plays in), the goal standing on the goal line as in the match, and corners and byline crosses turned sideways, goal on the right or left, the way the real game films them. Bigger on a laptop (up to 520 wide), full width on a phone."],
          ["A penalty card", "Harry's penalty rules: the keeper stays dead centre on his line, the ball on the spot, you straight behind it and the camera fixed (the camera button reads \"Camera: fixed for penalties\") — none of them drag. Anyone else only slides along the edge of the box, never into it or the D. A new penalty picture stands a few of them a step back or shoulder to shoulder, so no two look the same."],
          ["Drag", "Move any player or the ball. Tap a player to select him. Swipe the grass for the next card. On a sideways corner the player follows your finger just the same."],
          ["‹ ›  and the dots", "Previous / next version (arrow keys work too)."],
          ["+ Mate", "Adds a team-mate who makes a real supporting run."],
          ["+ Opp", "Adds an opponent."],
          ["Remove", "Takes out the player you tapped (greyed out when he can't be removed)."],
          ["▶ Play / ◼ Stop", "Plays this exact picture as a real chance, your drags included, in place of the picture — at the picture's size, so nothing on screen moves or changes colour until you kick. On a laptop that is bigger than a career match, but a drag still hits exactly as hard as in a career. Real squads and faces, the real weather, and the Play Area's dials."],
          ["Delete", "Saved card: deletes it from the shared list AND the code (asks first). Unsaved card: just removes it from the grid on this device."],
          ["Tune", "Only after a drag. Records what was wrong with the generated picture as a correction — it is not a save. When enough corrections agree, a rule is proposed."],
          ["Camera: pick on the whole pitch / Done — back to editing", "11-a-side only. The picture zooms out to the whole pitch (always shown upright, goal at the top, even for a sideways corner) with the camera as a dashed frame — drag it where you want the chance filmed from, let go, then Done. It only slides, never zooms. Saved with the scenario, and the game frames that chance from there once it is committed."],
          ["✕ No good", "Marks the picture rejected. It stays in the grid. The mark is kept on this device only."],
          ["✓ / Save & Approve", "If there's anything to save (a drag, or a card nobody has saved yet) it saves it for the team AND ticks it. Otherwise it just ticks it."],
          ["⋯", "Opens the menu below."],
          ["▶ / ▶ Sim, then Next →", "Simulates a fresh chance of this type the way a real match rolls one. Next → gives another — on a phone it also sits in the top bar while you simulate, so the whole picture stays on screen. \"Back to version N\" returns."],
          ["Across formations", "Shows the picture against different formations. Off by default and not finished."],
          ["Status pills", "\"Unsaved changes — this browser only\", \"Saved — in the game once committed\", \"Committed — in the game\", or \"Saved — the game still has the older copy\"; plus \"In the game\" / \"Not in the game yet\"."],
          ["Red line / red ring", "The one fault found, and a ring on the player it's about."],
        ],
      },
      {
        group: "The ⋯ menu",
        items: [
          ["Save", "Saves the picture for the team."],
          ["Revert to built-in", "Deletes the saved copy from the shared list so the card goes back to the generated one. It does NOT take a committed copy out of the code — use Delete for that."],
          ["Commit to repo", "Puts this one picture into the game's code right now (one commit, one redeploy)."],
          ["Export JSON", "Copies the picture's data to your clipboard."],
          ["Discard unsaved edits", "Throws away your drags."],
        ],
      },
      {
        group: "Tuning & Commit",
        items: [
          ["Look through all N first", "Step through each waiting picture with ‹ ›. \"Open to edit\" opens its card; \"Leave out\" / \"Put back\" skips it in this commit only."],
          ["Commit all N to the repo", "Commits everything waiting in ONE commit and one deploy. Press it once — the count catches up after the deploy."],
          ["Show me …", "Opens the chance type a proposed rule is about. Nothing is applied from here — ask Claude in the terminal for \"the tuner proposals\"."],
          ["Rules list", "Tap a type to see the hard rules read off its saved drawings."],
        ],
      },
      { ...TUNING_PANEL_GROUP, group: "Tuning panel (under the 11-a-side grid and under a card)" },
    ],
    saving: [
      "Drags, ✓ / ✕ marks, added versions and removed cards are kept in THIS browser only until you Save.",
      SCENARIO_SAVE_SHARED,
      SCENARIO_NOT_IN_GAME_UNTIL_COMMIT,
      "Tune corrections go to the shared table star_scenario_corrections, so the whole team's corrections add up.",
      TUNING_NOTES_SAVING,
    ],
    commit: COMMIT_HOW,
    inGame: [
      "Committed 11-a-side scenarios are used by the real game's chance generator in /star-dev matches, for every player, once the deploy finishes.",
      "5-a-side cards are review only — nothing from them reaches the game yet.",
    ],
    needs: [SCENARIO_TABLE_NEEDED, GITHUB_TOKEN_NEEDED, TUNING_NOTES_NEEDED],
    dev: "app/star-gallery-dev/page.tsx · components/star/{EditableFrame,ScenarioPlay,EnginePlay,TuningPanel,TuningSessionPanel}.tsx · lib/star/{tuningSession,tuningNotes}.ts · /api/star/tuning-notes · lib/star/{scenarioEdit,scenarioStatus,scenarioCorrections}.ts · /api/star/scenarios, /api/star/scenarios/commit, /api/star/corrections",
  },

  "/star-training-dev": {
    title: "Training Levels",
    what: "Play any of the 90 levels of any training game straight away, and change any of the first 30 (Edit level): drag the ball, cones and men on its picture or set its numbers, the way the Scenario Gallery edits a chance.",
    buttons: [
      {
        group: "The level list",
        items: [
          ["Power / Technique / Free Kick / Pace / Vision / Aerial", "The tabs at the top: which training game's levels to show. Aerial (Head & Volley, 21 Oct 2026) is a cross met in the air: a header on odd levels, a volley on even ones."],
          ["1–30 / 31–60 / 61–90", "Which thirty levels to show. The first thirty are the ones you edit. 31 to 60 are the same games from the other side of the pitch; 61 to 90 swap sides and stand you wider. They are made from the first thirty, so an edit there changes them too."],
          ["A level tile", "Picks that level; tap it again to play it. The line under the number is what it asks for (distance and blockers, gate size, wall, chasers, options and time). Stars appear on a tile after you've played it here."],
          ["The dot on a tile", "Amber: unsaved changes. Green: a saved edit every career plays. Orange: saved on this device only."],
          ["The level panel (right; pinned to the bottom on a phone)", "The picked level: its game, what it asks for, what it plays with, your stars here, and a real picture of that game (taken at level 15)."],
          ["Plays with", "The skills the level is played with — no choosing: what a player has after finishing every level before it (2 stars on each, the middle of 1-3; the small print gives the 1-star and 3-star numbers), all skills trained as far. Only the skills that game reads are listed: Power and Technique for Power and Technique, plus Free kick for Free kick, plus Aerial for Aerial. Pace plays at the level's own Your speed; Vision reads no skill."],
          ["Edit level", "Opens the editor for the picked level (on a phone it takes the place of the list)."],
          ["Let's go ›", "Plays the picked level (with any unsaved changes)."],
        ],
      },
      {
        group: "Edit level",
        items: [
          ["The picture (Power, Technique, Free kick, Pace)", "The level from above. Drag the ball, a man or a cone with a finger or the mouse: the numbers beside it change as you go, and ▶ Play uses it straight away. Power: the ball (sets Distance and Off centre) and each man in the way. Technique: the ball, either cone (sets the gap and the distance) or the dot between them (moves the whole gate). Free kick: the ball and each man in the wall. Pace: each man, sideways along his wave's line (the gaps you run into). A dashed ring marks what you can grab; it turns yellow while held. Vision (Pick the Pass) has no picture to drag yet; its pictures are real match moments."],
          ["The sliders (and the number boxes)", "Every number the drill is built from. Power: distance, off centre, men in the way, keeper on/off and strength, score to pass (0.5 = any goal, higher = nearer a post). Technique: gate distance, width, how far off your line, max height, score to pass. Free kick: distance, off centre, men in the wall, keeper strength, score to pass. Pace: men to beat, most in one wave, their speed, your speed. Aerial (Head & Volley): volley on/off (off = a header), keeper strength, marker on/off (the one defender), score to pass. Vision (Pick the Pass): kick the pass on/off (off = tap the man), seconds to tap him or to start the kick, seconds to let go of the pull, team-mates (2-6), traps (offside, cut out, marked), how clear the right ball is (small = two good balls), someone offside on/off, real match moments on/off (off = the team's drawn chances). \"was …\" shows the committed number; a • marks a change since the last save."],
          ["Keeper On / Off", "Power only: an open goal or a keeper."],
          ["Layout: Level's own / Shuffle", "Where everyone stands is built from the level's own seed. Shuffle picks a new one (shown as #1234); Level's own goes back. Both also put back anyone you dragged. \"Placed by hand\" shows when something has been dragged."],
          ["▶ Play", "Plays the level as drawn — your dragged picture and these numbers — straight away, on the same drill a career gets, with the skills under Plays with. Power plays exactly as drawn here; in a career a player whose Power is behind the level gets it eased (the small print under Plays with says how far). Nothing is saved by playing."],
          ["Save", "Saves this level's numbers for every career (shared table star_training_levels). Says \"Saved for everyone\" or \"Saved on this device only\" and why."],
          ["Commit", "Writes this level's numbers into the game's levels file in the code (see Committing)."],
          ["↶ Undo", "Steps back one drag or one changed number at a time."],
          ["Undo all", "Back to the saved level (every unsaved drag and number)."],
          ["Back to committed", "Deletes the saved edit: the level plays as the committed file has it, for everyone."],
          ["Done", "Closes the editor. Unsaved changes stay on the tile (amber dot) until you leave the page."],
        ],
      },
      {
        group: "While playing",
        items: [
          ["‹ All levels / ‹ Edit level", "Back to the list (or the editor) at any time."],
          ["◀ L13 ▶", "Previous or next level, starting it fresh."],
          ["The middle of the bar", "The skills this level plays with (e.g. Power 65 · Technique 65), and \"edited\" when it is playing changes you haven't saved."],
          ["Pace: the ring", "Pace has a skill to it now: one man in each wave comes for the ball and wears a ring (white). When he drops his shoulder it closes in, amber; it turns green for a moment — flick the other way then. Too early and he goes with you (\"Too early — he read it\"); too late and he's across you. The other men in the wave hold their lanes: pick the gap."],
          ["Let's go", "Level 1 of each game opens on its how-it-works card first, as in a career."],
          ["Tap to start", "Pace (the dribble run) waits for this before anyone moves, on every try."],
          ["Vision: 3, 2, 1", "Counts down over a cover, then the picture shows and the clock starts. Tap levels: tap the man. Kick levels: drag back from the ball and strike it to him; the clock stops when you start the pull, then you have the let-go time."],
          ["Vision: the result line", "After each try: RIGHT MAN, OFFSIDE, CUT OUT, MARKED, NOT THE BALL, MISPLACED or TOO SLOW, with the right man ringed green (and your wrong pick red) for a moment. A real picture names its match and minute."],
        ],
      },
    ],
    saving: [
      "Playing saves nothing: no career is touched and no stars are banked; the stars on the tiles are forgotten when you leave the page.",
      "Edits are kept on this page only until you press Save.",
      "Save writes the level to the shared table star_training_levels, which every career reads on top of the committed file, with no deploy. It also keeps a copy on this device. Until the table exists, a save stays on this device only (it plays on this device) and the page says so.",
    ],
    commit: [
      "Commit writes the level into the game's levels file (lib/star/data/trainingLevels.json) directly on the main branch, through GitHub.",
      "Vercel rebuilds the live site from main every time — it takes a minute or two.",
      "A commit also saves the same numbers to the shared table, so the two never disagree.",
      "Needs an admin sign-in, and GITHUB_TOKEN set in Vercel. Without the token you get a message saying so and nothing is committed.",
    ],
    inGame: [
      "Each level here is exactly the level a player gets: Training → pick a skill → pick a level. Same three tries, same stars.",
      "A saved level reaches every career the next time its training screen loads; a committed one after the deploy.",
      "Vision (Pick the Pass): each of the three tries is its own picture (fixed per level), so a missed try never shows the answer to the next one. The pictures are real match moments or the team's drawn chances, played on the real match engine in the match's own look; on kick levels the engine judges the pass (reached him, offside, cut out). Each level avoids the pictures the levels below it showed, so a player climbing 1 → 30 meets 45 different pictures in 90 tries (an ordinary one on 3 levels at most; the 5 offside ones come back more).",
    ],
    needs: [
      "The star_training_levels table (supabase/migrations/star_training_levels.sql). Until it is run, Save stays on this device only.",
      GITHUB_TOKEN_NEEDED,
    ],
    dev: "app/star-training-dev/{page,LevelEditor,LevelPicture}.tsx mounts components/star/TrainingMinigame.tsx (levelOverride = the draft, asDrawn, skills from lib/star/trainingAutoSkills.ts). What can be dragged per drill: lib/star/trainingLayout.ts (DRILL_LAYOUTS; Vision plugs in there). Dragged spots are optional row fields (men, ball, lanes) in lib/star/trainingLevelData.ts. Pace's knock-on: lib/star/firstPersonDribble.ts (knockOn), tests/star/paceKnockOn.mts. Level rows: lib/star/trainingLevelData.ts reading lib/star/data/trainingLevels.json (rebuild: scripts/training-levels/build.mts); saved edits: lib/star/trainingLevelStore.ts, /api/star/training-levels, /api/star/training-levels/commit (lib/star/commitScenarios.ts commitDataFile); Vision: lib/star/visionRound.ts picks and judges the pictures from lib/star/data/visionMoments.json (real moments: scripts/vision/build_vision_moments.mts) and lib/star/data/visionChecks.json (each pass tried on the engine: scripts/vision/check_passes.mts); the curve with a modelled player: scripts/vision/curve.mts; tests tests/star/{trainingLevelData,vision,trainingLayout,trainingAutoSkills}.mts, bot tests/star/visionBot.ts.",
  },
  "/star-highlights-dev": {
    title: "Infinite Highlights",
    what: "Real chances straight off the match's own generator, as fast as you can press Next — flag the bad ones and fix them on the spot.",
    buttons: [
      {
        group: "Top of the page",
        items: [
          ["← (top left)", "Back to the Chances group page."],
          ["Highlights N/11", "Choose which chance types to show: All, None, tap types on or off, then \"Watch these\"."],
          ["▦ Sheet of 24", "Sheet of 24: twenty-four chances of one type served in a row, on one screen, to check by eye. Under each: which drawing it came from, the nearest drawing, and in colour anything wrong (red: added by the serving; amber: already in the drawing, or \"like #n\" — looks like one of the five before it). New sheet serves another 24. It uses the Play Area's Chances dial."],
          ["⚽ Play a penalty shootout", "On the chance-types screen. A whole shootout on the real match, with the Play Area's test sides: every kick live — team-mates at their keeper, their takers at yours (from the same end), yours to take when your turn comes. Nothing is saved; \"Another shootout\" starts again."],
          ["⚑ Flagged N", "Your flagged list. Tap one to jump back to it; Clear empties the list."],
          ["Next →", "A second Next, at the top of the page."],
        ],
      },
      {
        group: "The picture",
        items: [
          ["The picture", "Drawn exactly as Play will show it: same size (bigger on a laptop, full width on a phone), the real club kits Play plays in, the goal standing on the goal line as in the match, and corners and byline crosses turned sideways like the real game. Framed by the match's own camera (Full highlights rebuild, phase 1): the match's zoom, the same canvas shape, tipped back by the camera angle, you not drawn on a shooting chance (the ball is you) and the men at the match's size — so nothing moves when you press Play. Dragging still works on the tipped picture. Add ?still=builder to the address to see the old builder's frame instead."],
          ["A penalty", "Harry's penalty rules: the keeper stays dead centre on his line, the ball on the spot, you straight behind it and the camera fixed — none of them drag. Anyone else only slides along the edge of the box."],
          ["Drag", "Move any player or the ball. Tap a player to select him. Swipe the grass for next / previous."],
          ["Build-ups (panel)", "▶ Play first plays the build-up before the chance (the moves before it; a foul before some free kicks and penalties), exactly as a career match does, then the chance — the other players still running when it is yours. Tap the match to skip it. The build-up is the last 5 seconds of the move (6.5 at the biggest moments); this page's one picture always gets one, and Length: Long plays the whole move. A layer on top: the picture, your edits and Save are never changed by it. Moment (Auto / Normal / Big: final, 90') · Length (Short / Auto / Long) · Intensity (Calm / Auto / High): this page's and Infinite Match's only, stored on this phone, never in a career."],
          ["Fix this chance", "The panel on the right (under the picture on a phone): the buttons below, Save and Commit."],
          ["+ Mate / + Opp", "Add a team-mate or an opponent."],
          ["Remove", "Takes out the player you tapped."],
          ["▶ Play / ◼ Stop", "Plays this exact chance, your drags included, at the picture's size — a drag still hits exactly as hard as in a career. Real squads and faces, the real weather, and the Play Area's dials."],
          ["Run-up", "A penalty or a direct free kick: you let go of your aim, your player jogs to the ball, then the strike screen gives you 1 second. On a penalty you can drag sideways during the jog to swing your aim, and the keeper may hop."],
          ["PNG", "Downloads the picture (without the fault rings)."],
          ["Delete", "Only for a saved chance: deletes it from the shared list AND the code."],
          ["Tune", "Only after a drag: records what was wrong as a correction. Not a save."],
          ["Caption under the picture", "The chance type and its number. The ⚑ next to it flags / unflags this one (key F)."],
          ["‹  Next →", "Previous, next. Keys: ← →, space. A second Next → sits in the row at the top of the page."],
          ["Previous chances", "The last 24 chances you have seen this visit, as small pictures. Tap one to go back to it."],
          ["Save / Save this fix", "Always there until it's saved. Puts this chance (with your drags, if any) into its type's scenarios in the shared list — no drag needed."],
          ["Commit", "Always there. Saves it AND commits it into the game's code in one go."],
          ["Discard", "After a drag: throws the drags away."],
          ["Saved — revert", "Deletes your saved copy from the shared list (a committed copy stays in the code — use Delete for that)."],
          ["Status pills", "\"Straight from the generator\" (nobody has touched it), \"Unsaved changes — this browser only\", or the saved / committed status the gallery shows; plus \"In the game\" / \"Not in the game yet\"."],
          ["Amber box", "Saved scenarios of this type that break a rule, so the game isn't using them."],
        ],
      },
      {
        group: "Hitboxes & jumping (Leo)",
        items: [
          ["Hitboxes & jumping", "Tap to open. Shows New or Old and whether the hitboxes are being drawn."],
          ["New / Old", "New: players are the shape of a man (widest at the feet, narrow at the head, nothing above the head unless they jump) and really jump for a ball in the air. Old: the hitboxes from before 14 Oct 2026. Stored on this phone, so it also changes a real career on this phone."],
          ["Show / Hide hitboxes", "Draws every body's hitbox on Play: red defenders, blue team-mates (dashed ring: how far he goes for a ball played to him, tick: how high), yellow keeper, bright yellow while in the air, and the ball's height in metres. Test screens only — never in a career match."],
          ["Sliders", "Standing height, jump height, reach at the feet and at the head, header bonus, block bonus, and how much harder a keeper finds a ball above his standing reach. Kept on this phone; used from the next touch."],
          ["Reset to defaults", "Puts every slider back."],
        ],
      },
      { ...TUNING_PANEL_GROUP, group: "Tuning panel (bottom of the page)" },
    ],
    saving: [
      "Chosen types, flags and unsaved drags are kept in THIS browser only.",
      "Save / Save this fix: " + SCENARIO_SAVE_SHARED + " It lands in the gallery as a simulated card of its type.",
      SCENARIO_NOT_IN_GAME_UNTIL_COMMIT,
      "Tune corrections go to the shared table star_scenario_corrections.",
      TUNING_NOTES_SAVING,
    ],
    commit: [
      "Commit puts this one chance straight into the game's code. Saved-but-not-committed ones can also be committed together from Scenario Gallery → Tuning & Commit.",
      "Delete also removes a saved chance from the code. Commit and Delete both need an admin sign-in and GITHUB_TOKEN in Vercel.",
    ],
    inGame: [
      "The chances are made by the same function as in a real /star-dev match (lib/star/chanceMaker.ts): one of your drawings, nudged, mirrored half the time, the drawing's own players and nobody else, never one of the last five pictures of its type. The Play Area's Chances dial can switch this page (and the gallery's Sim) to the generator; a career always plays the drawings.",
      "Your fixes reach real matches only once they're committed — here, or from the gallery.",
    ],
    needs: [SCENARIO_TABLE_NEEDED, TUNING_NOTES_NEEDED],
    dev: "app/star-highlights-dev/page.tsx · components/star/HitboxPanel.tsx, lib/star/hitbox.ts · components/star/TuningSessionPanel.tsx · lib/star/{gallerySim,highlightStore,scenarioEdit,tuningSession,tuningNotes}.ts · /api/star/tuning-notes · /api/star/scenarios, /api/star/scenarios/commit · Shootout: components/star/ShootoutPlay.tsx, lib/star/penaltyTaking.ts",
  },

  "/star-fhr-dev": {
    title: "Full highlights rebuild",
    what: "The rebuild's test area, in two tabs: the Ruler (today's numbers every phase is held to) and Build-ups (a generated build-up played by the real match). Not on the admin list any more (Harry, 20 Oct 2026): the rebuild is on for everyone, with no switch; this page is reached from the Play Area.",
    buttons: [
      {
        group: "Tabs",
        items: [
          ["Ruler", "Today's numbers: chances, goals, players reacting, start distance, Off and On side by side. Measured when the tab opens."],
          ["Build-ups", "A generated build-up played by the real match, with the same build-up drawn from above."],
        ],
      },
      {
        group: "What it is",
        items: [
          ["Infinite Highlights → / Play Area →", "Open the two test areas that play build-ups."],
        ],
      },
      {
        group: "Measure",
        items: [
          ["50 / 200 / 500", "How many whole matches to play for the ruler. More is steadier and slower (200 takes a few seconds)."],
          ["Measure again", "Plays that many matches twice, once as the match was before the rebuild (Off) and once as it is (On), and fills the tables. It also runs once by itself when the page opens."],
        ],
      },
      {
        group: "The tables",
        items: [
          ["The ruler", "Chances a match, goals a match, players reacting to each chance (and how many are team-mates, and how many move within 1 second), and how far from goal chances start. The right column is what the plan page quoted from earlier measurements."],
          ["Your chances by kind", "For each kind of chance: how many a match, where it starts (metres from the middle of the goal line), and how many players react, Off and On side by side."],
        ],
      },
      {
        group: "Phase 2: a generated build-up",
        items: [
          ["The match", "The real match plays a chance the real match served, starting with its generated build-up (about 5 seconds, the last part of the move before it, made from real football patterns; long shots get one 6 times in 10 and tight angles 3 times in 4). Tap the match to skip to the chance. It always ends exactly on the chance's own picture."],
          ["Generate another", "The next chance the match serves, with a new build-up. Every chance gets its own; the same chance always gets the same one."],
          ["↺ Watch again", "Plays the same build-up and chance again."],
          ["The three small pitches", "The same build-up from above: the first frame, the middle and the last (= the chance, once the players still running have stopped). White is you, blue the chance's team-mates, pale blue team-mates who are only in the build-up (off the screen when the chance starts), red defenders (a white ring: the extra defender who ran in from off the screen), yellow the keeper; dashed is the chance's frame."],
          ["The list", "Each touch: a pass, a ball in the air or a carry, how long, who plays it, and whether it came from a real route into this kind of chance."],
        ],
      },
    ],
    saving: [
      "The numbers are worked out on the page and kept nowhere. No career is touched.",
    ],
    inGame: [
      "On for everyone (add ?fhr=off to an address to see one page without it). Chances follow the match, Infinite Highlights' still uses the match camera, every open-play chance in a match starts with a generated build-up (about 5 s, 6.5 s at the biggest moments, never under 4 s; long shots get one 6 times in 10 and tight angles 3 times in 4, other open-play chances always), the other players are still running when the chance becomes yours and stop on their places while you aim, a covering defender sometimes sprints in from off the screen and joins the chance when the defence is thin, and about half of free kicks and penalties first show the foul that won them. Infinite Highlights (on Play) and Infinite Match play the same build-ups, with Moment / Length / Intensity dials of their own.",
      "Real moments: about 1 in 10 open-play chances is a REAL moment (every man where he really stood) with the real 4 s before it as its build-up. Which moments: the Real moments page (/star-real-moments-dev).",
    ],
    dev: "app/star-fhr-dev/{page,BuildUpPanel}.tsx · components/star/FhrAdjust.tsx · lib/star/fhr/{toggle,ruler,stillCamera,buildUp,foulBuildUp,builders,servedChances}.ts · lib/star/fhr/patterns.json (scripts/fhr/make-patterns.mts) · terminal: npx tsx scripts/fhr/ruler.mts 200 · npx tsx scripts/fhr/buildup-measure.mts 500 · sheet: npx tsx scripts/fhr/buildup-sheet.mts 48 · browser check: node scripts/fhr/still-vs-play.mjs 100 on · tests/star/fhr.mts",
  },
  "/star-play-dev": {
    title: "Play Area",
    what: "One door to Infinite Highlights and Infinite Match, with the dials they — and the gallery's Play — run on. Every dial starts on the real game.",
    buttons: [
      {
        group: "Home",
        items: [
          ["← (top left)", "Back to the Chances group page."],
          ["Infinite Highlights → (first picture card)", "Opens Infinite Highlights."],
          ["Infinite Match → (second picture card)", "A real match that runs for the length you set, counting every chance it serves you."],
          ["Full highlights rebuild", "On for everyone, no switch. Both doors play a build-up before each chance, as a career match does."],
          ["Ruler and build-ups →", "The rebuild's test area: the Ruler tab (today's numbers) and the Build-ups tab (one generated build-up at a time, played and drawn from above)."],
          ["Power / Technique / Opposition / Match length", "Sliders for you, the other side, and how long Infinite Match lasts."],
          ["Keeper: Real / Set", "Real (the default) is the opposition's own starting keeper, exactly as in a career. Set shows a Keeper rating slider that decides instead."],
          ["Keeper: long shots & through balls — Hard / Middle / Easier", "The keeper sets himself while you aim, reacts a beat after you strike, steps while he reads it and throws one dive, all by his rating — everywhere in the game. This row is how well he reads a shot from distance. Middle is the game. Hard: fewer long shots and through balls go in; Easier: more. Test screens only."],
          ["Weather: Real / Clear", "Real (the default) is the game's own weather — windy or wet in about 4 matches in 10, named above the pitch when it happens. Clear is still air on a perfect pitch."],
          ["Curve / Extra touch", "Pretend you own curving boots or touch boots."],
          ["Position / Division", "Which position you play and what standard of club you're at."],
          ["Pressure: Real (by division) / Off / Light / Premier League", "How hard the nearest opponent closes you down while you pull the ball back (he tackles you, or fouls you about 1 time in 3 — 2 in 3 if he comes from behind you, and he goes round you, never through you: a free kick, or a penalty inside the box). Real follows the Division above: Premier League full (a through ball is lost after about 2.6 s), Championship light, lower none. Test screens only — a career match always uses its own division."],
          ["Penalty run-up", "How you run up to a penalty: Standard, The Stroll, The Skip, The Sprint, Stutter Step, Two Steps or The Arc — every style, owned or not, so each can be seen on the real pitch (open a penalty card in Infinite Highlights or the gallery and press Play, or play a shootout). Looks only: who scores is the same with every style. Test screens only — a career uses the one it has equipped in Settings → Run-ups."],
          ["Free-kick run-up", "A separate set for direct free kicks, each modelled on an elite taker: Standard, Power Stance (Ronaldo), Stance and Sprint (Bale), The Calm Curl (Messi), Stutter Curl (Neymar), The Whip (Maddison), Long Diagonal (Trent). Looks only — the strike is still yours. Test screens only."],
          ["Back to the defaults", "Resets every dial, the keeper row and the Compare switches."],
          ["Power curve: the boxes", "How fast a full-power strike leaves the boot at Power 0, 20, 40, 60, 80 and 100, in metres a second (km/h beside it). The game's numbers and the ones from before 26 Oct 2026 sit beside each box. Straight lines in between."],
          ["Use these", "Puts your numbers into every kick on this device (shots, passes, crosses), careers on it included. Then play Infinite Match with the Power slider to feel them."],
          ["Back to the game's", "Clears your numbers; the game's curve again."],
          ["Fill in Before", "Fills the boxes with the old straight line (40 = 25.2 m/s), to compare. Press Use these to play it."],
          ["Copy numbers", "Copies your six numbers as one line, to paste into a chat."],
          ["Compare old and new: New / Old", "Two switches: Penalty rules and Shot power. Old puts that one change back to how it was, so the two can be played side by side. Test screens only — a real career, its trial and its shootouts always play New."],
        ],
      },
      {
        group: "Hitboxes & jumping (Leo)",
        items: [
          ["Hitboxes & jumping", "Tap to open. Shows New or Old and whether the hitboxes are being drawn."],
          ["New / Old", "New: players are the shape of a man (widest at the feet, narrow at the head, nothing above the head unless they jump) and really jump for a ball in the air. Old: the hitboxes from before 14 Oct 2026. Stored on this phone, so it also changes a real career on this phone."],
          ["Show / Hide hitboxes", "Draws every body's hitbox on Play: red defenders, blue team-mates (dashed ring: how far he goes for a ball played to him, tick: how high), yellow keeper, bright yellow while in the air, and the ball's height in metres. Test screens only — never in a career match."],
          ["Sliders", "Standing height, jump height, reach at the feet and at the head, header bonus, block bonus, and how much harder a keeper finds a ball above his standing reach. Kept on this phone; used from the next touch."],
          ["Reset to defaults", "Puts every slider back."],
        ],
      },
      {
        group: "Infinite Match",
        items: [
          ["← (top left) / ‹ Back", "Back to the Play Area."],
          ["What it served", "Live count of each chance type the match has given you, with shares and a per-90."],
          ["Build-ups: Moment, Length, Intensity", "Every chance gets the career's build-up, from this match's own minute and score (Auto), or Normal / Big (a level final, 90th minute); Length and Intensity tune it. The dials are this page's and Infinite Highlights' only. Save / Commit always save the chance as drawn, never the build-up or the extra defender."],
          ["This chance: …", "The bar pinned to the top of the screen for the whole match: which chance you are on and the minute."],
          ["✎ Edit", "Opens the chance on screen in an editor: drag, + Mate, + Opp, Remove. On a penalty only the other players move, along the edge of the box."],
          ["Save", "Saves the chance exactly as it stands into that chance type in the gallery, for the whole team. No editing needed."],
          ["Commit", "Saves it AND commits it into the game's code, as it stands."],
          ["Save as a scenario / Commit to the game", "The same two, inside the editor — they save your edited version."],
          ["Back to the match", "Closes the editor."],
        ],
      },
      { ...TUNING_PANEL_GROUP, group: "Tuning panel (Infinite Match, under What it served)" },
    ],
    saving: [
      "The dials save the moment you change them, on this device only. There's no Save button.",
      "Power curve: saved on this device only when you press Use these; it stays until Back to the game's. Nothing goes to the team or the repo — copy the numbers into a chat to make them the game's.",
      "The Compare old and new switches and the keeper dial save the same way, instantly, on this device only, and stay until you set them back (\"Back to the defaults\" resets them too).",
      "Save as a scenario: " + SCENARIO_SAVE_SHARED,
      TUNING_NOTES_SAVING,
    ],
    commit: [
      "Commit (on the pinned bar) and \"Commit to the game\" (in the editor) both commit — one scenario, straight onto main.",
      ...COMMIT_HOW.slice(1),
    ],
    inGame: [
      "Every test screen here (Infinite Match, Infinite Highlights, the gallery's Play) plays the drawn chances, the only chances the game has (12 Oct 2026: the New chance library and the generator were deleted).",
      "The dials, the Compare old and new switches and the keeper dial only affect the test screens (Infinite Highlights, Infinite Match, the gallery and its Play) — never a real career, its trial or its shootouts, which always play the new penalty rules, the new shot power and the Middle keeper.",
      "The Power curve is the exception: once you press Use these it changes every kick on this device, a career included, until you press Back to the game's.",
      "Everything else is the real game: the same engine, the same size on screen, the real squads (real faces, real finishing), and fresh legs every 90 minutes in a long match.",
      "A chance you commit from the editor is used by real /star-dev matches once the deploy finishes.",
    ],
    needs: [SCENARIO_TABLE_NEEDED, GITHUB_TOKEN_NEEDED, TUNING_NOTES_NEEDED],
    dev: "app/star-play-dev/page.tsx · components/star/{InfiniteMatch,EnginePlay,LiveChanceEditor,TuningSessionPanel}.tsx · lib/star/{tuningSession,tuningNotes}.ts · /api/star/tuning-notes · lib/star/{playArea,engineProfile,liveEdit}.ts · lib/star/{goalFrame,pressure,runupStyles,strikePower}.ts",
  },

  "/star-wallet-dev": {
    title: "Gems (test)",
    what: "Proves that paid things can't be faked: gems and paid items live on the server, not in the career save. One example paid item (Golden boots) goes through the whole path.",
    buttons: [
      { group: "Your gems", items: [
        ["Your gems (the big number)", "This account's gems, as the server says. Signed out it shows — and \"Sign in to use gems\". Before gems are switched on it says \"Gems aren't switched on yet\"."],
        ["Refresh (top right)", "Asks the server again."],
        ["+100 gems (admin test)", "Admins only. Gives your own account 100 gems. Each press is one line in the gem history. This is the only way to get gems until real payments exist."],
      ] },
      { group: "Paid items (cards)", items: [
        ["Buy (bar under each card)", "Spends gems on that item. The server reads the price itself, checks you have enough, takes the gems and records that you own it, all in one go. Pressing twice never charges twice. Greyed out when you can't afford it."],
        ["Owned", "You own it. Nothing to press."],
      ] },
      { group: "Owned items", items: [
        ["Golden boots (tile)", "The example paid item. Gold when the server says this account owns them; grey with a lock otherwise. Anything else you own shows next to it."],
      ] },
      { group: "Try to cheat", items: [
        ["Try to cheat", "Writes 99,999 gems and the boots into this browser, the way someone with dev tools would, then asks the server again. A small table shows this browser's fake values next to what the server says, and the line under it shows nothing changed."],
        ["Clear it", "Takes those fake values back out of this browser."],
      ] },
      { group: "The Gems tab (preview)", items: [
        ["The Gems tab (panel)", "A picture of the Store's Gems tab with made-up numbers, so you can see it before payments are switched on. Its buttons do nothing here: nothing is bought and nothing is charged."],
      ] },
    ],
    saving: [
      "Shared, at once, on the server: gems in the Supabase table star_wallet, every gem change in star_wallet_ledger (never edited), and what each account owns in star_entitlements. The items for sale and their prices are in star_paid_items.",
      "Nothing is kept in this browser or in the career save. Nobody can change these tables from a browser — only the server can.",
    ],
    inGame: [
      "Store → Gems: gem packs for real money, looks bought with gems, and the Golden Pass. The tab shows only once payments are switched on.",
      "When there are, the game asks the server whether you own one, never the save. Match money (★) can never buy a paid item.",
    ],
    needs: [
      "supabase/migrations/star_wallet.sql must be run in the Supabase SQL Editor. Until then the page says \"Gems aren't switched on yet\" and nothing can be bought or given.",
      "supabase/migrations/star_gems_shop.sql must be run too, before the Stripe keys go in.",
      "Payments come from Stripe. Until STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set in Vercel, the payments address refuses everything and the only source of gems is the admin button. A test key = admins only.",
    ],
    dev: "app/star-wallet-dev/ · lib/star/wallet.ts, lib/star/useWallet.ts · app/api/star/wallet (GET), /buy, /webhook (Stripe; refuses all until its keys are set) · app/api/star/gems/checkout · components/star/store/GemsTab.tsx · app/api/admin/wallet/grant · supabase/migrations/star_wallet.sql (spend_gems, grant_gems, grant_item) · tests/star/wallet.mts · PAID_ITEMS.md",
  },
  "/star-phone3d-dev": {
    title: "3D phone (test)",
    what: "The 3D phone flow (Harry, 19-20 Nov 2026, RUL-UI-008): tap Phone and an eye-blink opens on your hand holding the real phone, with your real 3D house behind it seen from your own eyes (blurred, one still frame). Put the phone away and the camera pulls back from your eyes into the normal 3D house, where you can walk round.",
    buttons: [
      { group: "The steps", items: [
        ["Phone (bottom bar, on the Home picture)", "Your eyes open (0.9 s, the game's; see ?blink below) on your hand holding the phone. Waits until the house has loaded."],
        ["The apps on the phone", "The real phone on a sample career. Messages, Squad, Social, Fixtures, Relationships, Kickabout and the others that live in the phone open and work on the glass (a relationship game only shows a note). Sponsors, Shop, Store, Casino, Owner, Garden, Your house and Settings also open inside the phone, as in the game (27 Nov 2026): Sign / Decline and Store buys work on the sample career; buying or drinking a can and every “Open full screen ↗” button only show a one-line note here."],
        ["HOME (the phone's own bar)", "In an app: back to the phone's home screen. On the phone's home screen: the phone drops away and you are back on the Home screen."],
        ["BACK (the phone's own bar)", "In an app: back to the phone's home screen. On the phone's home screen: put the phone away. It lowers out of view while the room sharpens (still your eyes), then the camera pulls back to the house's normal camera."],
        ["The house (after BACK)", "The real 3D house: the stick or tap to walk, drag to look, doorways to other rooms, the wardrobe and cabinet cards. Its ‹ Home pill goes to the Home screen."],
        ["📱 Phone (in the house)", "The camera goes back into your eyes and the phone comes up again."],
      ] },
      { group: "Options in the address (to compare)", items: [
        ["(no ?blink: B, Harry's pick)", "The Resident Evil 7 style eye-opening (0.9 s, the game's since 27 Nov 2026; was 1.2 s): soft almond-shaped lids open slowly with a small flutter, the blur clears, the head rights itself."],
        ["?blink=A", "The Far Cry style, kept to compare (1.7 s): the eyes crack open, droop, open wider, half-blink, then open; a bright blurred double view that focuses."],
        ["?blink=old", "The straight-bars blink from before (0.8 s)."],
        ["(no ?cam: D, Harry's pick)", "The walking camera in the house: close like C, centred straight behind him, a little higher and looking a little down like A, a smooth follow. The game's camera too since 20 Nov 2026 (and the garden, 3D shop and casino), with pinch / wheel zoom."],
        ["?cam=A", "The house's walking camera before camera D went into the game (20 Nov 2026), to compare."],
        ["?cam=B", "Calm follow: lower, centred, looking at his chest, a softer and slower follow. Test page only."],
        ["?cam=C", "Over the shoulder: head height, close behind his right shoulder, looking ahead. Test page only."],
      ] },
    ],
    saving: ["Nothing is saved. The career is a made-up sample; the wardrobe's choice is forgotten on reload."],
    inGame: ["Not in the game. Harry judges it here first (Stage 3 of the tap-speed and 3D plan)."],
    dev: "app/star-phone3d-dev/page.tsx + phone3d.css · the house is components/star/Home3D.tsx with pov (lib/star/home3d/scene.ts setPov / hold / renderOnce; absent = the house as before) and houseCam (scene.ts HOUSE_CAMS; absent or D = the game's camera since 20 Nov 2026, lib/star/three3d/followCam.ts) · the bars' drifting light and glow are off on the glass only (they repaint the bent layer every frame) · the phone is components/star/PhoneHome.tsx with fill + onPhoneHome + apps (the in-phone apps, components/star/PhoneApps.tsx), bent onto the glass with a CSS matrix3d from the render's printed corners · hand.webp from tools/phone3d/hand_phone_gta.py · ?film=1 = the stage alone on a film clock: window.__phone3dStep(ms) moves the CSS and the 3D one frame (videos are made frame by frame)",
  },
  "/star-shop-dev": {
    title: "Menu shop (test)",
    what: "The new shop for the menus (Harry, 19 Nov 2026: layout B on the navy store background), on a made-up career, so it can be looked at and bought from before it goes into the game.",
    buttons: [
      { group: "The top", items: [
        ["Back", "In the game it goes back to where you came from. Here it only says so."],
        ["?", "Shows one line on how the shop works. Tap again to hide it."],
        ["Settings (the cog)", "In the game: the game's settings. Here it opens the test tools: \"+$50k money\" adds money to the sample career, \"Start the sample again\" puts everything back as it started."],
        ["The two bars (Fame, Money)", "Your fame and your money. The light piece on Fame is what the picked item would add; the stripes on Money are what it costs."],
      ] },
      { group: "The shop", items: [
        ["Cans, Boots, Drip, Gadgets, Cars, Homes, Holiday", "The categories. Each opens on the cheapest thing you don't own yet."],
        ["The big picture", "Swipe it left or right for the next item. Tap it to open the item's sheet."],
        ["The gold price", "Opens the item's sheet (nothing is bought from the card itself). Red = a banned boot, black market only."],
        ["The small pictures", "Every item in the category. Tap one to show it big. OWNED = you have it."],
      ] },
      { group: "The item sheet", items: [
        ["A level row", "Picks that level to buy. Green Owned = you have it; Next = the one the shop offers."],
        ["Buy level N · $X", "Buys it with the game's own rules and prices: the money goes down, the level turns Owned. A pair of boots you just bought is sold out until your next visit."],
        ["Use lawyers", "Only on a banned boot: pay the lawyers' fee too, for less chance of getting caught."],
        ["Use one", "Only on a can: drinks one."],
        ["Close (or swipe the top of the sheet down, or tap outside)", "Shuts the sheet."],
      ] },
      { group: "The bottom bar", items: [
        ["League, Training, Home, Phone, PLAY", "The game's own bar. Here a tap only says where it would go."],
      ] },
    ],
    saving: ["Nothing is saved. Buying changes only the sample career on this page; reload the page and it starts again."],
    inGame: ["Not in the game yet. Harry looks at it here first; then it replaces the Showroom as the shop in the menus (the Showroom moves to the 3D phone)."],
    dev: "app/star-shop-dev/page.tsx · components/star/shop/MenuShop.tsx + menuShop.css · background baked by scripts/perf2d/bake-shop-bg.py → public/star/shop/bg-store-navy.webp · buy sums copied from app/star-dev/page.tsx handleBuyKib/Boot/Item/FromBlackMarket · ?cat=cans|boots|drip|gadgets|cars|homes|holiday",
  },
  "/star-store-dev": {
    title: "Store (test)",
    what: "A test version of an in-game store: daily specials, penalty run-ups, accessories, boosts that help you win, and Coins bought with real money. Nothing here reaches a career, and no real money is ever taken.",
    buttons: [
      {
        group: "Top of the page",
        items: [
          ["← (top left) / ‹ (in the store)", "← goes to the Money + rewards group page. ‹ inside the store goes to the Play Area."],
          ["★ and Coins (top right)", "Your test wallet, shown at a glance."],
          ["★ (wallet, in the store)", "Your test stars — the money you earn by playing."],
          ["Coins +", "Your test Coins — the money you would buy with real money. Tapping it opens the Coins tab."],
          ["⚙ Test controls", "The panel on the left (on top on a phone). Opens and closes it; open on a computer, folded on a phone."],
          ["Your level", "National League … Premier League. Sets which level of boots you see and puts in a typical wage for that league."],
          ["Weekly wage ★", "Type any wage. Every scaled price, and what a Coin is worth, follows it."],
          ["Wallet ★ / Wallet Coins", "Set either balance to anything."],
          ["Skip a day ›", "Shows tomorrow's daily specials (press again for the day after)."],
          ["Back to today", "Returns the specials to today."],
          ["Reset purchases", "Empties the locker and puts the wallet back to ★5,000 and 300 Coins."],
          ["Daily / Animations / Accessories / Boosts / Coins", "The five sections of the store."],
        ],
      },
      {
        group: "Daily",
        items: [
          ["Today's pick", "The headline special — always a Rare-or-better look item (a run-up or an accessory), with its discount."],
          ["⏱ New in …", "Time until the specials change (midnight UK winter time / 1am summer time). Everyone sees the same specials on the same day."],
          ["−N%", "Today's discount. Each special can be bought at that price once a day."],
        ],
      },
      {
        group: "Animations and Accessories",
        items: [
          ["Penalty run-ups / Free-kick run-ups", "Two separate sets. You use one of each: one run-up for penalties, one for free kicks. Standard of each is free."],
          ["A card", "Opens the item: a bigger preview, both prices, and Wear / Use for penalties / Use for free kicks once you own it."],
          ["Your player", "What you are wearing now. Tap a name (✕) to take it off."],
          ["★ price / Coins price", "Buy with stars you earned, or with Coins. Both prices are the same number of weeks of your wages."],
          ["Wear / Take off", "Puts an accessory on (one per slot) or takes it off."],
          ["Use for penalties / Use for free kicks", "Picks that run-up for its own set only — changing your free-kick run-up leaves your penalty one alone."],
        ],
      },
      {
        group: "Boosts",
        items: [
          ["KIB cans", "The real shop's cans at the real shop's prices (a slice of your wage)."],
          ["Training Boost / Stat Can (NEW)", "Ideas that aren't in the game yet — here to price and judge."],
          ["Boots · level N", "The real shop's boots at your level and their real ★ prices; the Coins price is worked out from your wage."],
          ["Use one (test)", "Takes one boost out of your locker, as if the career had used it."],
        ],
      },
      {
        group: "Coins",
        items: [
          ["Test mode — no payment is taken", "There is no payment code on this page. Tapping a pack just adds the Coins."],
          ["100 Coins = about 2 weeks' wages …", "What a Coin is worth to you: 50 Coins are always one week of your wage, at any level."],
          ["A pack (£0.99 … £49.99)", "Adds that many Coins. Bigger packs give a bigger bonus; one is Best value; the £4.99 Bag is doubled if it is the first pack you ever buy."],
          ["Swap Coins for ★", "Turns 100 / 500 / 1,000 Coins into stars at your wage."],
          ["Receipts", "Your last few test purchases."],
        ],
      },
    ],
    saving: [
      "This browser only. The wallet, what you own, what you're wearing and the test controls are kept on this device and survive a refresh.",
      "It never touches a career save, and nobody else sees it.",
    ],
    inGame: [
      "The same store is in the career (28 Sep 2026): the big Store tile on the Shop page and the Store app on the phone. There it spends your real ★ and Coins, a run-up you buy shows in Settings → Run-ups and plays in matches, and cans and boots land where the real shop puts them.",
      "This page's test wallet is separate — buying here never touches a career.",
      "In the career, Training Boost and Stat Can are hidden (not in the game yet), and Coin packs read \"Coming soon\" in the live game.",
    ],
    dev: "app/star-store-dev/page.tsx · components/star/store/{StoreView,CareerStore,RunupPreview,AccessoryFigure}.tsx · lib/star/store/{catalogue,coins,daily,purchase,career,testArea,runupPreview}.ts · tests/star/store{Coins,Daily,Purchase,Career}.mts",
  },

  "/star-scene-editor-dev": {
    title: "3D Scene Editor",
    what: "The one editor for every 3D scene: the Cut-scene Director, 3D Signing, the Manager's Office, the 3D Shop, the 3D Garden and the 3D House. Pick a place, change the camera and the light, and watch the real scene play it. An edit only reaches the game once you APPROVE it, and only where and when you choose. Commit to game writes an approved edit into the game's code.",
    buttons: [
      {
        group: "3D Preview",
        items: [
          ["Place tabs (3D Signing … Cut-scene Director)", "Open that place, live. All six work."],
          ["Shot buttons (3D Signing / Manager's Office: 1. He talks … 5. The handshake)", "Play that fixed shot from its start; the settings then change that shot. The office has only He talks and You reply. A • marks a shot you have edited."],
          ["View buttons (3D Shop / Garden / House: 1. Walking about, 2. Card: …)", "Stand him for that view: walking about, or a card open on the boots, the car, the counter, the homes, the cans (shop) or the wardrobe, the cabinet, the drive (house). The settings then change that view. A • marks an edited view."],
          ["Time of day, Stand (3D Garden)", "Build the garden by day, at sunset or at night, and stand him at the gate, the fountain, the shop, the casino, the pitch gate or the house door to see the walking camera there."],
          ["Home, Room (3D House)", "Build that home (starter … estate) and walk into one of its rooms. A card view only works in the room that has it (a line says so)."],
          ["▶ PLAY SHOT (3D Signing / Manager's Office)", "Play the shot on screen again from its start."],
          ["Scene buttons (Contract signing, Goal celebration …, Kept: …)", "Load that cut scene into the preview. \"Kept: …\" scenes come from the Scene generator's Keep button. The 3D Area's Cut scenes cards show exactly this list (one list for both)."],
          ["The badge top-left", "The shot or view on screen, and its lens."],
          ["Drag on the preview", "Director: a free camera round the look point. Signing / Office: orbit this shot. Shop / Garden / House: turn and rise this view; wheel or pinch changes its distance."],
          ["The map, bottom-right", "The place seen from above. Drag the blue box (camera), the white dot (look point) or the yellow sun (key light, round the ring). Shop, Garden and House: only the sun drags; the camera follows him."],
        ],
      },
      {
        group: "Settings (Camera / Lighting tabs on a phone)",
        items: [
          ["Shot preset buttons and list", "Director: change the framing of the shot under the playhead (18 framings)."],
          ["Lens, Turn, Rise, Move, Move amount, Handheld shake", "Director: change the shot under the playhead. Each shot keeps its own edits."],
          ["Turn, Rise, Distance, Lens (Shop / Garden / House)", "Change the view on screen. The edit sits on top of the camera the scene works out as he walks, so it follows him; the scene still keeps it out of walls and trees. \"As written\" puts the lens back."],
          ["Mood", "Director: time of day and colour of the whole scene."],
          ["Exposure, Key light strength", "Brightness of the scene and of the sun / key light. With the broadcast look on, Shop / Garden / House exposure brightens the lights instead."],
          ["Spotlight on a person", "Director: a spotlight on one person; Spot strength sets how bright."],
          ["Position X/Y/Z, Look at", "Director, Signing, Office: where the camera stands and looks. Type a number to take over."],
          ["Back to the shot / Back to as written", "Drop this shot's or view's edit; it plays as written."],
          ["Key light angle, Key light colour", "Turn the key light round the place and change its colour. \"As written\" puts the colour back."],
          ["Greyed rows with \"coming next\"", "Director dials not built yet."],
        ],
      },
      {
        group: "Timeline and saving",
        items: [
          ["▶ Play / ❚❚ Pause, ↺ Replay, the scrub bar", "Director: play, stop, start again, jump to a moment."],
          ["SAVE FOR EVERYONE", "Copies this scene's edits to the shared table (admin only). If the table isn't switched on, it says so and the edits stay on this device."],
          ["Copy edits", "Copies the edits as text."],
          ["Reset this shot / view, Reset all", "Clear one shot's or view's edits, or the whole place's (an approval stays)."],
        ],
      },
      {
        group: "Use in the game",
        items: [
          ["✓ APPROVE", "The game may now use this edit. It also saves it for everyone. It stays editable: after a change press SAVE FOR EVERYONE (or Commit to game) so the game gets the new copy."],
          ["Withdraw approval", "The game stops using it (the shared copy is updated straight away)."],
          ["Where (ticks)", "In a career: the real game. The test page: that place's own test page (for a cut scene, the 3D bench's cut-scene shots). Untick both and nothing uses it."],
          ["When (list)", "Always, or only at one moment: the signing (first contract / a move), the shop (walking in from the garden / from the Shop page), the garden (day / sunset / night), the house (one home), a cut scene (one event)."],
          ["COMMIT TO GAME", "Writes this approved edit into the game's code (lib/star/data/sceneEdits.json) on main. Without GITHUB_TOKEN it says so in red and nothing is committed. A withdrawn approval sent this way is taken out of the code."],
        ],
      },
    ],
    saving: [
      "This device: every change saves at once (localStorage), per place and per shot or view, and comes back when you reopen it.",
      "Save ids: \"signing\", \"office\", \"shop\", \"garden\", \"house\"; each director scene under its own name (Contract signing as \"director:signing\"); a kept generated scene under its recipe id.",
      "Shared: SAVE FOR EVERYONE and APPROVE write to the star_cutscene_edits table through /api/star/cutscene-edits (admins only). Needs supabase/migrations/star_cutscene_edits.sql (run).",
    ],
    commit: [
      "COMMIT TO GAME writes approved edits into lib/star/data/sceneEdits.json on the main branch, through GitHub (the gallery's commit machinery). Vercel rebuilds the live site from main: a minute or two.",
      "Needs an admin sign-in and GITHUB_TOKEN in Vercel. Without the token you get a plain red message and nothing is committed.",
    ],
    inGame: [
      "Only APPROVED edits, only where and when the approval says. The career's 3D signing, the manager's office, the 3D shop, the garden and the house read them as they open (the committed file at once, the shared table a moment later; the newer approval wins).",
      "No approved edit: every scene plays exactly as before.",
      "Cut scenes (the Director) don't play in a career yet: an approved director edit is used on the 3D bench's cut-scene shots for now.",
    ],
    dev: "app/star-scene-editor-dev/page.tsx (+ editor.css, parts.tsx, PlaceEditor.tsx for Signing/Office, WalkPlaceEditor.tsx for Shop/Garden/House, UsePanel.tsx for Approve/Commit, sampleCareer.ts, store.ts) · lib/star/sceneEdits/ (approval.ts where/when + newest wins, walkEdit.ts view edits, useApproved.ts the game's read hook, kept.ts) · optional edit hooks: lib/star/signing3dScene.ts, lib/star/shop3d/scene.ts, lib/star/garden3d/scene.ts, lib/star/home3d/scene.ts, lib/star/cutscene/director.ts (no edit = as before) · app/api/star/cutscene-edits/route.ts (?approved=1) and commit/route.ts · tests/star/sceneEdits.mts.",
  },
  "/admin/scene-generator": {
    title: "Scene generator",
    what: "A game moment in, a whole cut scene out. Pick the event, the feeling, how big the moment is and a seed, then Generate: the real cut-scene director plays it, with its recipe beside it. Mark it Good or Bad, keep it for the 3D Scene Editor, and see when a generated scene would play in the game.",
    buttons: [
      {
        group: "The moment",
        items: [
          ["Event buttons (Signed … Mentor advice)", "The game moment: 18 kinds."],
          ["Feeling buttons (Joy … Inspired)", "How you feel about it: 12 feelings."],
          ["How big the moment is", "Small (a friendly) to big (a cup-final winner). Bigger moments get longer scenes and closer shots."],
          ["How intense", "Calm to wild."],
          ["Seed − / + and the box", "Pick the seed. The same event, feeling, size, intensity and seed always make the same scene."],
          ["🎲 Re-roll", "The next seed, made at once."],
          ["GENERATE", "Make the scene from the dials."],
        ],
      },
      {
        group: "The picture",
        items: [
          ["▶ PLAY / ❚❚ PAUSE, ↺ Replay, the scrub bar", "Play the scene, stop it, start again, jump to a moment."],
          ["👍 Good / 👎 Bad", "Mark this recipe. The marks add up per event in the table below."],
          ["Keep as a hand-made scene", "Save this scene exactly as it is (later changes to the generator never change it). The 3D Scene Editor shows it as \"Kept: …\"."],
          ["Open in the editor ›", "Open the kept scene in the 3D Scene Editor (keep it first)."],
          ["3D Scene Editor › (top right)", "Open the editor."],
        ],
      },
      {
        group: "The recipe and When does this play?",
        items: [
          ["The recipe", "Where it happens, the mood, how long, who is in it, the film-rules score (and what broke), the beats in order, and the shot list."],
          ["The table", "Each event, the game moment that would play it, what the game shows there today, and its status. Tap a row to pick that event."],
        ],
      },
    ],
    saving: [
      "Marks and kept scenes: this device at once, then the shared table star_cutscene_edits (rows \"mark:…\" and \"kept:…\", never approved, so the game never reads them). If the shared table can't be written, the line under the buttons says \"saved on this device only\".",
    ],
    inGame: [
      "Nowhere. Today a generated scene plays only on test pages (here and the 3D Scene Editor). The table is the proposal for which game moment would play each one; nothing is wired until Harry says so.",
    ],
    dev: "app/admin/scene-generator/page.tsx (+ generator.css) · lib/star/cutscene/generate.ts (generateScript, scoreScript) · lib/star/sceneEdits/kept.ts (recipes, marks, kept scenes) · lib/star/sceneEdits/whenPlays.ts (the When table; tests/star/sceneEdits.mts keeps it honest) · /api/star/cutscene-edits.",
  },
  "/star-3d-bench-dev": {
    title: "3D bench",
    what: "The same ten 3D shots, every time, at the size of a phone: the Home player, the signing close-up, the manager's office, the press conference, the trophy lift, the walk-out, the garden, a training drill and two made-up cut scenes. Each shows its frame numbers. Every 3D change is judged here, before and after, on the same pictures.",
    buttons: [
      { items: [
        ["Home player … Made-up scene: a trophy", "Picks the shot. A cut scene stops at the same second every time; a 3D place (garden, office, drill) keeps moving."],
        ["Now / Before (19 Oct)", "Before shows the shot as it was on 19 Oct 2026: the old skin and light (yellow in cut scenes, orange in the garden and shop), the old cut-scene cameras (a face or body filling the phone) and faces that never move. Now is the game today. The Home player's new life has no Before here: its before is a still in the patch notes."],
        ["Show the skin it measures", "Paints every bit of bare skin bright pink in the shot: what the skin numbers are measured from."],
      ] },
    ],
    saving: ["Nothing here is saved. The page only shows other test pages at fixed moments."],
    inGame: ["Nothing changes in the game from this page. It is a measuring tool for the 3D changes."],
    dev: "app/star-3d-bench-dev/page.tsx (the page), app/star-3d-bench-dev/scene/page.tsx (the cut-scene and Free Roam shots: a bare StyleTest3D, ?scene=director&fixture=…&clean=1; it took over from the deleted Art styles page /star-style-dev, 21 Oct 2026; also the Lag test's cut-scene step), app/star-3d-bench-dev/home/page.tsx (the Home shot; window.__homeT holds a moment), app/star-3d-bench-dev/face/page.tsx (one head close up, its moving face on an 8 s loop), app/star-3d-bench-dev/faces/page.tsx (measures the eight Style A faces: scripts/bench3d/faces.mjs --write), app/star-3d-bench-dev/headshots/page.tsx (twelve made-up players and you as card headshots shot from the 3D model, beside the drawn heads they replace, with the time each picture took; Make again forgets this device's kept pictures; ?only=3d|drawn; components/star/Headshot3D.tsx, lib/star/headshot3d/; stills and timings: node scripts/bench3d/headshots.mjs DIR), app/star-3d-bench-dev/skin/page.tsx (the skin sheet: every skin tone on the card's 3D man from the real headshot maker, each beside the probe picture that marks his face, neck, upper arm, forearm and hand; ?head=h1..h6; numbers and the contact sheet: node scripts/bench3d/skin.mjs --heads=… --out=DIR, node scripts/bench3d/skin-garden.mjs (the same in the real 3D garden), python3 scripts/bench3d/skin_sheet.py DIR OUT.png; ?skinpaint=0 on any 3D page shows the old skin paint), app/star-3d-bench-dev/people/page.tsx (the people presets' contact sheet: every preset in lib/star/people/presets.ts drawn by the game's toon renderer and labelled; ?set=staff|players|closeup|scene, and ?set=today-staff|today-players for the same slots as the game draws them today; not in the game yet; stills: node scripts/bench3d/people-sheet.mjs OUTDIR), app/star-3d-bench-dev/wearables/page.tsx (your player as the house dresses him, with the shop's watch, chain, headphones and the unsold sunglasses and cap designs, one card per outfit × build × view, to check nothing passes through; ?outfits= ?builds= ?views=full,neck,neckback,wrist,head,face ?wear=gold-l4,silver-l5,shades-l3,cap-l3 ?pose=idle; nothing saved; lib/star/style3d/toon/accessories.ts), app/star-3d-bench-dev/hair/page.tsx (your player wearing the barber's cuts and beard steps, with and without the cap, front, three-quarter, side and back; ?cuts=afro:0,crew:2 (style : beard step) or ?grow=buzz:coily:0&weeks=0,6,12 (one cut seen as it grows); ?head= ?skin= ?hair= ?cap=0,1; nothing saved; lib/star/barber.ts, lib/star/style3d/toon/yourHair.ts; sheets: node scripts/bench3d/hair-sheet.mjs OUTDIR name::query), lib/star/bench3d.ts (the ten shots). Stills + skin numbers + frame numbers: npx tsx scripts/bench3d/shots.mts --out=DIR --tag=after (add --old for the before). Home stills: node scripts/bench3d/home.mjs PREFIX 3 8.6 20. Cut-scene framing at phone size: node scripts/bench3d/framing.mjs. The skin probe and mark: lib/star/style3d/toon/shader.ts TOON_SKIN; on any 3D test page ?skinfix=0 shows the old skin, ?framing=old the old cut-scene cameras, ?face=old still faces.",
  },
  "/star-3d-area-dev": {
    title: "3D Area",
    what: "Every 3D place, every cut scene (the same list the 3D Scene Editor shows) and the other 3D areas being built, plus a store of every 3D and Blender file the site has. Nothing here touches a career.",
    buttons: [
      {
        group: "Top of the page",
        items: [
          ["← (top left)", "Back to the 3D places group page."],
          ["Places / Cut scenes / Other scenes / 3D files (left, or along the top on a phone)", "Switch between the 3D places, every cut scene, the other 3D scenes and the 3D file store. The page remembers which one you had open."],
        ],
      },
      {
        group: "Places",
        items: [
          ["A place card (Signing, Manager's office, Shop, Garden, House, Training, 3D scene editor)", "Opens that 3D place's own test page. The picture is a real still of that place in today's look (re-made 21 Oct 2026, after the new skin, cameras and arms)."],
        ],
      },
      {
        group: "Cut scenes",
        items: [
          ["A cut-scene card (Contract signing, Goal celebration, Trophy lift, Walk-out, Press conference, The Icon, Farewell, then any KEPT ones)", "Opens that cut scene in the 3D Scene Editor, ready to edit. This is the SAME list the editor's scene buttons show: the hand-made scenes, then every scene kept from the Scene generator (shared ones and this device's). The picture is a real still of the scene as it plays on a phone; a kept scene has no still yet (it says KEPT)."],
          ["EDIT", "Same as tapping the card."],
        ],
      },
      {
        group: "Other scenes",
        items: [
          ["A scene card", "Opens that scene's own test page. A card with no › (Planned) has nothing to open yet."],
          ["The coloured tag", "Prototype: being built here. Test page: its own dev page. Pictures: renders only. Planned: written up, not started. Proposal: one picture to judge."],
          ["The grey line under a card", "Where that scene's files live, for whoever builds it next."],
        ],
      },
      {
        group: "Assets",
        items: [
          ["📁 folder chips", "One folder per kind: top-bar icons, the signing scene, backdrops, each shop group, the store, the Blender footballer, its clips, the match-view proposal and the 3D models. The number is how many files."],
          ["A picture", "Opens it big, with its file path and size."],
          ["Copy path", "Copies the file path (public/…) so it can be pasted into a message."],
          ["Open file", "Opens the file on its own in a new tab."],
          ["✕ / tap outside", "Closes the big picture."],
        ],
      },
    ],
    saving: [
      "Nothing is saved.",
      "The asset list is written into the code. After a new render is added, someone re-runs scripts/assets3d-manifest.mjs; a test fails if the list and the files no longer match.",
    ],
    inGame: [
      "Nowhere — a sandbox. Each scene says on its own page whether any of it is in the game.",
    ],
    dev: "app/star-3d-area-dev/page.tsx · lib/star/cutscene/sceneList.ts (the one cut-scene list, shared with the Scene Editor; stills public/admin/3d-area/cut-<id>.webp) · place and cut-scene stills: node scripts/admin3d/stills.mjs (dev server running) · lib/star/area3d.ts (the other scenes) · lib/star/assets3dManifest.ts (generated) · scripts/assets3d-manifest.mjs · tests/star/assets3d.mts",
  },

  "/star-3d-area-dev/signing": {
    title: "Signing scene (live 3D)",
    what: "The signing as a live 3D cutscene: you sit across the desk from the manager, a few lines of talk, the contract slides over and turns to you, then tap to sign. You reach for the pen, pick it up, write your name, SIGNED lands, and you both stand and shake hands while the camera pulls back. Your skin tone, face picture, hair and accessories are on your player.",
    buttons: [
      {
        items: [
          ["← (top left)", "Back to the 3D places group page."],
          ["↺ Replay (above the scene)", "Starts the scene again from the first line."],
          ["Your player (above the scene)", "Opens the picker under the scene: skin tone, face picture, hair, every store accessory and the Star Pass Gold Aviators. A change rebuilds your player straight away."],
          ["Scene editor ›", "Opens the 3D Scene Editor on the signing: camera, lens and light per shot, Approve, Commit to game."],
          ["?bare=1 on the address", "The scene full screen, as before the admin frame (↺ and Your player at its top right)."],
          ["Skip", "Leaves the scene. In a career this goes straight on to the next screen."],
          ["Tap the scene", "Shows the rest of a line at once, or moves to the next line. While you sign, a tap jumps to the handshake."],
          ["TAP TO SIGN", "Appears with the contract. The camera pulls back, you pick up the pen and sign, SIGNED stamps on, then the handshake."],
          ["Continue (replays here)", "In the game this carries on to the next screen; here it starts again."],
          ["👁 (bottom left)", "This guide."],
        ],
      },
      {
        group: "The picker (Your player)",
        items: [
          ["Skin tone", "The 8 tones a player can pick in the game."],
          ["Face picture", "Model's own: the 3D head's own face. Or one of the 7 fake faces, put on the front of the head the way the home avatar fits a photo."],
          ["Hair", "Short, Long, Buzz or None, and 4 colours."],
          ["Head / Neck / Sleeves / Wrists / Hands / Boots / Armband", "Every store accessory you can wear. Celebrations are moves, so they are not in this list."],
          ["Gold Aviators", "The Star Pass reward, on your face."],
        ],
      },
    ],
    saving: ["Nothing is saved. The picker only changes this page."],
    inGame: [
      "In a career when Settings → Look → \"Signing scene\" is 3D (the default, per phone): the first contract and every club move play this scene with your own player (skin, face picture, hair, accessories, aviators), the club's kit, your shirt number, seasons and wage. Drawn keeps the picture signing as it was.",
      "If the phone cannot run the 3D, the career falls back to the drawn signing by itself.",
      "Later transfers (signing for a new club at the end of a season) still use the paper signature page.",
      "An edit APPROVED in the 3D Scene Editor plays here when it is ticked for \"the test page\", and in a career when ticked for \"in a career\" (and its When holds). None: the scene exactly as written.",
    ],
    dev: "app/star-3d-area-dev/signing/page.tsx · components/star/SigningScene3D.tsx (the screen) · components/star/SigningScene3DCareer.tsx (career → scene) · lib/star/signing3dScene.ts (room, camera, timeline) · lib/star/people3d.ts (the approved player and manager: kit, skin, hair, face picture, accessories, outline) · lib/star/signing3dRig.ts (arm IK) · lib/star/signing3dTextures.ts (contract and other canvas pictures) · lib/star/signing3d.ts (lines, terms, the Settings switch) · public/star/people3d/*.glb (scripts/people3d/build_people3d.py) · public/star/signing3d/aviators.glb · stills: scripts/signing3d-shot.mjs · tests/star/signing3d.mts",
  },

  "/star-3d-area-dev/office": {
    title: "Manager's office (3D stage)",
    what: "The signing's office, rebuilt as a stage for \"Talk to your manager\": the manager behind his desk, you across it, a rug, a bookcase, a trophy cabinet, a plant, a laptop and a mug. The camera goes to whoever is talking. Sample lines here; the real ones come from the boss game.",
    buttons: [
      {
        items: [
          ["← (top left)", "Back to the 3D places group page."],
          ["He talks / You talk (above the scene)", "Moves the camera: over your shoulder at him, or over his at you."],
          ["Next line ›", "Steps through four sample lines, switching who talks."],
          ["Scene editor ›", "Opens the 3D Scene Editor on the office: camera, lens and light per shot, Approve, Commit to game."],
          ["?bare=1 on the address", "The office full screen, as before the admin frame."],
          ["👁 (bottom left)", "This guide."],
        ],
      },
    ],
    saving: ["Nothing is saved."],
    inGame: [
      "The manager's Office talk (Relations → Boss → Office talk) shows this office above the chat when Settings → Look → \"Talk to your manager\" is \"3D office\" (the default, per phone). \"Old\" is the chat alone.",
      "The same switch puts three manager moments in the office: a club's contract offer (before the talks), manager news on Home (Continue dismisses it), and being left out of the squad (above the card on the match screen).",
      "If the phone cannot run the 3D, the chat carries on without the office.",
      "The people are the one body (Settings → Look → \"3D people\").",
      "An edit APPROVED in the 3D Scene Editor plays here when ticked for \"the test page\", and in every career office talk when ticked for \"in a career\". None: the office exactly as written.",
    ],
    dev: "app/star-3d-area-dev/office/page.tsx · components/star/Office3D.tsx (stage + career look) · lib/star/signing3dScene.ts (stage: \"office\" dresses the room) · components/star/relgames/BossChat.tsx, components/star/ManagerMoments.tsx, components/star/LineupIntro.tsx (mount it) · lib/star/look3d.ts (the Settings switches)",
  },

  "/star-anim3d-dev": {
    title: "3D animations",
    what: "Every move the 3D match plays (outfield and keeper), each looping on its own tile, seen through the real 3D match camera at the real match size: a man is 6% of a phone screen, the men 1.35 × life, the realistic players.",
    buttons: [
      { group: "Top", items: [
        ["← (top left)", "Back to the Players + animation group page."],
        ["Outfield / Keeper (left list)", "Jumps to that group of tiles."],
        ["2D animations (left list)", "Opens the 2D animation page."],
        ["❚❚ / ▶ (player bar)", "Stops or starts every tile. Play also lets go of any tile you held with its slider."],
        ["1× / ½× / ¼×", "Playback speed."],
        ["Match size / 3× closer", "Match size is exactly how big a man is in a real 3D match. 3× closer brings the camera in to judge hands and feet."],
        ["As you shoot / Side on", "Which way the men face: away from the camera (as you face the goal when you shoot), or side on."],
      ] },
      { group: "Each tile", items: [
        ["The slider", "Holds that tile on one frame and steps through it. The line under it names the clip and the second."],
        ["The white ball", "On a kick, pass, header, volley or tackle tile: where the kicking foot is at the moment it meets the ball, as the match plays it."],
      ] },
    ],
    saving: ["Nothing is saved."],
    inGame: [
      "These are the clips a real 3D match plays (Settings → Look → Match view 3D: On). Changing a clip changes it here and in the match.",
      "A pass, shot, tackle or celebration plays on the man's own spot, as in the match: the clip never walks him off where the 2D game put him.",
    ],
    dev: "app/star-anim3d-dev/page.tsx · lib/star/style3d/animGrid3d.ts (the tiles: one WebGL canvas, one tile each via scissor) · the clips: public/star/anims3d/{football,mocap}.glb through lib/star/three3d/footballAnims.ts · the camera numbers: lib/star/style3d/broadcastCam.ts (BROADCAST) · the match drawing: lib/star/style3d/engineView.ts. Filming: window.__frameStep.",
  },
  "/admin/motion-refs": {
    title: "Motion references",
    what: "Short clips of real-looking people doing our cut-scene moments (a handshake, a trophy lift, a goal celebration and so on), to compare with the movement we build. They are Higgsfield references for the movement rebuild. Each card has the real clip, a still of our game and an empty Ours slot.",
    buttons: [
      { group: "The top", items: [
        ["← (top left)", "Back to the Players + animation group page."],
        ["HQ (base standard)", "The best round: 18 clips. The five base-standard scenes (handshake, trophy lift, goal celebration, walk-out, press answer) come first and carry an amber \"Base standard\" tag."],
        ["First round", "The first, lower-quality round: 9 clips. The handshake is left out because it shows a small dark mark on the shirt that looks like a brand logo."],
        ["All", "Every clip: base standard first, then the rest of the HQ round, then the first round."],
      ] },
      { group: "Each card", items: [
        ["Real person (the clip)", "Plays by itself while you can see it. Muted, loops, no sound. Tap it to pause; tap again to play."],
        ["❚❚ Pause / ▶ Play", "Same as tapping the clip."],
        ["½× speed", "Half speed, to watch hands, feet and weight. Press again for normal speed."],
        ["Our game", "A still of our game that the clip was made from. Where no game still was saved, it shows the clip's own start picture and says so."],
        ["Ours", "Empty until our own clip of the same scene is added. Then it plays here, beside the real one, with the same Pause and ½× speed buttons."],
      ] },
    ],
    saving: [
      "Nothing is saved. The page only remembers which of the three buttons you last pressed, on this device.",
      "The clips and stills are part of the code (about 21 MB). A new clip of ours shows after the next deploy.",
    ],
    inGame: ["Nowhere. It is for the team: this is the real movement our cut scenes and animations are being rebuilt to match."],
    dev: "app/admin/motion-refs/page.tsx · lib/motionRefs.ts (MOTION_REFS: one line per clip; shared with later tools) · files in public/admin/motion-refs/: hq/<scene>.mp4 + .jpg (Nano Banana Pro 4K picture, then Seedance 2.5 video, 480p), r1/<scene>.mp4 (GPT Image 2.5 picture, then Kling 3.0 video), game/ (stills of our game), ours/<scene>.mp4 (OUR clip: drop a file with the scene's name here, e.g. ours/handshake.mp4, and the Ours slot plays it) · registered in lib/adminRegistry.ts (group players, admins only).",
  },
  "/star-animations-dev": {
    title: "2D Animations",
    what: "Every New player animation (keeper saves, touches, shots, passes, headers, blocks, clearances) looping next to how the Old game drew that moment, with the dials and switches that size them.",
    buttons: [
      { group: "Top", items: [
        ["← (top left)", "Back to the Players + animation group page."],
      ] },
      { group: "The list on the left (a row of tabs on a phone)", items: [
        ["Keeper / Touches / Shots / Passes & headers / Defenders / All", "Which animations to show. All shows every group under its own title; it is heavy on an older phone."],
        ["Match feel / 3D figures / Which are on / Dials / Real chance", "Jumps down the page to that part."],
      ] },
      { group: "The gallery", items: [
        ["❚❚ / ▶", "Pauses or plays every animation."],
        ["The yellow slider", "Steps through the frames. Moving it pauses the animations."],
        ["1× / ½× / ¼×", "Playback speed (and plays again if paused)."],
        ["Look: Flat / Shaded", "The two drawn player looks. The 3D players have their own New clips: see 3D figures below."],
        ["Foot: Right foot / Left foot", "Mirrors every animation: a left-footer, a keeper diving the other way."],
        ["Left picture: vs Old game / vs First version", "What the left picture of each card shows: the Old game, or the first New version from before the strikes were made bigger."],
      ] },
      { group: "Match feel", items: [
        ["The six picture rows", "Your strike, a glove save, a landing, the net bulge, a ball off the post and the keeper's hop and dive, each at soft · medium · full power, painted with the match's own drawing at 0.6× speed."],
        ["▶ Soft kick / Full kick + buzz / Scuff / Thud / Glove / Clang", "Plays that sound once (and the buzz, on a phone that has one)."],
        ["The sliders", "How big each effect is: freeze ms, wind-up ms, camera punch px, flash, streak length, squash, sound loudness, buzz ms, landing, net bulge, keeper motion, glove spark, team-mate moves. Saved on this phone at once; the match reads them every frame."],
        ["Reset feel to defaults", "Every feel slider back to the shipped value."],
      ] },
      { group: "3D figures", items: [
        ["→ ↘ ↓ ↙ ← ↖ ↑ ↗", "Which way the men face. Every frame of each New 3D clip (touch, pass, shot, volley, chip, header, block, clearance; the keeper's one-hand stretch, low dive, parry, catch, fumble, getting up) next to the old clip the match showed for that moment. Keepers have 4 facings and use the nearest."],
      ] },
      { group: "Which animations are on", items: [
        ["The switches", "Turn one family off and it is drawn the Old way, here and in the real match, while the rest stay New. Contact flashes turns off every flash."],
      ] },
      { group: "Dials", items: [
        ["The sliders", "How big each movement is. Exaggeration scales all of them at once. Each slider shows its default and the first version's value."],
        ["Reset to defaults", "Every dial and switch back to the shipped look."],
        ["First version sizes", "The sizes from before \"make the strikes bigger\" (strikes smaller, no lean, no flash)."],
        ["Copy settings", "Copies the dials and switches as text (and shows it) so you can send them to someone."],
        ["Paste settings here + Apply", "Takes that text and applies it on this phone."],
      ] },
      { group: "See it in a real chance", items: [
        ["Infinite Highlights → / Play Area (Infinite Match) →", "Opens the real match, which reads these same dials and switches."],
      ] },
    ],
    saving: [
      "This phone only, instantly. Dials and switches are kept in this browser; nobody else sees them.",
      "Nothing changes the ball, the saves, the results or any timing. These are looks only.",
    ],
    inGame: [
      "Every real match on this phone (and every test screen that plays the real match) draws team-mates, defenders and the keeper with these sizes when Settings → Look → Animations is New.",
      "With Settings → Look → Players: 3D, the same moments play the New 3D clips (a second picture file, fetched only when Animations is New). Old plays the old 3D clips exactly as before.",
      "To take the whole feature out of a phone: set Animations to Old.",
    ],
    dev: "app/star-animations-dev/page.tsx · lib/star/animGallery.ts (draws one frame) · lib/star/actionAnim.ts (the poses) · lib/star/animDials.ts (dials + switches, key star-anim-dials) · Match feel: lib/star/matchFeel.ts (switch key star-match-feel, dials key star-feel-dials), lib/star/matchFeelDraw.ts (the drawing), components/star/FeelPreview.tsx (the Feel card), sounds in lib/star/matchSound.ts · lib/star/animLook.ts (always New since 12 Oct 2026) · lib/star/actionAnimDraw.ts (the flash) · lib/star/keeperSaveKinds.ts · components/star/Sprite3dSheet.tsx + lib/star/sprite3dAnim.ts (the 3D clips: public/star/sprites/atlas-1.webp, baked by tools/sprites/new/). Strips are painted once and stepped with CSS: no animation loop, so the one-engine guard has nothing to flag.",
  },
  "/star-people-women-dev": {
    title: "Women in 3D",
    what: "The women's 3D bodies (job M): three bodies (a woman, a fuller older woman, a girl) on the same skeleton as the men, so every walk, sit, talk, nod, hug and handshake plays on them. Eight women of different ages and roles are dressed for their jobs and drawn by the game's own 3D look. A test page: nobody in the game uses them yet.",
    buttons: [
      { items: [
        ["Line-up", "The eight women side by side at their real heights, with a man (1.83 m) at the end for scale. The number under each is her age."],
        ["Cards", "The same eight, one card each, big enough to judge the clothes and hair. Each card says who she is and her hairstyle."],
        ["Faces", "The eight faces close up: the drawn face, lashes, brows, lips, no beard."],
        ["Walk", "Four women on the same walk: two from the side, two from the front."],
        ["Sit", "Three women sitting, each on a bench made to her own seat height."],
        ["Talk", "Two women facing each other: one talks, the other nods."],
      ] },
    ],
    saving: ["Nothing here is saved."],
    inGame: ["Nowhere yet. The stories that need a woman (mum, partner, physio, reporter, the canteen, a young fan) still show a 2D picture, and stories are switched off."],
    dev: "app/star-people-women-dev/page.tsx · lib/star/people/{women,women3d,womenWear,womenLandmarks}.ts · tools/women3d/ (build_women.mjs, build_hair_women.py, build.sh, README.md) · files public/star/women3d/, public/star/people3d/hair/hair-w*.glb · ?shot=lineup|cards|faces|walk|sit|talk&t=<seconds> · window.__women.frame(t)",
  },
  "/star-people-dev": {
    title: "Cut-scene people",
    what: "The people every cut scene is made of, on their own: faces and expressions, blinking eyes that look at things, hand poses, things held in the hands, a handshake. Each button runs one short proof so it can be judged before a scene uses it.",
    buttons: [
      { items: [
        ["Face / Hands / Pen signing / Handshake / Shirt / Trophy / Knee slide / Line-up / Builds / Heads / Rest", "Picks the proof. Line-up: eight managers, chairmen and fans made from the same body. Builds: one player at eight heights and builds. Heads: the hair styles. Rest: the body standing still, for checking its shape. Face: a close-up. Hands: a hand held up in each pose. Pen signing: sat at a desk, writes his name on the contract and looks up. Handshake: you and the manager shake and pump, then both look at the camera. Shirt: holds the club shirt up by its shoulders. Trophy: lifts the cup over his head. Knee slide: down on his knees, arms wide."],
        ["Studio / Contact sheet (top right)", "Two layouts of the same controls. Studio: the picture on the left, every control on the right. Contact sheet: drop-down picks on top (Proof, Head, Hair, Reset) and the expressions as cards. The page remembers which one you used last."],
        ["Reset (Contact sheet)", "Puts every pick back to the start: Face, Short, the middle skin, brown hair, neutral."],
        ["↺ Play again (under the picture)", "Plays the current proof again from the start."],
        ["Short / Buzz / Long / Manager", "Which head: the three player hair styles (each a different man, as in the game) or the manager."],
        ["The coloured dots", "The 8 skin tones a player can pick."],
        ["Black hair / Brown hair / Fair hair", "Hair colour."],
        ["neutral, smile, joy, roar, determined, effort, proud, emotional, disappointed, surprised, talk", "Changes his face to that expression (it fades over a third of a second)."],
        ["relaxed, open, flat, wave, fist, point, thumbsUp, pen, cup, mic, phone, shake, pinch, applause, ball, pump", "Hands proof only: the hand pose."],
        ["Turn", "Face proof only: turns him left or right so the face can be judged from the side."],
        ["Cut-scene people: New / Old", "For this page only. New: the painted face with real eyes. Old: the 3D people's own face, as in the 3D scenes before. Settings → Look has the real switch."],
        ["↺ Play again", "Runs the proof from the start."],
      ] },
    ],
    saving: ["Nothing here is saved. The page always shows the new human body and new faces; add ?body=before or ?look=old to the address to compare. Your phone's Settings are not changed."],
    needs: ["Both looks are being tested: they are on in Settings → Version → Preview only (rows \"3D body\" and \"Cut-scene people\" in 3D world)."],
    inGame: ["Every cut scene built on the people layer: the people here are the ones the scenes use. The game's own 3D people (match, shop, garden) are not changed."],
    dev: "lib/star/cutscene/people.ts (the API: Cast, Actor), face.ts (the face, eyes, expressions), hands.ts (hand poses), props.ts (props and grips), look.ts (the switch), peopleBench.ts (this page's proofs). The body: lib/star/human3d/human.ts (makeHuman, HumanSpec), npc.ts (seeded people), public/star/human3d/human.glb built by tools/human3d/build_human.py. Stills: window.__people.hold(t).",
  },
  "/star-garden3d-dev": {
    title: "3D Garden",
    what: "The walk-around 3D garden, on a made-up career, so every part can be seen without playing to it. It is the same screen a career opens from Home's Garden.",
    buttons: [
      { items: [
          ["Eye button (top right; bottom right on the world kit)", "First person | third person: tap to see through his eyes (gold = on), tap again to go back behind him. Drag to look round. Using something (a seat, a card, a machine) shows him in third person and goes back into his eyes after. Remembered on this device only (lib/star/three3d/viewCam.ts), never in the save."],
        ["‹ Home", "Back to the 3D places group page."],
        ["Walk out of the garden gate / High Street ›", "Opens the shopping street test page (in a career: the street itself, phase 1: the 3D shop, KIB MOTORS, THE DRIP, the barber)."],
        ["Day / Sunset / Night (above the scene)", "Changes the time of day. In a career it follows the time of your next kick-off."],
        ["Full career / New career (above the scene)", "Full: trophies, a horse, three cars and a mansion. New: nothing owned or won yet."],
        ["↻ Restart (above the scene)", "Builds the garden again from the start."],
        ["Scene editor › (above the scene)", "Opens the 3D Scene Editor on the garden: the walking camera (turn, rise, distance, lens) and the sun, Approve, Commit to game."],
        ["?bare=1 (in the address)", "The garden full screen, as before the admin frame (its switches float top left). ?film=1 does the same for the film tools."],
        ["Sun after rain / Raining (above the scene)", "The weather. In a career it comes from the date: rain on about one day in nine in summer and one in four in winter, the same all day; every other day the sun is out."],
        ["Walking camera / Low camera (above the scene)", "The camera you play with, or one fixed picture from head height for comparing looks."],
        ["&month= (in the address)", "The season: 1 is winter, 4 spring, 8 summer, 10 autumn. In a career it is the month of the career's own date. ?new=1 starts on a brand-new career."],
        ["?outfit=coat (in the address)", "He walks the garden in that casual set, as if picked at your house's wardrobe: hoodie, tee, shirt, tracksuit or coat. Without it: the club kit."],
        ["The stick (bottom left)", "Drag it to walk. A little way is a walk, all the way is a jog. On a computer, WASD or the arrow keys work too (hold Shift to jog)."],
        ["Drag the view", "Swings the camera round him."],
        ["Tap the ground", "He walks there, round anything in the way. A gold ring marks the spot and fades when he arrives. Touching the stick stops the walk. A mouse click works the same."],
        ["Tap something", "The shop, the trophy cabinet, the bench, the paddock, or the cars: he walks up to it and its card shows. (Garden look Old: the card opens where you stand, as before.)"],
        ["Walk up to something", "The trophy cabinet, the bench, the paddock, or the cars: its little card shows."],
        ["Walk into the shop's doors", "Opens the 3D Shop test page. In a career it opens the 3D shop, and its front doors bring you back out."],
        ["Walk into the casino's doors (back right)", "Opens the 3D casino on this page. Its doors bring you back out at the casino."],
        ["Walk through the training pitch's gate (back left)", "Opens the training pitch's placeholder screen. Back returns you to the gate."],
      ] },
      { group: "The 3D casino", items: [
        ["Walk up to a station", "Its card shows: tap it to open that game over the room."],
        ["Tap a station", "He walks up to it and its game opens as he arrives."],
        ["Roulette, Blackjack, Slots", "The tables on the left and right, and the four machines down the left wall: the casino's own games."],
        ["The big screen at the back", "Horse racing."],
        ["The counter on the right wall", "Competition bets."],
        ["The blue arcade cabinet (back right)", "Goalie Mode."],
        ["Leave a game", "Back to the room where you stood. Winnings and losses stay in the made-up money shown top right."],
      ] },
    ],
    saving: ["Nothing is saved. The career here is made up each time, and so is its money."],
    inGame: ["Phone → Garden in a career opens this 3D garden. The shop where the house used to be is the 3D shop; the casino and the training pitch are at the back.", "Home → Casino opens the 3D casino when Settings → Look → Casino is 3D (the default), else the classic casino menu.", "A 3D Scene Editor edit APPROVED for the garden plays here when ticked for \"the test page\", and in a career when ticked for \"in a career\" (and its time of day matches). None: the garden as built."],
    dev: "components/star/Garden3D.tsx, lib/star/garden3d/scene.ts (Old look: sceneOld.ts); the casino components/star/Casino3D.tsx + lib/star/casino3d/scene.ts; the pitch's placeholder components/star/TrainingPitchScreen.tsx; tap to move lib/star/tapWalk.ts; the walk lib/star/walkClip.ts; draw-call merging lib/star/freezeStatic.ts; models packed by tools/garden3d/export_models.py and build_anims.py.",
  },
  "/star-garden-levels-dev": {
    title: "Garden levels",
    what: "The 3D garden at each garden level, on a made-up career: more room opens as the level goes up (a stable and paddock, a riding field with a jump course, a race track, fast-travel signposts), and you can ride your horse.",
    buttons: [
      { items: [
        ["Level 1 … Level 5 (above the scene)", "Opens the garden at that level. 1: the garden as it is today. 2: a gate at the end of the side path (back left), a lane, a stable and a paddock with the horse. 3: the riding field with five jumps, four bending poles and a start / finish arch. 4: a dirt race track round the field. 5: signposts for fast travel."],
        ["Your horse / Stable horse", "Ride your own casino horse (Thunder Bolt here), or the stable's horse a career rides when it owns none (Bramble)."],
        ["↻ Restart", "Builds the garden again."],
        ["In my garden: On / Off", "Switches garden levels on in Phone → Garden in a career, on this device only. Off (the default): the career garden is exactly as before."],
        ["The chip (top left in the scene)", "Garden level and the XP into it, e.g. \"Garden level 2 · 240/600 XP\". XP comes from drills on the garden's training pitch and from casino play."],
        ["Walk up to the horse → Ride ›", "A short fade and you are in the saddle. His energy bar shows on the card; at 0 he rests."],
        ["Riding: the stick", "A small push walks, more trots, all the way canters. On a computer, the arrow keys or WASD; Shift gallops."],
        ["Riding: Gallop (hold, bottom right)", "Gallops while held, with the stick pushed. Uses energy fastest; under 15 energy he will not gallop."],
        ["Riding: Get off (top right)", "A short fade and you stand beside him. The ride's energy and laps go to the career here (shown as Last ride)."],
        ["Riding through START (level 3+)", "Starts the lap clock. Ride the jumps in order (the gold marker shows the next one), weave the poles, back through START. A rail down +2 s, a pole +1 s, a refusal (too slow at a jump) +4 s. The best time is kept."],
        ["The race track (level 4+)", "Ride through the red FINISH post on the near straight, round, and back through it: a timed lap with its own best."],
        ["Signpost (level 5)", "Walk up to it: Fast travel to your house, the garden or the field."],
        ["?level=1..5, ?bare=1 (in the address)", "Open at that level; full screen."],
      ] },
    ],
    saving: ["Nothing on the career here is saved. \"In my garden\" is kept on this device only.", "In a career (with the setting on): garden XP, best lap times, laps and the stable horse's energy are saved with the career; your own horse's energy is its normal energy."],
    inGame: ["Phone → Garden, only while \"In my garden\" is On on that device (off for everyone until Harry tries it).", "Riding training (match fitness, and the horse's speed and stamina) stays off behind its own switch, like the gym's."],
    dev: "lib/star/gardenLevels.ts (XP, levels, applyRide), lib/star/garden3d/levelLayout.ts (the plan), levelZones.ts (the 3D, riding, HUD), rideHorse.ts (horse, tack, rider pose), riding.ts (gaits, energy, laps, RIDE_CAREER_EFFECT), levelsFlag.ts; scene.ts opts.levels; tests/star/gardenLevels.mts.",
  },
  "/star-free-roam-dev": {
    title: "Secret Free Roam",
    what: "The game for a video: your mate plays Free Roam here while you change it with your voice from your own phone.",
    buttons: [{ items: [
      ["The code", "Type it on your phone at knowitball.co.uk/star-free-roam-dev/remote. This device keeps the same code."],
      ["Start the game", "Opens Free Roam full screen, with no menus and nothing that says it can change. No clock: it goes on until you close the page."],
      ["The game (phone)", "Left thumb: move. Tap: pass. Swipe: shoot. Call: ask for the ball."],
      ["The game (computer)", "WASD or arrows: move. Shift: sprint. Click: pass. Hold and let go: shoot. F: call for the ball."],
    ] }],
    saving: ["Nothing is saved. The player and the score are made up for this page."],
    inGame: ["Nowhere. Players never get the changes: only this page can switch them on."],
    dev: "app/star-free-roam-dev/page.tsx; lib/star/play3d/tricks.ts (the changes and their limits), World.setTricks, scene.ts showTricks; the line is lib/gaffers/net/wire.ts on a \"secret-<code>\" channel. Test: tests/star/tricks.mts.",
  },
  "/star-free-roam-dev/remote": {
    title: "Secret remote",
    what: "Your screen for Secret Free Roam. Whisper a change and it happens in your mate's game.",
    buttons: [{ items: [
      ["Connect", "Joins the game with that code, and turns your microphone on."],
      ["Hold and whisper", "Hold it, say the change, let go. Only what you say while holding it is used."],
      ["\"Claude, …\"", "Start with the name Claude and you don't need the button. Anything else said in the room is ignored."],
      ["Or type it / Send", "The same, without your voice."],
      ["Undo", "Takes back the last change."],
      ["Back to normal", "Puts the whole game back."],
      ["Photo mode", "Hides the score and the hints on the game, for thumbnail photos. Tap again to bring them back."],
      ["One tap", "Ready-made changes that don't need Claude. Tap again to turn one off."],
      ["What changed", "Each change, and the time from your last word to when it was on your mate's screen."],
    ] }],
    saving: ["Nothing is saved, except the code on this device. Your browser's own speech service turns your voice into words; the words said to Claude go to the AI service. No sound is kept by us."],
    inGame: ["Nowhere. It only reaches the game on /star-free-roam-dev with the same code."],
    needs: ["Claude only answers on the live site. It shares the £5 a month limit with Talk back. If Claude is slow or off, plain words such as \"tiny goal\" still work."],
    dev: "app/star-free-roam-dev/remote/page.tsx; lib/secretGame.ts (the prompt, reading the answer, the back-up words, Hear); POST /api/admin/secret-game; lib/liveSpend.ts (limit).",
  },
  "/star-training3d-dev": {
    title: "3D Training",
    what: "The 3D training pitch, on a made-up career: the drill picker a career opens from the garden's training-pitch gate, and every drill on it. Crossbar Challenge plays your shot on the real match; Two Touch, Free Roam, Headers & Volleys, Wembley and Pace Sprint are fully 3D, on the shared 3D engine.",
    buttons: [
      { items: [
        ["Drill switcher: Picker / Crossbar / Two Touch / Free Roam / Head/Volley / Wembley / Pace (picture cards under the pitch; ‹ › scroll them on a computer)", "Open the picker, or one drill straight away. ?drill=two-touch (or free-roam, crossbar, headers-volleys, wembley, pace) in the address does the same; add &mode=doubles for Wembley Doubles, and &pace=85 to give the test player that pace."],
        ["Pace Sprint", "3, 2, 1, GO: 30 m flat out to the yellow line with a defender just behind you. Your time and top speed (km/h) show as you run; 3, 2 or 1 stars by time against your next pace level, none if he catches you. In a career the stars go on the pace ladder like a 2D pace drill. Your speed comes from your pace: sprint 20 km/h at pace 0 up to 30 km/h at 100."],
        ["🎲 Random drill", "On the picker: one of the ready drills, picked for you (Wembley picked this way is Normal)."],
        ["A drill row", "Opens that drill."],
        ["Wembley: Normal / Doubles", "On the Wembley row. Then a pre-screen: how many players (3, 4, 5 or 6) or pairs (2 or 3), and Start."],
        ["Wembley: Watch to the end / Leave", "Once you're out. Watch plays the rest three times as fast; Leave ends it now. Either way your place stands."],
        ["Headers & Volleys: the yellow ring", "Where the cross comes down (head height, volley height, or along the grass for a low one). Faint while he lines it up, bright once it's struck. Get there and drag (or tap) as it arrives."],
        ["Crossbar: drag the ball", "Your shot, on the real match: aim, then the strike screen, exactly as in a match. As you strike it the 3D pitch fades in and shows the same ball flying."],
        ["3D drills: the camera", "Two Touch, Free Roam and Headers & Volleys: behind and above your right shoulder, turning on its own (60° a second at most) to keep you and the goal (or your team-mate) in shot. The stick never turns it. Headers & Volleys: it rises and follows the cross, then settles behind you for the strike. Wembley keeps the old chase camera."],
        ["3D drills: controls (phone)", "Left half: a stick appears under your thumb; push further to run faster. Right half: tap to touch or pass, swipe to kick (direction aims, length is power). Two fingers on the right: look round, springs back."],
        ["3D drills: controls (PC)", "WASD or arrows move, Shift sprints. Click: touch or pass. Hold the mouse where you want it and let go: kick (hold longer or drag further = harder). Q/E: look round. Space: touch. Settings → 3D world → 3D drill controls (Auto / Touch / Keys) overrides the device; ?controls=touch|pc on this page too."],
        ["Two Touch: the grade pop", "Every touch is graded by timing: Perfect touch, Good touch, Heavy, Scuffed it. A better first touch sits up higher and closer. Your return goes where you swipe or point, as hard as the swipe or hold: Too wide / Too hard / Too soft and he has to run for it. You step under the ball yourself; the stick only nudges."],
        ["3D drills: left thumb", "A stick: how far you push it sets the speed (walk, jog, run); all the way sprints. With a mouse: WASD or arrows run, hold Shift to sprint. The hint at the bottom follows your pointer (finger or mouse), not the screen size."],
        ["3D drills: tap on the right", "Free Roam: pass to the team-mate you face if you have the ball, take a touch if it's at your feet, tackle, or call for it. Two Touch: your keepy-up touch (1st controls it up, 2nd sends it back). Space bar does the same."],
        ["‹ Back (top left)", "On the picker, the pre-screen, Crossbar and every 3D drill, at any moment: back to the picker (or, opened straight from the top row, the 3D places group page). The drill ends there: no reward, nothing asked."],
        ["↻ Restart (top right)", "Starts again with a different team-mate."],
        ["Last (top right)", "The last result: score, won or lost, and the Team bar change, with the drill under it. A dash until you finish one."],
        ["Continue →", "On the result card. Here it just starts again and shows the result in the \"Last\" box at the top."],
      ] },
    ],
    saving: ["Nothing is saved. The career is made up, and the result (and the Team bar change it shows) goes nowhere."],
    inGame: ["Phone → Garden → the training-pitch gate opens the same picker. Winning a drill (or a level crossbar finish) moves the Team bar the way the Woodwork challenge does, and costs the usual training energy. Pace Sprint leaves the Team bar alone and adds its stars to your pace instead."],
    dev: "app/star-training3d-dev/page.tsx; the gate and picker components/star/Training3D.tsx (the crossbar is CrossbarChallenge there, on EngineFeature); the 3D drills components/star/Play3D.tsx on the shared 3D engine lib/star/play3d (drill list drills.ts, rules twoTouch.ts / freeRoam.ts / wembley.ts / headersVolleys.ts / paceDrill.ts, speeds and stamina by stat lib/star/three3d/gait.ts (tests/star/play3dGait.mts), World world.ts, picture scene.ts; tests tests/star/play3d.mts, wembley3d.mts, headersVolleys3d.mts, practiceCam.mts); the practice camera lib/star/three3d/practiceCam.ts; the device controls lib/star/play3d/controlScheme.ts; crossbar rules lib/star/training3d/crossbar.ts (tests/star/crossbar3d.mts). Loaders through withMeshopt.",
  },
  "/star-shop3d-dev": {
    title: "3D Shop",
    what: "The walk-around 3D shop, with test controls. It is the same screen a career opens from the Shop page's \"Walk the 3D shop (beta)\" button. Here nothing reaches a career.",
    buttons: [
      {
        items: [
          ["Eye button (top right; bottom right on the world kit)", "First person | third person: tap to see through his eyes (gold = on), tap again to go back behind him. Drag to look round. Using something (a seat, a card, a machine) shows him in third person and goes back into his eyes after. Remembered on this device only (lib/star/three3d/viewCam.ts), never in the save."],
          ["‹ 3D places", "Back to the 3D places group page."],
          ["Start at the doors / Start in the middle (above the scene)", "Open the shop just inside its front doors (as when you walk in from the garden), or in the middle."],
          ["Edit in the scene editor › (above the scene)", "Opens the 3D Scene Editor on the shop: walking and card views (turn, rise, distance, lens), the light, Approve, Commit to game."],
          ["?bare=1 (in the address)", "The shop full screen, as before the admin frame. ?film=1 does the same for the film tools."],
          ["The club button (top right)", "Changes the kit he's wearing. Tap again for the next club."],
          ["The stick (bottom left)", "Drag it to walk. A little way is a walk, all the way is a jog. On a computer, WASD or the arrow keys work too (hold Shift to jog)."],
          ["Drag the view", "Swings the camera round him."],
          ["Tap the floor", "He walks there, round the displays. A gold ring marks the spot and fades when he arrives. Touching the stick stops the walk. A mouse click works the same."],
          ["Tap something", "A boot, the car, a light box or the fridge: he walks up to it and its card opens as he arrives. Already at that display: the card opens straight away and the camera moves in."],
          ["Walk up to a display", "Boots, the car on the turntable, the KIB can fridge or the counter. Its card opens on its own."],
          ["Walk out through the front doors", "Opens the 3D Garden test page, standing at the shop's doors. In a career it opens your 3D garden."],
        ],
      },
      {
        group: "The card",
        items: [
          ["‹ / ›", "The other items on that display: the next boot lights up, the next car rolls onto the turntable."],
          ["L1 … L5", "The five levels and their prices, from the real shop's numbers. KIB cans show the shop's three cans. On the counter, the light box changes to that level's picture."],
          ["Buy … (test)", "Pretend. He reaches out and the card says \"Bought (test only)\". No money is taken and nothing is kept."],
          ["✕", "Closes the card. It opens again the next time you walk up."],
        ],
      },
    ],
    saving: [
      "Nothing is saved. What you \"bought\" is forgotten when you leave.",
    ],
    inGame: [
      "Yes, as a beta: the Shop page (swipe right from Home) has a \"Walk the 3D shop (beta)\" button under Store and Casino. The normal shop is unchanged.",
      "In a career the card shows the career's own prices and an \"Owned\" or \"Wearing\" tag, and its button is \"See it in the shop\": it opens that item in the normal shop to buy it. Nothing is bought in 3D.",
      "The boots and the cars are real 3D models, made from the same Blender models as the shop pictures. Boots are shown at level 3; each car at one level (the card says which). The watches and jewellery are the shop pictures in light boxes, not 3D. The cans are simple 3D cans.",
      "A 3D Scene Editor edit APPROVED for the shop plays here when ticked for \"the test page\", and in a career when ticked for \"in a career\" (and its When matches: walking in from the garden, or from the Shop page). None: the shop as built.",
    ],
    needs: [
      "A phone or browser that runs 3D (WebGL). If it can't, the page says so and the normal shop still works. A slow phone drops to fewer pixels and no shadows on its own. Standing still it draws 30 times a second; walking, every frame at fewer pixels.",
    ],
    dev: "components/star/Shop3D.tsx (the screen, shared with the game's phase \"shop-3d\") · app/star-shop3d-dev/page.tsx · lib/star/shop3d/{scene,catalogue,kit,textures}.ts · public/star/shop3d/items/*.glb (boots + cars, Draco) made by tools/shop3d/export_items.py from tools/blender-shop/scripts/{boot,car,cars}.py · public/star/shop3d/draco/ (three's decoder) · the footballer: the new player (lib/star/people3d.ts, public/star/people3d/) by default, or the old character.glb + anims.glb (tools/shop3d/build_assets.py) when Settings → Look → \"3D shop player\" is Old (?player=old here) · three.js is the site's own package, loaded only when the shop opens",
  },

  "/star-careers-dev": {
    title: "Load career",
    what: "The page that holds your careers: each card is your own 3D player as he is in that career, his face, hair, age, kit and number, in front of the ground he has reached. Made-up careers here.",
    buttons: [
      {
        items: [
          ["Three careers / Two and an empty place / First career / Not signed in / No signal / One won't open / Two in one place", "What is saved. These are made-up players at real clubs."],
          ["New career, all taken", "Shows the page as New career opens it when every place is taken: each card says Replace."],
          ["Full screen", "Opens the page full screen on this device. Playing a career only says its name. Tap to come back."],
          ["The three dots on a card", "Go back to an earlier save, Report a problem, Delete career. They work on the made-up careers only."],
          ["See every message", "Every rare message about a save, side by side, in the one design."],
        ],
      },
    ],
    saving: ["No save is read, changed or sent. The players' pictures are kept on this device, so the page opens at once next time."],
    inGame: ["Load on the main menu, New career when every place is taken, and Settings, Account and saves open this page with your own careers. The messages show by themselves when they are true, never during a match."],
    dev: "components/star/careers/ · lib/star/myCareers/ (the title: cards.ts CAREERS_TITLE) · the picture of your player: components/star/YouPicture.tsx + lib/star/youPicture/ (look.ts who he is, make.ts the one 3D drawing, store.ts where it is kept) · grounds public/star/grounds/ (tools/grounds/clean.py) · ?bare=1&set=…[&mode=replace][&from=menu], ?bare=messages for stills.",
  },

  "/star-settings-dev": {
    title: "Settings",
    what: "The game's own Settings, with a made-up career and account: picture tiles everywhere, and your own 3D player at his ground behind Account and saves. The two phones show the first page and the Account and saves page.",
    buttons: [
      {
        items: [
          ["Signed in / Not signed in / In the phone app / No career yet / In a match", "Who is looking. Both phones change with it. In a match shows the page you get from a paused match. The player and the account are made up."],
          ["Arsenal / Newcastle / Sheffield United / Chester", "Whose career it is. The player, his ground and his shirt change with the club."],
          ["As the team", "Adds Team tools at the bottom, as testers and admins get it. A player never has it."],
          ["Full screen", "Opens that page full screen on this device. Back brings you here."],
          ["Sound, Vibration and every other switch", "These are real: they change this device, as in the game."],
          ["Sign in, Sign out, Delete my account", "They only show what would happen. No account is touched. Delete my account is drawn, not built, and is hidden in the game."],
        ],
      },
    ],
    saving: ["The switches are remembered on this device. Nothing is sent, and no career is changed."],
    inGame: ["Settings on the main menu, Settings in a career, and the gear over a paused match."],
    dev: "components/star/settings/ · lib/star/settings/ (look.ts: which pages are Your ground; pages.ts: what is on which page) · public/star/settings/ (made with Higgsfield, 29 Dec 2026) · ?bare=1&as=in|out|app|new|match&who=legend|premier|championship|nonleague[&team=1][&page=account|…|delete] for stills.",
  },

  "/star-hall-dev": {
    title: "Hall of Fame choices",
    what: "Three looks for the Hall of Fame, where finished careers are kept, to pick one from: The museum (you walk a 3D hall and each legend stands on his plinth), The shirt wall (giant framed shirts under their own lamps) and The gold cards (thick cards you can turn over). Today's Hall is beside them.",
    buttons: [
      {
        items: [
          ["Empty, playing now / Empty, no career / One legend / Six legends", "Who is in the Hall. All made-up players at real clubs. Playing now shows the career you are still in as the next place."],
          ["My Hall here", "Shows the finished careers on this device, and the career you last played as the next place."],
          ["Phone / Computer", "The size of the screens on this page."],
          ["Full screen", "Opens that one Hall full screen on this device. Use the browser's back to return."],
        ],
      },
      {
        group: "Inside a Hall",
        items: [
          ["Swipe, or ‹ ›", "The museum and the cards: on to the next legend. The wall scrolls."],
          ["Tap him", "The museum: he turns all the way round (when the 3D is on). The cards: the card turns over."],
          ["See his career, or a frame", "His own page: goals, trophies, clubs, best moments."],
          ["Share / Compare / Whole career", "On his page: the share picture, the compare screen and today's full career pages, all real."],
          ["Take him out of the Hall", "On this page it only says what it would do. In the game it asks first."],
          ["Leaderboard / Back", "On this page they only say what they would do."],
        ],
      },
    ],
    saving: ["Nothing is saved. My Hall here only reads what is on this device."],
    inGame: ["Nowhere yet. The game keeps the Hall it has, with the new 3D Golden Ball in it, until one of these is picked."],
    dev: "components/star/hall/{NewHall,Museum,Wall,Cards,parts}.tsx, hall.css · lib/star/hall/{look,legend,museum,museum3d,shirt,colours,sample}.ts · pictures public/star/hall/, made with tools/hall/ (Blender) · one switch: HALL_LOOK in lib/star/hall/look.ts (null = today's Hall). ?bare=1&look=museum|wall|cards|now&hall=empty|fresh|one|six|mine[&open=sample-1] for stills.",
  },

  "/star-menu-dev": {
    title: "Main menu",
    what: "The main menu: your own 3D player from behind, at the place your career has reached (a park, a small ground, a town's stadium, a big one, the Golden Ball night), in three layouts to pick from. The one marked In the game is what players see.",
    buttons: [
      {
        items: [
          ["1. One button / 2. Two cards / 3. Title screen", "The three layouts. The picture and your player are the same in all three; only where the choices sit changes."],
          ["No save yet / On trial / Non-league / Football League / Premier League / Golden Ball", "Where the career is. The place, the light, the kit and what he does change with it; at the Golden Ball he lifts the ball. These are made-up players at real clubs."],
          ["My save here", "The menu for the career you last played on this device, with your own player."],
          ["His own club / His own head / His own skin tone / His own hair colour", "Changes the made-up player, to see any kit and any head from behind."],
          ["Phone / Computer", "Shows the menu at a phone's size or a computer's."],
          ["Full screen", "Opens that menu full screen on this device. Its buttons only say what they would do. Use the browser's back to return."],
          ["With the opening", "The same, but the game's opening plays first and waits for Tap to start, to see the step from one to the other."],
        ],
      },
    ],
    saving: ["Nothing is saved in a career. The first time a player is shown, one still picture of him is kept on this device, so the menu shows him at once the next time."],
    inGame: ["Yes: the layout marked In the game is the main menu. The other two are only here, until one is picked."],
    dev: "components/star/menu/career/ (CareerMenu, Designs = the three layouts, YouStanding = the man's layer, Air, careerMenu.css) · lib/star/menu/career/ (line.ts holds the one switch, MENU_DESIGN, and what is on the bottom line; look.ts the places; you3d.ts the live man; goldenBall3d.ts; youStill.ts his kept still; frames.json) · public/star/menu/place/ (the places without the painted man, tools/menu-you/README.md) · ?bare=1&design=1|2|3&menu=none|trial|nonleague|championship|premier|legend|mine[&club=&head=&skin=&hair=&hairColour=&first=&name=&number=&guest=1&wont=1&waiting=1&play=1&story=0&hall=0][&you=still|live] for stills; window.__menuYou.hold = seconds holds him.",
  },

  "/star-loading-dev": {
    title: "Loading screens",
    what: "Every loading screen the game shows, grouped by the section you are going into: the match, the garden, the house, the shop, the casino, training, the Golden Ball night, the season awards and the first load of the game. Tap one to see it full screen as a real wait.",
    buttons: [
      {
        items: [
          ["‹ 3D places", "Back to the 3D places group page."],
          ["Wait: 1.5 s / 4 s / 10 s", "How long the next screen you tap stays up before it lifts by itself, as it does when a place is ready. 1.5 s shows what a short wait looks like."],
          ["Drill", "Which drill the training boards draw (the board changes with the drill, as in the game)."],
          ["A screen's name (under each section)", "Shows that screen full screen as a wait of the chosen length. The match ones show a real fixture of a made-up Arsenal career."],
          ["A first-load name", "Opens the game's first-load opening full screen and holds it (it is drawn by the server in the game, so it opens as its own page here). Use the browser's back to return."],
          ["?bare=1&section=garden&v=place-garden-rain (in the address)", "That one screen full screen and held, for stills and filming. section is one of first-load, match, garden, house, shop, casino, training, ballon-dor, awards; v is a screen's id. With first-load, v=auto plays the opening picked on this phone."],
          ["?bare=1&section=first-load&v=boot-trophy-lift&film=1 (in the address)", "The game's opening as a MARKETING CUT (9:16, for filming): the trophy lift plays through as in the game, its last beat and the fade, then black. Tap to play it again WITH its sound (a tap is what lets a browser make a sound; Settings → Sound effects off = no sound). v=boot-trophy-roar and v=boot-icon-motion are the other two. Nothing is saved."],
          ["icon-motion (First load) · v=boot-icon-motion&film=1", "The other opening to choose from: the app icon as a motion graphic (no 3D). The stadium lights come up on the icon, a slow push towards the cup, god rays, a glint across the cup, confetti and camera flashes, then the title punches in with a gold shine and a gold flash ends it. The same timing as the trophy lift. Everyone starts with this one; the two trophy lifts are rewards a player unlocks (his first trophy, the Golden Ball) and picks in Settings, under Opening (lib/star/loading/openings.ts)."],
        ],
      },
      {
        group: "Main menu (after the opening's Tap to start)",
        items: [
          ["No save yet / Non-league, season 1 / Championship, an FA Cup / Premier League, a League Cup / Premier League, Golden Ball", "Opens the game's main menu full screen for that made-up career, so each look can be seen: the app icon's cup (no save), a floodlit ground at dusk (non-league or on trial), a stadium at golden hour (Championship, League One, League Two), the packed golden stadium (Premier League), the stadium at night with gold light (a Golden Ball won). Your club's colours light the stands, hang on two banners and are on the scarves; what you have won stands on a lit plinth. Use the browser's back to return."],
          ["Continue / Load / New career / Settings / Hall of Fame / Tutorial (on the menu)", "Here they only show a note at the top saying where they would go (nothing is saved). Load opens the real saves list, with a pretend save 3 on another device. Credits opens the credits."],
          ["Signed out", "The sign-in screen a signed-out player sees: the golden ball with one gold button. On a computer the title and buttons sit on the left, the cup on the right. Careful: the button really goes to Google."],
          ["Signed out, play first / iPhone app / Android app", "The same screen with guest play on, and as each phone app's first screen (Play now first, sign-in only backs up). The apps show it only once their sign-in is switched on. Sign in with Apple is off until there is an Apple developer account."],
          ["Switching saves (3 s)", "The main menu where a save takes 3 seconds to come: press Load, then a save. The menu stays, then the golden ball says Loading your career."],
          ["Openings to unlock", "The Opening picker from Settings, with two buttons that pretend you won a trophy or the Golden Ball. It changes the real choice on this phone."],
          ["The music button (top right, on each menu)", "Not shown while music is out of the game (Harry, 30 Dec 2026). It turned the game's music on or off on this phone."],
          ["?bare=1&menu=legend (in the address)", "That menu on its own, for stills. menu is one of none, nonleague, championship, premier, legend."],
          ["Your player beside the plinth (on each menu)", "Each made-up career has its own look (skin, hair, a barber's cut, boots, a cap or shades or a chain). He stands next to the plinth in his club's kit: the best trophy held at his chest, the Golden Ball held up, or standing proud with nothing won. The first time, his picture is made from the 3D player a few seconds after the menu shows and fades in; it is then kept on this device (not in the save), so the next open shows him at once. It is made again only when his look, kit, trophy or tier changes."],
          ["?menu3d=0 / ?nosave=silhouette (in the address, with &bare=1&menu=…)", "menu3d=0: the drawn player instead (what a phone on the lowest 3D quality, or one where 3D fails, shows). nosave=silhouette with menu=none: the other no-save choice, a gold-rimmed player silhouette beside the icon's cup (the game shows the cup alone)."],
        ],
      },
    ],
    saving: [
      "Nothing is saved. In the game, this phone remembers the last screen shown for each section (so the same one never shows twice in a row) and how many 3D files each place took (for the small progress ring).",
    ],
    inGame: [
      "Yes. Each 3D place (garden, house, shop, casino) shows a still of itself with its name while it is built; the 3D drills and the Crossbar Challenge show the drill board in the pitch box; the Golden Ball night and the season awards show the gala; a match with Match view 3D on shows the matchday programme or the tunnel while its 3D is built; and the first load of the game shows the opening while the game downloads. Each also covers the moment a screen's own file is still downloading the first time.",
      "The screen goes the moment the place is ready (a 0.2 s fade). A place that is ready at once never shows one.",
      "The main menu: in the game, after the opening's last beat the picture holds with Tap to start; one tap and the menu is there, built from your own career (/star-menu-dev shows every step of it). Continue is one more tap into Home. The Old UI keeps its own start.",
    ],
    needs: [
      "The backdrops are real stills of the game's 3D places (public/star/loading/*.webp). After a place's look changes, take them again: node scripts/loading-stills/shoot.mjs (dev server running), then commit them.",
    ],
    dev: "components/star/loading/ (LoadingCurtain the one screen, Place, Programme, Tunnel, DrillBoard, Gala, BootScreen, curtain.css) · lib/star/loading/ (pick.ts the lists and the never-twice rule, programme.ts the programme from the fixture, progress.ts the real file count, context.ts) · app/star-loading-dev/page.tsx · scripts/loading-stills/shoot.mjs · tests/star/loadingScreens.mts · the main menu: see /star-menu-dev, tests/star/careerMenu.mts, tests/star/mainMenu.mts",
  },
  "/star-home3d-dev": {
    title: "3D Home",
    what: "Your house in 3D, where you change clothes. A bigger home has more rooms (House look New): a house has a hallway, a lounge, a dressing room and a trophy room; walk through a doorway to go to the next room. The starter flat and the flat are one room. Here it runs on a made-up career, so every home and an empty or full trophy cabinet can be seen.",
    buttons: [
      {
        items: [
          ["Eye button (top right; bottom right on the world kit)", "First person | third person: tap to see through his eyes (gold = on), tap again to go back behind him. Drag to look round. Using something (a seat, a card, a machine) shows him in third person and goes back into his eyes after. Remembered on this device only (lib/star/three3d/viewCam.ts), never in the save."],
          ["‹ 3D places", "Back to the 3D places group page."],
          ["Scene editor › (above the scene)", "Opens the 3D Scene Editor on the house: walking and card views (turn, rise, distance, lens), the sun, Approve, Commit to game."],
          ["?bare=1 (in the address)", "The house full screen, as before the admin frame. ?film=1 does the same for the film tools."],
          ["starter … estate (above the scene)", "Which home you are in. In a career it is the best home you own: Studio Flat or City Apartment = flat, Penthouse, Suburban House = house, Beach Villa or Mansion = villa, Country Estate or Private Island = estate."],
          ["Full cabinet / Empty cabinet", "The made-up career with trophies, awards, cars, watches, jewellery and cans, or with none."],
          ["House: New / Old", "New: the home's rooms. Old: the one room, as it was. The same as Settings → Look → \"House\" (this button does not change that setting)."],
          ["Room name and dots (top middle)", "Which room you are in. Tap a dot to jump to that room."],
          ["Walk through a doorway", "The screen fades for a moment and you arrive in that room. Each doorway has the room's name over it."],
          ["The stick (bottom left)", "Drag it to walk. WASD or the arrow keys on a computer."],
          ["Drag the view", "Swings the camera round you."],
          ["Tap something", "The wardrobe, the trophy cabinet or the drive window: you walk up to it and its card opens. Tap the floor to walk there."],
          ["Walk out of the front door", "Opens the 3D Garden test page. In a career it opens your 3D garden."],
        ],
      },
      {
        group: "The wardrobe card",
        items: [
          ["Clothes", "Five casual sets: hoodie and joggers, tee and jeans, shirt and chinos, the club tracksuit, a smart coat. Tap one: you change into it and see it in the mirror."],
          ["Kits", "Your club's home and away kit."],
          ["Boots", "Plain black, or the boots you own now. Boots show with a kit."],
          ["✕", "Closes the card. It opens again the next time you stop at the wardrobe."],
        ],
      },
      {
        group: "The other cards",
        items: [
          ["Trophy cabinet", "Everything you have won and how many times. Faint spots are the big ones still to win (\"Win it to fill this\" on the plate)."],
          ["Your cars", "The cars you own, parked on the drive outside the window."],
        ],
      },
    ],
    saving: [
      "Nothing is saved here: the wardrobe's choice stays on this page.",
      "In a career the wardrobe's choice is saved on your career (it syncs with the rest of the save).",
      "The address can hold a set-up: ?tier=villa, ?trophies=0, ?house=old (the one room), ?look=h or ?look=old (Look H on or off), ?q=low|medium|high, ?fps=1 for the frame meter.",
    ],
    inGame: [
      "Yes: Home's phone has a \"Your house\" app, the Shop page has a \"Your house\" button, and the 3D garden has a house door on its east side.",
      "The casual set you pick is what you wear in the 3D garden and the 3D shop. The training pitch and matches are always in kit.",
      "A 3D Scene Editor edit APPROVED for the house plays here when ticked for \"the test page\", and in a career when ticked for \"in a career\" (and its When matches the home). None: the house as built.",
    ],
    needs: [
      "A phone or browser that runs 3D (WebGL). The casual clothes use the human body file (about 5.6 MB, downloaded once).",
    ],
    dev: "components/star/Home3D.tsx (the screen, shared with the game's phase \"home-3d\") · app/star-home3d-dev/page.tsx · lib/star/home3d/{homes,rooms,roomBuild,look,trophies,outfits,wear,textures,scene}.ts · the cars and boots: public/star/home3d/*-lod.glb (light copies of the shop's generated models, tools/home3d/make_lods.mjs) · the body: lib/star/home3d/wear.ts (the Style A hook: setWearerBody)",
  },

  "/star-celebrations-dev": {
    title: "Goal celebrations",
    what: "After your goal the picture cuts to the corner of the ground: your own player celebrates in front of the fans, and your team-mates run over to him. Two celebrations to judge (Harry, 25 Dec 2026). They are not in the game yet.",
    buttons: [
      {
        group: "The celebration",
        items: [
          ["The Long Slide", "He runs to the corner and slides on his knees in front of the fans; a team-mate slides in beside him."],
          ["The Big Landing", "He runs, leaps, turns in the air and lands facing you, legs wide, arms down and out."],
          ["Play", "Plays it over the whole screen, with sound. It says Getting ready while it is being made; the line under it says how long that took on this phone or computer. In a match that happens while you play."],
          ["Tap to skip (anywhere, while it plays)", "Ends it at once, from its first moment."],
          ["Whole screen / Phone shape (on a computer)", "Phone shape shows it as a phone would."],
        ],
      },
      {
        group: "The match",
        items: [
          ["Player: a name and a club", "Four made-up players. Each has his own skin, hair, build and club, and plays at that club's real ground: a big one at night, an away end by day, a middling one at golden hour, a small one by day."],
          ["Player: My career", "Your own player from a career saved in this browser, in his club's kit, at his club's ground. It is only read. No career saved here: the button is not shown."],
          ["Light: Day / Golden hour / Night", "When the match is played."],
          ["Fans in the corner: Home end / Away end", "Home end: the whole ground is yours and goes wild. Away end: only your own fans in this corner do; everyone else stands there."],
        ],
      },
      {
        group: "For stills and films",
        items: [
          ["?move=…&match=1&light=night&fans=away&play=1 (in the address)", "Plays one at once. &t=2.2 holds that second, &clean=1 hides the words."],
        ],
      },
    ],
    saving: ["Nothing is saved."],
    inGame: ["Nowhere yet. The game still has the celebrations seen from above (off for every player). The plan and the list of the next ones: docs/celebrations/PLAN.md."],
    needs: ["A phone or browser that can show 3D. Without it, a match would play the view from above instead."],
    dev: "components/star/CelebrationScene.tsx (the piece a match would mount) · lib/star/cutscene/celebrations/index.ts (the scenes: cameras, faces, hands, sounds) with <id>.json (paths) and public/star/anims3d/celeb-<id>.glb (moves), all made by tools/celebrations3d/build.py · lib/star/cutscene/cornerSet.ts (the corner of the ground) · app/star-celebrations-dev/page.tsx",
  },

  "/star-transitions-dev": {
    title: "Transition clips",
    what: "Tiny cut scenes for the walk between 3D places, played while the next place loads (Harry, 28 Nov 2026). Garden → your car: you walk to your car on the drive, open the door, get in, it shuts. Your bay → out of the car: at the training compound the door opens, you get out and push it shut. Garden → your front door: up the path, the door opens, you step into your hallway. Each is your own player in what you wear there, with your barber's cut, cap and shades, in your own car (the one the drive loads) or at your own house's front door. Here they run on two made-up careers that differ in all of that.",
    buttons: [
      {
        items: [
          ["Career A / Career B", "Two made-up careers. A: a hoodie, a fade, a cap and sunglasses, no car bought (the Hatchback), the starter home. B: a shirt, cornrows and a beard, gold and silver chains, the Supercar, the Beach Villa."],
          ["Transition clips: On | Off", "The same switch as Settings → \"Transition clips\" on this device. On by default here; in the career it is Off until switched on."],
          ["Play ▶", "Plays that clip full screen, as the game would."],
          ["Skip › (top right, during a clip)", "Ends the clip at once, from its first frame."],
          ["?kind=…&career=a|b&play=1 (in the address)", "Plays one clip at once (for stills and films). &t=1.8 holds it at that second."],
        ],
      },
    ],
    saving: [
      "Nothing is saved. The On | Off switch is kept on this device only (localStorage), never in the save.",
      "Nothing here commits to the repo.",
    ],
    inGame: [
      "Only while Settings → \"Transition clips\" is On (Off by default). Then: the garden's training gate plays Garden → your car before the drive (when the drive is on), the compound's door moment plays Your bay → out of the car, and the garden's house door plays Garden → your front door before the house.",
    ],
    needs: ["A phone or browser that runs 3D (WebGL)."],
    dev: "lib/star/transitions/{plan,flag}.ts (the one builder and its per-clip data) · components/star/TransitionClip.tsx · lib/star/cutscene/{carProp,transitionSets}.ts (your car with its door on a hinge; the sets) · app/star-transitions-dev/page.tsx · tests/star/transitions.mts",
  },

  "/star-drive3d-dev": {
    title: "The drive",
    what: "Driving, phases 1 and 2. You leave your garden gate, get in your car and drive to training: your street, a roundabout, a country lane, then the compound road. There it fades and the REAL training compound opens (the same as /star-world3d-dev?place=compound): the camera is low by the car park's barrier, the arm lifts, you swing into your bay in front of the crest board, the gate and the building, two team-mates by the gate turn to look, and on the door moment you are standing at your car's door. Walk to the gym door from there. A call may ring on the phone on the dash (a team-mate wants to borrow something, or your agent). The drive back ends at a fork: Home, Casino or Shop. Not in the career yet.",
    buttons: [
      {
        items: [
          ["Hatchback / Family Car / Luxury SUV / Sports Car / Classic Car / Supercar", "Which of your cars you drive (the shop's own cars, with their wheels cut so they turn). In the career it will be the car you own; the Hatchback when you own none."],
          ["Free driving (and 'from home / compound / highstreet / casino')", "You steer the car yourself on every street of the map (real streets from OpenStreetMap), starting at that place. One thumb: hold anywhere to drive, slide left or right to steer, pull down to brake and then reverse. Keys: W A S D or the arrows, C camera, M map, Enter get out. The car cannot leave the road: a kerb turns you along it and you keep going. Each car drives differently (the Classic slides its tail out, the Supercar is by far the quickest). No other cars and no roadside events in this mode; a call can still ring."],
          ["The round map (top right, free driving)", "The mini-map: it turns with the car (the way you face is up), your car is the arrow, each place is a small picture (house, training cone, shopping bag, die, stadium; grey = not built yet; a gold star = a story wants you there), north is the red notch on the rim. Tap it to open the full map."],
          ["The full map: drag, pinch or + and −", "The full map is a 3D model of the area on a board. Drag turns and tips it, pinch (or the mouse wheel, or + and −) zooms; the compass turns with it. Nothing is saved. On Low 3D quality (?q=low) it is a flat painted map instead."],
          ["The full map: a model or a name, then Go here", "Tap a place's model or its name at the bottom: it lifts and the card shows how far it is by road. Go here sets that place as your destination: a yellow line on both maps and pale yellow dashes on the road show the way. 'Clear destination' removes it. The streets' credit (© OpenStreetMap contributors) is on this map."],
          ["Get out here (stopped in a place's ring on the road)", "Ends the drive at that place. On this page the training ground opens the real compound; the others only say where the career would take you (your house = the garden, high street = the 3D shopping street, casino = the casino). The kart track opens the kart race and the cage pitch, the rec and your mural their 3D places (with ?career=1); leaving puts you back in your car there. A story's place for a while plays its scene. The stadium and your statue say 'Not built yet'."],
          ["?career=1 with ?open= / ?mission= / ?expire=1 / ?seen=1 / ?at= / ?map=1", "Places a story adds. ?open=kart-track (or cage-pitch, the-rec, town-mural, statue-plinth): a story has just opened it; the full map opens by itself, glides to it, it rises and a card says 'New: Your kart track'. ?mission=studio: the screen-test story's studio is on the map with a clock, its deadline on its card and a pill while you drive; get out there and the story's scene plays. ?mission=hotel (or restaurant, hospital, office-block, park, tv-studio): a plain place for two weeks, no story. ?expire=1: its time is up; it sinks into the board. ?seen=1: no rising. ?at=<place>: start at its spot. ?map=1: open the map at once. Nothing is saved."],
          ["?career=1 with ?move=1 / ?towns=3 / ?fog=0 (towns)", "Each club you play for has its own town. ?move=1: you have just signed for Aston Villa, so moving day plays (the old town's board tips away, the new one rises, a card 'New town: <name>' in the club's colours; Skip or 'Drive round <name>'). ?towns=3: a career that has lived in three towns; the full map's Towns button lists them, Visit drives an old one (its kart track is there), '‹ Back to <town>' comes home. ?fog=0: no fog. With the fog, a new town is grey and its places are '?' until you pass within about 60 m. Nothing is saved."],
          ["🎥 in free driving", "Behind the car, in the car, or wide (high and well back). Out of the car: over the shoulder, your eyes, or wide."],
          ["🚶 Get out / 🚗 Get in (free driving)", "Stop the car anywhere and press Get out: you step out beside it and walk. Hold and drag to walk (push further to jog), or tap a spot and he walks there round things. Walk back to the car for Get in. Keys: E out and in, W A S D to walk. You cannot walk through houses, hedges, cars, trees or lamp posts."],
          ["🚲 Bike / Ride / Step off", "On foot: Bike brings your bike beside you (it starts outside your house); Ride when you stand at it. It steers like the car, up to 13 mph, and goes on roads, pavements and grass. Step off when it is nearly stopped; it stays there. Key: B."],
          ["❗ on the round map and in the street", "A street moment: someone wants you (a photo, kids with a ball, a shirt to sign, a lost ball, a bike race, a parcel). Walk up to them, pick one of two replies, do the small thing. It changes fans, reputation or mood a little; walking away counts too. At most one at a time, a few minutes apart, none while a story is waiting. On Low there are no people walking the pavements."],
          ["Skip › (free driving)", "Takes you straight to your destination (none set: the training ground from home, home from anywhere else)."],
          ["Career drive is free driving: On / Off", "On by default. On: when the drive is on in the career it is free driving with the map. Off (this device only): the career uses the old guided drive. Same as ?freedrive=0 on any page."],
          ["Drive in / Drive back", "To training (the drive, then the real compound's arrival: barrier, bay, you at your car; walk to the gym door) or home from training (ends at the fork: Home / Casino / Shop, then a fade)."],
          ["Steer: Lanes / Thumb stick / Tilt", "How you steer. Lanes: the car drives itself, tap the left or right half of the screen to change lane. Thumb stick: a stick bottom left slides you across the road. Tilt: tilt the phone. The car can never leave the road or crash. Remembered on this device only."],
          ["Call: by chance / No call / a call's name", "By chance: one drive in three rings. No call, or force one call to see it."],
          ["Event: by chance / No event / fan-crossing / speed-camera / mate-race / breakdown / rain", "Something on the road, at most one a drive besides a call (by chance about three drives in five, the same day always the same). A fan waving at a crossing (honk back: fans +2), a speed camera (press Slow down in time or a small fine, 1.5% of a week's wage), a team-mate wanting a race (a short burst; a better car wins more often), a broken-down car (help: reputation +1), or rain (mood −1). Each one shows its card, then what it changed."],
          ["The event's buttons", "Your answer (or the camera's Slow down). On this page nothing is saved: the line under the picture lists what it would change in the career."],
          ["Hold anywhere on the picture", "Faster (about a third). Let go to ease off. It still slows for the roundabout and the gate."],
          ["Tap the left or right half", "Lanes only: change lane, e.g. to overtake the slow car on the lane. If someone is coming the horn sounds and you stay put."],
          ["🎥 (top right)", "The camera: behind the car, the bumper, or in the car (the dash, the wheel, the phone)."],
          ["Skip › (top right)", "Ends the drive from any frame (a fade, then the compound). In the compound's arrival, Skip puts you straight at your car's door."],
          ["The gym door (in the compound, after the arrival)", "Walk up and Go in: the page says where the career would take you (the gym)."],
          ["The call's two buttons", "Your answer (e.g. Go on then / Not the car). It changes nothing yet: it shows what it would do, and leaves a memory for the people plan (listed under the picture)."],
          ["← Home / ↑ Casino / Shop → (the fork)", "Where you go after training. Just the choice and a fade for now."],
          ["↻ Restart", "Starts the drive again."],
          ["In my career: On / Off", "Off by default. On (this device only): in the career, the garden's training gate opens the drive, then the compound; its gym door opens the 3D gym; '‹ Drive home' is the drive back to the fork (Home = the garden, Casino, Shop). An event's small effect is saved on the career. Same as ?drive=1 on any page."],
        ],
      },
    ],
    saving: ["Nothing is saved from this page. No career is touched. The steer choice, the 'In my career' switch (localStorage kib-drive-to-training) and the 'Career drive is free driving' switch (localStorage kib-free-drive) are remembered on this device only."],
    inGame: ["Off by default. With 'In my career: On', the career's garden training gate opens it (components/star/DriveToTraining.tsx, phase drive-3d); the events' effects are saved on the career through dilemmas.ts applyEffects. DRIVE_IN_GAME in lib/star/drive3d/careerFlag.ts turns it on for everyone."],
    dev: "components/star/Drive3D.tsx · app/star-drive3d-dev/page.tsx · lib/star/drive3d/{route,car,drive,calls,events,cars,scene,rig,arrival}.ts · the arrival is drawn by lib/star/world3d/testScene.ts (opts.arrive) · stills: scripts/drive3d/arrival-shots.mjs · the cut cars: tools/cars/ (public/star/drive3d/) · stills: scripts/drive3d/event-shots.mjs · tests: tests/star/drive.mts, tests/star/driveArrival.mts, tests/star/driveEvents.mts · the neighbourhood round the road: lib/star/neighbourhood/ (?nb=0 the old open fields, ?area=city-suburb|lower-league-town|leafy-suburb, ?mapseed=N), stills scripts/drive3d/neighbourhood-shots.mjs, test tests/star/neighbourhood.mts · ?career=1 = the career's own drive screen (components/star/DriveToTraining.tsx) with a made-up career, nothing saved (app/star-drive3d-dev/CareerDrive.tsx) · free driving: lib/star/drive3d/{freeRoads,freeCar,mapPlaces}.ts, components/star/DriveMap.tsx, the map's paint and 3D model lib/star/drive3d/{mapPaint,map3d}.ts (stills scripts/drive3d/map-shots.mjs), test tests/star/freeDrive.mts, ?free=home|compound|highstreet|casino ?unlocks=all ?wanted= ?dest=, the write-up docs/plans/FREE_DRIVE_AND_MAP.md · towns: lib/star/towns/, components/star/TownMove.tsx, test tests/star/towns.mts, stills scripts/drive3d/towns-shots.mjs",
  },

  "/star-world3d-dev": {
    title: "3D world kit",
    what: "The first test of people who live in the 3D places: the house lounge and a garden where people use things. In the house you sit on the sofa, watch the TV and take a can from the fridge. In the garden two team-mates sit on the bench and chat, now and then one stands up to stretch, and a third drops round at the gate, sits, has a drink and leaves. Tap anyone to talk. Not in the real game yet: the game's house and garden are unchanged.",
    buttons: [
      {
        items: [
          ["Eye button (top right; bottom right on the world kit)", "First person | third person: tap to see through his eyes (gold = on), tap again to go back behind him. Drag to look round. Using something (a seat, a card, a machine) shows him in third person and goes back into his eyes after. Remembered on this device only (lib/star/three3d/viewCam.ts), never in the save."],
          ["House / Garden (above the scene)", "Which place opens: the house's lounge (sofa, TV, fridge) or the garden (bench, gate, team-mates)."],
          ["starter / flat / penthouse / house / villa / estate", "Opens the LIVING HOUSE of that home (the real house screen with every room of that home): things to use in every room (sofa and TV, fridge, bed, shower, mirror, coffee machine, treadmill, pool table, loungers, cinema seats) and team-mates round (1 in the starter flat up to 4 at the estate). Walk through a doorway to the next room. Same as ?place=house&tier=villa. Nothing is saved; a home reaches the real game only once it is switched on in the code (LIVING_TIERS)."],
          ["Gym (above the scene)", "THE GYM, GTA 6 style (same as ?place=gym): a bench press, two treadmills, a heavy bag, and (phase 2) a pull-up bar, the power rack for back squats, two mats (push-ups, plank, Nordic curls with an ankle roller, a mobility flow), a plyo box (box jumps, the Copenhagen plank), an agility ladder and a landing pad; one team-mate runs, drinks and goes round the new kit on his own. Tap a machine, then Start: a mini-game of its own (not football). One thumb: hold, tap, a beat or a zone, each game says which. Every game can be failed (a bounce, a fall, a dropped grip, stuck in the hole). Not in the career yet. Demos: ?demo=pullup, squat, pushup, plank, nordic, copenhagen, boxjump, ladder, landing, mobility, tour (four in a row), body1 to body4."],
          ["Body A 1 2 3 4 (gym strip)", "The body follows the gym's own levels a window late (Strength broadens him up to about 4.5%, Cardio leans him out; his height never changes). A = from your gym points; 1 to 4 previews a level. Only on this page, never saved."],
          ["Strength / Cardio / Focus / Resilience strip (gym)", "Your four gym levels (1 to 4), today's ring (three dots: any three exercises; they close it when they train at least two different stats; more does nothing that week) and the workout window. Resilience comes from Nordic curls, the Copenhagen plank, landing balance and the mobility flow. Only on this page, never saved."],
          ["Compound (above the scene)", "THE TRAINING COMPOUND (same as ?place=compound; Harry, 28 Nov 2026, phase 1: the grounds). You have just parked: your car in the front row, the gate with the club's crest board and the security hut, the forecourt, the main building (the gym door, reception, the canteen), three pitches with goals, mannequins, cones and poles, a small stand, lamps and floodlights. The coach (with his clipboard), Den the kit man and four team-mates go about their morning. Tap a door: the gym door takes you into the gym; reception and the canteen say what is coming. ?sky=day|sunset|night picks the light. Not in the career yet; no car driving yet (a later phase)."],
          ["Gym door / Reception / Canteen (compound)", "Tap a door, walk up, then Go in. Every door fades to black and opens its own place: the gym, reception or the canteen (the Reception and Canteen buttons above open them straight away)."],
          ["Reception / Canteen (above the scene)", "The compound's two rooms (same as ?place=reception|canteen; lib/star/world3d/roomsPlace.ts). Reception: tap the receptionist (or his desk) for the next match and when you leave, read from this page's made-up career's clock; the trophy cabinet lists the career's trophies; the screen shows the next fixture; sit on the sofa or an armchair. Canteen: walk to the counter and the lunch card opens (the same card as the Training page: plates, Wait till 12:30); tap a team-mate and you sit beside him with his table options (Chat, Long lunch). Stand up / Done closes it. ?hall=chef|canteen|counter|urn shows the club's size (a chef at the top, a tea urn at the bottom)."],
          ["‹ Compound (top left, in reception or the canteen)", "Back out of that room's door: the compound opens with you on the forecourt just outside it, facing away."],
          ["‹ Compound (top left, in the gym after its door)", "Back out of the gym's door: the compound opens again with you on the forecourt just outside the gym door, facing away from it (not by your car). Only there after you walked in through the compound's gym door."],
          ["Home gyms (?place=gym&homeGym=starter|flat|penthouse|house|villa|estate)", "Your HOME gym of that house level (lib/star/gym/homeGym.ts): the club gym's own machines and games, only the ones that level has (3, 3, 5, 7, 9, 13; every level can close the week’s ring), inside walls of its size in that house's look (floor, paint, window view; the house's is a garage with a roller door; the villa and estate a mirror wall; the estate a wood-slat wall with a TV, a towel rail, a warm cove light and a sauna door you can look at but not use). No team-mate. In a living house, the workout mat (starter studio; flat and penthouse bedroom; the house's garage) or the gym room's treadmill and mat (villa, estate) has Start a workout, which opens it; its ‹ House goes back."],
          ["The gate and the crest board (compound)", "Tap the gate: Walk in takes you through. Tap the crest board: Take a photo (a line on the card; nothing is saved)."],
          ["Play a match ▸ (gym)", "Moves the gym on one gap between matches: the window counts down. Train inside it for full points; miss it and Strength and Cardio slip back."],
          ["✕ (during a gym game)", "Stops the game; what you did still counts."],
          ["Water cooler: Protein shake (gym)", "A shake this week: the week's gym points ×1.2."],
          ["↻ Restart", "Opens the place again from the start (the same people, the same day)."],
          ["Tap the floor", "You walk there, round furniture and round people."],
          ["Tap the sofa, the TV, the fridge, the bench or the gate", "You walk up to it and its card opens. Sit down / Watch TV / Take a can: you do it. Stand up ends it."],
          ["Tap a team-mate", "You walk up to him, he looks at you, and his card opens with a couple of lines."],
          ["Chat (on a team-mate's card)", "The living world's chat: a line from the book and a small bond change, on this page's made-up career only. Once a week per team-mate; after that he says you already spoke."],
          ["See you / Not now / OK", "Closes the card."],
          ["Pinch or scroll the wheel", "Zooms the camera out behind you and back in (camera D)."],
          ["The strip at the top", "The game clock and what each team-mate is doing."],
        ],
      },
    ],
    saving: [
      "Nothing is saved. The made-up career lives on this page only and is gone when you leave or restart.",
      "The address can hold a set-up: ?place=house|garden|gym|compound|reception|canteen, ?hall=chef|canteen|counter|urn (the canteen), ?sky=day|sunset|night (the compound), ?q=low|medium|high (the quality tier), ?fps=1 for the frame meter, ?bare=1 full screen, ?demo=sofa|fridge|visitor|talk|arrive|compound|drive (a scripted run for filming; arrive = car park, through the gate, in at the gym door; drive = the drive's arrival, then in at the gym door), ?arrive=hatch|family|suv|sports|classic|super (the compound opens with that car's arrival: under the barrier into your bay, then you at its door; Skip › top right).",
      "The compound's speed is measured from every viewpoint on a Galaxy S20 screen (scripts/world3d/compound-measure.mjs) and written into lib/star/world3d/compoundPlan.ts; the test tests/star/compound.mts holds it to the budget (Medium 90 draws and 90k triangles, Low 60 draws). Nothing is committed from this page.",
    ],
    inGame: [
      "Nowhere yet. This is phase 1 of the shared world kit (docs/research/world-3d-2026-11-20.md); the real house and garden get it once Harry approves.",
    ],
    needs: [
      "A phone or browser that runs 3D (WebGL).",
    ],
    dev: "components/star/World3D.tsx · app/star-world3d-dev/page.tsx · lib/star/world3d/{smartObject,routine,npc,interact,budget,testScene}.ts · home gyms: lib/star/gym/homeGym.ts, lib/star/world3d/gymPlace.ts (home), scripts/world3d/{home-gym-shots,home-gym-house-shots}.mjs, tests/star/homeGym.mts · the compound: lib/star/world3d/{compoundPlan,compoundPlace,farBodies}.ts, scripts/world3d/{compound-shots,compound-measure,compound-rooms-shots}.mjs · the rooms: lib/star/world3d/{roomsPlan,roomsPlace}.ts, components/star/LunchCard.tsx · tests: tests/star/routine.mts, tests/star/compound.mts, tests/star/compoundRooms.mts · the lounge itself is lib/star/home3d/roomBuild.ts (unchanged)",
  },

  "/star-street-dev": {
    title: "Shopping street",
    what: "The shopping street (phase 1): a short high street at golden hour you walk down from your garden's gate. Four shop fronts with doors: KNOWITBALL (the 3D shop), KIB MOTORS (the car showroom: the next car you could buy turns behind the glass with its real shop price), THE DRIP (the boutique, real price tags) and the BARBER (open: walk in, sit in the chair, try styles on your own head, pay, a cut, walk back out). People walk the pavements and cross at the zebra; cars are parked along the kerbs. In a career it opens out of the garden's gate.",
    buttons: [
      {
        items: [
          ["From the garden / At shop / At cars / At drip / At barber", "Where you appear: at the bottom of the street (as from your garden's gate), or just outside that door (as when you come back out of it)."],
          ["New career / Rich career", "A brand-new career, or one that owns the first cars and the cap: the showroom and the boutique windows then show the next thing to buy."],
          ["↻ Restart", "Opens the street again from the start."],
          ["‹ Garden (top left)", "Leaves the page (in a career: back to your garden's gate)."],
          ["Stick (bottom left), W A S D / arrows (+ Shift)", "Walk, jog. Drag the street to look round."],
          ["Tap the ground / tap a shop front", "You walk there / to that shop's door."],
          ["Walk through an open door, or its card's button (Shop ›, Cars ›, Drip ›)", "Here: the 3D shop's door opens the 3D shop test page; the Cars and Drip doors only show a note (in a career they open the shop's Cars and Drip aisles, and Back comes out of that door again)."],
          ["Barber › / walking through the barber's door, or Into the barber's (top bar)", "Opens the barber's: you walk to the chair and sit. Your hair (Straight, Wavy, Curly, Coily) lists only the styles that suit it; tap a style and it is on your head at once while the chair turns side to side (⟳ stops it; drag to turn it yourself). Beard: as it is, clean shaven, stubble, heavy stubble, beard. Pay · Cut: the barber works behind you for a few seconds, then you in the mirror with what it did (mood, fans, money, minutes). Another style, or Leave › (you stand up and walk out, back on the street at the barber's door). The made-up career's money really goes down here, on this page only."],
          ["Walking off the bottom of the street", "Here: a note. In a career: down the lane, back to your garden's gate."],
          ["Eye button (top right)", "First person | third person, as in the garden and the 3D shop (remembered on this device)."],
          ["Pinch or scroll the wheel", "Zooms the camera out behind you and back in (camera D)."],
        ],
      },
    ],
    saving: [
      "Nothing is saved. The made-up career lives on this page only.",
      "The address can hold a set-up: ?bare=1 full screen, ?arrive=gate|shop|cars|drip|barber, ?outfit=hoodie|tee|shirt|tracksuit|coat, ?q=low|medium|high, ?walkers=0..6, ?film=1; the barber's: ?barber=1 (straight in), ?seated=1 (already in the chair), ?skin=deep|fair…, ?head=h1..h6, ?hair=black|brown|fair|blond, ?cut=afro.k.0.1.1 (the hair you walk in with). Stills: node scripts/barber3d/shots.mjs OUTDIR deep h1 coily.",
      "In a career a cut is saved on the career (career.hair: the style, your hair type, the beard and the weeks of the last cut and shave, about 15 bytes) with its price, its clock minutes, and its mood and fans points (lib/star/barber.ts).",
    ],
    inGame: [
      "Your garden's gate: walk out of it (or tap High Street › at the gate) and you are at the bottom of the street. Its doors open the 3D shop, the shop's Cars aisle, its Drip aisle and the barber's; their way back brings you out of the same door. Your cut then shows on your player in every 3D place.",
    ],
    needs: [
      "A phone or browser that runs 3D (WebGL).",
    ],
    dev: "components/star/Street3D.tsx · app/star-street-dev/page.tsx · lib/star/street3d/{plan,scene,textures}.ts · app/star-dev/page.tsx phase street-3d · test: tests/star/street3d.mts",
  },

  "/star-sprites-dev": {
    title: "3D match figures",
    what: "The new small 3D players and keepers on their own, at the real match size: two clubs in their real kits running, standing, striking, celebrating, and a keeper diving. A 4x zoom underneath shows one of each.",
    buttons: [
      {
        items: [
          ["❚❚ / ▶ (top bar)", "Stops and starts the men moving, so one frame can be looked at closely."],
          ["On the pitch / 4× zoom (left list, top row on a phone)", "Jumps to that part of the page. Pages: 3D animations, 2D animations."],
        ],
      },
    ],
    saving: ["Nothing is saved. No career is touched."],
    inGame: ["The same figures are drawn in the match's New view (Settings: Players in the match → 3D)."],
    dev: "app/star-sprites-dev/page.tsx · lib/star/sprites.ts · public/star/sprites/ (made by tools/sprites/bake.mjs from the rigged models, which are not in the repo)",
  },

  "/star-sound-lab-dev": {
    title: "Sound Lab",
    what: "Hear, edit and rate different sounds for each thing that happens in a match (a pass, a shot, a save, the net, the whistle, the crowd), then send us your favourites.",
    buttons: [
      {
        items: [
          ["Now against new", "The match's own sounds next to our sound files: kick, net, gloves, crowd, whistle and post. Tap Now, then New (both play equally loud), then Keep now or Use new. Copy my answers makes a list to paste to us. The match does not change until we swap the winners in."],
          ["Layout: One sound | All sounds", "Two ways to see the same sounds. One sound: the events down the left (a drop-down on a phone), one sound open at a time with a big picture. All sounds: every sound as a short row; tap its name or Edit to open it in the Edit sound panel (under the row on a phone). This device remembers your choice."],
          ["Events (left list, drop-down or top pills)", "Pick what you are listening to: pass, shot, first touch, keeper save, keeper catch, post/bar, net, block, header, whistle, goal roar, near miss. A ✓ means you have picked one for it. In All sounds the pills jump to that event."],
          ["Sound tabs (One sound)", "The sounds for that event. Tap one to open it. ✓ marks your pick, ★ your stars."],
          ["▶", "Plays that sound. The first tap also switches sound on (phones keep it off until you tap)."],
          ["Pick circle (All sounds rows)", "Same as Pick this: your favourite for that event."],
          ["IN GAME NOW / FILE", "\"Current (match)\" is the sound the live match makes today. \"Current file\" is the recorded file the game has (goal videos use it), including any replacement uploaded on the Sound Board."],
          ["Green picture / blue bars", "The shape of the sound (loud parts tall) and how much low (left) and high (right) it has. The number is its length in seconds."],
          ["★ ★ ★ ★ ★ (Rate this effect)", "Rate it. Tap the same star again to clear it."],
          ["Pick this / ✓ My pick", "Your favourite for this event (one per event). Tap again to un-pick."],
          ["Note", "Write what you like or don't. It goes into the export."],
          ["Edit ▾ (or Edit on a row)", "Opens the sliders: Volume, Pitch, Length, Brightness, Punch, Body (low end), Room (echo). Let go of a slider to hear the change."],
          ["Reset", "Puts that sound's sliders back to how it was made."],
          ["Copy recipe", "Copies how that sound is built plus your slider settings, for us."],
          ["Save WAV", "Downloads that sound, with your sliders, as a .wav file."],
          ["▶ Pass → shot → GOAL (and the other blue buttons)", "Plays a short run of sounds together, using your pick for each event (or your best rated, or the first one), so you can judge them side by side."],
          ["Export my picks", "Copies a short plain-text list (each event → your pick, its stars, sliders and note, plus any other sounds you rated) and shows it in a box. Paste it to us."],
          ["Clear everything", "Wipes your ratings, notes, slider edits and picks on this device."],
        ],
      },
    ],
    saving: ["This browser only, instantly. Ratings, notes, slider edits and picks stay on this device; nobody else sees them until you send the export."],
    inGame: ["Nowhere yet. It is for choosing. Once Leo picks, the chosen recipes can be built into the match's sounds."],
    dev: "app/star-sound-lab-dev/page.tsx · lib/star/sfxLab.ts (recipes, the pure renderer, export) · tests/star/sfxLab.mts · files via lib/star/sfx.ts sfxUrl() · the live match's sounds: lib/star/matchSound.ts",
  },

  "/star-vfx-lab-dev": {
    title: "Visual Effects Lab",
    what: "See, edit and rate different pictures for each big moment in a match (a hard shot, a soft pass, the ball's trail, a save, a catch, a dive, the post, the net, a block, a header, a near miss, the goal moment), try your picks in a real match on the same page, then send us your favourites.",
    buttons: [
      {
        items: [
          ["Moments (left list; a row along the top on a phone)", "Pick which moment you are looking at. A ✓ means you have picked one for it."],
          ["Version tiles (under the big picture)", "Every version of this moment. Tap one to show it big and to rate, pick, note or edit it on the right. A tile shows ✓ pick, its stars, and LIVE while it is open in Edit."],
          ["Big picture (4 small pictures)", "The effect at four moments of its life, start to end, left to right. Drawn once each time you change something; nothing animates here."],
          ["IN GAME NOW", "\"Current (match feel)\" is what the match draws today. Some moments draw nothing today; the card says so."],
          ["★ ★ ★ ★ ★", "Rate it. Tap the same star again to clear it."],
          ["Pick this / ✓ My pick", "Your favourite for this moment (one per moment). Tap again to un-pick."],
          ["Note", "Write what you like or don't. It goes into the export."],
          ["Edit ▾ (Edit panel, right)", "Opens the dials that style uses: size, length, strength, colours, how many, spread, camera shake, freeze at the hit, camera punch-in, and the word on comic bursts."],
          ["Reset", "Puts that variant's dials back to how it was made."],
          ["Copy recipe", "Copies how that variant is built plus your dials, for us."],
          ["Use my picks in the live match below", "On: the real match at the bottom draws your picks (and the variant you have open in Edit) on real kicks, saves and goals. Off: the match draws what this phone's game draws."],
          ["Live match", "The real engine (the same one a career plays) with the Play Area's settings. Play chances to see your picks in motion."],
          ["Export my picks", "Copies a short plain-text list (each moment → your pick, its stars, changed dials, the full recipe and your note, plus anything else you rated) and shows it in a box. Paste it to us."],
          ["Clear everything", "Wipes your ratings, notes, edits and picks on this device."],
        ],
      },
    ],
    saving: ["This browser only, instantly. Nobody else sees your picks until you send the export."],
    inGame: ["Nowhere yet. It is for choosing. The live match on this page is the only place the picks are drawn; the career match never uses them. Once Leo picks, the chosen recipes can be built into the match."],
    dev: "app/star-vfx-lab-dev/page.tsx · lib/star/vfxLab.ts (variants, the pure drawing, export) · CanvasMatch `vfxOverride` (TEST_ONLY in scripts/one-engine-guard.mjs) via EnginePlay · tests/star/vfxLab.mts · today's feel: lib/star/matchFeel.ts + matchFeelDraw.ts",
  },

  "/star-radar-dev": {
    title: "Match Radar",
    what: "Watch the match that runs behind your highlights — all ninety minutes, minute by minute: who has the ball, where it is, the momentum, and the moments that would be yours. It is the real unseen match, not a copy.",
    buttons: [
      {
        items: [
          ["Layout: Three columns | Big pitch", "Two layouts of the same page. Three columns: live radar and momentum on the left, the pitch in the middle, the match settings and minute-by-minute on the right. Big pitch: a big pitch with the radar and minute-by-minute beside it, the momentum (Events) under it. This device remembers your choice."],
          ["▶ / ❚❚", "Starts and pauses the clock. At full time it becomes ↻ and plays the same match again."],
          ["1× 2× 5× 10× 20×", "Match minutes per second. 20× plays a whole match in about 4½ seconds."],
          ["↻ (right of the speeds)", "A new match — a different roll of the same fixture."],
          ["The pitch", "Your goal on the left, theirs on the right. The dot is the ball, ringed in the colour of whoever has it; the arrow is the way they're attacking; the lit box is the area of the pitch it's in."],
          ["⭐", "A chance the match would hand to YOU — in a career, the highlight you play."],
          ["⚽ You score / ✕ You miss / Bench odds", "Only with \"Stop and ask me\" on: decides how your highlight went. Bench odds is the rate the game uses when you're not on the pitch."],
          ["Momentum strip", "A bar a minute: up is you on top, down is them. ⚽ marks goals, ⭐ your highlights, 🚑 an injury."],
          ["🚑 Injury", "The unseen match doesn't injure anyone minute by minute. A career checks once, at full time, from the energy you finish on — the radar does the same check and shows it at 90' and on the full-time card."],
          ["Change (The match panel)", "Opens the settings: both clubs and how strong they are, home or away, your position, your energy at kick-off (for the injury check), and whether your highlights stop the clock."],
          ["Real world (the Real world · many matches panel) · 100 / 200 / 500 · Measure", "Plays the real unseen match that many times with The match panel's settings, the match before December 2026 (Old) and the match in the game (New), and puts shots, goals, shots that score, corners and possession beside real football (free Wyscout data, 1,941 matches: lib/star/sim/realTargets.json). Rows the match does not model yet (shots on target, blocks, saves, cards, offsides, headers) show the real number only. It reads; it changes nothing."],
          ["Fun targets (DRAFT, the Real world · many matches panel) · Run it", "Plays the real unseen match 200 times for each position (striker, winger, attacking mid, central mid) at an even game, +20 and −20. Each row shows ours against Harry's target, ✓ in range, ✗ out. The radar has no league input yet, so ours is checked against the National League and the Premier League side by side. A broken guardrail (shots a match 21–28, nobody over 36 season goals) is shown in red. Season goals are not judged: they show what share of chances your shooting would need to score."],
        ],
      },
    ],
    saving: ["Nothing is saved. Changing a setting starts the match again; leaving the page forgets it. Fun targets only reads the table in lib/star/funTargets.ts; edit that file to change a number. Real world only reads lib/star/sim/realTargets.json, made by scripts/opendata/reduce_resource.py from the free data (never edited by hand)."],
    inGame: [
      "Nowhere — it's a window onto the match the career already runs. Every minute is the real match's own function; your highlights are the moments a career would stop and let you play.",
    ],
    dev: "app/star-radar-dev/page.tsx · components/star/MatchRadar.tsx · lib/star/matchRadar.ts (calls tick/resolveScenario in lib/star/hiddenMatch.ts) · Fun targets: components/star/FunTargetsReport.tsx, lib/star/funTargets.ts (the table), lib/star/funTargetsMeasure.ts, tests/star/funTargets.mts · Real world: components/star/RealWorldTable.tsx, lib/star/sim/realTargets.json (scripts/opendata/reduce_resource.py; credits in lib/star/dataCredits.ts)",
  },


  "/star-sim90-dev": {
    title: "Full match",
    what: "A whole simulated ninety minutes you can watch: 22 men and the ball. It is played live: the unseen match the career runs plays only up to your next chance, you play that chance, and the rest of the match plays on from how it went (score, momentum, who has the ball). This page stages it in each club's formation.",
    buttons: [
      {
        items: [
          ["Match + events | TV broadcast", "Two layouts of the same page (top right; its own row on a phone). Match + events: the match with the events list beside it. TV broadcast: the match full width, then a momentum graph, the controls, and the events and teams under it. This device remembers your choice."],
          ["Momentum (TV broadcast only)", "How the match has swung so far, minute by minute: above the line the home side is on top, below it the away side. ⚽ marks each goal (tap one to watch it). Tap the graph to jump back to that moment."],
          ["▶ / ❚❚", "Starts and pauses the match. At full time it becomes ↻ and plays it again from kick-off."],
          ["1× 4× 16× 60×", "How fast the match plays. 60× plays all ninety minutes in about a minute and a half."],
          ["↻ (right of the speeds)", "A new match: a different roll of the same fixture."],
          ["2D | 3D | Radar", "One view, three ways to show it: the TV picture, the 3D picture, or the radar (who has the ball each minute, and where). Only the one you pick is drawn. This device remembers your choice. Default 2D."],
          ["The slider", "Drag back to any moment already played. You can't jump ahead: the rest hasn't happened yet."],
          ["Match events", "Goals, saves and misses so far, newest first (Show all adds corners and every shot). Nothing shows before it happens. Tap one to watch it again."],
          ["Change", "Pick both clubs and how strong they are. The match starts again."],
          ["Your chance (no button)", "You watch until the ball reaches you. At each of YOUR chances (home is your side) the real match takes over (2D or 3D, as Settings says), with no question. Score it and it's a goal in this match; miss it and it isn't. The rest of the match is played from that score."],
          ["Back to the match", "Once the chance is over the match carries on by itself after 3 seconds (the button counts down). Tap it to go at once. Leaving a chance early counts as a miss."],
          ["Watch only (don't play my chances)", "Off by default. On: your chances are settled at the bench rate (how often a chance goes in for whoever plays instead) and the match plays straight on."],
        ],
      },
    ],
    saving: ["Nothing is saved. Changing a setting starts a new match; leaving the page forgets it (the 2D | 3D | Radar choice is the one thing this device keeps). The same match and the same results always play out the same way. Real squad names come from the league-squads data route; made-up names when it does not answer. The teams swap ends at half-time; keepers dive on saves. The side on the ball looks forward first, runs with it into space and switches play only when its side is shut."],
    inGame: [
      "Nowhere — a test page. The score and the chances are the real unseen match's, with your results fed in the career's way; the men's positions and passes are made up to show it.",
    ],
    dev: "app/star-sim90-dev/page.tsx · components/star/Sim90View.tsx, Sim90View3D.tsx · lib/star/sim90.ts (startSim90 / resolveSim90Chance; runs lib/star/matchRadar.ts live, places men with formationShape.ts) · drawn by lib/star/goalClip/render.ts (camera \"match\") · test tests/star/sim90.mts",
  },

  "/lineups": {
    title: "Squad Builder",
    what: "Every club's formation, starting XI, bench and manager — the team sheets the career game uses.",
    buttons: [
      {
        items: [
          ["Division tabs", "Premier League, Championship, League One, League Two, National League, Champions League, Europa League, Other."],
          ["Club / Formation dropdowns", "Pick a club, and the shape it plays."],
          ["Best XI", "Auto-picks the strongest eleven and a bench."],
          ["Backup", "Copy every saved lineup to your clipboard, or paste one back in and Restore it."],
          ["Who manages …?", "Type the manager's name."],
          ["Tap a player, tap where he goes", "Moves or swaps him — pitch, bench (up to 9) or reserves. Tap him again to put him down."],
          ["Saved ✓ / ⚠", "Shown bottom-right after each change: saved for everyone, or why it wasn't."],
        ],
      },
    ],
    saving: [
      "Saves on its own a moment after every change — no Save button.",
      "Saved to the shared table star_lineups, for every player's career. Only an admin sign-in can save there; otherwise you get a ⚠ and it stays in this browser.",
    ],
    inGame: [
      "Every Star Career team sheet, the club's strength in the league, and the manager name shown in the game.",
    ],
    needs: ["The star_lineups table (supabase/migrations/star_lineups.sql). Without it saves fail and every club uses an auto-picked side."],
    dev: "app/lineups/page.tsx · components/star/LineupBuilder.tsx · lib/star/lineupStore.ts · /api/star/lineups",
  },

  "/star-tuning-dev": {
    title: "Balance numbers",
    what: "Every game-balance number in the Star Career game — energy, training, ratings, sponsors, contracts, transfers — plus shop prices.",
    buttons: [
      {
        items: [
          ["Groups (left; along the top on a phone)", "Pick a group of numbers. Shop prices holds the shop; Everything shows all of them at once. A yellow count shows how many you've edited."],
          ["Number boxes and sliders", "Type a new value or drag the slider. An \"edited\" tag shows it's changed from the default."],
          ["Reset (on a row)", "Puts that one number back to its default."],
          ["Shop prices", "KIB cans (price and energy), boots and lifestyle items."],
          ["Reset everything to default (bottom bar)", "Puts every number and price back. Asks first."],
        ],
      },
    ],
    saving: [
      "Saved instantly — but in THIS browser only. Nobody else's game changes.",
      "Most numbers only take effect the next time the game loads: refresh to see an edit.",
    ],
    inGame: [
      "Only your own /star-dev game, on this device. To change the real game for everyone, ask for the number to be changed in the code.",
    ],
    dev: "app/star-tuning-dev/page.tsx · lib/star/{tuning,tuningStore}.ts",
  },

  "/admin/social": {
    title: "Social Studio",
    what: "The one place to run the in-game social media: every post, account, idea and goal video in the career saved on this device, with the game's own phone feed on the right showing the result as you go.",
    buttons: [
      {
        group: "Along the top",
        items: [
          ["Save picker (only when this browser has more than one career)", "Choose which career to work on. The studio remembers your pick."],
          ["↶ Undo: …", "Puts the feed back as it was before your last change (up to 40 steps, while this page is open). It names what it will undo."],
          ["⬇ Export save backup", "Downloads the whole career save as a file. Do this before anything big."],
          ["⬆ Restore backup", "Loads a backup file back into this slot (asks first). Undo can't undo a restore."],
          ["Open the game", "Opens the game, where Phone → Social shows the same feed."],
          ["📰 Feed · ✏️ Write · 👤 Accounts · 💡 Ideas · 🎬 Video lab · ⚙️ Settings", "The six tools. On a phone, 📱 Phone shows the live feed."],
          ["Phone → Social / After the match (above the phone)", "The phone shows the feed as the Social app, or as the screen you see straight after a match. Hearts and Goal of the Month votes work there and save."],
          ["Make a sample career (only when there is no career)", "Makes a test career with six matches played, in this browser's signed-out slot."],
        ],
      },
      {
        group: "📰 Feed",
        items: [
          ["Search words / Account / Kind of account / Picture / Phone tab / Week / Marked / Only posts with a video", "Narrow the list. Newest first, as the phone shows it."],
          ["Tick boxes, Select all shown, Clear selection", "Pick posts for the blue bulk bar."],
          ["Bulk bar: 📌 Pin, Unpin, 🙈 Hide, Show, → Club tab, → England tab, +1 week, −1 week, Make now, ×2 likes, Remove pictures, Duplicate, Change author to… Set, 🗑 Delete", "Does that to every picked post. Delete asks first."],
          ["↑ ↓ on a post", "Moves it one place up or down the feed (by changing its time)."],
          ["Tap a post", "Opens its editor: words, who posted it, name and handle on the post, phone tab, season / week / minutes, likes / reposts / replies, Blue tick, You liked it, 📌 Pin to top, Hide, Picture (with a form for every kind)."],
          ["Save changes / Undo edits / Duplicate / ♥ Like / 🗑 Delete / Close", "In the post editor. Nothing changes until Save changes."],
        ],
      },
      {
        group: "✏️ Write",
        items: [
          ["Posted by", "Any account in the feed, or + A new account… (made when you publish)."],
          ["Insert: Your name, Your club, Last opponent, Last score…", "Drops a word that fills itself in from the save, e.g. {lastScore} becomes \"Arsenal 2-1 Chelsea\"."],
          ["Picture", "Any picture the feed can draw: scoreline, breaking news, player card, stat line, league table, top scorers, team of the week, hat-trick, transfer, trophy, poll, Player of the Month, goal video, Goal of the Month poll. Each has its own form; \"Edit as text\" edits anything."],
          ["When: Now / A set week and time", "A future week waits in the save and appears when the career gets there."],
          ["Set the likes by hand / 📌 Pin to top", "Your own numbers instead of the game's; pin keeps it first."],
          ["Publish to the feed / Start again", "Adds it to the save (top of the phone if it is now)."],
        ],
      },
      {
        group: "👤 Accounts",
        items: [
          ["Search / Kind / + New account", "Find an account or make one. Kind → \"Football Twitter (made-up accounts)\" lists the 30+ invented accounts (insider, fan channel, ratio page, scores app…). They only exist while Leo's update part \"Football Twitter feed\" is on, on this device."],
          ["Tap an account", "Change its name, handle, followers, app, letters, drawing, colours, blue tick, and How often it posts (Mute = never, ×2 = twice as often)."],
          ["Save account / Back to the game's own / Delete account", "Save it; undo all its changes; or delete one made here (its old posts stay)."],
        ],
      },
      {
        group: "💡 Ideas",
        items: [
          ["Quick idea cards (Hat-trick reaction, Last-minute winner, Transfer rumour, Manager meme, Golden Ball night…)", "Shows the posts the media would make about it, written by the game itself."],
          ["🎲 Random idea", "Three random ideas, a few posts each."],
          ["A match / A career moment / Any event / One line / Goal of the Month / Trends", "Build your own: a made-up match (every real detector runs on it), any career moment, any event with its facts, one template line from one account, a Goal of the Month poll, or the trends ticker."],
          ["See the reaction / 🔁 Re-roll / Tick all / Untick all", "Make the posts, make a new set, choose which to keep."],
          ["Dated as made / Dated now · Also update the trends · Add … to the feed", "Puts the ticked posts in the save."],
          ["Open the poll now", "A real Goal of the Month poll: the game closes it after your next match and posts the winner."],
          ["Save trends / 🌪️ Trend storm / 📌 on a trend", "Edit the ticker; add five hot trends about you; pin a trend so it stays first."],
        ],
      },
      {
        group: "🎬 Video lab",
        items: [
          ["Made-up goals / Recorded on this device", "Make goals up (scorer, minute, kind, seed: the same seed is the same goal) or pick recorded ones (several = a highlights reel)."],
          ["Style · Cut ◀ ▶ 🎲 · Title · Badge · Watermark / posted by", "How the video is cut and who it is credited to."],
          ["↻ Make it again", "Makes the video again."],
          ["Save video (on the video)", "Saves the video file to this device (or the phone's share menu)."],
          ["Post to the feed", "Posts it with your words, in that style and cut."],
        ],
      },
      {
        group: "⚙️ Settings",
        items: [
          ["Posts a match / Feed size", "More or fewer posts after each match; how many posts the save keeps (the game's own is 150)."],
          ["How often each kind of account posts", "One slider per kind (fans, pundits, tabloids…). ↺ = as the game."],
          ["Subjects / Pictures / Kinds of post chips", "Tap to turn off (red, crossed out). From the next match the game never makes them."],
          ["🔁 Re-make last match's posts", "Replaces your last match's posts with a fresh set written from what the save remembers."],
          ["Show all hidden / Unpin all / Delete posts made here / Clear studio settings / Reset feed", "Clean-up. Each asks first where it deletes."],
          ["⬇ Export media / ⬆ Import media", "The feed, accounts and settings as one file, to keep or move to another career."],
          ["Wipe kept goal videos / Wipe goal recordings", "Deletes finished video files (made again when watched) / the goal recordings themselves (can't be undone)."],
        ],
      },
    ],
    saving: [
      "This browser only. Every change goes into the career saved on this device straight away (the same save the game uses), so the game shows it next time you open Phone → Social.",
      "A signed-in career is sent to the cloud by the game the next time it is opened, like any other change.",
      "It always reads the newest save before changing it, so a match played in another tab is not lost. Still: don't edit while a match is being played.",
      "Pins, hides, account changes, weights, things turned off and pinned trends are kept on the save itself, so they carry on as the career goes on. Goal videos and recordings stay on this device.",
    ],
    inGame: [
      "The player's phone: Phone → Social and the after-match reactions show exactly what the phone on the right shows.",
      "Account changes, new accounts, weights, things turned off, feed size and posts-per-match change what the game writes after every match from now on. With none of them set the game makes the feed exactly as before.",
      "Goal of the Month posts only show when Leo's update \"Goal of the Month\" is on.",
    ],
    dev: "app/admin/social/page.tsx · components/admin/social/* · lib/star/media/studioTools.ts (page helpers) · lib/star/media/studio.ts (game hooks, read in feed.ts commit/feedFor and select.ts) · MediaState.studio, StoredPost.pinned/hidden/studio (types.ts) · tests/star/socialStudio.mts",
  },

  "/star-dev/media-lab": {
    title: "Media Lab",
    what: "A test bench for the media-feed graphics, laid out as a post wall: drop in a pose and a face and see every template in every club's colours, plus every screen it can open.",
    buttons: [
      {
        items: [
          ["Pills along the top (All, Transfer graphic, Player of the Month, Screens, Shop, Training)", "Show only that part of the wall. This device remembers the last one."],
          ["Preview team sheets (top right)", "Opens the team sheets with sample data, with the play-as picker above them."],
          ["Pose, face and sliders (left; on a phone, tap the bar to open it)", "The tools for the transfer graphic. Only there when All or Transfer graphic is picked."],
          ["Pose image / Face image — Choose file (or drop)", "Load a picture. \"remove\" clears it."],
          ["Club colours", "Re-colour the templates in that club's kit."],
          ["Treatment / Face X / Face Y / Face size / Neck line / Face brightness / Figure size / Figure up / down", "Line the face up on the pose."],
          ["Anchor", "The numbers to copy into the template once it looks right."],
          ["Player of the Month tiles", "The post cards (shortlist, someone else wins, you win with and without a photo) and the photo picker (try only, nothing saved)."],
          ["Screens: Preview on \"You won it\" / Team sheets / Match commentary", "Opens that screen with sample data."],
          ["Screens, Shop and Training tiles with Open / New / Old / Play / still-float-bounce-bobble", "Open the same views as the addresses below (the page loads again). Training: pick the level with ◀ ▶ first."],
        ],
      },
      {
        group: "The same views by address (add to the address)",
        items: [
          ["/star-dev/media-lab?trophies", "Shows the Trophy Cabinet filled with every trophy that has a picture, for judging the trophy art."],
          ["/star-dev/media-lab?contact=float (or bounce, bobble, still)", "Shows the strike screen with the ball moving that way (float = header, bounce = volley, bobble = the old hopping ball, no longer in the game). Tap the ball to try it; it starts again a moment later."],
          ["/star-dev/media-lab?shopmock=A (or =B, =C, =D)", "Shop layout ideas, not the real shop: A swipe through one big item, B a dense grid, C the shop wall with shelves, D one item per screen like a video feed. Same items and prices, a sample ★1,000,000, and a pretend buy sheet. Nothing is bought or saved."],
          ["/star-dev/media-lab?shop=kib (or =boots, =lifestyle, =landing; add &look=old for the old shop)", "Shows the shop (new look unless &look=old) with a sample National League career and ★1,000,000. Buying works on the sample only — nothing is saved. Add &bar=B or &bar=C to see the other two places for the categories (A, a word strip under the header, is the game's). Add &democlips to put two made-up goals on this device, so the For You feed shows a highlights ad. Add &locks to keep the star-rating locks (most style items locked, as for a new player). &mark=none hides the trophy level badge; The Buy pill is white on Homes and red everywhere else (to compare); &buy=A or &buy=B shows one everywhere."],
          ["/star-dev/media-lab?training=vision&level=1", "Plays one training level with every skill at 40 (skill = pace, power, technique, vision or freeKick; level 1-30). Level 1 opens on its how-it-works card. Nothing is saved to a career."],
          ["/star-dev/media-lab?feed", "Shows seven fixed sample posts at phone width, drawn exactly the way the phone feed draws them — for judging how a post looks. Nothing to press; scroll to read."],
        ],
      },
    ],
    saving: ["Nothing is uploaded or saved — your pictures stay in this browser tab and vanish on refresh."],
    inGame: ["Nothing here reaches the game on its own. The Anchor numbers go into the code by hand. The feed preview uses the same post design players see in the phone feed, so a change to how posts look shows up here first."],
    dev: "app/star-dev/media-lab/page.tsx · components/star/media/* · feed preview: components/star/media/FeedPreview.tsx",
  },

  // ════════════════════════════════════════════════════════════════════
  //  SANDBOXES
  // ════════════════════════════════════════════════════════════════════

  "/star-dribble-dev": {
    title: "Dribble (sandbox)",
    what: "Running with the ball, one chance after another, in the real match. A normal match serves the same run with your own numbers. The older tries are behind Older tries.",
    buttons: [
      {
        items: [
          ["Left thumb", "Runs. On a computer: W A S D, and Shift to sprint."],
          ["Right thumb", "Draws a skill. Up is always up the screen. On a computer: the arrow keys. Pull the ball back to shoot or pass."],
          ["Weak / Middle / Strong", "The player you are: Technique 40, 65 or 90 (Pace 50, 65, 85)."],
          ["Easy men / Normal men / Top men", "How good they are: 45, 65 or 85."],
          ["Moves", "Every skill and what to draw for it. Players find the same list in Training."],
          ["3D / 2D", "The match's two views. Your phone's own choice comes back when you leave."],
          ["Start again", "A new set of men, and the count back to nought."],
          ["Older tries", "The two first-person modes below."],
        ],
      },
      {
        items: [
          ["One-on-one duels / Open run (classic dribble)", "Switch mode. Duels is the one real matches use."],
          ["Pace / Opponent strength", "Your speed and how good the defenders are."],
          ["1 2 3 4", "Waves of defenders (duels) or chasers (open run)."],
          ["Open-side assist glow", "Shows which side is open — gives the answer away, so off by default."],
          ["Height / Tilt down / Distance behind", "The chase-cam."],
          ["Camera follow speed / Ball touch reach", "How the dribble feels."],
          ["Fixed seed", "Replay the same run every time."],
          ["Tap to start / Go Again", "A run waits for your tap before anyone moves; Go Again starts the next one straight away."],
        ],
      },
    ],
    saving: ["Nothing is saved. Any change starts a fresh run."],
    inGame: ["Nothing here changes the game. Values that feel right have to be put into the code by hand."],
    dev: "app/star-dribble-dev/{page,TakeOnTest}.tsx · lib/star/carry.ts · lib/star/runChance.ts · components/star/{FirstPersonDribble,FirstPersonRoam}.tsx",
  },


  "/mb": {
    title: "Mo and Barry",
    what: "A run-and-jump game for one to four players, online with friends. Two worlds, a story, and our own characters, places and music. Only the team and testers can open it.",
    buttons: [
      { group: "Start", items: [
        ["Play", "Shows your saved worlds. Tap one to open it."],
        ["New world", "Starts a new world: choose Mo, Barry, Pip or Dilly for your first character. Tap the world's name on its page to change it."],
        ["Who are you playing as?", "The characters in this world, each with their own coat, lives and continues. Tap one to play as them, or make a new one (up to 8)."],
        ["Play with friends", "Opens your world to up to three friends with a five-letter code. Everybody chooses their own character, and no two are the same. It is saved in your world."],
        ["Invite another", "Sends the link again while there is still room. It is also in the map's settings, and a friend can come in while you are playing."],
        ["Saved to your account / on this device only", "Where your worlds are kept. On your account they are there on any phone or computer you sign in on."],
        ["Delete this world", "Asks first. Then the world and its characters are gone from every device of yours."],
        ["Join a friend", "Type their code, or open the link they send."],
        ["Send the link", "Shares the room's link (on a computer it copies it). Your friend must be on the team or a tester."],
        ["Got their code? / Join", "Type a friend's code to go into their world."],
        ["I'm ready", "Everybody presses it, then the map opens."],
        ["Talk to each other", "Turns your microphone on. Your browser asks first. Everybody turns on their own. It stays on until you turn it off, and if the direct call cannot get through, the voice takes a second route by itself."],
        ["Play alone", "Just you, in this world, as the character you picked."],
        ["Two on this screen", "Computers only: you and a friend on one keyboard, in this world."],
        ["Look (in Settings)", "Opens the list of looks, each with its picture. Garden is the one the game starts with; Arcade, First Machine, Pocket, Neon Night, Candy, and Ink and Paper are drawn in pixels. A tap puts it on straight away and it is remembered on this device. It only changes your own screen."],
        ["Stop when I let go (in Settings)", "On: you stop dead the moment your finger or key is up, with no skid. Jumps and falls still work as normal. Off: you skid to a stop."],
        ["Settings (the cog)", "Look, Stop when I let go, sound, music, wide view, Share one view (everybody always on screen), on a phone Buttons on screen and Show thumb stick, and The old places."],
        ["The old places", "The first sixteen places. They are not part of the story."],
      ] },
      { group: "The map", items: [
        ["Walking", "Go anywhere on the path. On a phone drag anywhere, or tap a place to walk there. On a computer use W A S D or the arrows, or click a place. A path with brambles across it opens when you finish the place before it."],
        ["Walking together", "Each of you walks where you like. On one computer Mo has W A S D and Barry has the arrows."],
        ["Go in", "Step into the ring at a place and its name comes up. Tap Go in, or press Space."],
        ["I'm ready / Ready?", "With friends, everybody stands at the same place and says ready: Space online, or E for Mo and Enter for Barry on one computer. Then you go in together. Walk away to take it back."],
        ["Play (Pilfer's Gate)", "The item game, in both huts. Jump at the gate, hold on to the mesh and smack the 18 panels. Find two the same and you win that item. Two of the 18 are Pilfer and two are the big beetle: find the same one twice and you lose everything. With a friend there are no turns, and you both get whatever is won. Each hut works once, until you finish the world."],
        ["Keys at the gate", "Space jumps, E holds on or lets go, R smacks. Two on one computer: Mo has W A S D, E and R, Barry has the arrows, full stop and comma. On a phone it is swipes, see Playing on a phone."],
        ["The door", "Stand by it and press hold on (on a phone, swipe down) to leave with what you have won."],
        ["Your bag (bottom left)", "What you won. One tap, or its number key, puts it on there and then, and you go into the next place wearing it. On one computer Mo has 1 to 4 and Barry has 7 to 0."],
      ] },
      { group: "Playing on a phone (no buttons)", items: [
        ["Left side of the screen", "Put your thumb anywhere and slide. A little way walks, further is faster, past the edge of the faint circle is a full run. Slide back to turn round."],
        ["Swipe up (right side)", "Jump. Keep your thumb down to go higher. With the wing coat or the kite, keep it down to float."],
        ["Swipe down", "In the air: slam. On the ground: duck, for as long as you keep your thumb down, and slide if you were running. Push the stick while ducking to crawl, also through low tunnels."],
        ["Swipe sideways", "Spin. With the wing coat it flies you up."],
        ["Tap", "Throws a leaf or a hot seed, when you have something to throw. In the water, each tap or swipe up is a stroke."],
        ["Press and hold", "Picks up your friend when they are next to you. Let go to put them down. Swipe up while you hold to jump with them. Flick up as you let go to throw them."],
        ["Tap both thumbs together", "Wraps you in a puff that floats to your friend. It costs no life."],
        ["The item game", "The same: swipe up jumps, hold grabs the mesh, tap smacks a panel, swipe down lets go, or leaves by the door."],
        ["Show thumb stick (Settings)", "Off makes the faint circle completely invisible. It still works."],
        ["Buttons on screen (Settings)", "Brings back the old buttons."],
      ] },
      { group: "The old phone buttons (Settings, Buttons on screen)", items: [
        ["The two arrows", "Slide your thumb: near the middle walks, further out runs."],
        ["Green up arrow", "Jump. Hold it to go higher. Against a wall it kicks you off it. With the wing coat, hold it to drift down."],
        ["Down arrow", "On the ground: duck, and slide if you were running. In the air: slam. Slam next to your friend to knock them away."],
        ["Spin (the curl)", "A small lift in the air. It throws your friend if you are carrying them. With the wing coat it flies you up."],
        ["Pink hand", "Shows when your friend is next to you. Tap to pick them up, tap again to put them down."],
        ["Pink seed button", "Throws hot seeds. Only there while you wear the chilli coat."],
        ["Small puff button", "Wraps you in a dandelion puff. You float to your friend, who pops you by touching you. It costs no life."],
        ["Pause (top right)", "Stops the game and opens the settings. Online it stops for everybody, and anybody can press Carry on. Then 3, 2, 1 and you all start together."],
        ["Play on without them", "Online the game waits by itself when your friend loses signal or leaves. This carries on without them; they join in again when they are back."],
        ["Microphone (under Pause)", "Only when you play online. Green = your friend can hear you. Voices change with distance, under water, up high, in rain and near fire."],
      ] },
      { group: "Playing on a computer", items: [
        ["Keys on the screen", "The first two places show the keys at the bottom left. Whatever you can throw always shows its key."],
        ["A D or arrows", "Move. Shift runs."],
        ["W, Space or up", "Jump. S or down ducks, and slams in the air."],
        ["E, or the left mouse button", "Pick up your friend, or put them down. With the chilli coat it throws hot seeds."],
        ["Two on one computer", "Mo: A D W S, E throws, R spins, Q puffs up. Barry: the arrows, full stop throws, comma spins, right Ctrl puffs up."],
        ["R", "Spin, and throw."],
        ["Q", "Puff up."],
        ["Esc or P", "Pause."],
      ] },
      { group: "Lives, continues and items", items: [
        ["The number after ×", "Lives left. You start with 5. Every 50 dewdrops gives you both one more."],
        ["The purple flag", "Continues used. Run out of lives and it goes up by one, and you come back with 5. Fewest is leading."],
        ["Bean", "You grow tall. A hit makes you small again instead of taking a life."],
        ["Chilli, wing and nut", "A coat with a power: hot seeds, flying up, or thorns that do no harm. A hit takes the coat off."],
        ["Clover", "A life."],
        ["The bar in a boss fight", "How much the boss has left."],
        ["The bell", "Ends the place. Jump to ring it higher for more drops. Your friend has 5 seconds to ring it too."],
      ] },
    ],
    saving: ["Your worlds, seeds, lives and continues are kept in this browser only. Another phone starts fresh, but your friend's phone keeps its own copy of a world you share. Rooms are not stored anywhere."],
    inGame: ["Only at /mb. Nothing links to it from the public site."],
    dev: "app/mb, components/mb, lib/mb (worlds.ts = the story places, map.ts, roam.ts and mapview.ts = the map, mapland.ts, mapart.ts and mapplants.ts = what it looks like, voice.ts and relay.ts = the call and its second route, trellis.ts = the two hut games, ink.ts = the drawn look). Tests: tests/mb/*.mts; worlds.mts proves every bell and seed of the story places, levels.mts the old ones. Voice soak: scripts/mb/voice-soak.mjs. The room line is lib/gaffers/net/wire.ts.",
  },
  "/gaffers": {
    title: "Gaffers",
    what: "Knowitball's football card battler. You collect footballers as stickers, pick eight, and play three-minute matches on a rooftop pitch, against a computer rival or a friend online. Only the team can open it for now.",
    buttons: [
      {
        group: "Play",
        items: [
          ["Play", "Starts a match against the rival named above it. It says Warming up while the 3D loads."],
          ["Sliders button (top right)", "Settings: sound, music, and Show me how again (replays the first-match lesson)."],
          ["Arrow (top left)", "Back to Knowitball."],
          ["The bar under your division", "How close you are to the next division. Wins add points, losses take some off."],
        ],
      },
      {
        group: "Play a friend",
        items: [
          ["Play a friend", "Opens your own room with a five-letter code."],
          ["Send the link", "Shares the room's link (on a computer it copies it). Your friend opens it and lands in the room. They must be on the team or a tester: the page is still locked."],
          ["Got their code? / Join", "Type a friend's code to go into their room instead."],
          ["1 / 2 / 3", "Which of your three teams you bring."],
          ["Ready", "The match starts when you both press it. Tap again to take it back."],
          ["Rematch / Change team", "After the match: go again, or pick another team first. The score between you is kept until you leave the room."],
        ],
      },
      {
        group: "In a match",
        items: [
          ["Drag a sticker onto the pitch", "Sends that player on, in your own half. You can also tap a sticker, then tap the pitch. Keys 1 to 4 work on a computer."],
          ["Green bar", "Tempo, what stickers cost. It fills by itself, twice as fast in the last minute."],
          ["Bars over the goals", "Each keeper's nerve. Every save uses some up; at zero, shots go in."],
          ["Speech bubble", "Shout something at the other gaffer. A friend sees it on their screen."],
          ["Pause", "Play on, sound, music, or Give up (counts as a defeat). Against a friend the match carries on while this is open."],
        ],
      },
      {
        group: "Team",
        items: [
          ["1 / 2 / 3", "Three saved teams of eight."],
          ["Any sticker", "Opens its page: what it does, Level up when you have enough copies, and Bring on to swap it into your team."],
          ["Grey stickers", "Not found yet, with the division whose packs they turn up in."],
        ],
      },
      { group: "Packs", items: [["The packet", "Tap to open: four stickers, tap each to turn it over. You get packs by winning."]] },
    ],
    saving: ["Everything (stickers, teams, points, packs) is saved in this browser only, straight away. Another phone starts from scratch."],
    inGame: ["Nowhere yet. The home page shows it to the team and testers only, in the Team only row; players who type the address are turned away."],
    dev: "app/gaffers, components/gaffers, lib/gaffers (rules in sim.ts, stickers in cards.ts). Art and sound are made by tools/gaffers.",
  },
  "/unsaveable": {
    title: "Unsaveable",
    what: "Knowitball's daily rare-answer game. The goal is a three-by-three grid: name a footballer who fits both labels of a square and you score there. The keeper knows the obvious names and saves them, and the rarer the name, the better the goal. Only the team can open it for now.",
    buttons: [
      {
        group: "Front page",
        items: [
          ["Kick off", "Starts today's match. Everybody gets the same nine squares and the same keeper, and it changes at midnight in the UK. It says Carry on if you left half way. Once you have played today it says Play an extra match."],
          ["The strip above it", "Today's match number, who is in goal and how many obvious names he saves. The more gloves lit, the better he is: easiest on a Monday, hardest on a Sunday."],
          ["Extra match", "Another grid, any time. It does not count for your streak. Once you have played today, this spot says Today's answers."],
          ["Your players", "Every player you have scored with, in the colour of the best goal he got you."],
          ["How to play", "The four rules, drawn."],
          ["Speaker (top right)", "Sound on or off."],
          ["Arrow (top left)", "Back to the games page."],
        ],
      },
      {
        group: "In a match",
        items: [
          ["Any square", "Aims there. The two labels it needs turn white."],
          ["Type a player", "Use the keys on screen or a real keyboard. Up to three names come up; tap one to shoot, or press Enter for the one with the yellow edge."],
          ["Yellow bar under the clock", "The 90 minutes last three real minutes. If you are half way through a name at 90, you get a few seconds to finish it."],
          ["×2 (top corners)", "Goals there count double. Three in a row is worth 50 more."],
          ["Cross (top left)", "Leaves. Today's match is kept, with the time you had left."],
        ],
      },
      {
        group: "After the whistle",
        items: [
          ["Any square", "Opens the names you could have had, sorted from Worldies to Tap-ins, and who the keeper knew."],
          ["Dare a mate", "Makes a link with your nine answers in it. Your mate plays the same grid, then the two are laid side by side: the rarer name takes each square."],
          ["Share", "Your score and a grid of coloured squares, with no names in it."],
          ["Extra match", "Straight into another grid."],
        ],
      },
    ],
    saving: ["Your scores, streak and players are saved in this browser only, after every goal. Another phone starts from scratch.", "A dare is carried by the link itself. Nothing is sent to our server."],
    inGame: ["Nowhere yet. The home page shows it to the team and testers only, in the Team only row; players who type the address are turned away."],
    dev: "app/unsaveable, components/unsaveable, lib/unsaveable (rules in rules.ts and game.ts). Players and grids: public/unsaveable, made by tools/unsaveable (README there). The goal, net, keeper and home picture are our own Blender renders: tools/unsaveable/look. Test: npx tsx tests/unsaveable.mts. A version that runs on its own: node tools/play-page/build.mjs unsaveable <folder>.",
  },
  "/read-the-game": {
    title: "Read the Game",
    what: "Knowitball's daily football IQ test. Five rounds of five different kinds, about two minutes, and a different mix every day. At least three of the five are from real matches; the others are trick shots, skills and calls we made. Every round is marked out of 100 and the five together make your football IQ, where 100 is an ordinary fan's day. Only the team can open it for now.",
    buttons: [
      {
        group: "Front page",
        items: [
          ["Kick off", "Starts today's test. Everybody gets the same five rounds, and they change at midnight in the UK. It says Carry on if you left half way. Once you have played today it says Play an extra test."],
          ["Extra test", "Another five rounds, any time. It does not count for your streak. Once you have played today, this spot says Today's marks."],
          ["Your brain", "Your average football IQ, your five skills, how many tests you have played, your best day and your days in a row."],
          ["How to play", "Five of the round kinds, each with a picture from the game, and where the data comes from."],
          ["Speaker (top right)", "Sound on or off."],
          ["Arrow (top left)", "Back to the games page."],
        ],
      },
      {
        group: "The real rounds",
        items: [
          ["Real goal", "The real passes before a World Cup 2018 or Euro 2016 goal. Pick who scores it. The men stand where they really touched the ball."],
          ["What next?", "A real picture as he shoots, with every player where he really was. Goal, saved or missed?"],
          ["Penalty", "You are the keeper. The taker, the match and the side he chose are real. The run-up and the ball are ours."],
          ["Free kick", "The ball stops half way. Tap where it crosses the goal line. The taker, the place and the corner are real. The ball's bend is ours."],
          ["The pass", "Tap the white shirt who should get it. The professional's own choice is worth 100."],
          ["The keeper", "Tap where he should stand for the real shot, then drag him."],
          ["Lights out", "Three seconds to look, then the lights go out. Tap where the red shirts were."],
          ["Best chance", "Three real shots. Pick the one that goes in most often from there."],
        ],
      },
      {
        group: "The rounds we made",
        items: [
          ["Trick shot", "The ball stops in the air. Which bin, bucket or hoop does it end up in?"],
          ["Three kicks", "Three balls on their way. One goes in."],
          ["Long ball", "Tap the grass where it lands."],
          ["The bounce", "Tap how high it bounces: on grass, mud, sand, wood or concrete."],
          ["The dribbler", "The skill stops half way. Which way does he go?"],
          ["The skill", "Name the skill."],
          ["The tackle", "Press Tackle! when the ball is furthest from his feet."],
          ["Goal line", "Three quick calls: is all of the ball over all of the line?"],
          ["Offside", "Three quick calls. These are made up, not real decisions."],
        ],
      },
      {
        group: "While you play, and at the end",
        items: [
          ["Yellow bar at the top", "The time left."],
          ["Next", "The next round. After the last one it says See your football IQ."],
          ["Cross (top left)", "Leaves. Today's marks so far are kept, and you carry on at the next round."],
          ["Dare a mate", "Asks your name once, then makes a link with your five marks in it. Your mate takes the same test and the two are laid side by side. Links from before 26 December just open the game."],
          ["Share", "Your football IQ and five coloured squares. No answers in it."],
        ],
      },
    ],
    saving: ["Your marks, streak and skills are saved in this browser only, after every round. Another phone starts from scratch. Days played before the new mix keep their marks, and the streak carries on.", "A dare is carried by the link itself. Nothing is sent to our server."],
    inGame: ["Nowhere yet. The home page shows it to the team and testers only, in the Team only row; players who type the address are turned away."],
    dev: "app/read-the-game, components/readTheGame (stage.ts draws the flat real rounds, yard/ the 3D ones), lib/readTheGame (kinds.ts: every kind and which day gets which; marks.ts: marks and the IQ scale; director.ts and facts.ts: real rounds; yard/: the ball and the made-up rounds). The questions: public/read-the-game, made by tools/read-the-game (README there). Test: npx tsx tests/readTheGame.mts. A version that runs on its own: node tools/play-page/build.mjs read-the-game <folder>.",
  },
  "/pro-career": {
    title: "Pro Career",
    what: "A whole football match, played as one man. You run, pass, beat defenders, shoot and tackle; the other 21 play around you. Take one player from 17 to retirement through seven divisions, or play somebody else live. It is its own game: nothing here touches a Golden Ball career. Only the team can open it for now.",
    buttons: [
      { group: "Title screen", items: [["New career", "A trial in front of three clubs. A scout asks who you are as you go: your look, name, country and what you are best at. You play three real chances, then pick a club."], ["Continue", "Back to wherever you were, even half way through the trial."], ["Play online", "One man each, on opposite equal teams, about 4 minutes. Find a match, or open a room and send the link or code."], ["Other games", "The Road, the quick league, today's challenge, lessons, moments and practice."], ["Settings", "How hard, match length, sound, camera, how to play."]] },
      { group: "Career", items: [["People talking", "Your manager, captain, agent, Nan, best mate, a reporter and your rival Marco Vance. What they say follows from what really happened. Your answers change how the manager, the team and the fans feel about you. Press Next, tap, or use Enter. Skip goes to the answer."], ["Before the match", "One thing a week, if you want: extra training, lunch with the team, the fans, or Nan. Each helps a little in the next match."], ["Play the match", "Seven league matches and a cup each season. The top two go up, the bottom two go down. Play badly and the manager leaves you on the bench."], ["Table, What the club wants, People, Your story, Your player", "Everything else about the season, and where you spend your points."], ["Summer", "The Golden Ball vote, offers from other clubs, and every second year the Nations Cup if you are good enough. You can stop from 30 and must at 35; then you go in the hall of fame."], ["Sit this match out", "Your team plays without you and the result counts."]] },
      { group: "Mouse and keyboard", items: [["W A S D, Shift", "Run, sprint."], ["Left click", "Pass to whoever you point at. Hold it to press when defending."], ["Right click", "Point, hold, let go in the green to shoot. Tackle when defending."], ["Q, F", "Through ball, skill move."], ["Space", "Slide when defending."]] },
      { group: "Controller (PS5 names)", items: [["Cross, circle, triangle, square", "Pass, shoot, through ball, skill. Defending: press, tackle, nothing, slide."], ["R2, L2", "Sprint, shield the ball."], ["R1, L1", "Hold while you shoot to curl it or chip it."]] },
      { group: "Phone", items: [["Left thumb", "Run. Push further to sprint."], ["Buttons on the right", "Pass, through, skill, shoot. Tap a team-mate to pass to him."], ["Pause", "Full screen is in here, on phones that allow it. On an iPhone, add the page to the Home Screen instead."]] },
    ],
    saving: ["Your player, career, stars, trophies, kits, bests and settings are saved in this browser only, straight away. Another phone starts from scratch."],
    inGame: ["Nowhere yet. The home page shows it to the team and testers only, in the Team only row; players who type the address are turned away."],
    dev: "app/pro-career, components/star/live, lib/star/live (match in sim.ts, players' thinking in ai.ts, one sitting in session.ts, controller in pad.ts, the story and its people in story.ts, their 3D scenes in stage.ts with Stage.tsx and Talk.tsx, how it begins in Opening.tsx, growing and the league in career.ts, the career in season.ts, playing somebody in two.ts, net.ts and online.ts, clubs in clubs.ts, the table in board.ts and app/api/pro-career/board). It has its own match code and never uses the career's engine. Tests: npx tsx tests/star/live{Sim,Match,Shots,Sits,Lessons,Moments,Feel,Still,Career,Clubs,Season,Two,Story}.mts.",
  },
  "/mind-the-window": {
    title: "Mind the Window",
    what: "A football version of paper toss. Kick a real-looking ball into things round a back garden on a golden evening: a barrel, the wheelie bin, the kitchen window. Then over the wall into the frosty school Playground, and on to the Street at dusk: a skip, a drainpipe, a moving bus you ride and kick from. Then up on the Rooftops at sunset: wind, a skylight, a crane hook that carries you, a power cut you end with one kick, and a drop on to the last train. 12 garden levels, 12 in the Playground, 10 on the Street and 8 on the Rooftops, three stars each. Some levels take two kicks: the camera goes with the ball and you kick again from where it lands. Six more worlds are drawn on the map but not built yet. Only the team can open it for now.",
    buttons: [
      { group: "First screen", items: [["Play", "Straight into the next level you have not done."], ["Levels", "The map. Tap the next world's name at the top, or scroll up, to go to the next world. Every built world is open while we build."]] },
      {
        group: "In a level",
        items: [
          ["Pull back and let go", "Touch the lower part of the screen and drag down for power, sideways to aim. Slide back up to cancel. The dots show the first part of the flight."],
          ["The three pictures on the left", "The three stars. Tap them to read what each one asks for. A star you have won is gold."],
          ["Ball in the bottom corner", "From level 8. Drag the red dot to bend, dip or backspin the ball. Tap twice to centre it."],
          ["Speaker", "Sound on or off."],
          ["Round arrow", "Start the level again."],
          ["Arrow by the name", "Back to the map."],
        ],
      },
      { group: "After a level", items: [["Next", "The next level."], ["Again", "The same level, to go for the stars you missed."], ["Watch it back", "Your winning kick again, filmed from three places. Tap to stop it."]] },
    ],
    saving: ["Stars, the level you were on and the sound setting are saved in this browser only, straight away. Another phone starts from scratch."],
    inGame: ["Nowhere yet. The home page shows it to the team and testers only, in the Team only row; players who type the address are turned away."],
    dev: "app/mind-the-window, components/toss, lib/toss (ball and rules in sim.ts and stars.ts, levels in levels/garden.ts). The garden is built and lit by tools/toss (README there). Add ?flick to the address to swipe instead of pull, ?level=5 to open a level. Tests: npx tsx tests/toss/physics.mts, npx tsx tests/toss/stars.mts.",
  },
  "/stadium-royale": {
    title: "Knowitball Stadium Royale",
    what: "Build a football club from a park pitch. Your land fills the screen: put buildings on it, collect what they make, spend it on bigger ones, and take the stadium from level 1 to 10. You can also take your players to other made-up clubs (30 of them) and shut their buildings with footballs, and they come round to yours. Only the team can open it for now.",
    buttons: [
      { group: "The land", items: [["Drag", "Move round your land."], ["Pinch or mouse wheel", "Closer or further away."], ["Tap a building", "It lifts and shows its name, level and what you can do with it. If a coin or star is over it, the first tap collects. When many are ready, one sign shows for each kind, and tapping it collects from all of that kind."], ["Wall, then drag", "Lays a line of wall under your finger, one piece a square. The tick lays one piece, the cross stops. All walls are one level and go up together. Visitors walk round a wall or lose time kicking it down. Walls never count towards the stars."], ["Floodlight", "Cannons and keepers near it reach further and fire faster."], ["Keeper's goal", "Throws slowly but a long way, always at their biggest man."], ["Hold a building, then drag", "Pick it up. Squares under it go green or red. The tick puts it down, the cross puts it back."], ["Tap a tree, skip or heap", "Clear it for a small reward. Things outside the fence wait for a bigger stadium."]] },
      { group: "Along the top", items: [["Green coin", "Cash, and how much you can keep."], ["Blue star", "Talent, and how much you can keep."], ["Gold ticket", "Rare. Finishes a job early or hires a builder."], ["Yellow hat", "Builders free, out of how many you have."]] },
      { group: "Along the bottom", items: [["Attack", "The clubs you can visit, what each has to take, and the stars you have won there. One star opens the next. What you take is gone from them for about a day. At the top: who came to you."], ["Goals", "Things to aim for. Each pays gold tickets. Sound on or off is here too, and All games takes you back to the rest of the site."], ["Build", "Every building, its price, and how many you may have."]] },
      { group: "On a building", items: [["Level 2, Level 3 …", "Send a builder to make it bigger."], ["Finish now", "End the job at once with gold tickets."], ["Collect", "Pick up what it has made."], ["Quick tray, Full oven and the like", "Choose a short job or a long one. It keeps doing the one you chose last."], ["Move", "Pick it up."], ["Sunday Leaguer, Winger, Big Centre-Half", "On the training pitch: sign one more."]] },
      { group: "On an away day", items: [["Sunday Leaguer, Winger, Big Centre-Half", "Choose who goes on next. The number is how many are left."], ["Tap outside the white line", "Send one on. Hold to keep sending."], ["2x", "Twice as fast."], ["Leave", "Go home before anyone is on. Nothing is lost."], ["End, then Sure?", "Stop now and keep what you have won."], ["Home", "Back to your club. Everyone who went on rests for a few minutes."]] },
      { group: "When they come to you", items: [["Watch", "See their visit again on your ground. Nobody comes until your stadium is level 2, you have a cannon and you have won a star at three clubs. They take 8% of what you hold at most, and never break anything. Seen off, you get a gold ticket."], ["Skip", "Go to the end of it."], ["Revenge", "Visit them back. Their till is full for you."]] },
      { group: "For testing (inside Goals)", items: [["Skip 1 hour, Skip 8 hours", "Jump ahead, as if you had been away."], ["Start again", "Tap twice. Your club is wiped."]] },
    ],
    saving: ["Your club is saved in this browser only, by itself, after every move. Closing the page during an away day ends it there and keeps what was won. Another phone starts from scratch."],
    inGame: ["On the home page, in the Team only row, for the team and testers. Players do not see it, and one who types the address is turned away."],
    dev: "app/stadium-royale, components/club (screen and fingers), components/club/view (the picture), lib/club (all the rules; every price and time is in data.ts). The plan: docs/new-games-2026-12/full-club-builder.md. Tests: npx tsx tests/club/rules.mts, npx tsx tests/club/raid.mts (away days), npx tsx tests/club/econ.mts (plays 14 days as three kinds of player), node tests/club/play.mjs and attack.mjs (a real browser). A folder that runs on its own: node tools/club/page.mjs. Add ?boxes to the address for plain boxes instead of the art.",
  },
  "/draft-dev": {
    title: "Draft (dev)",
    what: "A copy of the PL Draft game with the V2 setup screen, for trying a new look.",
    buttons: [
      {
        items: [
          ["Setup screen", "Formation, era, mode, respins — then start, or create / join a multiplayer room."],
          ["[test] skip draft → auto-fill squad", "Admins only: skips the draft with an auto-picked squad."],
          ["The rest", "Plays exactly like the real PL Draft."],
        ],
      },
    ],
    saving: [
      "It uses the SAME browser save as the real PL Draft, so a run here replaces (or resumes) your real Draft run on this device.",
      "Multiplayer rooms are real rooms in the live database, and finished seasons are sent to your real Draft history, XP and records.",
    ],
    inGame: ["The results count on your real profile. The setup screen itself isn't live."],
    dev: "app/draft-dev/page.tsx · components/draft/DraftSetupHero.tsx",
  },

  "/draft-challenge-dev": {
    title: "Challenge Draft",
    what: "A draft where every round is a random brief (a rating band, a nationality, a club, an era…) instead of a position.",
    buttons: [
      {
        items: [
          ["Era", "All time, Modern or Classic."],
          ["Start solo draft", "Fourteen rounds, then pick a formation from who you ended up with."],
          ["Play with friends", "Create or join a room; everyone must be signed in."],
        ],
      },
    ],
    saving: [
      "Solo runs are not saved.",
      "Rooms are real rows in the live multiplayer tables (the same ones the PL Draft uses).",
    ],
    inGame: ["Not on the site yet — a dev sandbox."],
    dev: "app/draft-challenge-dev/ · /api/draft-challenge/*",
  },

  "/draft/preview": {
    title: "Draft Design Preview",
    what: "Redesigns of the Draft's league table and team screen, on sample data, to decide whether to make them official.",
    buttons: [
      {
        items: [["League Table / Starting XI", "Switch between the two redesigns."]],
      },
    ],
    saving: ["Nothing — sample data only."],
    inGame: ["Not used by the real game until someone decides to make it official."],
    dev: "app/draft/preview/page.tsx · components/draft/preview/*",
  },

  "/admin/marketing": {
    title: "Production board",
    what: "The Marketing tab's home: every Knowitball video as a card, in the column for the step it is at (Idea → Script → Script OK → Making → In edit → Final check → Posted). Admins only.",
    buttons: [
      { group: "Top of the page", items: [
        ["Marketing (game tab across the top)", "This area. Only Harry, Mikey and Leo see the tab; testers never do."],
        ["Board | Client | Suite | Uploads", "Switch between this board, the Knowitball client page, the editing suite and the uploads page."],
        ["Soon: Calendar · Scripts", "Not built yet: a line of text, not buttons. They come in later slices of the plan."],
        ["↻ Check now", "Reads the board again straight away. It also reads by itself about once a minute."],
      ] },
      { group: "The board", items: [
        ["All · Idea · Script · Script OK · Making · In edit · Final check · Posted", "Show every column, or one. The number is how many videos are in it. On a phone the row slides sideways, and All shows only the columns with videos in, with the empty ones named on one line (\"Nothing in …\"). A computer shows all seven columns side by side."],
        ["A card", "One video: its cover, title, step, who is making it, the day it goes (or went) out, its length and one line about it."],
        ["Script ↗ / Cover ↗", "Open that file on GitHub, on the branch the card came from."],
        ["▶ Video", "Plays the video's newest upload for this card from the private video storage (Cloudflare R2), in a new tab. GitHub can't play big files, so the board never links the video there."],
        ["Studio", "Opens that same upload in Marketing → Studio (the editing suite)."],
        ["Video: not uploaded yet", "No upload is linked to this card. On Uploads, pick this video's card under Video card and upload the file; the link appears here within a minute."],
        ["What happened (N)", "Opens the card's short log: one line per step, newest last."],
      ] },
    ],
    saving: [
      "Nothing is saved from this page. You cannot move a card here yet.",
      "The cards live in the code, in one file (marketing/board.json). A Claude chat moves a card by changing that file and pushing its own branch (the video-board skill). The board reads main and Harry's, Mikey's and Leo's branches from GitHub about once a minute, so a pushed change shows within a minute or two, with no deploy and no database. Two branches with the same card: the newest change wins.",
      "If GitHub can't be reached, the board shows the copy built into the site and says so at the top.",
      "▶ Video reads the upload list (the same one as the Uploads page) when the board opens. An upload belongs to a card when it was uploaded with that card picked.",
    ],
    inGame: ["Nowhere. This is for making our own videos."],
    dev: "app/admin/marketing/page.tsx · components/admin/marketing/{ProductionBoard,MarketingTabs}.tsx · lib/marketing/board.ts (pure; tests/star/adminMarketing.mts) · /api/admin/marketing/board · marketing/board.json · .claude/skills/{video-board,patch-note-video,tiktok-remix}/SKILL.md · leak guard: scripts/marketing/private-names-guard.mjs",
  },
  "/admin/marketing/client": {
    title: "Knowitball client",
    what: "Knowitball set up as a client, the way a video studio keeps a client: who we are, our voice, audience, rules, brand, what each video taught us, and our best scripts. Admins only.",
    buttons: [
      { group: "On this page", items: [
        ["Board | Client | Suite | Uploads", "Switch between the parts of the Marketing tab."],
        ["The record file ↗", "Opens the client record on GitHub."],
        ["A grey code (e.g. RUL-KIB-001)", "The Brain note each line comes from. Quote it when you want something changed."],
        ["To confirm (amber)", "A note still waiting for Harry's yes (for now: the audience)."],
      ] },
    ],
    saving: [
      "Nothing is saved from this page. It only reads.",
      "The words come from Brain notes with the tag client-kib, listed in one short file (marketing/clients/knowitball/client.md). To change a line, a Claude chat writes a new Brain note, marks the old one superseded, rebuilds the Brain index and swaps the code in the file. It shows here after the next deploy.",
    ],
    inGame: ["Nowhere. It guides how our videos are written and made."],
    dev: "app/admin/marketing/client/page.tsx · lib/marketing/clientRecord.ts (pure parts tested in tests/star/adminMarketing.mts) · marketing/clients/knowitball/client.md · brain/*/{FACT,RUL,REF}-KIB-*.md · next.config.mjs traces those files for Vercel",
  },
  "/admin/marketing/studio": {
    title: "Studio",
    what: "Where we edit our own videos. Editing: watch a cut on a timeline, leave review notes (fix, keep, check) and edits for Claude (cut this out, change this here, a change for the whole video), then press Done. Statics: coming later. Admins only.",
    buttons: [
      { group: "Top of the page", items: [
        ["Board | Client | Studio | Uploads", "Switch between the parts of the Marketing tab."],
        ["Editing | Statics Soon", "Editing is the editing suite. Statics is a placeholder for still pictures: not built yet (Harry said to wait)."],
      ] },
      { group: "Editing: the list", items: [
        ["A cut (Open ›)", "Opens that video in the editing suite. Cuts are grouped by their video card on the board; \"has notes\" means someone has left notes or edits on it."],
        ["No cut yet", "Board cards that are being made or edited but have no upload yet."],
        ["○ Storage not connected here", "This copy of the site has no storage settings. On a computer running the game for development, it shows the videos already on that computer instead."],
      ] },
      { group: "Editing: one cut", items: [
        ["‹ (top left of the dark panel)", "Back to the list of cuts. The name chips under the title switch to another cut of the same card."],
        ["▶ / ❚❚ (or Space)", "Play and pause. Tapping the video does the same."],
        ["‹1s ‹1f 1f› 1s› (or ← →)", "Step back or on by one second or one frame. On a narrow phone only the frame steps show."],
        ["Zoom out / Zoom in", "Zoom the timeline. Zoomed in, swipe it sideways; it follows the playhead while playing."],
        ["Original | Render 1, 2 …", "Shown once Claude has made a new version: which one plays. Notes and edits are always on the original."],
        ["The timeline", "Times, a filmstrip, the sound wave, then the lanes: Video (shots), Audio, teal review notes, violet edits for Claude (striped = cut out), amber auto-QC (dashed = possible). Tap anywhere to move the playhead."],
        ["Tap a shot or the sound", "Opens a small panel to change just that: volume, mute, fades, trim, speed, punch-in, swap, caption text. Save makes it an edit for Claude."],
        ["For Claude | Review notes", "The two tabs. They are kept apart and never mixed."],
        ["Add an edit at 0:05.6 / Add a note at 0:05.6 (or E / N)", "Pauses and opens a new one at the playhead."],
        ["Change · Cut out · Whole video / Fix · Keep · Check", "The kind of edit, or the note's tag."],
        ["From / To · Set to 0:05.6", "The stretch it is about. Set to puts the playhead's time in. The highlighted block on the timeline shows it."],
        ["The mic in a text box", "Speak instead of typing (the browser's own speech-to-text; nothing is recorded)."],
        ["Save for Claude / Save note / Save change", "Saves it for everyone at once."],
        ["Lock & render", "On an edit: ask Claude to make just that one now. That stretch blurs \"In edit\" until Claude is done; nothing new can be added on it."],
        ["Done: render all N edits → Render all", "Asks Claude to make every open edit in one pass."],
        ["Edit / Delete / Remove cut", "Change or remove an edit or note (Undo shows for a few seconds)."],
        ["Undo this edit", "On an edit Claude has made: ask Claude to take it back out."],
        ["Copy notes", "Review notes tab: copies every note as plain lines, to paste into a chat or a message."],
        ["Taste notes · Review note / Edit for Claude / Dismiss", "Up to three proposed changes; keep one as a note or an edit, or dismiss it."],
        ["An amber QC block → Accept as edit / Dismiss", "A check the machine made (a shot under 1 s, loudness, a long quiet gap) with one proposed change."],
      ] },
    ],
    saving: [
      "Shared with Harry, Mikey and Leo, the moment you save: each cut's notes, edits and presses are one small file beside the video in our private video storage (Cloudflare R2). No database, nothing in the code, no deploy.",
      "The site cannot wake a Claude chat. A press (Lock & render, Done, Undo) is saved as a request and the page says \"Saved for Claude\"; the next Claude chat that checks the suite picks it up (skill suite-inbox) and its progress bar shows here.",
      "Two people saving the same cut at the same moment: the last save wins.",
      "On a computer running the game for development, everything goes to a scratch folder on that computer only.",
    ],
    inGame: ["Nowhere. This is for making our own videos."],
    needs: ["The four storage settings in Vercel: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET. Without them the page says \"Storage not connected here\". The filmstrip, lanes and QC files come from a helper script Claude runs (scripts/marketing/studio-prep.py); without them the page draws the filmstrip itself and shows plain Video and Audio lanes."],
    dev: "app/admin/marketing/studio/page.tsx · components/admin/studio/* (ported suite: cut-editor, scrub-timeline, element-inspector, qc-panel, use-element-audio, mic-button) · lib/studio/* (pure rules + store.ts) · /api/admin/marketing/studio[/edits|/qc|/requests|/render|/strip|/stem/<lane>]?key= · scripts/marketing/{studio-prep.py,suite-notes.mts} · skills review-timeline, suite-inbox · tests/star/marketingStorage.mts",
  },
  "/admin/marketing/uploads": {
    title: "Uploads",
    what: "Put a video or a picture into our private video storage, straight from this device, and link it to a video card on the board. Admins only.",
    buttons: [
      { group: "On this page", items: [
        ["● Storage connected / ○ Storage not connected here", "Whether this copy of the site can reach the storage. Connected also shows what you have used today against the daily limit."],
        ["Video card", "Pick the board card this file belongs to, or leave it as Not linked to a card."],
        ["Choose a file (or drop files on the box)", "Uploads it. A bar shows how far it has got. The file goes straight from your device to storage, never through the site."],
        ["Open in Studio", "Opens that video in the Studio's editing suite."],
        ["↻ Check now", "Reads the list from storage again."],
      ] },
    ],
    saving: [
      "Shared with Harry, Mikey and Leo: files go into our private video storage (Cloudflare R2, bucket kib-marketing). Nobody outside the admin can open them; a play link lasts one hour.",
      "The list is read from the storage itself, so there is nothing else to keep in step.",
      "Limits: one file up to 4.9 GB (the most one plain upload to Cloudflare takes); videos (mp4, mov, webm) and pictures (jpg, png, webp, gif) only; 30 files and 50 GB per person per day, reset at midnight UK time. Storage past 10 GB costs about 1p per GB a month. A link handed out counts even if the upload then fails.",
      "A dropped connection means starting that file again (no resume yet). Use Wi-Fi for big files.",
    ],
    inGame: ["Nowhere. This is for making our own videos."],
    needs: ["The four storage settings in Vercel: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET. The bucket's sharing rule (CORS) must allow PUT from knowitball.co.uk, or uploads stop at 0%."],
    dev: "app/admin/marketing/uploads/page.tsx · components/admin/marketing/UploadsPanel.tsx · lib/marketing/uploadClient.ts · lib/marketing/{r2,mediaApi,storage,caller}.ts · /api/admin/marketing/{upload,upload/done,media} · tests/star/marketingStorage.mts",
  },

  "/admin/marketing/publish": {
    title: "Accounts and queue",
    what: "Connect the Instagram, Facebook and YouTube accounts for each set, and see the post queue with its numbers. The guided way to post a video is the Post tab; this page also posts, the older way. Post a finished video to Instagram, Facebook and YouTube now or at a set time, and see its views, likes and comments. Three sets of accounts, picked at the top: Football and Content are Mikey's own (only his login, PUBLISH_OWNER_EMAIL); Knowitball is the team's (every admin).",
    buttons: [
      { group: "Which accounts", items: [
        ["Football / Content / Knowitball", "Switches the whole page to that set of accounts: its connected logins, its videos, its posts and numbers. Connect buttons connect accounts for the set you are on."],
      ] },
      { group: "Accounts", items: [
        ["Connect Facebook + Instagram", "Opens Facebook's login. Pick the Knowitball Page and its Instagram, press Allow. One login connects both."],
        ["Connect YouTube", "Opens Google's login. Pick the Knowitball channel, press Allow."],
        ["Reconnect …", "Same as Connect. Use it if a platform says the login has run out."],
        ["Forget", "Removes that platform's saved login. Posts to it stop until you connect again."],
      ] },
      { group: "New post", items: [
        ["1 · Pick the video", "Pick a video. \"Mine\" = Mikey's own storage; \"Knowitball\" = the team's Cloudflare storage (Marketing → Uploads and Library). If the video has saved words in Library, the title, captions and hashtags fill in by themselves. You can also arrive here from Library's Post this button."],
        ["⬆ Upload a video", "Sends a video from this device straight into Mikey's own storage (or the team's, if his is not set up). Shows the percentage, then picks it in Video."],
        ["Instagram / Facebook / YouTube", "Tick where it goes. A platform that is not connected cannot be ticked."],
        ["Title (YouTube and Facebook)", "The video title. YouTube needs one."],
        ["Caption (all platforms)", "Caption and hashtags. On YouTube it is the description."],
        ["Different caption per platform", "Gives each platform its own caption box."],
        ["Post now / Schedule", "Now posts within a few minutes. Schedule shows a date and time box."],
        ["Facebook: I post it by hand", "Takes Facebook out of the automatic post. Facebook only lets apps post to Pages, so a personal profile has to be done by you. A green box then gives you Open the video, Copy the caption and Copy the title. Starts ticked on Football."],
        ["Open the video", "Opens the video so you can save it to your phone or computer and upload it to Facebook yourself."],
        ["Copy the caption / Copy the title", "Copies the Facebook words to paste into Facebook."],
        ["Post now / Schedule post (big button)", "Puts the post in the queue."],
        ["Start again", "Clears the whole form: video, words, apps and time."],
      ] },
      { group: "Posts and numbers", items: [
        ["↻ Check now", "Runs the poster straight away instead of waiting for the 5-minute timer, and re-reads every recent post's numbers from Instagram, Facebook and YouTube now (live numbers)."],
        ["Post now", "Posts a scheduled post straight away."],
        ["Cancel", "Stops a scheduled post. Nothing goes out."],
        ["Try again", "Retries the platforms that failed. Platforms that already posted are not posted twice."],
        ["open", "Opens the live post on that platform."],
      ] },
    ],
    saving: [
      "The queue and results are in the database (tables publish_posts and publish_accounts). The page re-reads every minute. Locked to the owner when PUBLISH_OWNER_EMAIL is set.",
      "Uploaded videos go to Mikey's own Cloudflare bucket (PUBLISH_R2_ settings), kept apart from the team's Marketing bucket.",
      "Logins are stored encrypted. Nobody can read them from the page.",
      "A timer in the database runs the poster every 5 minutes. Instagram takes a few extra minutes to process a Reel; it shows \"Instagram is processing it\" meanwhile.",
      "Numbers refresh every 3 hours for 30 days after a post goes up.",
      "A chat can also post: it uploads the video and queues it the same way (scripts/publish/post.mjs).",
      "While a post is on its way the page checks every 10 seconds (a minute otherwise). A check that gets no answer for 20 seconds stops and says so, then tries again.",
    ],
    inGame: ["Nowhere. This posts our own videos to our own accounts.", "Knowitball space only (Harry, 28 Nov 2026): when a YouTube upload goes live and public, its link is also posted in the Knowitball Discord's #youtube channel (needs DISCORD_VIDEO_WEBHOOK or DISCORD_BOT_TOKEN in Vercel; without them nothing is posted). Football and Content posts are never posted to Discord."],
    needs: [
      "The database tables and timer: run supabase/migrations/publishing.sql once (with the cron secret pasted in). Without it the page says the tables are missing.",
      "Vercel settings: PUBLISH_TOKEN_KEY, PUBLISH_CRON_SECRET, PUBLISH_AGENT_TOKEN, META_APP_ID, META_APP_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, plus video storage: Mikey's own (PUBLISH_R2_ACCOUNT_ID, PUBLISH_R2_BUCKET, PUBLISH_R2_ACCESS_KEY_ID, PUBLISH_R2_SECRET_ACCESS_KEY, and a CORS rule on the bucket allowing knowitball.co.uk to PUT) or the team's four R2 settings. PUBLISH_OWNER_EMAIL locks the page to its owner. The page lists any that are missing.",
      "Until Google approves our YouTube audit, YouTube keeps every video posted from here private. Instagram must be a Professional account linked to the Facebook Page.",
    ],
    dev: "app/admin/marketing/publish/page.tsx · components/admin/marketing/PublishPanel.tsx · lib/publish/{engine,live,meta,youtube,db,crypto,auth,video,storage,types,discordVideo}.ts · /api/admin/publish{,/[id],/tick,/upload,/accounts,/connect/[platform],/callback/[platform]} · supabase/migrations/publishing.sql · scripts/publish/post.mjs · tests/star/publishEngine.mts",
  },

  "/admin/marketing/library": {
    title: "Library",
    what: "Every video in a set of accounts' Cloudflare storage, each with its saved name, captions and hashtags, ready to post. Add a video here (or in Marketing → Uploads, or ask a Claude chat to) and it appears for everyone.",
    buttons: [
      { group: "Which library", items: [
        ["Football / Content / Knowitball", "Switches the whole page. Knowitball is the team's Cloudflare storage and is open to every admin. Football and Content are Mikey's own storage and only he sees them."],
      ] },
      { group: "Videos", items: [
        ["⬆ Upload a video", "Sends a video from this device straight into storage (not through the site), saves a small cover picture beside it, then opens it so you can fill in its words."],
        ["Needs details (N)", "Shows only the videos that have no saved name and captions yet."],
        ["Search", "Finds videos by name, series or what they are."],
        ["A video card", "Opens that video below: a player and its words."],
      ] },
      { group: "A video's words", items: [
        ["Post this", "Opens the Post page with this video picked and its title, captions and hashtags already filled in."],
        ["Open the video", "Opens the video in its own tab, so you can save it."],
        ["Copy the Facebook caption", "Copies the Facebook caption with its hashtags, to paste when you post to Facebook by hand."],
        ["Name", "What the video is called in the lists. Needed to save."],
        ["What it is and when to post it", "One line for the team."],
        ["Series (optional) / Length", "A label like Explainer or Stat twin, and the running time, for example 0:29."],
        ["YouTube title / Facebook title", "The titles used when posting. YouTube allows 100 characters at most."],
        ["Instagram / Facebook / YouTube / TikTok caption and hashtags", "The words for each app. TikTok is kept for copying: it is not posted from here."],
        ["Save", "Saves the words for everyone."],
        ["Forget the words", "Deletes the saved words for this video. The video file stays in storage."],
        ["Close", "Closes the editor without saving."],
      ] },
    ],
    saving: [
      "The videos are files in Cloudflare (Mikey's own bucket for Football and Content, the team's bucket for Knowitball). Nothing is copied into the website.",
      "The words are saved in the database (table marketing_videos) the moment you press Save, and are shared with everyone who can use that library.",
      "A Claude chat can add or change the words too (scripts/publish/library.mjs).",
    ],
    inGame: ["Nowhere. This is for our own marketing videos."],
    needs: [
      "The database tables: run supabase/migrations/marketing_library.sql once. Without it the page says the Library tables are missing.",
      "Video storage for the library you are on (the Cloudflare settings in Vercel). Without it the page says no storage is connected.",
    ],
    dev: "app/admin/marketing/library/page.tsx · components/admin/marketing/{LibraryPanel,uploadForPublish}.ts(x) · lib/publish/{library,libdb,spaceVideos}.ts · /api/admin/marketing/library (GET, PUT, DELETE) · /api/admin/publish/play (signed play link)",
  },
  "/admin/marketing/results": {
    title: "Results",
    what: "How every post is doing on Instagram, Facebook and YouTube side by side, the totals, and a list of lessons the team writes down about what worked.",
    buttons: [
      { group: "Which accounts", items: [
        ["Football / Content / Knowitball", "Switches the page to that set of accounts' posts and lessons."],
      ] },
      { group: "Panels", items: [
        ["Needs attention", "Only appears when something needs a person: a post that failed or partly failed, one stuck posting for over an hour, a YouTube video held as private, or a post over a day old with no views. Each line says why."],
        ["Views by app", "Bars comparing total views on Instagram, Facebook and YouTube."],
        ["Top posts", "The five posts with the most views, with each app's share."],
      ] },
      { group: "Totals and posts", items: [
        ["↻ Refresh numbers", "Asks Instagram, Facebook and YouTube for every recent post's numbers right now (about 20 seconds). Without it the site refreshes them by itself every 3 hours for 30 days."],
        ["Newest first / Most views first", "Sorts the list of posts."],
        ["open", "Opens the live post on that app."],
      ] },
      { group: "What worked", items: [
        ["Add a lesson", "A short line for the team, for example what got views or what flopped."],
        ["Add", "Saves the lesson for everyone."],
        ["Remove", "Deletes that lesson."],
      ] },
    ],
    saving: [
      "The numbers come from the posting queue (table publish_posts); this page only reads them.",
      "Lessons are saved in the database (table marketing_lessons) when you press Add, and shared with everyone who can use that set of accounts.",
    ],
    inGame: ["Nowhere. This is for our own marketing videos."],
    needs: ["The Library tables: run supabase/migrations/marketing_library.sql once. Without it the lessons part says the tables are missing; the numbers still work."],
    dev: "app/admin/marketing/results/page.tsx · components/admin/marketing/ResultsPanel.tsx · lib/publish/{library,libdb}.ts · /api/admin/publish?lite=1, /api/admin/publish/tick?fresh=1, /api/admin/marketing/library/lessons",
  },

  "/admin/marketing/youtube": {
    title: "YouTube numbers",
    what: "How the connected YouTube channel is doing: its last 28 days, its latest 25 videos with three numbers each, and for each video the moment people stop watching. Copy for Claude gives you the same numbers as text to paste into a chat.",
    buttons: [
      { group: "Which accounts", items: [
        ["Football / Content / Knowitball", "Switches to the YouTube channel connected to that set of accounts. Football and Content are locked to their owner."],
      ] },
      { group: "The channel", items: [
        ["Connect YouTube / Reconnect YouTube", "Only shows when something is wrong. Opens Google: pick the channel and tick every box. Google then sends you to the Accounts page; press YouTube to come back here."],
        ["Copy for Claude", "Copies the channel and the list as plain text. Paste it into a chat with Claude."],
        ["↻ Check now", "Asks YouTube for the numbers again."],
        ["Thumbnail click rate is not here. Where to see it", "Google does not give that number to this page. Opens the way to it in YouTube Studio."],
      ] },
      { group: "The videos", items: [
        ["A video", "Opens it: the line of who is still watching, the biggest drop, all its numbers and where its viewers came from. Press again to close."],
        ["The line", "Slide a finger or the mouse along it to read any moment. The red dot is where the biggest drop starts. The first seconds are left out, because every video loses people there."],
        ["The line as numbers", "The same line as a list of times."],
        ["Copy this video for Claude", "Copies that video's numbers, its line and its biggest drop as plain text."],
        ["Watch on YouTube", "Opens the video."],
      ] },
    ],
    saving: ["Nothing is saved. The page reads YouTube when you open it, open a video or press Check now.", "Views, likes and comments of a video are live. The other numbers are counted by Google 2 to 3 days later."],
    inGame: ["Nowhere. This is for our own YouTube channel."],
    needs: ["The channel connected with every box ticked (Connect YouTube).", "The site's Google keys, and YouTube Analytics API switched on in the Google Cloud project they belong to."],
    dev: "app/admin/marketing/youtube/page.tsx · components/admin/marketing/YouTubePanel.tsx · lib/publish/{analytics,analyticsLive}.ts · GET /api/admin/publish/analytics?space=kib[&video=ID] (admin, or the chat key) · node scripts/publish/post.mjs --analytics --space kib [--video ID] · tests/star/youtubeAnalytics.mts",
  },

  "/admin/marketing/post": {
    title: "Post",
    what: "The guided way to post a video: pick it, check the words for each app, choose where it goes and when, send it, then watch every account go live. It uses the same queue and timer as Publish; the words come from the Library.",
    buttons: [
      { group: "Which accounts", items: [
        ["Football / Content / Knowitball", "Switches to that set of accounts and its videos. Starting a switch clears what you were doing."],
      ] },
      { group: "1 Video", items: [
        ["⬆ Upload a video", "Sends a video from this device straight into storage, makes a cover picture, and picks it."],
        ["Open the Library", "Goes to the Library to add or fix a video's saved words."],
        ["Search", "Finds videos by name or series."],
        ["A video card", "Picks that video. It plays in the preview (beside the steps on a computer, under the cards on a phone)."],
      ] },
      { group: "2 Words", items: [
        ["Instagram / Facebook / YouTube / TikTok", "One tab per app, each with its own caption, hashtags and (YouTube and Facebook) title. A tick means that app's caption is filled in. TikTok is copy-only."],
        ["Title / caption / hashtags", "The words as they will be posted. The counters show characters used and how many hashtags to aim for (Instagram 8 to 10, YouTube 3 to 4, Facebook 3 to 4, TikTok 4 to 5)."],
        ["Copy caption + hashtags", "Copies that app's caption with its hashtags, for posting by hand."],
        ["Save these words to the Library", "Saves what is on screen as that video's words, for everyone, so next time they come ready."],
      ] },
      { group: "3 Where", items: [
        ["✓ Posting here / Off", "Switches an app on or off for this post. An app that is not connected shows Connect, which opens Publish to log in."],
        ["✓ By hand / Off (Facebook by hand)", "Takes Facebook out of the automatic post because an app cannot post to a personal profile. You then get the video and caption to post yourself. Starts on for Football."],
      ] },
      { group: "4 When and 5 Send", items: [
        ["Now / Later", "Now posts within about 5 minutes. Later shows a date and time box."],
        ["Post now / Schedule post", "Puts the post in the queue."],
        ["Start again", "Clears everything and goes back to step 1."],
      ] },
      { group: "6 Live", items: [
        ["Each app's status", "Waiting, Processing (Instagram), Live with an open link, or Failed with its reason. The page checks every 10 seconds while the post is on its way."],
        ["Take it back", "Cancels a post that has not gone out yet. Nothing is posted."],
        ["Post now", "Posts a scheduled post straight away."],
        ["Try again", "Retries the apps that failed. Apps that already posted are not posted twice."],
        ["↻ Check now", "Runs the poster now instead of waiting for the 5-minute timer and re-reads the numbers."],
        ["Post another video", "Clears the page for the next video."],
        ["Open the video / Copy the caption / Copy the title", "In the green Facebook box: open the video to save it, then paste the words into Facebook yourself."],
        ["Copy the TikTok caption", "Copies the TikTok caption to paste into TikTok."],
      ] },
    ],
    saving: [
      "Nothing is saved until you press Send (the post goes into the queue in the database, table publish_posts) or Save these words to the Library (table marketing_videos).",
      "Videos and their cover pictures are files in Cloudflare (Mikey's own bucket for Football and Content, the team's bucket for Knowitball).",
    ],
    inGame: ["Nowhere. This posts our own marketing videos."],
    needs: ["At least one connected account for the set you are on (Marketing → Publish: Connect Facebook + Instagram, Connect YouTube), and video storage for that set. The Library tables (supabase/migrations/marketing_library.sql) are needed for saved words."],
    dev: "app/admin/marketing/post/page.tsx · components/admin/marketing/{PostFlow,VideoThumb,uploadForPublish}.ts(x) · lib/publish/library.ts · /api/admin/publish (GET, POST, ?lite=1), /api/admin/publish/[id] (PATCH), /tick, /play, /cover, /upload (cover_for)",
  },

} satisfies Record<string, AdminGuide>;

export type GuidePage = keyof typeof ADMIN_GUIDES;
