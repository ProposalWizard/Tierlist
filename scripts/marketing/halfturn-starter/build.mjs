import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, "../../.."), out = path.join(repo, "docs/marketing/videos/v80-ai-football-ad/starter/engine");
const require = createRequire(import.meta.url);
const esbuild = require(process.env.ESBUILD || "/root/.npm/_npx/fd45a72a545557e9/node_modules/esbuild");
const star = path.join(repo, "lib/star");
// Parts of the game the starter must not carry (club and nation data, phone switches, the shop) become small stand-ins.
const stubs = {
  "three3d/perf": `export const loadGltfCached=(l,u)=>l.loadAsync(u);`,
  "three3d/ktx2": `export const ktx2ModelUrl=()=>null; export const loadModel3d=(l,u,f)=>f(u);`,
  "three3d/meshopt": `export const withMeshopt=async(l)=>l;`,
  "three3d/governor": `export const currentGovernor=()=>null;`,
  "human3d/human": `export const HUMAN3D_FILE="none";export const makeHuman=()=>{throw new Error("not in the starter")};export const defaultHumanSpec=()=>null;`,
  "human3d/look": `export const humanBodyLook=()=>"none";`,
  "toon/kitPattern": `export const KIT_PATTERN_CODE={stripes:1,hoops:2,halves:3,sleeves:4};export const kitPatternFor=()=>null;`,
  "toon/yourHair": `export const wearYourHair=async()=>null,wearHairOn=async()=>null,registerYou=()=>{};`,
  "star/wearables": `export const bootWorn=()=>undefined;export const bootLookFromWorn=(w)=>w?.look??null;`,
  "star/motionLook": `export const motionLook=()=>"mocap";`,
  "three3d/quality": `export const TIER_PROFILES={high:{shadows:true,outlines:true,shadowScale:2}};`,
};
const plugin = { name: "starter", setup(b) {
  b.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "stub" }));
  b.onResolve({ filter: /^\./ }, (a) => {
    const full = path.resolve(a.resolveDir, a.path);
    if (!full.startsWith(star)) return;
    const k = Object.keys(stubs).find((s) => full.endsWith("/" + s));
    if (k) return { path: k, namespace: "stub" };
  });
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "react" ? `export const useSyncExternalStore=(s,g)=>g();` : stubs[a.path], loader: "js" }));
  // the boards round the pitch carry the film's own words, not our game's
  b.onLoad({ filter: /style3d\/stadium\.ts$/ }, (a) => {
    let s = fs.readFileSync(a.path, "utf8");
    s = s.replace(/const cols = \[[^\]]+\];/, `const B = (globalThis as any).KIB_BOARDS ?? {}; const cols = Array(8).fill(B.colour ?? "#14161c");`)
      .replace(/const words = \[[^\]]+\];/, `const words = Array.from({ length: 8 }, (_, i) => B.words?.length ? B.words[i % B.words.length] : "");`)
      .replace(`g.fillStyle = i % 2 ? "#ffffff" : "#ffe9a8";`, `g.fillStyle = B.ink ?? "#ffffff";`);
    if (s.includes("STAR PASS") || !s.includes("B.ink")) throw new Error("the board words moved in stadium.ts: fix build.mjs");
    return { contents: s, loader: "ts" };
  });
} };
fs.mkdirSync(out, { recursive: true }); for (const f of ["film.js", "places.js"]) fs.copyFileSync(path.join(here, "engine", f), path.join(out, f));
if (process.argv[2] === "js") { console.log("film.js and places.js copied"); process.exit(0); }
// absWorkingDir: the packer writes file paths into library.js as labels, counted from this folder. Fixed, so the result is the same byte for byte wherever this tool lives or is run from.
const r = await esbuild.build({ absWorkingDir: path.dirname(out), entryPoints: [path.join(here, "entry.ts")], bundle: true, format: "iife", target: "es2022", outfile: path.join(out, "library.js"), plugins: [plugin], metafile: true, nodePaths: [path.join(repo, "node_modules")], minifyWhitespace: true, minifySyntax: true, legalComments: "inline", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning" });
console.log("our files in the library:", Object.keys(r.metafile.inputs).filter((f) => f.includes("lib/star")).map((f) => f.split("lib/star/")[1]).join(" "));
// the 3D files as text, because a page opened by double-click may not read files next to it
const P = path.join(repo, "public/star"), all = {}, b64 = (f) => fs.readFileSync(f).toString("base64");
for (const n of ["toon-p1", "toon-p2", "toon-p3", "toon-p4", "toon-p5", "toon-p6", "toon-p7", "toon-p8", "toon-p9", "toon-mgr", "toon-mgr2", "toon-mgr3", "anims"]) all[n + ".glb"] = b64(/^toon-mgr[23]$/.test(n) ? path.join(repo, "tools/heads3d/retired", n + ".glb") : path.join(P, "people3d", n + ".glb"));
for (const n of ["football", "mocap"]) all[n + ".glb"] = b64(path.join(P, "anims3d", n + ".glb"));
for (const m of ["ice-140", "drift-150", "halo-80", "tape-96"]) all[`music-${m}.mp3`] = b64(path.join(P, "edits", m + ".mp3"));
for (const m of ["walkout", "trophy"]) all[`music-${m}.mp3`] = b64(path.join(repo, "public/sfx", `cut-music-${m}.mp3`));
all["boot.glb"] = b64(path.join(here, "boot.glb"));
for (const s of fs.readdirSync(path.join(here, "sounds"))) all[s] = b64(path.join(here, "sounds", s));
fs.writeFileSync(path.join(out, "files.js"), "/* The 3D people, the clips and the sounds, packed as text. See LICENCES.txt. Not for reading. */\nglobalThis.KIB_FILES={\n" + Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}:"${v}"`).join(",\n") + "\n};\n");
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1e6).toFixed(2), "MB");
