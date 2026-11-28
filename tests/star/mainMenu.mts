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
import fs from "node:fs";
import path from "node:path";
import {
  MENU_ROUTE, MENU_TIERS, TIER_PICTURE, MAX_PLINTHS, goldenBalls, menuHeadline, menuItems, menuScene, menuTier, menuTrophies, newCareerSlot,
} from "../../lib/star/menu/mainMenu";
import { SAMPLE_MENU_CAREERS, sampleMenuCareer } from "../../lib/star/menu/sampleCareers";
import { INTRO, introStage, nextIntroChange } from "../../lib/star/loading/intro";
import { FIRST_LOAD_LOOK } from "../../lib/star/loading/pick";
import { MENU_LIGHT, MENU_NO_SAVE, menuHasPlayer, menuHeld, menuPose } from "../../lib/star/menu/menuPlayer";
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
  check(t.every((x) => x.art === null || fs.existsSync(path.join(root, "public", x.art))), "every trophy picture is on disk");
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
  check(MENU_ROUTE.continue === "close-title" && MENU_ROUTE.load === "load-sheet" && MENU_ROUTE.new === "new-career" && MENU_ROUTE.settings === "settings", "each choice has one route");
  check(newCareerSlot([{ slot: 1, empty: true }, { slot: 2, empty: true }], 1, false) === 1, "no career: New career in the open slot");
  check(newCareerSlot([{ slot: 1, empty: false }, { slot: 2, empty: true }], 1, true) === 2, "a career: New career in the first empty slot (never over a save)");
  check(newCareerSlot([{ slot: 1, empty: false }, { slot: 2, empty: false }], 1, true) === null, "all full: asks (null), never overwrites");
  const menu = read("components/star/menu/MainMenu.tsx");
  check(/if \(id === "continue"\) p\.onContinue\(\)/.test(menu), "Continue is one call (one tap into the game)");
  check(/e\.key !== "Escape"/.test(menu) && /if \(sheet\) setSheet\(null\)/.test(menu) && /aria-label="Close"/.test(menu), "Escape and ✕ close a sheet; nothing traps");
  check(/lazyScreen\(\(\) => import\("@\/components\/star\/SaveSlotsPanel"\)\)/.test(menu), "the saves list is not in the first download");
  check(!/three|@react-three|canvas/i.test(menu.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "no 3D, no canvas");
  check(/data-ready/.test(menu) && /\.decode\(\)/.test(menu), "pictures dark until decoded");
  const page = read("app/star-dev/page.tsx");
  check(/<MainMenu\b/.test(page) && !/<TitleScreen\b/.test(page), "the New UI's front door is the main menu");
  check(/onContinue=\{\(\) => setTitleOpen\(false\)\}/.test(page) && /onLoadSlot=\{handleTitleLoad\}/.test(page) && /onNewGameInSlot=\{handleTitleNewGame\}/.test(page), "the menu uses the handlers the title already had");
  check(!fs.readdirSync(path.join(root, "components/star/legacy")).some((f) => f.endsWith(".tsx") && /star\/menu\//.test(read(path.join("components/star/legacy", f)))), "the Old UI is untouched");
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
}

// ── size: no new pictures in the JS, nothing heavy in the menu ──
{
  const menu = read("components/star/menu/MainMenu.tsx"), lib = read("lib/star/menu/mainMenu.ts");
  check(!/import[^\n]*\.(webp|png|jpg)/.test(menu + lib), "no picture imported into the JS");
  // (44 KB with your player's layer, 28 Nov 2026: its CSS; the player itself is a kept picture, its maker loads on demand)
  check(menu.length + read("components/star/menu/mainMenu.css").length < 44_000, "the menu stays small");
}

// ── your player beside the plinth (MenuPlayer.tsx, menuPlayer*.ts) ──
{
  const nl = sampleMenuCareer("nonleague")!, ch = sampleMenuCareer("championship")!, pl = sampleMenuCareer("premier")!, gb = sampleMenuCareer("legend")!;
  // who stands there: every save (a trial too); no save: nobody (the icon's cup is the default)
  check(!menuHasPlayer(null, "first") && menuHasPlayer(nl, "grassroots") && menuHasPlayer(gb, "legend"), "a player on every save, none without one");
  check(MENU_NO_SAVE === "cup", "no save: the icon's cup by default (the silhouette is the test choice)");
  // what he holds: the Golden Ball over his head; else his best TEAM trophy at his chest; else nothing, proud
  check(menuHeld(gb)?.name === "Golden Ball" && menuHeld(gb)?.prop === "award-statue" && menuPose(gb) === "lift", "a legend lifts the Golden Ball");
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
  check(k({ ...pl, hair: "buzz.w.0.." }) !== base, "a barber's cut changes the picture");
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
  check(sc.props?.[0]?.kind === "award-statue" && (sc.props?.[0]?.scale ?? 1) > 1, "the Golden Ball at the real one's size");
  check(sc.tracks.some((t) => t.type === "pose" && (t as { pose?: string }).pose === "trophy-overhead"), "the Golden Ball goes over his head");
  check(menuPlayerScript("hold", menuHeld(ch), "league").tracks.some((t) => (t as { pose?: string }).pose === "trophy-chest"), "a cup is held at the chest");
  check(menuPlayerScript("proud", null, "grassroots").props?.length === 0, "nothing held when nothing is won");
  check(Object.values(MENU_PLAYER_AT).every((t) => t > 0 && t < sc.duration) && MENU_PLAYER_CAMERA.lens >= 50, "the kept moment is inside the clip; a long lens (no wide-angle stretch)");
  // the code: a kept picture first; the 3D maker loaded only on demand, after the menu shows; the drawn player when 3D can't
  const comp = read("components/star/menu/MenuPlayer.tsx"), menu = read("components/star/menu/MainMenu.tsx"), render = read("lib/star/menu/menuPlayerRender.ts");
  check(/menuPlayerFromMemory\(look\.key\)/.test(comp) && /getMenuPlayer\(look\.key\)/.test(comp), "memory, then the phone's database, before any 3D");
  check(/await import\("@\/lib\/star\/menu\/menuPlayerRender"\)/.test(comp) && !/^import[^\n]*menuPlayerRender/m.test(comp) && !/^import[^\n]*(three|director)/m.test(comp + menu), "no 3D in the menu's own download");
  check(/!need \|\| need !== look\.key \|\| !shown/.test(comp), "the picture is made only once the menu is on screen (never under the opening)");
  check(/quality3dTier\(\) === "low"/.test(comp) && /kind: "drawn"/.test(comp) && /PlayerAvatar/.test(comp), "lowest quality, or a failure: the drawn player, never a gap");
  check(/cutout: \{ keep: \["you", "trophy"\] \}/.test(render) && /createDirector/.test(render), "one system: the cut-scene director, cut out");
  check(/drawCutout/.test(read("lib/star/cutscene/director.ts")), "the director draws a cut-out");
  check(/<MenuPlayer /.test(menu) && /<MenuSilhouette \/>/.test(menu), "the menu mounts the player (and the silhouette choice)");
}

if (problems.length) {
  console.error(`mainMenu: ${problems.length} problem(s)\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
console.log("mainMenu: ok");
