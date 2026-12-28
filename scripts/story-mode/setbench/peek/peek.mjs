#!/usr/bin/env node
/**
 * THE QUICK LOOK: one of the story's places in two seconds, with no browser and no waiting for the shared viewer.
 * Wooden people, plain light. It is for "what is in the picture, and where"; the album says how it really looks.
 *
 *   node scripts/story-mode/setbench/peek/peek.mjs --list=scripts/story-mode/setbench/lists/inside.mjs \
 *     [--only=kitchen-stool] [--shot=wide] [--size=390x844,1440x900] [--scale=0.6] [--t=1.2] --out=/tmp/peek
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../../../.."), req = createRequire(import.meta.url);
const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const esbuild = () => { const npx = path.join(os.homedir(), ".npm/_npx"); for (const f of [process.env.ESBUILD, path.join(root, "node_modules/esbuild"), ...(fs.existsSync(npx) ? fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild")) : [])].filter(Boolean)) if (fs.existsSync(path.join(f, "package.json"))) return req(f); throw new Error("esbuild not found: run `npx tsx --version` once"); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "peek-")), file = path.join(tmp, "peek.mjs");
await esbuild().build({ entryPoints: [path.join(here, "peek.ts")], bundle: true, format: "esm", platform: "node", outfile: file, logLevel: "error", tsconfig: path.join(root, "tsconfig.json"), nodePaths: [path.join(root, "node_modules")], target: "es2022", loader: { ".mp3": "empty", ".png": "empty" }, banner: { js: "import{createRequire as __cr}from'node:module';const require=__cr(import.meta.url);" } });
const { peek } = await import(pathToFileURL(file).href);
const list = (await import(pathToFileURL(path.resolve(String(arg.list ?? path.join(here, "../lists/inside.mjs")))).href)).default, only = typeof arg.only === "string" ? arg.only.split(",") : null, shots = typeof arg.shot === "string" ? arg.shot.split(",") : null, k = Number(arg.scale ?? 0.6), out = String(arg.out ?? "/tmp/peek");
fs.mkdirSync(path.dirname(out), { recursive: true });
const TOPS = { mum: ["#23242a", "#2b1b12"], marv: ["#33507e", "#b4531c"], dad: ["#27304a", "#8a8580"], jamie: ["#8d9096", "#2b1b12"], cass: ["#4d6b45", "#b4531c"], len: ["#cbb994", "#e8e4dc"], vic: ["#1f2430", "#5a5650"], nicky: ["#3d64a8", "#1b1512"], clive: ["#b99463", "#d5d2cc"], keith: ["#7a2a2a", "#6a5a48"], ellis: ["#e8a020", "#3a2618"], garrity: ["#e8a020", "#c49a78"] };
const files = [];
for (const o of list.filter((x) => !only || only.some((n) => (n.endsWith("*") ? x.name.startsWith(n.slice(0, -1)) : n === x.name)))) for (const size of String(arg.size ?? "390x844").split(",")) {
  const [w, h] = size.split("x").map((v) => Math.round(Number(v) * k));
  for (const s of o.shots?.length ? o.shots.filter((x) => x.pos && (!shots || shots.includes(x.name))) : [{ name: "wide" }]) {
    const r = peek({ set: o.set, mood: o.mood, options: o.options, t: Number(arg.t ?? 1.2), w, h, shot: s.pos ? s : undefined, on: s.face ? (o.cast ?? []).findIndex((c) => c.id === s.face) : undefined, people: (o.cast ?? []).map((c) => ({ mark: Array.isArray(c.mark) ? undefined : c.mark, at: Array.isArray(c.mark) ? c.mark : undefined, sit: c.clip?.startsWith("sit"), top: TOPS[c.id]?.[0], hair: TOPS[c.id]?.[1] })) });
    const f = `${out}-${o.name}-${s.name ?? "shot"}-${size}`; fs.writeFileSync(`${f}.ppm`, Buffer.concat([Buffer.from(`P6 ${r.w} ${r.h} 255\n`), r.rgb])); files.push(f);
    console.log(`${o.name} ${s.name ?? ""} ${size}: ${r.draws} draws, ${r.tris} triangles, ${r.ms} ms; ${r.note}`);
  }
}
execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nimport os\nfor f in sys.argv[1:]:\n  Image.open(f+'.ppm').save(f+'.png'); os.remove(f+'.ppm')", ...files]);
fs.rmSync(tmp, { recursive: true, force: true });
