/**
 * GAME MUSIC (Mikey, 21 Oct 2026): which track plays where, and the switch.
 *
 *  1. Off on a new phone; the switch reads back.
 *  2. A match picks its bed from the score, the clock, a knockout and a dribble.
 *  3. Screens: home, after a win, practice, full time, the Ballon d'Or night.
 *  4. The turning point fires only for a goal of yours from behind.
 *  5. A bed is not swapped more often than MIN_BED_S (except dribble / final boss).
 *  6. Every track has a file, and every loop's length is sane.
 *  7. A match is quieter than the menus.
 *  0. PARKED (Harry, 30 Dec 2026: "for now no music"): silent for everyone, nobody is offered it, nothing is lost. The
 *     rest of this file switches it back on and tests the music itself.
 *  9. Which screen of the career is which moment. 10. The opening hands over to the main theme.
 */
import { existsSync } from "node:fs";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(), key: () => null, length: 0,
} as Storage;

const M = await import("../../lib/star/gameMusic.ts");
let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } };

// the game keeps the first audio output it is given, so 0 and 10 share this pretend one
const pretend: Record<string, unknown> = { state: "running" };

// 0
{
  const { readFileSync } = await import("node:fs");
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  check(M.MUSIC_IN_GAME === false && !M.musicInGame(), "music is out of the game until Harry says so");
  // a device that had switched it on, in a pretend browser that would play it
  const g = globalThis as unknown as Record<string, unknown>, fetched: string[] = []; let started = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ connect() {}, gain: param(), start() { started++; }, stop() {}, buffer: null });
  const had = { window: g.window, fetch: g.fetch };
  g.window = Object.assign(globalThis, { __kibAudio: Object.assign(pretend, { currentTime: 0, destination: {}, createGain: node, createBufferSource: node, decodeAudioData: async () => ({ duration: 60 }) }), AudioContext: class {}, addEventListener() {}, removeEventListener() {} });
  g.fetch = async (u: string) => { fetched.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  M.setGameMusicOn(true);
  M.setMusicScene("test", { kind: "trophy" }); M.playTurningPoint(); M.preloadMusic(["24-golden-ball"]);
  await settle();
  check(started === 0 && fetched.length === 0, `parked: nothing plays and nothing is fetched, even with it switched on (${fetched})`);
  check(M.gameMusicOn() && store.get(M.MUSIC_KEY) === "on", "what the device chose is kept");
  check(!process.getActiveResourcesInfo().includes("Timeout"), "parked: no timer keeps asking");
  M.unparkMusicForTest(true); await settle();
  check(started === 1 && fetched.join() === M.cueUrl("20-trophy"), `switched back on, the same screen plays (${fetched}, ${started})`);
  M.unparkMusicForTest(false); M.clearMusicScene("test"); await settle();
  delete g.__kibAudio; g.window = had.window; g.fetch = had.fetch; store.clear();
  M.setGameMusicOn(false); store.clear();
  // no control anywhere
  for (const [f, shown] of [["components/star/menu/MainMenu.tsx", "<MusicButton />"], ["components/star/menu/career/CareerMenu.tsx", "<Music />"], ["components/star/DeviceSettings.tsx", '<SetToggle label="Game music"']] as const) check(read(f).includes(`{musicInGame() && ${shown}`), `${f} still offers music`);
  check(/DEVICE\.music\.when\(\)/.test(read("components/star/settings/rows.tsx")) && /set: setGameMusicOn, when: musicInGame/.test(read("lib/star/settings/device.ts")), "the new Settings still offer music");
  check(/musicInGame\(\) \? "The crowd, the ball and the music\." : "The crowd and the ball\."/.test(read("components/star/SoundAsk.tsx")) && /if \(musicInGame\(\)\) setGameMusicOn/.test(read("components/star/SoundAsk.tsx")), "the sound question still speaks of music");
  check(/only === "crowd" \|\| parked \? null/.test(read("lib/star/goalClip/reelAudio.ts")), "the season reel still plays a game track");
}
M.unparkMusicForTest(true);

// 1
check(M.gameMusicOn() === false, "music must be off on a new phone");
M.setGameMusicOn(true);
check(M.gameMusicOn() === true && store.get(M.MUSIC_KEY) === "on", "turning it on must read back");
M.setGameMusicOn(false);

// 2
const st = (o: Partial<import("../../lib/star/gameMusic.ts").MatchMusicState>) =>
  ({ us: 0, them: 0, minute: 10, duration: 90, knockout: false, dribbling: false, ...o });
check(M.matchCue(st({})) === "02-working-it-out", "level early: working it out");
check(M.matchCue(st({ us: 1 })) === "10-good-spell", "ahead: good spell");
check(M.matchCue(st({ them: 1 })) === "07-find-a-way", "one behind: find a way");
check(M.matchCue(st({ them: 3, us: 1 })) === "05-under-the-cosh", "two behind: under the cosh");
check(M.matchCue(st({ minute: 80 })) === "09-last-attack", "level late: last attack");
check(M.matchCue(st({ minute: 74 })) === "02-working-it-out", "74' is not late yet");
check(M.matchCue(st({ minute: 80, knockout: true, them: 1 })) === "11-final-boss", "knockout, late, one behind: final boss");
check(M.matchCue(st({ minute: 80, knockout: true, us: 3 })) === "10-good-spell", "knockout, late, 3 up: no boss");
check(M.matchCue(st({ minute: 60, knockout: true })) === "02-working-it-out", "knockout early: no boss");
check(M.matchCue(st({ dribbling: true, them: 2 })) === "04-dribble", "a dribble wins over the score");
check(M.isLate({ minute: 50, duration: 60 }) && !M.isLate({ minute: 49, duration: 60 }), "late scales with match length");

// 3
check(M.sceneCue({ kind: "title" }) === M.THEME, "main menu: the main theme");
check(M.sceneCue({ kind: "home" }) === "13-home" && M.sceneCue({ kind: "shop" }) === "15-shop" && M.sceneCue({ kind: "garden" }) === "16-garden" && M.sceneCue({ kind: "casino" }) === "17-casino", "everyday screens: their own calm version");
check(M.sceneCue({ kind: "practice" }) === "14-training", "training: its calm version");
check(M.sceneCue({ kind: "full-time", us: 2, them: 1 }) === "03-winning", "full time win");
check(M.sceneCue({ kind: "full-time", us: 0, them: 1 }) === "06-defeat", "full time loss");
check(M.sceneCue({ kind: "full-time", us: 1, them: 1 }) === "08-lobby", "full time draw");
check(M.sceneCue({ kind: "signing", signed: false }) === "18-signing" && M.sceneCue({ kind: "signing", signed: true }) === "19-signed", "signing: waits, then lands");
check(M.sceneCue({ kind: "matchday", final: false }) === "21-matchday" && M.sceneCue({ kind: "matchday", final: true }) === "22-cup-final", "team sheets, and before a final");
check(M.sceneCue({ kind: "ballon-dor", won: null }) === "23-golden-ball-night", "Golden Ball night before the reveal: small");
check(M.sceneCue({ kind: "ballon-dor", won: true }) === "24-golden-ball", "Golden Ball won: huge");
check(M.sceneCue({ kind: "ballon-dor", won: false }) === "23-golden-ball-night", "Golden Ball not yours: the quiet version goes on");
check(M.sceneCue({ kind: "awards", won: null }) === "23-golden-ball-night" && M.sceneCue({ kind: "awards", won: true }) === "20-trophy", "season awards");
check(M.sceneCue({ kind: "none" }) === null, "none: silence");
check(M.sceneCue({ kind: "drive" }) === "14-training" && M.sceneVolume({ kind: "drive" }) === M.DRIVE_VOLUME && M.DRIVE_VOLUME < M.MATCH_VOLUME, "the drive: the training track, ducked under the engine (below a match)");

// 4
check(M.isTurningPoint(0, 1, 1), "level from behind");
check(M.isTurningPoint(1, 3, 2), "pulling one back");
check(!M.isTurningPoint(1, 0, 2), "a goal when ahead is not a turning point");
check(!M.isTurningPoint(1, 1, 2), "a goal when level is not a turning point");
check(!M.isTurningPoint(0, 1, 0), "their goal is not a turning point");

// 5
check(!M.shouldSwap("02-working-it-out", "10-good-spell", M.MIN_BED_S - 1), "no swap before MIN_BED_S");
check(M.shouldSwap("02-working-it-out", "10-good-spell", M.MIN_BED_S), "swap after MIN_BED_S");
check(M.shouldSwap("02-working-it-out", "04-dribble", 0), "into a dribble at once");
check(M.shouldSwap("04-dribble", "02-working-it-out", 0), "out of a dribble at once");
check(M.shouldSwap("09-last-attack", "11-final-boss", 0), "final boss lands at once");
check(!M.shouldSwap("08-lobby", "08-lobby", 100), "same bed never swaps");
check(M.shouldSwap(null, "08-lobby", 0) && M.shouldSwap("08-lobby", null, 0), "start and stop at once");
check(!M.shouldSwap("13-home", "15-shop", 1), "a quick look in the shop does not restart the music");
check(M.shouldSwap("13-home", "21-matchday", 0) && M.shouldSwap("18-signing", "19-signed", 0) && M.shouldSwap("23-golden-ball-night", "24-golden-ball", 0) && M.shouldSwap("26-relegation", "13-home", 0), "a big moment starts and stops at once");
check(!M.shouldSwap("20-trophy", "13-home", 5) && M.shouldSwap("20-trophy", "13-home", 19) && M.shouldSwap("20-trophy", "21-matchday", 5), "a piece with an ending finishes over Home, never over the next moment");
check(M.shouldSwap("12-under-the-lights", "13-home", 0) && M.shouldSwap("13-home", "12-under-the-lights", 0), "into and out of the main menu at once");

// 6
for (const [id, c] of Object.entries(M.CUES)) {
  check(existsSync(new URL(`../../public/star/music/${id}.mp3`, import.meta.url)), `${id}.mp3 is missing`);
  if (!c.loop && id !== "01-turning-point") check(c.len > 5 && c.len < 60, `${id}: how long it is, so it can finish`);
  if (c.loop) check(c.pre === 0.5 && c.len > 15 && c.len < 70, `${id} loop length ${c.len}`);
}

// 7
check(M.MATCH_VOLUME < M.MENU_VOLUME && M.MATCH_VOLUME < M.RESULT_VOLUME, "a match must be the quietest");

// 8. the main menu's music button is Settings' own switch, and creating a player has the menu track (card B6)
{
  const { readFileSync } = await import("node:fs");
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
  check(/<MusicButton \/>/.test(read("components/star/menu/MainMenu.tsx")) && /setGameMusicOn\(!on\)/.test(read("components/star/menu/MusicButton.tsx")), "the main menu has the music button, on Settings' switch");
check(/setMusicScene\("page", careerScene\(/.test(read("app/star-dev/page.tsx")), "the page asks musicMoments.ts");
}

// 9. which screen is which moment (lib/star/musicMoments.ts)
{
  const { careerScene, isFinal } = await import("../../lib/star/musicMoments.ts");
  const club = "Arsenal";
  const career = (o: object = {}) => ({ season: 3, player: { club }, trophies: [], league: [], ...o }) as never;
  const at = (phase: string, o: object = {}) => careerScene({ signedIn: true, titleOpen: false, career: career(), phase, played: null, score: null, next: null, ...o } as never);
  const cue = (phase: string, o: object = {}) => M.sceneCue(at(phase, o));
  check(cue("dashboard", { titleOpen: true }) === M.THEME && cue("profile-setup") === M.THEME && cue("dashboard", { career: null }) === M.THEME, "main menu and making a player: the theme");
  check(cue("dashboard", { signedIn: false }) === null, "signed out: silence");
  check(cue("dashboard") === "13-home" && cue("league") === "13-home", "Home and its pages");
  check(["training", "skills", "gym-3d", "trial-stages"].every((p) => cue(p) === "14-training"), "training and the trial");
  check(["shop-3d", "shop-boots", "store"].every((p) => cue(p) === "15-shop") && cue("garden") === "16-garden" && cue("home-3d") === "16-garden" && cue("casino-slots") === "17-casino", "shop, garden, casino");
  check(cue("pre-match", { next: { round: "Semi-Final" } }) === "21-matchday" && cue("pre-match", { next: { round: "Final" } }) === "22-cup-final", "team sheets");
  check(isFinal({ round: "Play-Off Final" }) && !isFinal({ round: "Quarter-Final" }) && !isFinal({ round: "Final", competition: "Community Shield" }) && !isFinal(null), "what a final is");
  check(cue("transfer-signing") === "18-signing" && cue("trial-reward") === "18-signing", "signing day");
  const cup = { round: "Final", competition: "FA Cup", kind: "cup", home: false }, score = { home: 0, away: 1 };
  check(cue("post-match", { played: cup, score, career: career({ trophies: [{ season: 3, competition: "FA Cup", club }] }) }) === "20-trophy", "you won the cup");
  check(cue("post-match", { played: cup, score, career: career({ trophies: [{ season: 2, competition: "FA Cup", club }] }) }) === "03-winning", "last year's cup is not this one, and an away win is a win");
  check(cue("post-match", { played: { ...cup, kind: "playoff" }, score, career: career({ playOffState: { promoted: club } }) }) === "25-promotion", "up through the play-offs");
  check(cue("ladder", { career: career({ ladderNews: { yourMove: "promoted" } }) }) === "25-promotion" && cue("ladder", { career: career({ ladderNews: { yourMove: "relegated" } }) }) === "26-relegation" && cue("ladder", { career: career({ ladderNews: { yourMove: null } }) }) === "13-home", "up, down, or neither");
  check(cue("relegation-move") === "26-relegation" && cue("retirement") === "27-retirement" && cue("legacy") === "27-retirement", "down, and the end");
  check(cue("match") === null && cue("farewell-match") === null && cue("farewell-invite") === null, "the match and the farewell have their own sound");
}

// 10. the opening hands over to the theme (lib/star/loading/introSound.ts)
{
  const I = await import("../../lib/star/loading/introSound.ts");
  const w = globalThis as unknown as Record<string, unknown>;
  check(I.openingHandover(M.THEME_BAR, 0) === 0, "no opening: at once");
  const ctx = pretend;
  w.window = Object.assign(globalThis, { __kibAudio: ctx, AudioContext: class {}, addEventListener() {}, removeEventListener() {} });
  const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 1e-6;
  w.__kibIntro = {};
  check(I.openingHandover(M.THEME_BAR, 500) === null, "the picture is not up yet: wait");
  w.__kibIntro = { at: 1000, on: true };
  check(near(I.openingHandover(M.THEME_BAR, 1500), I.INTRO_SOUND.hit + M.THEME_BAR - 0.5), "a bar after the title's hit");
  check(I.openingHandover(M.THEME_BAR, 9000) === 0, "a late theme starts at once");
  w.__kibIntro = { at: 1000 };
  check(I.openingHandover(M.THEME_BAR, 1500) === null && I.openingHandover(M.THEME_BAR, 4000) === 0, "the opening's track may still join; after that, at once");
  ctx.state = "suspended";
  check(near(I.openingHandover(M.THEME_BAR, 4000), M.THEME_BAR), "a silent opening: a bar after the tap");
}

if (fails) { console.log(`${fails} check(s) failed`); process.exit(1); }
console.log("gameMusic: all checks pass");
