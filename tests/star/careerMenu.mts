/**
 * The main menu that grows with your career (lib/star/menu/career/look.ts, card E1): the right picture for the career,
 * a name you can read on every club's shirt, the picture always filling the window, and every picture there.
 *   npx tsx tests/star/careerMenu.mts
 */
import { existsSync, statSync } from "node:fs";
import { CAREER_LOOKS, STAGES, contrast, frameOf, hairShape, kitDesign, patternOf, pictureOf, placePicture, stageOf } from "../../lib/star/menu/career/look";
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

let gaps = 0, heavy: string[] = [], gone: string[] = [];
for (const { id: look } of CAREER_LOOKS) for (const { id: s } of STAGES) {
  for (const [w, h] of [[320, 568], [360, 640], [390, 664], [390, 844], [430, 932], [768, 1024], [844, 390], [1280, 800], [1920, 1080], [2560, 1080]]) {
    const p = placePicture(look, s, w, h, 262);
    if (p.x > 0.5 || p.y > 0.5 || p.x + p.w < w - 0.5) gaps++;
    if (p.wide && p.y + p.h < h - 0.5) gaps++;
  }
  for (const wide of [false, true]) { const f = `public${pictureOf(look, s, wide)}`; if (!existsSync(f)) gone.push(f); else if (statSync(f).size > (wide ? 350_000 : 240_000)) heavy.push(f); }
  if (frameOf(look, s).rect && !existsSync(`public/star/menu/${look}/${s}-m.webp`)) gone.push(`${look}/${s}-m`);
}
ok("the picture fills every window, phone to wide screen", gaps === 0, `${gaps} gaps`);
ok("every picture is there", !gone.length, gone.join(", "));
ok("no phone picture over 240 KB, no wide one over 350 KB", !heavy.length, heavy.join(", "));

if (bad) { console.log(`${bad} failed`); process.exit(1); }
