/**
 * The main menu that grows with your career (cards E1 and E2; lib/star/menu/career/): the right place for the career, your
 * own 3D player in it (never the painted man), a still of him kept for every look, the picture always filling the window,
 * and the small things at the bottom on ONE line on every phone.
 *   npx tsx tests/star/careerMenu.mts
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { STAGES, contrast, frameOf, framePicture, hairShape, kitDesign, patternOf, pictureOf, placeOf, stageOf } from "../../lib/star/menu/career/look";
import { DESIGNS, LINE_CSS, LINE_LABEL, MENU_DESIGN, bottomLine, lineFits, type LineItem } from "../../lib/star/menu/career/line";
import { YOU_BOX } from "../../lib/star/menu/career/box";
import { FIRST_STILL, menuYou, stillKey } from "../../lib/star/menu/career/youStill";
import { headTurn, liftAt } from "../../lib/star/menu/career/you3d";
import { SAMPLE_MENU_CAREERS, sampleMenuCareer } from "../../lib/star/menu/sampleCareers";
import { CLUB_KITS } from "../../lib/star/kits";
import { CLUB_PROFILES } from "../../lib/star/data/clubProfiles";

let bad = 0;
const ok = (what: string, yes: boolean, more = "") => { if (!yes) bad++; console.log(`${yes ? "ok  " : "FAIL"} ${what}${more ? ` (${more})` : ""}`); };

const steps = SAMPLE_MENU_CAREERS.map(({ id }) => { const c = sampleMenuCareer(id); return stageOf(c, c?.player.club || null); });
ok("the five careers show the five steps", steps.join() === "new,non,lea,top,leg", steps.join());
const trial = sampleMenuCareer("nonleague")!;
ok("on trial, no club yet: still the start", stageOf({ ...trial, player: { ...trial.player, club: "" }, league: [] }, null) === "new");

ok("patterns read from the club's own words", patternOf("Red and white stripes") === "stripes" && patternOf("Claret with sky blue sleeves") === "sleeves" && patternOf("Green and white hoops") === "hoops" && patternOf("Tonal blue stripes") === "plain" && patternOf("White with a central red stripe") === "centre");
const clubs = [...new Set([...Object.keys(CLUB_KITS), ...Object.keys(CLUB_PROFILES)])];
const dim = clubs.filter((c) => { const k = kitDesign(c); return contrast(k.ink, k.panel ?? k.a) < 3; });
ok(`name and number read on all ${clubs.length} clubs' shirts (3 to 1 or better)`, !dim.length, dim.slice(0, 5).join(", "));
const flat = clubs.filter((c) => { const k = kitDesign(c); return k.pattern === "stripes" && contrast(k.a, k.b) < 1.15; });
ok("striped shirts have two colours", !flat.length, flat.slice(0, 5).join(", "));
const v = kitDesign("Aston Villa", { "Aston Villa": { home: { shirt: "#00aa55", trim: "#000000" }, away: { shirt: "#ffffff", trim: "#000000" } } });
ok("a kit the player changed is worn as he made it", v.a === "#00aa55" && v.pattern === "plain");

const hair = (h: string) => hairShape({ ...trial, hair: h });
// a cut saved before the allowed-looks rule (RUL-3D-026, 28 Dec) is drawn as his own hair, never as the banned cut
ok("hair: an old cut nobody may have now is his own hair", ["fade.c.0..", "twists.k.0..", "manBun.w.0..", "afro.k.0..", "crew.s.0.."].every((h) => hair(h) === hair("own.s.0..")));

let gaps = 0, cut = 0; const heavy: string[] = [], gone: string[] = [];
for (const { id: s } of STAGES) {
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [390, 844], [430, 932], [768, 1024], [844, 390], [1280, 800], [1920, 1080], [2560, 1080]]) {
    for (const tall of [280, 340]) { const q = framePicture(s, w, h, tall); if (!q.wide && w < 500 && s !== "leg" && q.y + 0.13 * q.h < -2) cut++; } // layout 3's menu is taller
    const p = framePicture(s, w, h, 230);
    if (p.x > 0.5 || p.y > 0.5 || p.x + p.w < w - 0.5) gaps++;
    if (p.wide && p.y + p.h < h - 0.5) gaps++;
    // the top of him (his hair, or the ball over his head: 2% down the picture) stays on the screen of a phone
    if (!p.wide && w < 500 && h >= 640 && p.y + (s === "leg" ? 0.02 : 0.13) * p.h < -2) cut++;
    if (!p.wide && s === "leg" && p.x + 0.97 * p.w > w + 2) cut++; // …and the ball's right side
  }
  for (const wide of [false, true]) { const f = `public${placeOf(s, wide)}`; if (!existsSync(f)) gone.push(f); else if (statSync(f).size > (wide ? 300_000 : 200_000)) heavy.push(f); }
  // the painted man is still the careers page's stand-in where there is no 3D
  for (const f of [`public${pictureOf(s, false)}`, `public${pictureOf(s, true)}`, ...(frameOf(s).rect ? [`public/star/menu/you/${s}-m.webp`] : [])]) if (!existsSync(f)) gone.push(f);
  const [l, t, r, b] = YOU_BOX[s]; if (!(l >= 0 && t >= 0 && r <= 1 && b <= 1 && l < r && t < b)) gone.push(`${s} box`);
}
ok("the picture fills every window, phone to wide screen", gaps === 0, `${gaps} gaps`);
ok("his head, and the ball over it, are never cut off on a phone", cut === 0, `${cut} cut`);
ok("every picture is there", !gone.length, gone.join(", "));
ok("no phone picture over 200 KB, no wide one over 300 KB", !heavy.length, heavy.join(", "));

// ── you, in 3D ──
const read = (f: string) => readFileSync(f, "utf8");
{
  const menu = read("components/star/menu/career/CareerMenu.tsx"), him = read("components/star/menu/career/YouStanding.tsx"), body = read("lib/star/menu/career/you3d.ts");
  const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  ok("the menu has your 3D player and never the painted one", /<YouStanding /.test(menu) && !/paintMenu|career\/paint|menu\/you\//.test(code(menu) + code(him)));
  const first = menuYou(null, "new"), pl = sampleMenuCareer("premier")!, look = menuYou(pl, "top");
  ok("no career yet: the same lad for everyone, his still in the game (under 80 KB)", first.number === null && !first.you.name && existsSync(`public${FIRST_STILL}`) && statSync(`public${FIRST_STILL}`).size < 80_000);
  const k = (c: typeof pl) => stillKey(menuYou(c, "top"));
  ok("a new still when his look, kit, number or boots change, and only then", [{ ...pl, player: { ...pl.player, skinTone: "deep" } }, { ...pl, player: { ...pl.player, head3d: "h12" } }, { ...pl, player: { ...pl.player, club: "Arsenal" } }, { ...pl, squadNumber: 4 }].every((c) => k(c as typeof pl) !== stillKey(look)) && k({ ...pl, stars: 99, season: 9 }) === stillKey(look));
  ok("no 3D in the menu's own download", !/^import (?!type)[^\n]*(three"|you3d|people3d)/m.test(menu + him) && /await import\("@\/lib\/star\/menu\/career\/you3d"\)/.test(him));
  ok("he is made only once the opening holds or has gone", /if \(!go \|\|/.test(him) && /go=\{shown \|\| hold\}/.test(menu) && /if \(stage === "tap"\) introHolds\(\)/.test(read("app/star-dev/page.tsx")));
  ok("Low quality, reduced motion and slow browsers keep the still", /still_ = calm \|\| low \|\| \(softwareDrawing\(\)/.test(him) && /if \(have && still_\) return/.test(him));
  ok("a phone whose page died making him twice is not asked again, and he is freed with the menu", /mayMakeMenuPlayer\(key\)/.test(him) && /startMenuPlayerTry\(key\)/.test(him) && /you\?\.free\(\)/.test(him) && /forceContextLoss/.test(body));
  ok("every model goes through meshopt", /withMeshopt\(new GLTFLoader\(\)\)/.test(body));
  // the still is his first moment: head straight, the ball up; he turns no further than a man can
  let far = 0, quick = 0; for (let t = 0; t < 60; t += 1 / 30) { far = Math.max(far, Math.abs(headTurn(t))); quick = Math.max(quick, Math.abs(headTurn(t + 1 / 30) - headTurn(t)) * 30, Math.abs(liftAt(t + 1 / 30) - liftAt(t)) * 40); }
  ok("he starts still and moves like a man", headTurn(0) === 0 && liftAt(0) === 1 && far < 45 && quick < 90, `head to ${far.toFixed(0)} degrees, ${quick.toFixed(0)} a second at most`);
  ok("the opening's push goes on into the menu's picture", /\.lc-intro-fade \.lc-im-cam \{ transform: scale/.test(read("components/star/loading/curtain.css")) && /\[data-mm-in\] \.cm-pic \{ animation: cm-arrive/.test(read("components/star/menu/career/careerMenu.css")));
}

// ── one line at the bottom, never two (card E2) ──
{
  const css = read("components/star/menu/career/careerMenu.css"), designs = read("components/star/menu/career/Designs.tsx");
  const every: LineItem[] = ["load", "settings", "hall", "how", "credits", "play"];
  const tight: string[] = [], lost: string[] = [];
  for (const { id: d } of DESIGNS) for (const career of [true, false]) for (const story of [true, false]) for (const play of [true, false]) {
    const { line, more } = bottomLine(d, { career, story, settings: true, hall: true, play });
    for (const w of [360, 375, 390, 430]) if (!lineFits(line, w)) tight.push(`layout ${d}, ${w} px: ${line.map((i) => LINE_LABEL[i]).join(" ")}`);
    // the big words of layout 3 hold Load and Settings themselves
    const here = new Set([...line, ...more, ...(d === 3 ? ["load", "settings"] : [])]);
    lost.push(...every.filter((i) => (i !== "play" || play) && !here.has(i)).map((i) => `layout ${d}: ${i}`));
    if (more.length && !line.includes("more")) lost.push(`layout ${d}: More`);
  }
  ok("the bottom row stands on one line at 360, 375, 390 and 430 px, in all three layouts", !tight.length, tight.join(" | "));
  ok("everything that was on the menu can still be reached", !lost.length, lost.join(", "));
  const rule = (sel: string) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  ok("its rows cannot wrap", /grid-auto-flow: column/.test(rule(".cm-line")) && /flex-wrap: nowrap/.test(rule(".cm-tiny")) && /white-space: nowrap/.test(rule(".cm-tile span")) && /white-space: nowrap/.test(rule(".cm-root .cm-tiny > *")) && !/flex-wrap: wrap/.test(css));
  ok("the sizes the check uses are the ones on the page", new RegExp(`padding: 0 ${LINE_CSS.side}px`).test(rule(".cm-menu")) && new RegExp(`font-size: ${LINE_CSS.px}px`).test(rule(".cm-tile span")) && new RegExp(`font-size: ${LINE_CSS.px}px`).test(rule(".cm-root .cm-tiny > *")) && new RegExp(`padding: 0 ${LINE_CSS.gap}px`).test(rule(".cm-root .cm-tiny > *")) && new RegExp(`max-width: 374px\\)[^@]*padding-left: ${LINE_CSS.sideSmall}px[^@]*font-size: ${LINE_CSS.pxSmall}px`).test(css));
  ok("three layouts, one of them in the game", DESIGNS.length === 3 && DESIGNS.some((d) => d.id === MENU_DESIGN) && /<CareerMenu\b/.test(read("app/star-dev/page.tsx")) && !/design=/.test(read("app/star-dev/page.tsx").match(/<CareerMenu[\s\S]*?\/>/)?.[0] ?? ""));
  ok("each layout has the gold button, Story and its line", ["OneButton", "TwoCards", "TitleWords"].every((n) => new RegExp(`function ${n}\\b[\\s\\S]*?m\\.goRef`).test(designs)));
}

if (bad) { console.log(`${bad} failed`); process.exit(1); }
