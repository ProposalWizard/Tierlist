/**
 * THE MAIN MENU (components/star/menu/MainMenu.tsx, lib/star/menu/mainMenu.ts; Harry, 28 Nov 2026, 14:05:
 * "a dynamic start screen that matches where your career is. Based on club/achievements").
 *  - the tier comes from the career (no save, non-league, Football League, Premier League, a Golden Ball)
 *  - the trophies on the plinths are the career's own, biggest first; the headline holds only real numbers
 *  - Continue / Load / New career / Settings each go through one existing handler; no save = New career gold
 *  - the opening holds on "Tap to start" (New UI), and the tap is the only tap it adds before Continue
 *  - light: no new pictures, every picture it names is on disk, the saves list is not in the first download
 *  - YOUR PLAYER beside the plinth ("a mix of the two"): what he holds and how, his look in the picture's key,
 *    the light per tier, the cut-scene director cut out (no 3D on the menu), and the fallbacks (drawn / icon cup)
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
import { STAND_IN_MS, endMenuPlayerTry, mayMakeMenuPlayer, startMenuPlayerTry } from "../../lib/star/menu/menuPlayerTry";
import { MENU_LIGHT, MENU_NO_SAVE, MENU_PLAYER_VERSION, footSpan, lowestOpaqueRow, menuHasPlayer, menuHeld, menuPose } from "../../lib/star/menu/menuPlayer";
import { trophyShape, trophyMetal } from "../../lib/star/home3d/trophies";
import { trophyGrip, TROPHY_HEIGHT } from "../../lib/star/home3d/trophyGeo";
import { menuPlayerLook } from "../../lib/star/menu/menuPlayerLook";
import { MENU_PLAYER_AT, MENU_PLAYER_CAMERA, menuPlayerScript } from "../../lib/star/menu/menuPlayerRender";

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
  const menu = read("components/star/menu/MainMenu.tsx") + read("components/star/menu/IconBackdrop.tsx") + read("components/star/menu/Sheet.tsx");
  check(/if \(id === "continue"\) p\.onContinue\(\)/.test(menu), "Continue is one call (one tap into the game)");
  check(/e\.key !== "Escape"/.test(menu) && /if \(sheet\) setSheet\(null\)/.test(menu) && /aria-label="Close"/.test(menu), "Escape and ✕ close a sheet; nothing traps");
  check(/p\.onCareers\("play"\)/.test(menu) && /p\.onCareers\("replace"\)/.test(menu) && !/careers\/|YouPicture/.test(menu.replace(/\/\*[\s\S]*?\*\//g, "")), "Load and a full New career open the careers page, which is not in the first download");
  check(!/three|@react-three|canvas/i.test(menu.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "no 3D, no canvas");
  check(/data-ready/.test(menu) && /\.decode\(\)/.test(menu), "pictures dark until decoded");
  const page = read("app/star-dev/page.tsx");
  check(/<MainMenu\b/.test(page) && !/<TitleScreen\b/.test(page), "the New UI's front door is the main menu");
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
  check(/<FitName first=/.test(read("components/star/menu/MainMenu.tsx")), "the card uses it");
}

// ── How to play: one page, four short cards (card E6) ──
{
  const menu = read("components/star/menu/MainMenu.tsx"), how = read("components/star/menu/HowToPlay.tsx");
  check(!/Tutorial</.test(menu) && />How to play</.test(menu) && /setSheet\("how"\)/.test(menu), "the menu link says How to play and opens it");
  const texts = [...how.matchAll(/text: "([^"]+)"/g)].map((m) => m[1]);
  check(texts.length === 4 && texts.every((t) => t.length <= 72 && !/[\u2013\u2014]/.test(t)), "four cards, a line or two each");
  const ids = [...how.matchAll(/\{ id: "([a-z]+)"/g)].map((m) => m[1]);
  check(ids.length === 4 && ids.every((i) => ["mp4", "webp"].every((x) => fs.existsSync(path.join(root, "public/star/menu/how", `${i}.${x}`)))), "each step has its film and its still");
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
  check(/<PressTo what="start" \/>/.test(boot) && /<PressTo what="skip" \/>/.test(boot) && /\(hover: hover\) and \(pointer: fine\) \{ \.lc-word-click \{ display: inline; \}/.test(css), "a computer with a mouse reads Click to start, a phone Tap to start (card B4)");
}

// ── signed out: the title picture is the sign-in screen (card C1) ──
{
  const page = read("app/star-dev/page.tsx"), signIn = read("components/star/menu/SignInScreen.tsx");
  check(/if \(!signedIn\) \{[\s\S]{0,300}<SignInScreen next=\{GAME_PATH\} guest=\{noSignUpNeeded\(\) \? <GuestPlayButton onDevice=\{playFirstOn\(\) \? playWithoutAccount : undefined\} \/> : undefined\}/.test(page), "a signed-out player gets the title picture with Play now on it (Harry, 28 Dec 2026: the option without forcing it)");
  check(/back=\{playFirstOn\(\) && accountSavesHere\(\) \? "account-here" : undefined\}/.test(page), "a browser with an account's careers on it shows Sign in first, so nobody starts again by mistake");
  check(/<IconBackdrop \/>/.test(signIn) && signInPlan("web", { guest: false, apple: false, appSignIn: false }).gold === "google" && /\/auth\/callback\?next=/.test(signIn), "one gold Google button on the golden ball, back into the game after");
  check(/\/auth\?next=/.test(signIn), "an account made with an email can still sign in");
}

// ── size: no new pictures in the JS, nothing heavy in the menu ──
{
  const menu = read("components/star/menu/MainMenu.tsx"), lib = read("lib/star/menu/mainMenu.ts");
  check(!/import[^\n]*\.(webp|png|jpg)/.test(menu + lib), "no picture imported into the JS");
  // (44 KB with your player's layer, 28 Nov 2026: its CSS; the player itself is a kept picture, its maker loads on demand)
  // (52 KB with the Continue plate's depth and the ground line, 28 Nov 2026)
  check(menu.length + read("components/star/menu/mainMenu.css").length < 52_000, "the menu stays small");
  // no real trophy picture anywhere on the menu: our designs only
  const ours = read("components/star/menu/OurTrophy.tsx");
  check(!/trophyArt|TrophyImage|\/star\/trophies\//.test(menu + lib + ours + read("components/star/menu/MenuPlayer.tsx")), "no real trophy picture on the menu");
  check(/<OurTrophy /.test(menu) && /from "@\/lib\/star\/home3d\/trophyGeo"/.test(ours), "the plinth draws our trophies from the cabinet's own profiles");
}

// ── your player beside the plinth (MenuPlayer.tsx, menuPlayer*.ts) ──
{
  const nl = sampleMenuCareer("nonleague")!, ch = sampleMenuCareer("championship")!, pl = sampleMenuCareer("premier")!, gb = sampleMenuCareer("legend")!;
  // who stands there: every save (a trial too); no save: nobody (the icon's cup is the default)
  check(!menuHasPlayer(null, "first") && menuHasPlayer(nl, "grassroots") && menuHasPlayer(gb, "legend"), "a player on every save, none without one");
  check(MENU_NO_SAVE === "cup", "no save: the icon's cup by default (the silhouette is the test choice)");
  // what he holds: the Golden Ball over his head; else his best TEAM trophy at his chest; else nothing, proud
  check(menuHeld(gb)?.name === "Golden Ball" && menuHeld(gb)?.prop === "award-statue" && menuPose(gb) === "lift", "a legend lifts the Golden Ball");
  // what he holds is OUR design: the cabinet's shape and metal (never a real trophy's shape)
  for (const c of [gb, ch, pl]) { const h = menuHeld(c); if (h) check(h.design === trophyShape(h.name) && h.metal === trophyMetal(h.name), `${h.name}: held as our own design`); }
  check(menuHeld(gb)?.design === "ball" && menuHeld(gb)?.metal === "gold" && menuHeld(ch)?.design === "cup", "the Golden Ball is our gold ball, the FA Cup our cup");
  check(menuHeld(ch)?.name === "FA Cup" && menuHeld(ch)?.prop === "trophy-cup" && menuPose(ch) === "hold", "an FA Cup is held at his chest");
  check(menuHeld({ ...pl, trophies: [{ season: 1, competition: "League Cup", club: "x" }, { season: 2, competition: "Premier League", club: "x" }] })?.name === "Premier League", "the best trophy by the honours order");
  check(menuHeld({ ...pl, trophies: [{ season: 1, competition: "Championship", club: "x" }] })?.prop === "trophy-league", "a league title is the league trophy");
  check(menuHeld(nl) === null && menuPose(nl) === "proud", "nothing won: no trophy, standing proud");
  check(menuHeld({ ...nl, awards: [{ season: 1, kind: "Golden Boot", detail: "" }] }) === null, "an award that is not the Golden Ball is not lifted");
  // his own look: the picture's key changes with skin, hair, the barber, kit, boots, what he wears, the tier
  const k = (c: typeof pl, t: Parameters<typeof menuPlayerLook>[1] = "top") => menuPlayerLook(c, t).key;
  const base = k(pl);
  check(k({ ...pl, player: { ...pl.player, skinTone: "dark" } }) !== base, "skin changes the picture");
  check(k({ ...pl, player: { ...pl.player, hairColour: "blond" } }) !== base, "hair colour changes the picture");
  check(k({ ...pl, hair: "own.w.0.1.1" }) !== base, "a trim (your hair back to its first length) changes the picture");
  check(k({ ...pl, player: { ...pl.player, club: "Arsenal" } }) !== base, "the club (kit) changes the picture");
  check(k({ ...pl, currentBoot: { ...pl.currentBoot, id: "elite-l5", baseId: "elite", level: 5 } }) !== base, "new boots change the picture");
  check(k({ ...pl, ownedItems: [] }) !== base, "taking off the shades and chain changes the picture");
  check(k(pl, "legend") !== base, "the tier's light changes the picture");
  check(k({ ...pl, stars: 99, season: 9 }) === base, "stars and the season do not (no remake for nothing)");
  const lk = menuPlayerLook(pl, "top");
  check(lk.extras.some((e) => e.kind === "shades") && lk.extras.some((e) => e.kind === "chain"), "what he owns is worn (shades, chain)");
  check(lk.kit.shirt !== menuPlayerLook(gb, "legend").kit.shirt, "each club's own kit");
  // the light: one per tier, each with its mood
  check((["grassroots", "league", "top", "legend"] as const).every((t) => !!MENU_LIGHT[t]?.mood && !!MENU_LIGHT[t].key), "a light for every tier");
  check(MENU_LIGHT.legend.mood === "floodlit-night" && MENU_LIGHT.league.mood === "golden-hour" && MENU_LIGHT.top.flashes && !MENU_LIGHT.league.flashes, "night gold for the legend, golden hour and flashes for the Premier League");
  // the scene: you alone, what you hold, a fixed camera (no film pass), the moment kept is inside the clip
  const sc = menuPlayerScript("lift", menuHeld(gb), "legend");
  check(sc.cast.length === 1 && sc.cast[0].id === "you", "only you in the scene");
  check(sc.props?.[0]?.kind === "award-statue" && sc.props?.[0]?.design === "ball" && sc.props?.[0]?.metal === "gold", "the Golden Ball held is our gold ball design");
  check(/spec\.design/.test(read("lib/star/cutscene/props3d.ts")) && /trophyGeo\(T, d\)/.test(read("lib/star/cutscene/props3d.ts")), "the held trophy is built from the cabinet's own shapes (props3d PropSpec.design)");
  check(/export \{ trophyGeo \}/.test(read("lib/star/home3d/roomBuild.ts")), "the trophy cabinet and the menu share one set of trophy shapes");
  // each design has two grips at the same height, either side, inside what it is
  for (const d of ["cup", "jug", "ball", "globe", "boot", "plaque", "star"] as const) {
    const g = trophyGrip(d);
    check(g.x > 0 && g.x < 0.2 && g.y >= 0 && g.y < TROPHY_HEIGHT[d], `${d}: a grip inside the trophy`);
  }
  check(sc.tracks.some((t) => t.type === "pose" && (t as { pose?: string }).pose === "trophy-overhead"), "the Golden Ball goes over his head");
  check(menuPlayerScript("hold", menuHeld(ch), "league").tracks.some((t) => (t as { pose?: string }).pose === "trophy-chest"), "a cup is held at the chest");
  check(menuPlayerScript("proud", null, "grassroots").props?.length === 0, "nothing held when nothing is won");
  check(Object.values(MENU_PLAYER_AT).every((t) => t > 0 && t < sc.duration) && MENU_PLAYER_CAMERA.lens >= 50, "the kept moment is inside the clip; a long lens (no wide-angle stretch)");
  // the code: a kept picture first; the 3D maker loaded only on demand, after the menu shows; the drawn player when 3D can't
  const comp = read("components/star/menu/MenuPlayer.tsx"), menu = read("components/star/menu/MainMenu.tsx"), render = read("lib/star/menu/menuPlayerRender.ts");
  check(/menuPlayerFromMemory\(look\.key\)/.test(comp) && /getMenuPlayer\(look\.key\)/.test(comp), "memory, then the phone's database, before any 3D");
  check(/await import\("@\/lib\/star\/menu\/menuPlayerRender"\)/.test(comp) && !/^import[^\n]*menuPlayerRender/m.test(comp) && !/^import[^\n]*(three|director)/m.test(comp + menu), "no 3D in the menu's own download");
  check(/!need \|\| need !== look\.key \|\| !shown/.test(comp), "the picture is made only once the menu is on screen (never under the opening)");
  // card E1 (28 Dec 2026): Low quality makes your picture too; only a phone with no 3D keeps the drawn player
  check(!/quality3dTier/.test(comp) && /!webglAvailable\(\) \|\| softwareDrawing\(\)/.test(comp) && /kind: "drawn"/.test(comp) && /PlayerAvatar/.test(comp), "every quality makes your picture; no 3D, or a failure: the drawn player, never a gap");
  check(/setState\(\(s\) => s \?\? \{ kind: "drawn" \}\)/.test(comp) && STAND_IN_MS >= 3000 && STAND_IN_MS <= 10000, "a slow phone: the drawn player stands in until the picture is ready");
  {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
    check(mayMakeMenuPlayer("a"), "a first try is allowed");
    startMenuPlayerTry("a"); check(mayMakeMenuPlayer("a"), "one page closed half way: tried again");
    startMenuPlayerTry("a"); check(mayMakeMenuPlayer("a"), "the menu opened again while it is being made: the same try, not a second one");
    endMenuPlayerTry(); store.set("star-menu-player-try", JSON.stringify({ key: "a", n: 1 })); // the note a page that died left behind
    startMenuPlayerTry("a"); check(!mayMakeMenuPlayer("a") && mayMakeMenuPlayer("b"), "it died twice: the drawn player for that look, a new look is tried");
    endMenuPlayerTry(); check(mayMakeMenuPlayer("a"), "a finished try leaves no mark");
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
  // card E8: the 3D line on Home covers nothing: it needs a gap over the cards beside your player, and waits for a pop-up, a tour or "+N energy"
  { const n = read("components/star/ThreeDNotice.tsx"); check(["data-next-big", "data-daily-tile", "data-energy-toast", "data-tour-overlay", 'aria-modal="true"'].every((x) => n.includes(x)), "the 3D line never sits on Home's cards, pop-ups or tours"); }
  check(/cutout: \{ keep: \["you", "trophy"\] \}/.test(render) && /createDirector/.test(render), "one system: the cut-scene director, cut out");
  check(/drawCutout/.test(read("lib/star/cutscene/director.ts")), "the director draws a cut-out");
  check(/<MenuPlayer /.test(menu) && /<MenuSilhouette \/>/.test(menu), "the menu mounts the player (and the silhouette choice)");
}

// ── FEET ON THE GROUND (Harry, 28 Nov 2026: "not all of them are feet on the grass") ──
// The foot line is read off the picture (its lowest opaque row), never a guessed offset: any height or look lands on
// the line. Made-up pictures: a short man and a tall man, a raised heel, a faint fringe of edge pixels.
{
  const pic = (w: number, h: number, boxes: [number, number, number, number, number][]) => {
    const px = new Uint8ClampedArray(w * h * 4);
    for (const [x0, y0, x1, y1, a] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px[(y * w + x) * 4 + 3] = a;
    return px;
  };
  const W = 60, H = 100;
  const short = pic(W, H, [[25, 40, 35, 79, 255]]), tall = pic(W, H, [[25, 5, 35, 96, 255]]);
  check(lowestOpaqueRow(short, W, H) === 79 && lowestOpaqueRow(tall, W, H) === 96, "the foot line is each picture's own lowest solid row");
  // one boot down, the other heel raised: the line is the boot that is down; the shadow spans both boots
  const stride = pic(W, H, [[20, 30, 40, 70, 255], [20, 71, 27, 90, 255], [33, 71, 40, 86, 255]]);
  check(lowestOpaqueRow(stride, W, H) === 90, "a raised heel: the planted boot sets the line");
  const sp = footSpan(stride, W, 90, 3), both = footSpan(stride, W, 90, 6);
  check(Math.abs(sp.x - (20 + 27 + 1) / 2 / W) < 0.02, `the shadow sits under the planted boot (${sp.x.toFixed(2)})`);
  check(Math.abs(both.x - (20 + 40 + 1) / 2 / W) < 0.02 && both.w > sp.w, "a heel just off the ground: the shadow spans both boots");
  // a faint edge (alpha under the cut-off, the drawn player's floor shadow) never counts as a boot
  const faint = pic(W, H, [[25, 10, 35, 80, 255], [10, 81, 50, 92, 120]]);
  check(lowestOpaqueRow(faint, W, H, 180) === 80, "a faint floor shadow is not a boot (the drawn fallback's cut-off)");
  check(lowestOpaqueRow(new Uint8ClampedArray(W * H * 4), W, H) === -1, "an empty picture has no foot line");
  // the menu stands every picture by it: the picture moved down by what is under the boots, each tier's photo by its grass line
  const comp = read("components/star/menu/MenuPlayer.tsx"), css = read("components/star/menu/mainMenu.css");
  check(/footVars\(pic\.foot, pic\.fx, pic\.fw\)/.test(comp) && /lowestOpaqueRow\(px, cv\.width, cv\.height, 180\)/.test(comp), "the 3D picture and the drawn fallback are stood by their own measured foot line");
  check(/bottom: calc\(var\(--mm-below, 0%\) \* -1\)/.test(css) && /left: var\(--mm-fx, 50%\)/.test(css), "the picture sits by --mm-below, its shadow under the boots (--mm-fx)");
  for (const t of ["grassroots", "league", "top", "legend"]) {
    const m = css.match(new RegExp(`\\.mm-set-${t} \\{ --g: ([.\\d]+); --hp: (\\d+)%`));
    check(!!m, `${t}: the photo is placed by its own grass line`);
    if (m) {
      // on a 390 x 844 phone with the menu 300 high: the pitch starts over the ground line and the photo reaches the bottom of the scene
      const hp = +m[2] / 100 * 844, g = +m[1], ground = 844 - 322, lead = 78;
      const top = ground - lead - g * hp;
      check(top + g * hp < ground - 40, `${t}: the grass starts well over his feet`);
      check(top <= 0.2 * 844 && top + hp >= ground + 40, `${t}: the picture fills the scene from the title to below his feet (${Math.round(top)}..${Math.round(top + hp)})`);
    }
  }
  check(/\.mm-set \.mm-photo \{ height: var\(--hp\); top: calc\(100% - var\(--mm-ground\) - var\(--mm-lead\) - var\(--g\) \* var\(--hp\)\)/.test(css), "every photo's grass line sits --mm-lead over the ground line");
  check(/--mm-menu-h", `\$\{Math\.round\(m\.offsetHeight \+ 24\)\}px`/.test(read("components/star/menu/MainMenu.tsx")), "the ground line follows the menu's real height (a Play Area line, a short phone)");
  check(MENU_PLAYER_VERSION === "mp8", "the kept pictures are made again (new held trophy, foot measures)");
}

if (problems.length) {
  console.error(`mainMenu: ${problems.length} problem(s)\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log("mainMenu: ok");
