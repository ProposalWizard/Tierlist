// Bundle look3d.ts (our light) with the shared match page into .recordings/pl-past-present/moves-www-u/. One build serves the whole
// film: build it once, before the first clip, and leave it alone until the last one is done.  node build-look3d.mjs [out folder]
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname), root = path.resolve(here, "../../../../.."), out = process.argv[2] || "/home/user/Tierlist/.recordings/pl-past-present/moves-www-u";
fs.mkdirSync(out, { recursive: true });
// the shared page only builds the stadium when film-moves.mjs calls __moves.boot(), so our numbers are in place by then
execFileSync("npx", ["--yes", "esbuild@0.23", path.join(here, "look3d.ts"), "--bundle", "--format=iife", "--target=es2020", "--minify", `--outfile=${out}/moves.js`,
  "--define:process.env.NODE_ENV=\"production\"", "--log-level=warning", `--alias:@=${root}`], { stdio: "inherit", cwd: root });
// the open corners between the stands show a photo of the sky: burnt out to white by day, blurred trees at night. Painted instead, as in
// v79 (season/film/goals3d.mjs): by day pale blue at the roofs and deeper above, at night plain dark blue
const page = `${out}/moves.js`, js = fs.readFileSync(page, "utf8"), sky = "rgb * scale * gain : below;"; if (js.split(sky).length !== 2) throw new Error("the page's sky has changed: look again at look.ts tSky");
const v3 = q => `vec3(${q.map(x => x.toFixed(4)).join(", ")})`, mix = (low, top) => `mix(${v3(low)}, ${v3(top)}, up)`;
fs.writeFileSync(page, js.replace(sky, () => `${sky}\n  if (v < 1.0) { float up = pow(clamp(d.y, 0.0, 1.0), 0.6); c = gain < 0.5 ? ${mix([.008, .014, .036], [.002, .0045, .014])} : ${mix([.42, .62, .86], [.16, .36, .7])}; }`));
fs.copyFileSync("/home/user/Tierlist/.recordings/pl-past-present/moves-www/index.html", path.join(out, "index.html"));
// the picture on an advertising board lay 1 mm in front of the board: from far away the two mixed and boards went dark and striped for single
// pictures. 4 cm here (lib/star/style3d/real/arena.ts has 0.091 and stays as it is)
const p2 = fs.readFileSync(page, "utf8"), board = "translate(0,0,.091)"; if (p2.split(board).length !== 2) throw new Error("the page's boards have changed: look again at arena.ts ledBoard");
fs.writeFileSync(page, p2.replace(board, "translate(0,0,.13)"));
// Fair, ginger and dyed-blond men had no eyes and yellow brows (25 Dec 2026). The people code darkens a fair man's brows (browDark), but its next
// step paints everything the mask calls hair flat in the hair's colour, and the line round the eyes is hair in that mask too. Painted again after
// it: the line round the eyes and the irises dark for everybody, the brows in the hair's own colour but a little greyer and never lighter than a tenth of the skin's light.
// Also the pale line where hair or beard ends: never lighter than the skin beside it. (lib/star/style3d/toon/shader.ts stays as it is)
const p3 = fs.readFileSync(page, "utf8"), hairEnd = "hairM *= 1.0 - eyeRing;"; if (p3.split(hairEnd).length !== 2) throw new Error("the page's hair paint has changed: look again at shader.ts eyeRing");
const dark = `
    const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
    vec3 fdSk = tnSkinOf(uSkinAvg); float fdS = max(dot(fdSk, LW), 1e-4), fdK = dot(c, LW) / max(dot(uSkinAvg, LW), 1e-4);
    float fdFront = head * step(uFaceF.w - 0.075, r.z) * step(abs(r.x), 0.09) * (1.0 - tnIris), fdWas = smoothstep(0.02, 0.1, tnHairRaw);
    float fdEye = fdWas * fdFront * step(uFaceF.y - 0.026, r.y) * step(r.y, uFaceF.y + 0.006);
    float fdBrow = hairM * fdFront * step(uFaceF.y + 0.006, r.y) * step(r.y, uFaceF.y + 0.05);
    float fdInk = max(hairM, smoothstep(0.65, 0.35, fdK));
    col = mix(col, mix(fdSk, vec3(0.011, 0.006, 0.004), fdInk), fdEye); hairM *= 1.0 - fdEye;
    col = mix(col, mix(vec3(dot(col, LW)), col, 0.75) * min(1.0, 0.1 * fdS / max(dot(col, LW), 1e-4)), fdBrow);
    float fdEdge = head * fdWas * (1.0 - hairM) * (1.0 - kit) * (1.0 - tnIris) * (1.0 - fdEye * fdInk);
    tnSkin = max(tnSkin, fdEdge);
    col = mix(col, col * min(1.0, 0.045 / max(dot(col, LW), 1e-4)), tnIris * smoothstep(0.75, 0.45, fdK));`;
fs.writeFileSync(page, p3.replace(hairEnd, () => hairEnd + dark));
console.log("wrote", out, (fs.statSync(out + "/moves.js").size / 1e6).toFixed(2), "MB");
