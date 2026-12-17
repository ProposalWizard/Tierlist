// Bundle the moves page (page/entry.ts) with esbuild, as scripts/perf3d/build.mjs does, into the git-ignored
// .recordings/ucl-imperialism/moves-www/ (a build output, never committed).   node build-page.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const here = new URL(".", import.meta.url).pathname;
export const WWW = process.env.MOVES_WWW || "/home/user/Tierlist/.recordings/ucl-imperialism/moves-www/";   // MOVES_WWW ends in "/"
fs.mkdirSync(WWW, { recursive: true });
execFileSync("npx", ["--yes", "esbuild@0.23", here + "page/entry.ts", "--bundle", "--format=iife", "--target=es2020", "--minify",
  `--outfile=${WWW}moves.js`, "--define:process.env.NODE_ENV=\"production\"", "--log-level=warning", "--alias:@=/home/user/Tierlist"], { stdio: "inherit", cwd: "/home/user/Tierlist" });
fs.writeFileSync(WWW + "index.html", `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#000}#stage{position:fixed;inset:0}</style></head><body><div id="stage"></div><script src="moves.js"></script></body></html>\n`);
console.log(WWW + "moves.js", (fs.statSync(WWW + "moves.js").size / 1e6).toFixed(1), "MB");
