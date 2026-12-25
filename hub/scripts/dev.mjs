#!/usr/bin/env node
// Runs the whole hub on this machine: node scripts/dev.mjs --port 5181 --data main [--empty] [--fresh] [--pretend]
// Each --data name keeps its own saved data in .dev/<name>. Sign in as harry, mikey or leo with the password printed below.
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };
const port = Number(arg("port", 5181)), data = String(arg("data", "main")), dir = join(root, ".dev", data); if (!/^[a-z0-9-]+$/.test(data)) throw new Error("--data is one simple word");
process.chdir(root); if (arg("fresh", false)) rmSync(dir, { recursive: true, force: true });
const fresh = !existsSync(dir); process.env.HUB_DEV_PORT = String(port); process.env.HUB_DEV_DATA = data; process.env.WRANGLER_SEND_METRICS = "false";
if (arg("pretend", false)) { const { startPretend } = await import("./pretend/index.mjs"); process.env.HUB_PRETEND = await startPretend(port + 1000); }
const { createServer } = await import("vite"), server = await createServer({ configFile: join(root, "vite.config.ts") }); await server.listen();
const site = `http://127.0.0.1:${port}`; if (fresh) { const { fill } = await import("./sample.mjs"); await fill(site, { empty: !!arg("empty", false) }); }
console.log(`\nReady: ${site}\nSign in: harry, mikey or leo. Password: three-random-words\nData: .dev/${data}${fresh ? " (new)" : ""}\n`);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { void server.close().then(() => process.exit(0)); });
