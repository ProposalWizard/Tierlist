/**
 * lib/adminRegistry.ts — THE ONE LIST OF ADMIN AND TEST PAGES.
 *
 * Harry, 15–18 Oct 2026 (docs/plans/2026-10-15/admin.md, his page list in
 * §12). The admin home (/admin/star), the side menu (AdminNavPanel) and
 * admin mode's "for this page" list all read from here. A new admin or test
 * page adds one line. Pages Harry chose to delete are not listed.
 *
 * `access`: "admin" = admins only; "team" = admins and testers; "open" = everyone.
 * `writes`: what the page saves — none, this browser, your own account,
 * real shared data, or the code itself (repo).
 */

export type AdminSection = "rbd" | "site" | "draft" | "tierlists" | "old" | "studio" | "marketing";
export type AdminGroup =
  | "career" | "chances" | "match" | "data" | "places3d" | "players" | "money" | "sound"
  | "site" | "draft" | "tierlists" | "old" | "studio" | "research" | "marketing";
export type AdminOwner = "Harry" | "Mikey" | "Leo" | "Shared";
export type AdminWrites = "none" | "browser" | "own" | "shared" | "repo";
export type AdminAccess = "admin" | "team" | "open";

export interface AdminPage {
  url: string;
  name: string;
  purpose: string;
  section: AdminSection;
  group: AdminGroup;
  owner: AdminOwner;
  status: "live" | "old";
  writes: AdminWrites;
  access: AdminAccess;
}

/**
 * THE GAMES — one top-level tab each across the admin (Harry, 19 Oct 2026:
 * "stuff on the wider website should be on a completely different tab than
 * road to ballon dor stuff — remember we may be a production company that
 * makes a lot of games"). Inside a game's tab you only ever see its own
 * groups and pages. A NEW GAME = one line here (its tab, home page and side
 * list appear by themselves); then its groups below say `game: "<key>"`.
 * `home` is where the game's tab opens; `play` is the game as players see it.
 */
export const GAMES = [
  { key: "rbd", name: "Road to the Golden Ball", short: "Golden Ball", home: "/admin/star", play: "/road-to-the-golden-ball" },
  { key: "web", name: "Website games", short: "Website", home: "/admin/star/game/web", play: "/" },
  { key: "studio", name: "Studio", short: "Studio", home: "/admin/star/game/studio", play: null },
  // Marketing & Production (Harry, 21 Oct 2026: "its own whole tab"; decision 1 in
  // docs/plans/2026-10-21-marketing-production.md). Admins only: testers never see the tab.
  { key: "marketing", name: "Marketing", short: "Marketing", home: "/admin/marketing", play: null, adminOnly: true },
] as const satisfies readonly { key: string; name: string; short: string; home: string; play: string | null; adminOnly?: boolean }[];
export type AdminGameKey = (typeof GAMES)[number]["key"];
export type AdminGame = (typeof GAMES)[number];
export const DEFAULT_GAME: AdminGameKey = GAMES[0].key;
/** The game tabs a person sees: testers never see an admins-only tab (Marketing). */
export const gamesFor = (role: "admin" | "tester") => GAMES.filter((g) => role === "admin" || !("adminOnly" in g && g.adminOnly));

/**
 * THE ADMIN HOME is /admin: one hub with a big tile per area (Team, each game,
 * Videos) and a small "what changed" (Harry, 12 Nov 2026: "there should be a
 * home page for the admin … the team board being the home page of the admin
 * doesn't really make sense … we have no kind of hub"). This replaces the
 * 20 Oct 2026 rule that the Team board was the admin's home. Every way into
 * the admin lands on the hub, and every back arrow inside the admin ends
 * there; only the hub's own back arrow (and "Back to Knowitball") leaves for
 * the site. Testers get the same hub, without the Team and Marketing tiles.
 * ADMIN_FRONT_DOOR (app/admin/home) is kept for old links (the KIB Admin app).
 * The tierlist "Site content" page that used to be /admin is /admin/site-content.
 */
export type AdminRole = "admin" | "tester";
export const ADMIN_HUB = "/admin";
export const TEAM_HOME = "/admin/team";
export const ADMIN_FRONT_DOOR = "/admin/home";
/** Everyone's admin home is the hub now (kept as a function: callers pass the role). */
export const adminHomeFor = (role?: AdminRole): string => { void role; return ADMIN_HUB; };

export const SECTIONS: { key: AdminSection; name: string }[] = [
  { key: "rbd", name: "Road to the Golden Ball" },
  { key: "site", name: "Site" },
  { key: "draft", name: "PL Draft" },
  { key: "tierlists", name: "Tierlists" },
  { key: "old", name: "Old tests" },
  { key: "studio", name: "Studio" },
  { key: "marketing", name: "Marketing" },
];

/** Group order (Harry's answer ADM-Q115), the section each sits in, and its game.
 *  `icon` names the picture in public/admin/icons (defaults to the group key). */
export const GROUPS: { key: AdminGroup; name: string; section: AdminSection; game: AdminGameKey; icon?: string }[] = [
  { key: "career", name: "Career screens", section: "rbd", game: "rbd" },
  { key: "chances", name: "Chances", section: "rbd", game: "rbd" },
  { key: "match", name: "Match tests", section: "rbd", game: "rbd" },
  { key: "data", name: "Real data", section: "rbd", game: "rbd" },
  { key: "places3d", name: "3D places", section: "rbd", game: "rbd" },
  { key: "players", name: "Players + animation", section: "rbd", game: "rbd" },
  { key: "money", name: "Money + rewards", section: "rbd", game: "rbd" },
  { key: "sound", name: "Sound", section: "rbd", game: "rbd" },
  { key: "draft", name: "PL Draft", section: "draft", game: "web" },
  { key: "tierlists", name: "Tierlists", section: "tierlists", game: "web" },
  { key: "site", name: "Site XP + Tic Tac Toe", section: "site", game: "web" },
  { key: "old", name: "Old tests", section: "old", game: "web", icon: "site" },
  { key: "studio", name: "Team + notes", section: "studio", game: "studio", icon: "site" },
  // Research write-ups (Harry, 20 Oct 2026). The list itself is lib/research.ts.
  { key: "research", name: "Research", section: "studio", game: "studio", icon: "research" },
  // Marketing & Production (Harry, 21 Oct 2026). Board, Client; later Calendar, Suite, Uploads, Scripts.
  { key: "marketing", name: "Marketing", section: "marketing", game: "marketing", icon: "play" },
];

const P = (url: string, name: string, purpose: string, section: AdminSection, group: AdminGroup,
  owner: AdminOwner, status: "live" | "old", writes: AdminWrites, access: AdminAccess): AdminPage =>
  ({ url, name, purpose, section, group, owner, status, writes, access });

export const ADMIN_PAGES: AdminPage[] = [
  P("/admin/star", "Game home", "Every admin and test page of a game, grouped and searchable", "studio", "studio", "Harry", "live", "none", "team"),
  P("/admin/videos", "Videos", "How to hand Claude a screen recording to break down", "studio", "studio", "Harry", "live", "none", "team"),
  P("/admin/team", "Team board", "What Harry, Mikey and Leo are doing: pushes, pull requests, live deploy, patch notes", "studio", "studio", "Harry", "live", "none", "admin"),
  P("/admin/patch-notes", "Patch notes", "Every patch note, newest first", "studio", "studio", "Shared", "live", "none", "admin"),
  P("/admin/app-plan", "App plan", "The app plan and its open questions", "studio", "studio", "Harry", "live", "none", "admin"),
  P("/admin/research", "Research", "Every research write-up we have made, one card each", "studio", "research", "Harry", "live", "none", "team"),
  P("/admin/scene-generator", "Scene generator", "A game moment in, a cut scene out: its recipe, Good/Bad, keep it, and when it would play", "studio", "studio", "Harry", "live", "shared", "team"),
  P("/admin/testers", "Tester access", "Tester links, remove testers", "studio", "studio", "Harry", "live", "shared", "admin"),
  // The closed beta (Harry, 28 Nov 2026): the launch switch, the queue, waves and codes.
  P("/admin/launch", "Launch", "The launch switch (live, coming soon, closed beta, open beta), the beta queue, waves and codes", "studio", "studio", "Harry", "live", "shared", "admin"),
  P("/admin/xp", "Site XP rewards", "Level-up rewards across the whole site (frames, titles)", "site", "site", "Harry", "live", "shared", "admin"),
  // Fans FC (Harry, 1 Dec 2026): the club our followers run; vote, match, squad names.
  P("/admin/fans-fc", "Fans FC", "Run the followers' club: the day's vote, play the day's match, check squad names, club name and kit", "site", "site", "Harry", "live", "shared", "admin"),
  P("/admin/football", "Tic Tac Toe data", "Wikidata data behind Tic Tac Toe", "site", "site", "Harry", "live", "shared", "admin"),
  P("/squad-builder", "Dream XI builder", "Pick a formation and drag players into a dream XI", "old", "old", "Harry", "old", "none", "team"),
  P("/gaffers", "Gaffers", "The football card battler: collect stickers, pick eight, three-minute matches", "site", "site", "Leo", "live", "browser", "team"),
  // Harry, 25 Dec 2026: on the site for the team only (home page, Team only row) until he opens them.
  P("/unsaveable", "Unsaveable", "The daily rare-answer game: name a player who fits both labels, the rarer the better goal", "site", "site", "Harry", "live", "browser", "team"),
  // Mikey, 25 Dec 2026: its own game, separate from the Golden Ball career. Team only until he opens it.
  P("/pro-career", "Pro Career", "One player, one career: a trial, a story, and every match played as one man", "site", "site", "Mikey", "live", "browser", "team"),
  P("/read-the-game", "Read the Game", "The daily football IQ test: five different rounds a day, at least three from real matches", "site", "site", "Harry", "live", "browser", "team"),
  P("/mind-the-window", "Mind the Window", "Kick a ball into things: a back garden, a school playground, a rainy street and the rooftops, 42 levels, three stars each", "site", "site", "Harry", "live", "browser", "team"),
  P("/mb", "Mo and Barry", "Two-player run-and-jump game, online with a friend: two worlds, a map you walk, voice chat", "site", "site", "Leo", "live", "browser", "team"),
  P("/stadium-royale", "Stadium Royale", "Build a football club from a park pitch, up to a level 10 stadium: place, collect, upgrade, and visit 30 other clubs before they visit you", "site", "site", "Harry", "live", "browser", "team"),
  P("/admin/new-look", "New look", "Try the new site look on your own device (Light or Dark); nobody else sees it", "site", "site", "Leo", "live", "browser", "admin"),
  P("/admin/site-content", "Site content", "Tierlists, votes, blind rankings, daily games, objectives, cards, feedback", "tierlists", "tierlists", "Harry", "live", "shared", "admin"),
  P("/admin/football/players", "SoFIFA players", "Edit SoFIFA players", "draft", "draft", "Harry", "live", "shared", "admin"),
  P("/admin/football/pl-clubs", "PL clubs per season", "Which clubs the Draft has for each season", "draft", "draft", "Harry", "live", "none", "admin"),
  P("/admin/football/scrape", "Scrape / import", "SoFIFA + logo import", "draft", "draft", "Harry", "live", "shared", "admin"),
  P("/draft-dev", "Draft test", "The PL Draft with the test setup screen", "draft", "draft", "Harry", "live", "shared", "admin"),
  P("/draft-challenge-dev", "Challenge draft", "Draft with random briefs", "draft", "draft", "Harry", "live", "shared", "admin"),
  P("/draft/preview", "Draft design preview", "Draft screen redesigns, sample data", "old", "old", "Harry", "old", "none", "team"),
  P("/star-dev", "Play the game", "Road to the Golden Ball, as players see it", "rbd", "career", "Shared", "live", "own", "open"),
  P("/star-retirement-dev", "Retirement screens", "Every end-of-career screen, with made-up or real saves", "rbd", "career", "Leo", "live", "own", "team"),
  P("/star-guest-dev", "Guest accounts", "Play without signing in: the ad landing pages and the save-your-career prompt", "rbd", "career", "Harry", "live", "own", "team"),
  P("/star-careers-dev", "Your careers", "The page that holds your careers, with made-up ones, and every message about a save", "rbd", "career", "Harry", "live", "none", "team"),
  P("/star-settings-dev", "Settings", "The game's Settings with a made-up career: every page, signed in or not, and over a match", "rbd", "career", "Harry", "live", "none", "team"),
  P("/star-hall-dev", "Hall of Fame choices", "Three looks for the Hall of Fame: a museum, a shirt wall and gold cards", "rbd", "career", "Harry", "live", "none", "team"),
  P("/star-awards-night-dev", "Season awards night", "The awards read out in a small 3D hall, made-up results", "rbd", "career", "Leo", "live", "none", "team"),
  P("/star-relgames-dev", "Relationship games", "Play the boss, team-mate and fan mini-games", "rbd", "career", "Mikey", "live", "none", "team"),
  P("/star-talk3d-dev", "Story talks in 3D", "Story beats face to face in 3D, on the phone, and on the gaffer's tactics board (off in the game)", "rbd", "career", "Harry", "live", "none", "team"),
  P("/star-story-mode-dev", "Story mode", "Half Each: play the whole story, any chapter or any one scene (its own mode, its own save)", "rbd", "career", "Harry", "live", "browser", "team"),
  P("/star-stories-dev", "Stories", "Play any story start to finish: every element, every answer, its map (off in the game)", "rbd", "career", "Harry", "live", "browser", "team"),
  P("/star-life-dev", "Living world", "People who remember, events with weight, time with team-mates (phase 1, off in the game)", "rbd", "career", "Harry", "live", "none", "team"),
  P("/star-goals-gallery-dev", "Career goals", "Stats → Goals with a made-up career; Hall of Fame best goals", "rbd", "career", "Leo", "live", "browser", "team"),
  P("/star-aerials-dev", "Headers and volleys", "Five ways to hit a header or volley, side by side on the real match; force any aerial move", "rbd", "chances", "Harry", "live", "none", "team"),
  P("/star-goal-clips-dev", "Goal videos", "Record a goal and turn it into a video with sound", "rbd", "career", "Leo", "live", "browser", "team"),
  P("/star-season-reel-dev", "Your season video", "The end-of-season reel of every goal, on a made-up season", "rbd", "career", "Leo", "live", "none", "team"),
  P("/star-dev/media-lab", "Media lab", "Media-feed graphics bench", "rbd", "career", "Harry", "live", "none", "team"),
  P("/admin/social", "Social Studio", "Run the in-game social media: edit every post, write new ones, accounts, ideas, goal videos", "rbd", "career", "Leo", "live", "browser", "team"),
  P("/star-training-dev", "Training levels", "Play any training game at any level", "rbd", "career", "Mikey", "live", "none", "team"),
  P("/star-gallery-dev", "Scenario gallery", "Every chance as a picture; save, commit", "rbd", "chances", "Harry", "live", "repo", "admin"),
  P("/star-highlights-dev", "Infinite Highlights", "Flick through chances and fix a bad one on the spot", "rbd", "chances", "Harry", "live", "repo", "admin"),
  // "/star-fhr-dev" (Full highlights rebuild): taken off the list (Harry, 20 Oct 2026: "It doesn't
  // need its whole own page"). The switch is in Settings; the page stays as a test area (Ruler /
  // Build-ups tabs), reached from the Play Area.
  P("/star-play-dev", "Play Area", "Play chances or a full match with every dial to hand", "rbd", "chances", "Harry", "live", "repo", "team"),
  P("/star-sim90-dev", "Full match", "Full simulated 90 minutes", "rbd", "match", "Harry", "live", "none", "team"),
  P("/star-radar-dev", "Match radar", "Unseen match, minute by minute", "rbd", "match", "Harry", "live", "none", "team"),
  P("/star-live-chances-dev", "Live chances", "The last pass keeps coming: time your strike on the run; dials for the window and slow motion", "rbd", "match", "Leo", "live", "none", "team"),
  P("/star-mss-dev", "Mini Soccer Star look", "The real match in 3D with a swerve trail and a goal moment, tried one switch at a time", "rbd", "match", "Mikey", "live", "none", "team"),
  P("/star-story-match-dev", "Story matches", "The seventeen short matches of the story mode, each kick on the real match in 3D", "rbd", "match", "Harry", "live", "none", "team"),
  P("/star-weather-dev", "Weather and pitch", "Wind, rain and each club's pitch change the ball: pick them, see the path, play it", "rbd", "match", "Leo", "live", "none", "team"),
  // "/star-dribble-dev" (First-person dribble): taken off the list (Harry, 19 Oct 2026: "remove as an admin page").
  P("/star-vfx-lab-dev", "Visual effects lab", "Pick and edit the effect for each match moment", "rbd", "players", "Leo", "live", "browser", "team"),
  P("/star-sound-lab-dev", "Sound lab", "Hear, edit, rate match sounds", "rbd", "sound", "Leo", "live", "browser", "team"),
  P("/star-real-moments-dev", "Real moments", "Real positions (DFL, SkillCorner, Wyscout), playable", "rbd", "data", "Mikey", "live", "none", "admin"),
  P("/star-real-shots-dev", "Real shots", "WC 2018 / Euro 2016 + tracked shots, playable", "rbd", "data", "Harry", "live", "none", "admin"),
  P("/star-real-goals-dev", "Real Goals", "Recreate real goals: WC/Euro, 5 league paths, Worldies, Bangers, daily goal", "rbd", "data", "Leo", "live", "browser", "admin"),
  P("/star-intl-dev", "International world", "Call-ups, national managers and every international competition", "rbd", "data", "Mikey", "live", "none", "team"),
  P("/star-tournament-dev", "Tournaments", "Draw and play a whole Euros or World Cup in seconds", "rbd", "data", "Leo", "live", "none", "team"),
  P("/lineups", "Team sheets", "Every club's XI, bench, manager", "rbd", "data", "Harry", "live", "shared", "admin"),
  P("/admin/clubs", "Club data", "Every club's data, with the gaps marked", "rbd", "data", "Mikey", "live", "none", "admin"),
  P("/admin/badges", "Club badges", "Club badges, redo on device", "rbd", "data", "Harry", "live", "browser", "admin"),
  P("/admin/custom-clubs", "Custom clubs", "Invent a club", "rbd", "data", "Mikey", "live", "shared", "admin"),
  P("/star-3d-bench-dev", "3D bench", "The same ten 3D shots at phone size with their frame numbers: every 3D change shows its before and after here", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-3d-area-dev", "3D test area", "Every 3D place and cut scene in one list, plus the 3D file store", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-3d-area-dev/signing", "3D signing", "Live 3D signing", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-3d-area-dev/office", "Manager's office", "Manager's office stage", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-shop3d-dev", "3D shop", "Walk-around 3D shop", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-garden3d-dev", "3D garden", "Walk round the 3D garden", "rbd", "places3d", "Mikey", "live", "none", "team"),
  P("/star-garden-levels-dev", "Garden levels", "The garden at levels 1-5: stable, riding field, race track, ride your horse", "rbd", "places3d", "Harry", "live", "browser", "team"),
  P("/star-home3d-dev", "3D house", "Walk round the 3D house", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-menu-dev", "Main menu choices", "Three looks for a main menu that grows with your career", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-loading-dev", "Loading screens", "Every loading screen, by the section you're going into", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-street-dev", "Shopping street", "Walk the high street: the 3D shop, the car showroom, the boutique, the barber", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-drive3d-dev", "The drive", "Garden gate → your car → the lane → the compound: the barrier, your bay, a call on the dash; the way back's fork", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-transitions-dev", "Transition clips", "Tiny cut scenes between places: garden → your car, out at your bay, through your front door; your own player, car and house", "rbd", "places3d", "Harry", "live", "browser", "team"),
  P("/star-world3d-dev", "3D world kit", "People who use things: sofa, TV, fridge, a bench, a visitor at the gate, tap to talk; the gym; the training compound", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-free-roam-dev", "Secret Free Roam", "For a video: your mate plays Free Roam, you change the game with your voice", "rbd", "places3d", "Harry", "live", "none", "admin"),
  P("/star-free-roam-dev/remote", "Secret remote", "Your screen for Secret Free Roam: whisper a change to Claude", "rbd", "places3d", "Harry", "live", "none", "admin"),
  P("/star-training3d-dev", "3D training", "3D training pitch", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-scene-editor-dev", "3D scene editor", "Camera and light for every 3D scene (director, signing, office, shop, garden, house); Approve; Commit to game", "rbd", "places3d", "Harry", "live", "repo", "team"),
  P("/star-animations-dev", "2D animations", "2D New vs Old animations", "rbd", "players", "Leo", "live", "browser", "team"),
  P("/star-anim3d-dev", "3D animations", "Every 3D match move", "rbd", "players", "Harry", "live", "none", "team"),
  P("/star-celebrations-dev", "Goal celebrations", "Your goal celebration close up, in 3D: the corner of a real ground, your own player, the fans, your team-mates; two to judge", "rbd", "players", "Harry", "live", "none", "team"),
  P("/admin/motion-refs", "Motion references", "Clips of real-looking people doing our cut-scene moments, to compare with our own movement", "rbd", "players", "Harry", "live", "none", "admin"),
  P("/star-people-dev", "Cut-scene people", "Cut-scene faces, hands", "rbd", "players", "Harry", "live", "none", "team"),
  P("/star-people-women-dev", "Women in 3D", "Three women's bodies on the men's skeleton and clips: a line-up of eight, faces, walk, sit, talk", "rbd", "players", "Harry", "live", "none", "team"),
  P("/star-sprites-dev", "3D match figures", "Every baked 3D match figure", "rbd", "players", "Leo", "live", "none", "team"),
  P("/admin/star-pass", "Star Pass", "Which reward sits at each Star Pass level", "rbd", "money", "Mikey", "live", "shared", "admin"),
  P("/admin/star-xp", "Career XP book", "How much career XP everything gives", "rbd", "money", "Mikey", "live", "shared", "admin"),
  P("/star-phone3d-dev", "3D phone", "The 3D phone flow in pictures: tap Phone, an eye-blink opens on your hand holding the phone; HOME or put it away into your house", "rbd", "places3d", "Harry", "live", "none", "team"),
  P("/star-shop-dev", "Menu shop", "The new menu shop (big picture, thumbnails, item sheet) on a sample career: look and try buying", "rbd", "money", "Harry", "live", "none", "team"),
  P("/star-store-dev", "Store test", "Try the store and paid items", "rbd", "money", "Harry", "live", "browser", "team"),
  P("/star-wallet-dev", "Gems test", "Gems on the server", "rbd", "money", "Harry", "live", "own", "team"),
  P("/star-tuning-dev", "Balance numbers", "Change the game's balance numbers on this device", "rbd", "money", "Harry", "live", "browser", "team"),
  P("/admin/marketing", "Production board", "Every Knowitball video and the step it is at, from a file Claude pushes", "marketing", "marketing", "Harry", "live", "none", "admin"),
  P("/admin/marketing/client", "Knowitball client", "Our voice, audience, rules, brand, learnings and best scripts, from the client record and its Brain notes", "marketing", "marketing", "Harry", "live", "none", "admin"),
  P("/admin/marketing/studio", "Studio", "The editing suite: watch a cut on a timeline, leave review notes and edits for Claude (Statics coming later)", "marketing", "marketing", "Harry", "live", "shared", "admin"),
  P("/admin/marketing/uploads", "Uploads", "Upload videos and pictures straight into private storage (Cloudflare R2)", "marketing", "marketing", "Harry", "live", "shared", "admin"),
  P("/admin/marketing/library", "Library", "Every video in Cloudflare with its saved captions and hashtags, ready to post", "marketing", "marketing", "Mikey", "live", "shared", "admin"),
  P("/admin/marketing/post", "Post", "The guided way to post a video: video, words, where, when, send, then watch every account go live", "marketing", "marketing", "Mikey", "live", "shared", "admin"),
  P("/admin/marketing/publish", "Accounts", "Connect Instagram, Facebook and YouTube, and see the post queue (to post a video use Post)", "marketing", "marketing", "Mikey", "live", "shared", "admin"),
  P("/admin/marketing/results", "Results", "Every post and app side by side, what worked, and live numbers", "marketing", "marketing", "Mikey", "live", "shared", "admin"),
  P("/admin/marketing/youtube", "YouTube numbers", "How each YouTube video is doing, where people stop watching, and a report to paste into a chat", "marketing", "marketing", "Harry", "live", "none", "admin"),
  P("/admin/sound-board", "Sound board", "Swap any game sound", "rbd", "sound", "Harry", "live", "shared", "admin"),
];

/* ── "For this page": what admin mode offers on each page ─────────────── */

/**
 * Player-facing pages → the admin pages that change what you see there.
 * Longest prefix wins. Admin pages fall back to the other pages in their group.
 */
export const RELATED: { prefix: string; label: string; urls: string[] }[] = [
  { prefix: "/star-dev", label: "Road to the Golden Ball", urls: ["/star-gallery-dev", "/star-highlights-dev", "/star-play-dev", "/lineups", "/admin/star-pass", "/admin/star-xp", "/star-tuning-dev", "/admin/sound-board", "/admin/clubs", "/admin/testers"] },
  { prefix: "/draft", label: "PL Draft", urls: ["/admin/football/players", "/admin/football/pl-clubs", "/admin/football/scrape", "/draft-dev", "/draft-challenge-dev", "/admin/xp"] },
  { prefix: "/tic-tac-toe", label: "Tic Tac Toe", urls: ["/admin/football", "/admin/site-content"] },
  { prefix: "/tenable", label: "Ten-A-Ball", urls: ["/admin/site-content"] },
  { prefix: "/blind-rankings", label: "Blind rankings", urls: ["/admin/site-content"] },
  { prefix: "/objectives", label: "Objectives", urls: ["/admin/site-content", "/admin/xp"] },
  { prefix: "/profile", label: "Profile", urls: ["/admin/xp", "/admin/testers"] },
  { prefix: "/tierlist", label: "Tierlists", urls: ["/admin/site-content"] },
  { prefix: "/play", label: "Tierlists", urls: ["/admin/site-content"] },
  { prefix: "/vote", label: "Vote tierlists", urls: ["/admin/site-content"] },
  { prefix: "/create", label: "Tierlists", urls: ["/admin/site-content"] },
  { prefix: "/find", label: "Tierlists", urls: ["/admin/site-content"] },
  { prefix: "/legend", label: "Hall of Fame shares", urls: ["/star-retirement-dev"] },
];

export const pageFor = (url: string) => ADMIN_PAGES.find((p) => p.url === url);

/* ── Games: which game a group, page or path belongs to ───────────────── */
export const gameOf = (key: string): AdminGame | undefined => GAMES.find((g) => g.key === key);
export const groupGame = (group: AdminGroup): AdminGameKey => GROUPS.find((g) => g.key === group)?.game ?? DEFAULT_GAME;
export const groupIcon = (group: AdminGroup) => `/admin/icons/${GROUPS.find((g) => g.key === group)?.icon ?? group}.webp`;
/** The game's groups, in order. */
export const groupsOf = (game: AdminGameKey) => GROUPS.filter((g) => g.game === game);
/** The game a path sits in: a game or group page says so; else its registry
 *  page's group; else the RELATED list; else the first game. */
export function gameForPath(path: string): AdminGameKey {
  const m = path.match(/^\/admin\/star\/(?:game|g)\/([^/?#]+)/);
  if (m) {
    if (gameOf(m[1])) return m[1] as AdminGameKey;
    const g = GROUPS.find((x) => x.key === m[1]);
    if (g) return g.game;
  }
  if (path === "/admin/star") return DEFAULT_GAME;
  const own = currentPage(path);
  if (own) return groupGame(own.group);
  const first = relatedFor(path)?.pages[0];
  return first ? groupGame(first.group) : DEFAULT_GAME;
}

/** The registry page a path is on (longest match), if any. */
export function currentPage(path: string): AdminPage | undefined {
  let best: AdminPage | undefined;
  for (const p of ADMIN_PAGES) {
    if (path === p.url || path.startsWith(p.url + "/")) if (!best || p.url.length > best.url.length) best = p;
  }
  return best;
}

/** True on the Team area's own address (any of its views: ?tab=chat …). */
export const isTeamPath = (path: string) => (path.split(/[?#]/)[0].replace(/\/+$/, "") || "/") === TEAM_HOME;

/**
 * Where the one back arrow goes (Harry, 20 Oct 2026: "Always top left … always
 * the same"). A page in the list → its group's page; a group page → its
 * game's home; a game's home, the Team area and Videos → the admin home (the
 * hub). Only the hub itself goes back to the site (Harry, 12 Nov 2026, seen at
 * 00:47 and 17:24: back on the Team board threw him out to knowitball.co.uk).
 * Anything else → the hub. Same for testers.
 */
export function backFor(path: string, role: AdminRole = "admin"): { href: string; label: string } {
  void role;
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const hub = { href: ADMIN_HUB, label: "Admin home" };
  if (p === ADMIN_HUB) return { href: "/", label: "Knowitball" };
  if (p === TEAM_HOME || p === "/admin/videos") return hub;
  const g = p.match(/^\/admin\/star\/g\/([^/]+)$/);
  if (g) {
    const game = gameOf(GROUPS.find((x) => x.key === g[1])?.game ?? DEFAULT_GAME) ?? GAMES[0];
    return { href: game.home, label: game.name };
  }
  if (GAMES.some((x) => x.home === p)) return hub;
  const own = currentPage(p);
  if (own && own.url !== "/admin/star") {
    const grp = GROUPS.find((x) => x.key === own.group);
    if (grp) return { href: `/admin/star/g/${grp.key}`, label: grp.name };
  }
  return hub;
}

/** What admin mode lists first on this path: a label and the pages. */
export function relatedFor(path: string): { label: string; pages: AdminPage[] } | null {
  const own = currentPage(path);
  if (own && own.url !== "/star-dev") {
    const g = GROUPS.find((x) => x.key === own.group);
    const pages = ADMIN_PAGES.filter((p) => p.group === own.group && p.url !== own.url);
    return pages.length ? { label: `More in ${g?.name ?? "this group"}`, pages } : null;
  }
  let best: (typeof RELATED)[number] | undefined;
  for (const r of RELATED) {
    if (path === r.prefix || path.startsWith(r.prefix + "/") || path.startsWith(r.prefix + "?"))
      if (!best || r.prefix.length > best.prefix.length) best = r;
  }
  if (!best && path === "/") best = { prefix: "/", label: "Home page", urls: ["/admin/site-content", "/admin/xp"] };
  if (!best) return null;
  return { label: `Admin for ${best.label}`, pages: best.urls.map(pageFor).filter((p): p is AdminPage => !!p) };
}

/**
 * Test pages vs admin tools (Harry, 19 Oct 2026: "we need to differentiate what
 * are test pages for us to test new features and what are admin pages for
 * features we have and like and are tuning"). A page here is a TEST; every
 * other page is a TOOL. First sort by Claude, for Harry to correct.
 */
export const TEST_PAGES = new Set<string>([
  "/gaffers", "/mb", "/unsaveable", "/read-the-game", "/mind-the-window", "/pro-career", "/stadium-royale",
  "/star-aerials-dev", "/star-goal-clips-dev", "/star-goals-gallery-dev", "/star-vfx-lab-dev", "/star-sound-lab-dev",
  "/star-real-moments-dev", "/star-real-shots-dev", "/star-real-goals-dev", "/star-intl-dev", "/star-tournament-dev",
  "/star-careers-dev", "/star-settings-dev", "/star-hall-dev", "/star-3d-area-dev", "/star-3d-area-dev/signing", "/star-3d-area-dev/office", "/star-shop3d-dev", "/star-garden3d-dev", "/star-garden-levels-dev",
  "/star-home3d-dev", "/star-training3d-dev", "/star-anim3d-dev", "/star-people-dev", "/star-sprites-dev",
  "/star-shop-dev", "/star-phone3d-dev", "/star-free-roam-dev", "/star-free-roam-dev/remote",
  "/star-store-dev", "/star-wallet-dev", "/star-sim90-dev", "/star-radar-dev", "/star-relgames-dev", "/star-retirement-dev",
  "/star-animations-dev", "/star-weather-dev", "/star-live-chances-dev", "/star-mss-dev", "/star-story-match-dev",
  "/star-store-dev", "/star-wallet-dev", "/star-sim90-dev", "/star-radar-dev", "/star-relgames-dev", "/star-retirement-dev", "/star-awards-night-dev",
  "/star-animations-dev", "/star-life-dev", "/star-talk3d-dev", "/star-stories-dev", "/star-story-mode-dev",
  "/star-celebrations-dev",
]);
export const isTestPage = (url: string) => TEST_PAGES.has(url);

/** Pages a person may open: testers see "team" and "open" pages only. */
export function visibleTo(role: "admin" | "tester"): AdminPage[] {
  return role === "admin" ? ADMIN_PAGES : ADMIN_PAGES.filter((p) => p.access !== "admin");
}
