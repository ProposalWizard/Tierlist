/**
 * Builds one of our self-contained games into a plain folder that runs with no
 * server: index.html, one script, one stylesheet and the game's own files.
 * Used for private "play it on your phone" pages and for quick pictures.
 *
 *   node tools/play-page/build.mjs unsaveable <out folder>
 *
 * A game can be built this way when its component imports nothing from next/
 * and finds its files through lib/gameAsset.ts.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** component file (default export), page title, the folders and files of public/ it needs */
export const GAMES = {
  "unsaveable": { file: "components/unsaveable/Unsaveable.tsx", title: "Unsaveable", about: "Unsaveable, a daily football trivia game for the phone. The goal is a three by three grid: name a player who fits both labels of a square, and the rarer the name the better the goal, while the keeper saves the obvious ones. Night match look with floodlights and rain. Like tic-tac-toe grid games crossed with rare-answer trivia.", files: ["unsaveable", ...["kick-hard", "goal-net", "keeper-save", "crowd-cheer-small", "crowd-cheer-stadium", "crowd-groan", "whistle-start", "whistle-full", "star-tick", "level-up"].map((f) => `sfx/${f}.mp3`)] },
  "read-the-game": { file: "components/readTheGame/ReadTheGame.tsx", title: "Read the Game", about: "Read the Game, a daily football IQ test for the phone. Five moments from real professional matches: find the missing ball, pick the pass, move the defender, place the keeper and remember where the reds were. Ends with a football IQ score to share. Night match look seen from a high camera.", files: ["read-the-game", "unsaveable/fonts", "unsaveable/img/goal.webp", "unsaveable/img/home.webp", ...["kick-hard", "goal-net", "keeper-save", "crowd-cheer-small", "crowd-cheer-stadium", "crowd-groan", "whistle-start", "whistle-full", "star-tick", "level-up"].map((f) => `sfx/${f}.mp3`)] },
  "wet-tuesday": { file: "components/wetTuesday/WetTuesday.tsx", title: "Knowitball Stadium Royale", about: "Knowitball Stadium Royale, a football raiding game for the phone. Pick five players and take ninety seconds to score up to three goals at another club's ground, past the defenders, mud, parked coach and noisy home end its owner laid out. Then build your own ground, and see who came to raid it overnight. Rainy floodlit night look, in 3D.", files: ["wet-tuesday", "unsaveable/fonts", ...["kick-hard", "kick-soft", "match-pass", "match-header", "goal-net", "keeper-save", "crowd-cheer-small", "crowd-cheer-stadium", "crowd-groan", "whistle-start", "whistle-half", "whistle-full", "star-tick", "level-up", "coin-in", "ui-tap"].map((f) => `sfx/${f}.mp3`)] },
};

const [, , name, outArg, entryArg] = process.argv;
const game = GAMES[name];
if (!game || !outArg) { console.error(`node tools/play-page/build.mjs <${Object.keys(GAMES).join(" | ")}> <out folder>`); process.exit(1); }
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
const entry = path.join(out, "entry.tsx");
fs.writeFileSync(entry, `(globalThis as any).__KIB_ASSETS = ".";\nimport { createRoot } from "react-dom/client";\nimport Game from "${path.resolve(ROOT, entryArg ?? game.file)}";\ncreateRoot(document.getElementById("app")!).render(<Game />);\n`);
const run = spawnSync("npx", ["--yes", "esbuild@0.24", entry, "--bundle", "--minify", "--jsx=automatic", "--target=es2020", "--format=iife", `--outfile=${path.join(out, "game.js")}`, `--alias:@=${ROOT}`, "--loader:.json=json", ...["woff2", "webp", "png", "svg", "mp3"].map((e) => `--external:/*.${e}`), '--define:process.env.NODE_ENV="production"', "--define:process.env={}", "--log-level=warning"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, NODE_PATH: path.join(ROOT, "node_modules") } });
if (run.status) process.exit(run.status ?? 1);
fs.rmSync(entry);
const css = path.join(out, "game.css");
if (fs.existsSync(css)) fs.writeFileSync(css, fs.readFileSync(css, "utf8").replace(/url\((["']?)\//g, "url($1./"));
for (const f of game.files) if (fs.existsSync(path.join(ROOT, "public", f))) fs.cpSync(path.join(ROOT, "public", f), path.join(out, f), { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>${game.title}</title><meta name="claude:search" content="${game.about}"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="./game.css"></head><body style="margin:0"><div id="app"></div><script src="./game.js"></script></body></html>\n`);
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`${game.title}: ${out}, ${(size(out) / 1e6).toFixed(2)} MB`);
