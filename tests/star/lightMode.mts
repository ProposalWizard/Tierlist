/**
 * LIGHT MODE (card E8; Harry, 30 Dec 2026: "there has to be a fix on our side and the game can't look trash as soon as 3d
 * is off"). 1. A refused 3D picture is asked for again, gently, and a no is never for ever. 2. The line is calm.
 */
import { readFileSync } from "node:fs";
import { insideApp, noticeDevice, noticeSteps, sayOnMenu } from "../../lib/star/three3d/noticeSteps";
import { freeSpareContexts, gentleRenderer, gentleWishes, spareContext } from "../../lib/star/three3d/gentleContext";
import { afterLoss, HIDDEN_FREE, newHealState } from "../../lib/star/three3d/autoHeal";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const read = (f: string) => readFileSync(new URL("../../" + f, import.meta.url), "utf8");

// ── 1. a refused 3D picture ──
{
  type Wish = { antialias?: boolean; powerPreference?: string; alpha?: boolean };
  let asks: Wish[] = [], sayYesFrom = 0, gaveBack = 0;
  const T = { WebGLRenderer: class { constructor(w: Wish) { asks.push(w); if (asks.length <= sayYesFrom) throw new Error(`no ${asks.length}`); } getContext() { return { isContextLost: () => false }; } } } as never;
  const off = spareContext(() => { gaveBack++; return true; });
  gentleRenderer(T, { antialias: true, alpha: true });
  check(asks.length === 1 && asks[0].antialias === true && gaveBack === 0, "3D that works is asked for once, exactly as before");
  asks = []; sayYesFrom = 1;
  gentleRenderer(T, { antialias: true, alpha: true });
  check(asks.length === 2 && gaveBack === 1 && asks[1].antialias === false && asks[1].alpha === true, "refused once: the spare ones are given back and it is asked again without smooth edges, still see-through");
  asks = []; sayYesFrom = 3;
  let said = ""; try { gentleRenderer(T, { antialias: true }); } catch (e) { said = (e as Error).message; }
  check(asks.length === 3 && said === "no 1", "refused three times: the first refusal is what the place hears");
  check(gentleWishes({}).slice(1).every((w) => w.failIfMajorPerformanceCaveat === false), "never refused for being slow");
  off(); check(!freeSpareContexts(), "nothing spare: said so");
}
// ── the question itself (a pretend browser) ──
{
  let answer: "yes" | "no" | "soft" = "no", opened = 0, clock = 1000;
  const real = Date.now; Date.now = () => clock;
  const heard: Record<string, () => void> = {};
  const gl = () => ({ isContextLost: () => false, getExtension: (n: string) => (n === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: 1 } : { loseContext() {} }), getParameter: () => (answer === "soft" ? "Google SwiftShader" : "Adreno (TM) 650"), RENDERER: 2 });
  const g = globalThis as unknown as { document?: unknown };
  g.document = { addEventListener: (n: string, f: () => void) => { heard[n] = f; }, createElement: () => ({ getContext: (k: string) => { if (k !== "webgl2") throw new Error("the first WebGL is no use to three.js"); if (answer === "no") return null; opened++; return gl(); } }) };
  const p = await import("../../lib/star/three3d/webglProbe");
  check(!p.webglAvailable(), "refused: no 3D for now");
  answer = "yes"; clock += p.NO_FOR_MS - 1; check(!p.webglAvailable(), "a no is kept a few seconds");
  clock += 2; check(p.webglAvailable(), "then asked again: 3D is back in the same visit (it was off for good)");
  opened = 0; for (let i = 0; i < 50; i++) p.webglState();
  check(opened === 0, `fifty questions open no 3D pictures (${opened}): a question never pushes a live one out`);
  answer = "soft"; check(p.webglState() === "gpu", "a kept yes"); heard.webglcontextlost?.(); check(p.webglState() === "software", "a lost 3D picture: asked again at once");
  p.noteWebgl("Apple GPU"); check(p.webglState() === "gpu", "a scene that opened its own says what draws it");
  Date.now = real; delete g.document;
}
// ── coming back to the game from another app ──
{
  const h = newHealState();
  for (let i = 0; i < HIDDEN_FREE; i++) check(afterLoss(h, i, true) === "rebuild", "lost while the page is out of sight: never counted");
  check(afterLoss(h, 10, false) === "rebuild" && afterLoss(h, 20, false) === "rebuild" && afterLoss(h, 30, false) === "give-up", "on screen the count is as before");
}
// every place that opens a 3D picture opens it gently
for (const f of ["lib/star/three3d/perf.ts", "lib/star/signing3dScene.ts", "lib/star/ballonDor3d.ts", "lib/star/awardsNight3d.ts", "lib/star/farewell3d.ts", "lib/star/ovation3d.ts", "lib/star/cutscene/director.ts", "components/star/ToonHomePlayer.tsx", "components/star/Podium3D.tsx"])
  { const src = read(f).replace(/^\s*\*.*$/gm, ""); check(/gentleRenderer\(T(HREE)?, \{/.test(src) && !/= new T(HREE)?\.WebGLRenderer\(/.test(src), `${f}: opens its 3D gently`); }

// ── 2. the calm line ──
{
  const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
  check(noticeDevice("Mozilla/5.0 (Linux; Android 11; SM-A125F) Chrome/120 Mobile") === "android" && noticeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)") === "iphone", "an Android phone and an iPhone are told apart");
  check(noticeDevice(IPAD, 5) === "iphone" && noticeDevice(IPAD, 0) === "computer", "an iPad is not taken for a Mac");
  const all: string[] = [];
  for (const d of ["iphone", "android", "computer"] as const) for (const off of [true, false]) for (const app of [null, "TikTok"]) { const s = noticeSteps(d, off, app); check(s.length === 3, `${d}: three steps`); all.push(...s); }
  const said = all.join(" ") + read("components/star/ThreeDNotice.tsx").replace(/\/\*[\s\S]*?\*\//g, "");
  check(!/broken|slow\b|slowly|error|problem|flat/i.test(said), "never broken, slow or flat");
  check(!/graphics|Relaunch|window/i.test([...noticeSteps("android", true), ...noticeSteps("iphone", false)].join(" ")), "no computer words on a phone");
  check(insideApp("Mozilla/5.0 (iPhone) Instagram 300.0") === "Instagram" && insideApp("musical_ly_2023 BytedanceWebview") === "TikTok" && insideApp(IPAD) === null, "opened inside an app: told to open it in the browser");
  check(!sayOnMenu(1) && sayOnMenu(2) && !sayOnMenu(3), "nothing at first sight, once on the menu, then never again");
  check(/page === "graphics" && <LightModeLine \/>/.test(read("components/star/settings/SettingsHome.tsx")), "one line in Settings, Graphics");
}

if (problems.length) { console.log(`lightMode: ${problems.length} problem(s)`); for (const p of problems) console.log("  ✗ " + p); process.exit(1); }
console.log("lightMode: all checks pass");
