/**
 * THE MAIN MENU (components/star/menu/career/CareerMenu.tsx, lib/star/menu/mainMenu.ts; Harry, 28 Nov 2026, 14:05:
 * "a dynamic start screen that matches where your career is. Based on club/achievements").
 *  - the tier comes from the career (no save, non-league, Football League, Premier League, a Golden Ball)
 *  - the trophies on the plinths are the career's own, biggest first; the headline holds only real numbers
 *  - Continue / Load / New career / Settings each go through one existing handler; no save = New career gold
 *  - the opening holds on "Tap to start" (New UI), and the tap is the only tap it adds before Continue
 *  - light: no new pictures, every picture it names is on disk, the saves list is not in the first download
 *  - your own 3D player in the picture, and the line at the bottom: tests/star/careerMenu.mts
 */
import { signInPlan } from "../../lib/auth/signInPlaces";
import fs from "node:fs";
import path from "node:path";
import {
  MENU_ROUTE, MENU_TIERS, TIER_PICTURE, MAX_PLINTHS, goldenBalls, menuHeadline, menuItems, menuScene, menuTier, menuTrophies, newCareerSlot,
} from "../../lib/star/menu/mainMenu";
import { SAMPLE_MENU_CAREERS, sampleMenuCareer } from "../../lib/star/menu/sampleCareers";
import { INTRO, introStage, nextIntroChange } from "../../lib/star/loading/intro";
import { FIRST_LOAD_LOOK } from "../../lib/star/loading/pick";
import { NAME_PX, fitName } from "../../components/star/menu/FitName";
import { endMenuPlayerTry, mayMakeMenuPlayer, startMenuPlayerTry } from "../../lib/star/menu/menuPlayerTry";
import { trophyShape, trophyMetal } from "../../lib/star/home3d/trophies";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const root = path.resolve(new URL(".", import.meta.url).pathname, "../..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");

// ── tiers from career data ──
{
  const none = sampleMenuCareer("none"), nl = sampleMenuCareer("nonleague")!, ch = sampleMenuCareer("championship")!;
  const pl = sampleMenuCareer("premier")!, gb = sampleMenuCareer("legend")!;
  check(menuTier(none) === "first", `no save: ${menuTier(none)}`);
  check(menuTier(nl) === "grassroots", `non-league: ${menuTier(nl)}`);
  check(menuTier(ch) === "league", `Championship: ${menuTier(ch)}`);
  check(menuTier(pl) === "top", `Premier League: ${menuTier(pl)}`);
  check(menuTier(gb) === "legend", `Golden Ball winner: ${menuTier(gb)}`);
  // the same club in another division changes the look (data-driven, not per club)
  check(menuTier({ ...ch, division: "league_two" }) === "league" && menuTier({ ...ch, division: "national_league" }) === "grassroots" && menuTier({ ...ch, division: "premier" }) === "top", "the division sets the tier");
  // no club yet (the trial): grassroots, no scarves (no club to sing for)
  const trial = { ...nl, league: [] };
  check(menuTier(trial) === "grassroots" && !menuScene(trial).scarves && menuScene(trial).club === null, "a trial: grassroots, no club colours");
  // an old save with the Golden Ball only in its awards list is still a legend
  check(goldenBalls({ ...pl, ballonDorWins: 0, awards: [{ season: 2, kind: "Golden Ball", detail: "" }] }) === 1, "the Golden Ball from the awards list");
  // a retired great (3 major trophies) is a legend without a Golden Ball
  const majors = [1, 2, 3].map((s) => ({ season: s, competition: "Premier League", club: "Arsenal" }));
  check(menuTier({ ...pl, retired: true, trophies: majors }) === "legend", "a retired great is a legend");
  check(menuTier({ ...pl, retired: false, trophies: majors }) === "top", "3 titles while playing: still the Premier League look");
  // every tier is used and every tier's picture is on disk, an existing picture (no new or paid images)
  const used = new Set(SAMPLE_MENU_CAREERS.map((s) => menuTier(sampleMenuCareer(s.id))));
  check(MENU_TIERS.every((t) => used.has(t)), `the samples cover every tier: ${[...used].join(",")}`);
  for (const t of MENU_TIERS) {
    const pic = TIER_PICTURE[t];
    check(!!pic && fs.existsSync(path.join(root, "public", pic)), `${t}: picture ${pic} missing`);
    if (pic) check(fs.statSync(path.join(root, "public", pic)).size < 220 * 1024, `${t}: picture over 220 KB`);
  }
}

// ── trophies and the headline: the career's own, nothing invented ──
{
  const gb = sampleMenuCareer("legend")!;
  const t = menuTrophies(gb);
  check(t[0]?.name === "Golden Ball" && t[0].award, `the Golden Ball first: ${t[0]?.name}`);
  check(t.find((x) => x.name === "Premier League")?.count === 2, "two titles: one Premier League plinth, ×2");
  // OUR trophies, never real ones (Harry, 28 Nov 2026: "Remember to use our trophies and not real life ones"):
  // each is the trophy cabinet's own design and metal, drawn by OurTrophy.tsx; no real trophy picture on the menu
  check(t.every((x) => x.shape === trophyShape(x.name) && x.metal === trophyMetal(x.name)), "every plinth trophy is our own design (the cabinet's shape and metal)");
  check(t.find((x) => x.name === "Golden Ball")?.shape === "ball" && t.find((x) => x.name === "Premier League")?.shape === "cup", "the Golden Ball is our ball, a title our cup");
  const s = menuScene(gb, 91);
  check(s.shelf.length === Math.min(MAX_PLINTHS, t.length) && s.moreKinds === t.length - s.shelf.length, "at most MAX_PLINTHS plinths, the rest counted");
  check(s.headline === "Season 8 · Arsenal · 5 trophies · Golden Ball · ★ 91", `legend headline: ${s.headline}`);
  check(menuHeadline(sampleMenuCareer("championship"), 38) === "Season 3 · Sheffield · 1 trophy · ★ 38", `championship headline: ${menuHeadline(sampleMenuCareer("championship"), 38)}`);
  check(menuHeadline(sampleMenuCareer("nonleague"), 12) === "Season 1 · Chester · ★ 12", "no trophies: none mentioned");
  check(menuHeadline(null) === "Every legend starts here" && menuTrophies(null).length === 0, "no save: the game's own line");
  check(menuScene(sampleMenuCareer("nonleague")).shelf.length === 0 && !menuScene(sampleMenuCareer("nonleague")).confetti, "nothing won: no plinths, no confetti");
  check(menuScene(gb).confetti && menuScene(null).confetti, "confetti once something is won, and on the icon");
}

// ── the choices: Continue first and gold with a save; no save → New career gold, no Continue ──
{
  const withSave = menuItems(true), without = menuItems(false);
  check(withSave[0].id === "continue" && withSave[0].primary && withSave.filter((i) => i.primary).length === 1, "a save: Continue is the one gold choice, first");
  check(["load", "new", "settings"].every((id) => withSave.some((i) => i.id === id)), "a save: Load, New career, Settings");
  check(!without.some((i) => i.id === "continue") && without[0].id === "new" && without[0].primary, "no save: no Continue, New career gold");
  check(withSave[1].id === "story" && without[1].id === "story" && !withSave[1].primary && MENU_ROUTE.story === "story-mode", "Story sits right under the gold one, with a save and without");
  check(MENU_ROUTE.continue === "close-title" && MENU_ROUTE.load === "load-sheet" && MENU_ROUTE.new === "new-career" && MENU_ROUTE.settings === "settings", "each choice has one route");
  check(newCareerSlot([{ slot: 1, empty: true }, { slot: 2, empty: true }], 1, false) === 1, "no career: New career in the open slot");
  check(newCareerSlot([{ slot: 1, empty: false }, { slot: 2, empty: true }], 1, true) === 2, "a career: New career in the first empty slot (never over a save)");
  check(newCareerSlot([{ slot: 1, empty: false, wontOpen: true }, { slot: 2, empty: true }], 1, false) === 2, "the open save will not open: New career in an empty slot, never over it");
  check(newCareerSlot([{ slot: 1, empty: false, wontOpen: true }, { slot: 2, empty: false }], 1, false) === null, "…and none empty: asks (null)");
  check(newCareerSlot([{ slot: 1, empty: false }, { slot: 2, empty: false }], 1, true) === null, "all full: asks (null), never overwrites");
  const menu = read("components/star/menu/career/CareerMenu.tsx") + read("components/star/menu/career/Designs.tsx") + read("components/star/menu/Sheet.tsx");
  check(/if \(id === "continue"\) p\.onContinue\(\)/.test(menu), "Continue is one call (one tap into the game)");
  check(/e\.key === "Escape"\) \{ if \(sheet\) setSheet\(null\); else if \(career\) p\.onContinue\(\)/.test(menu) && /aria-label="Close"/.test(menu), "Escape and ✕ close a sheet; nothing traps");
  check(/p\.onCareers\("play"\)/.test(menu) && /p\.onCareers\("replace"\)/.test(menu) && !/careers\/|YouPicture/.test(menu.replace(/\/\*[\s\S]*?\*\//g, "")), "Load and a full New career open the careers page, which is not in the first download");
  check(/data-ready=\{ready === src/.test(menu), "the picture is dark until it has come");
  const page = read("app/star-dev/page.tsx");
  check(/<CareerMenu\b/.test(page) && !/<TitleScreen\b/.test(page), "the New UI's front door is the main menu");
  check(/onContinue=\{\(\) => setTitleOpen\(false\)\}/.test(page) && /if \(careersOpen && !cloudLoading\)/.test(page) && /onNewGameInSlot=\{cloudLoading \? \(\) => \{\} : handleTitleNewGame\}/.test(page), "the menu uses the handlers the title already had (held still while a save loads, card B5)");
  check(!fs.readdirSync(path.join(root, "components/star/legacy")).some((f) => f.endsWith(".tsx") && /star\/menu\//.test(read(path.join("components/star/legacy", f)))), "the Old UI is untouched");
}

// ── a long name on the Continue card is never cut off (card E2) ──
{
  const one = fitName(215, 2.4, 3.4, 6);
  check(!one.two && one.px === NAME_PX.one, "a normal name: one line, the usual size");
  const long = fitName(215, 9.4, 9.6, 19.3);
  check(long.two && long.px <= NAME_PX.two && long.px * 9.6 <= 215, "two 20-letter names: two lines, both whole");
  const small = fitName(145, 9.4, 9.6, 19.3);
  check(small.two && small.px >= NAME_PX.min && small.px * 9.6 <= 145.01, "a 320 px phone: smaller letters, still whole");
  check(/<FitName first=/.test(read("components/star/menu/career/Designs.tsx")), "the card uses it");
}

// ── How to play: one page, four short cards (card E6) ──
{
  const menu = read("components/star/menu/career/CareerMenu.tsx") + read("lib/star/menu/career/line.ts"), how = read("components/star/menu/HowToPlay.tsx");
  check(!/Tutorial</.test(menu) && /how: "How to play"/.test(menu) && /id === "how" \|\| id === "credits" \|\| id === "more"\) setSheet\(id\)/.test(menu), "the menu link says How to play and opens it");
  const texts = [...how.matchAll(/text: "([^"]+)"/g)].map((m) => m[1]);
  check(texts.length === 4 && texts.every((t) => t.length <= 72 && !/[\u2013\u2014]/.test(t)), "four cards, a line or two each");
}

// ── the opening: the icon, then Tap to start; the tap is the one tap it adds ──
{
  check(FIRST_LOAD_LOOK === "icon", "the app icon's motion graphic is the opening");
  const held = { readyAt: 0, skippedAt: null, holdForTap: true, startedAt: null };
  const end = INTRO.minHold;
  check(introStage(held, end - INTRO.finale - 1) === "intro" && introStage(held, end - 1) === "finale", "the intro keeps its own timing");
  check(introStage(held, end) === "tap" && introStage(held, 60_000) === "tap" && nextIntroChange(held, end) === null, "after its last beat it holds on Tap to start");
  const tapped = { ...held, startedAt: 5000 };
  check(introStage(tapped, 5000) === "fading" && introStage(tapped, 5000 + INTRO.fade) === "gone", "a tap: the fade, then the menu");
  check(introStage({ ...held, startedAt: 100 }, end) === "fading", "a tap before the last beat ends goes as soon as it ends (no double tap)");
  check(introStage({ readyAt: 0, skippedAt: null }, end) === "fading", "no hold (Old UI, drivers): straight in as before");
  const page = read("app/star-dev/page.tsx"), boot = read("components/star/loading/BootScreen.tsx"), css = read("components/star/loading/curtain.css");
  check(/holdForTap: ui === "new" && !titleScreenSkipped\(\)/.test(page), "only the New UI, and never for drivers that skip the title");
  check(/if \(stage === "tap"\) \{ setClock/.test(page) && /e\.key === "Enter" \|\| e\.key === " " \|\| e\.key === "Escape"/.test(page), "a tap, Enter, Space or Escape starts");
  check(/openIntroGate\(\)/.test(page), "the fade opens the menu's gate (its entrance plays where it can be seen)");
  check(/data-intro-start/.test(boot) && /\.lc-intro-fade \{[^}]*pointer-events: none/.test(css), "Tap to start is drawn; the fading opening lets taps through to the menu at once");
  check(/<PressToStart \/>/.test(boot) && !/ to skip/.test(boot) && /\(hover: hover\) and \(pointer: fine\) \{ \.lc-word-click \{ display: inline; \}/.test(css), "a computer with a mouse reads Click to start, a phone Tap to start (card B4)");
}

// ── signed out: the title picture is the sign-in screen (card C1) ──
{
  const page = read("app/star-dev/page.tsx"), signIn = read("components/star/menu/SignInScreen.tsx");
  check(/if \(!signedIn\) \{[\s\S]{0,300}<SignInScreen next=\{GAME_PATH\} guest=\{noSignUpNeeded\(\) \? <GuestPlayButton onDevice=\{playFirstOn\(\) \? playWithoutAccount : undefined\} \/> : undefined\}/.test(page), "a signed-out player gets the title picture with Play now on it (Harry, 28 Dec 2026: the option without forcing it)");
  check(/back=\{playFirstOn\(\) && accountSavesHere\(\) \? "account-here" : undefined\}/.test(page), "a browser with an account's careers on it shows Sign in first, so nobody starts again by mistake");
  check(/<IconBackdrop \/>/.test(signIn) && signInPlan("web", { guest: false, apple: false, appSignIn: false }).gold === "google" && /\/auth\/callback\?next=/.test(signIn), "one gold Google button on the golden ball, back into the game after");
  check(/\/auth\?next=/.test(signIn), "an account made with an email can still sign in");
}

// ── size: no pictures in the JS, no real trophies, and the notes MainMenu had ──
{
  const menu = read("components/star/menu/career/CareerMenu.tsx"), designs = read("components/star/menu/career/Designs.tsx"), lib = read("lib/star/menu/mainMenu.ts");
  check(!/import[^\n]*\.(webp|png|jpg)/.test(menu + designs + lib), "no picture imported into the JS");
  check(menu.length + designs.length + read("components/star/menu/career/careerMenu.css").length < 60_000, "the menu stays small");
  const ours = read("components/star/menu/OurTrophy.tsx");
  check(!/trophyArt|TrophyImage|\/star\/trophies\//.test(menu + designs + lib + ours), "no real trophy picture on the menu");
  check(/<OurTrophy /.test(designs) && /from "@\/lib\/star\/home3d\/trophyGeo"/.test(ours), "the cards draw our trophies from the cabinet's own profiles");
  check(/data-mm-wont-open/.test(menu) && /data-mm-waiting/.test(menu) && /data-mm-sign-in/.test(menu), "a save that won't open, a career waiting for a save, and Sign in are all still said");
  const n = read("components/star/ThreeDNotice.tsx");
  check(/querySelector\("\.cm-title, \.mm-title"\)/.test(n) && /querySelector\("\.cm-menu, \.mm-menu"\)/.test(n), "the 3D line finds its place under the menu's title");
  // card E8: the 3D line on Home covers nothing: it needs a gap over the cards beside your player, and waits for a pop-up, a tour or "+N energy"
  check(["data-next-big", "data-daily-tile", "data-energy-toast", "data-tour-overlay", 'aria-modal="true"'].every((x) => n.includes(x)), "the 3D line never sits on Home's cards, pop-ups or tours");
}

// ── making him is written down first: a phone whose page dies twice over it is not asked again (menuPlayerTry.ts) ──
{
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
  check(mayMakeMenuPlayer("a"), "a first try is allowed");
  startMenuPlayerTry("a"); check(mayMakeMenuPlayer("a"), "one page closed half way: tried again");
  startMenuPlayerTry("a"); check(mayMakeMenuPlayer("a"), "the menu opened again while it is being made: the same try, not a second one");
  endMenuPlayerTry(); store.set("star-menu-player-try", JSON.stringify({ key: "a", n: 1 })); // the note a page that died left behind
  startMenuPlayerTry("a"); check(!mayMakeMenuPlayer("a") && mayMakeMenuPlayer("b"), "it died twice: that look is left alone, a new look is tried");
  endMenuPlayerTry(); check(mayMakeMenuPlayer("a"), "a finished try leaves no mark");
  delete (globalThis as { localStorage?: unknown }).localStorage;
}

if (problems.length) {
  console.error(`mainMenu: ${problems.length} problem(s)\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log("mainMenu: ok");
