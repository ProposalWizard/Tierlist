// The light of the war's football (25 Dec 2026). The match page is the shared one (ucl-imperialism/match3d/moves/page/entry.ts);
// this file only turns its lights up before it starts, so nothing in lib/star and nothing another film uses is touched.
//   day    most games: an afternoon. Pitch and dark stripes brighter than in the game (measured against the two films we follow:
//          picture 0.40 to 0.45, grass 0.40; our night games were 0.20 and 0.13 before the film's own brightening)
//   night  the last three games: evening under floodlights. The real night look has four lamps, and three of them cost 1.6 times the
//          time of every picture. Here one lamp does the work of all four and the other three are never switched on
// Build: node build-look3d.mjs  (-> .recordings/pl-past-present/moves-www-u). Which game gets which light: batch3d (IMP_TOD, --tod)
import * as T from "three";
import { LOW_PITCH } from "@/lib/star/style3d/real/look";
import { TODS } from "@/lib/star/style3d/real/tod";
import { PLAY_TURF } from "@/lib/star/style3d/real/playGrass";
import "../../ucl-imperialism/match3d/moves/page/entry";

Object.defineProperty(T.DirectionalLight.prototype, "visible", {
  configurable: true,
  get() { const s = this as any; return s._vis !== false && s.color?.getHexString?.() !== "dfe8ff"; },   // #dfe8ff: the colour of the three extra lamp banks (style3d/real/look.ts)
  set(v) { (this as any)._vis = v; },
});
Object.assign(LOW_PITCH.day, { rgb: [0.62, 1.08, 0.96], stripes: 0.6 });   // multiplies the painted colour, not the light
Object.assign(TODS.day, { exposure: 0.9 });   // white shirts keep their folds because batch3d paints cloth darker by day (IMP_CLOTH)
// the worn goalmouths: dry grass, not dark mud (most of our pictures look straight at them)
PLAY_TURF.day = { ...PLAY_TURF.day, dirt: "#978247" }; PLAY_TURF.night = { ...PLAY_TURF.night, dirt: "#8d8350" };
// the stands stay a dark band round a bright pitch, as in the game; the film's grade (config.mjs grade3d.night, gamma 1.42) opens them up,
// so the pitch starts darker here
// 25 Dec 2026, the steps of v79 (season/film/goals3d.mjs LIGHT): more light from all round, a lift in the blacks, less shade in the corners.
// The lamp itself went down and the pitch is painted lighter: with the lamp at 3 sky blue came out nearly white (162,252,255; now 120,204,255).
// As seen in the film, one night goal: picture 0.43, grass 0.40, nearly black 4% (MEASURED; before 0.42 / 0.40 / 6%)
Object.assign(LOW_PITCH.night, { rgb: [0.88, 1.3, 0.96], stripes: 0.65 });
Object.assign(TODS.night, { sunDir: [-0.24, 0.92, -0.32], sunIntensity: 0.8, exposure: 1.15, sky: 0.12, env: 2.8, hemi: { sky: "#9fb4e6", ground: "#3a4a40", intensity: 1.2 }, vignette: 0.12, lift: [0.032, 0.038, 0.054] });
