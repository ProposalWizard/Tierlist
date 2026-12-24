/**
 * scripts/perf-start-rungs.mts — the start rung per GPU family and place, from real phones
 * (lag plan item G, 28 Nov 2026).
 *
 *   npx tsx scripts/perf-start-rungs.mts            # read the last 30 days, print the table
 *   npx tsx scripts/perf-start-rungs.mts --write    # also rewrite START_RUNGS in lib/star/three3d/startRungs.ts
 *   npx tsx scripts/perf-start-rungs.mts --file rows.json [--write]   # a saved export instead of the table
 *
 * For each speed-recorder session (star_perf_samples, one row every 5 s) in a 3D place, the rung it
 * ENDED on in that place is its settled rung. Per GPU family (gpu_class) and place, the start rung is
 * the median of those, over at least MIN_SESSIONS sessions. Desktops and software GL are left out.
 *
 * It never blocks anything: no table yet (FACT-DAT-015: star_perf_samples.sql PENDING), no key, or
 * too few sessions all print why and leave the shipped table as it is (empty = no change in game).
 * It reads only; with --write it changes one file in the repo, nothing in the database.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const MIN_SESSIONS = 3;
/** The speed recorder's place names -> the governor's names (what startRungs.ts is keyed by). */
const PLACE_TO_GOV: Record<string, string> = { garden: "garden", house: "home", shop: "shop", casino: "casino", training: "training", match3d: "real game" };
const SKIP_CLASSES = new Set(["desktop", "software", "unknown"]);

interface Row { session_id: string; sampled_at: string; place: string | null; quality_rung: number | null; gpu_class: string | null }

function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  if (!existsSync(".env.local")) return undefined;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[1] === name) return m[2].replace(/^["']|["']$/g, "");
  }
  return undefined;
}

async function fromTable(): Promise<Row[] | string> {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return "no NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (the samples are admin-read)";
  const from = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const rows: Row[] = [];
  for (let off = 0; off < 100_000; off += 1000) {
    let res: Response;
    try {
      res = await fetch(`${url}/rest/v1/star_perf_samples?select=session_id,sampled_at,place,quality_rung,gpu_class&place=not.is.null&created_at=gte.${encodeURIComponent(from)}&order=sampled_at.asc&limit=1000&offset=${off}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    } catch (e) { return `could not reach Supabase (${(e as Error).message})`; }
    if (res.status === 404) return "the table star_perf_samples does not exist yet (run supabase/migrations/star_perf_samples.sql)";
    if (!res.ok) return `Supabase said ${res.status}`;
    const page = (await res.json()) as Row[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}

export function startRungsFrom(rows: Row[]): { rungs: Record<string, Record<string, number>>; counts: Record<string, Record<string, number>>; sessions: number } {
  // the last rung each session showed in each place
  const last = new Map<string, { cls: string; place: string; rung: number; t: string }>();
  for (const r of rows) {
    const place = r.place ? PLACE_TO_GOV[r.place] : undefined;
    if (!place || r.quality_rung === null || !r.gpu_class || SKIP_CLASSES.has(r.gpu_class)) continue;
    const k = `${r.session_id}|${place}`;
    const was = last.get(k);
    if (!was || r.sampled_at >= was.t) last.set(k, { cls: r.gpu_class, place, rung: r.quality_rung, t: r.sampled_at });
  }
  const groups = new Map<string, number[]>();
  for (const v of last.values()) { const k = `${v.cls}|${v.place}`; (groups.get(k) ?? groups.set(k, []).get(k)!).push(v.rung); }
  const rungs: Record<string, Record<string, number>> = {}, counts: Record<string, Record<string, number>> = {};
  for (const [k, list] of groups) {
    const [cls, place] = k.split("|");
    (counts[cls] ??= {})[place] = list.length;
    if (list.length < MIN_SESSIONS) continue;
    const s = list.slice().sort((a, b) => a - b);
    (rungs[cls] ??= {})[place] = s[Math.floor((s.length - 1) / 2)]; // the lower middle: never start lower than most phones need
  }
  return { rungs, counts, sessions: last.size };
}

async function main() {
  const args = process.argv.slice(2);
  const fi = args.indexOf("--file");
  const got = fi >= 0 ? (JSON.parse(readFileSync(args[fi + 1], "utf8")) as Row[]) : await fromTable();
  if (typeof got === "string") { console.log(`No samples to read: ${got}. The shipped table stays as it is (phones learn their own rung per place).`); return; }
  const { rungs, counts, sessions } = startRungsFrom(got);
  console.log(`${got.length} samples, ${sessions} session-places.`);
  for (const [cls, per] of Object.entries(counts)) for (const [place, n] of Object.entries(per)) console.log(`  ${cls.padEnd(13)} ${place.padEnd(10)} sessions ${String(n).padStart(4)}  start rung ${rungs[cls]?.[place] ?? `- (needs ${MIN_SESSIONS})`}`);
  if (!args.includes("--write")) { console.log("Dry run. Add --write to update lib/star/three3d/startRungs.ts."); return; }
  const p = "lib/star/three3d/startRungs.ts";
  const src = readFileSync(p, "utf8");
  const block = `export const START_RUNGS: StartRungTable = ${JSON.stringify({ made: new Date().toISOString().slice(0, 10), samples: got.length, rungs }, null, 2)};`;
  const next = src.replace(/export const START_RUNGS: StartRungTable = \{[\s\S]*?\n\};/, block);
  if (next === src) { console.log("startRungs.ts unchanged."); return; }
  writeFileSync(p, next);
  console.log(`Wrote ${p}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
