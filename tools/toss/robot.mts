/**
 * THE ROBOT PLAYER. Kicks every level thousands of times through the same physics the game
 * uses, and proves that every star can be won.
 *
 *   npx tsx tools/toss/robot.mts                 all levels, 3000 kicks each
 *   npx tsx tools/toss/robot.mts g07 --n 8000    one level, more kicks
 *   npx tsx tools/toss/robot.mts street          one world
 *   npx tsx tools/toss/robot.mts --write         also saves the winning kicks (tests and the driver use them)
 *
 * What the columns mean:
 *   any pull     how many of a big spread of sensible pulls win the star by luck
 *   steady thumb find the best pull, then shake the thumb by 3 pixels on a phone: how often it still wins
 * The second kick of a longer level (p03.2) is taken from where the first one's winning kick really stopped.
 * Whether it can be won from anywhere else is tools/toss/landings.mts.
 * Hard levels have small numbers in both. A star nobody can win fails the run (exit code 1).
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LEVELS } from "../../lib/toss/worlds";
import { leg, legFrom, legOfStar, legsOf } from "../../lib/toss/legs";
import { moves, play } from "../../lib/toss/play";
import { pull } from "../../lib/toss/aim";
import { STEP } from "../../lib/toss/sim";
import type { Kick, Level } from "../../lib/toss/types";

const TALL = 844; // a phone, in pixels
export interface Win { kick: Kick; wait: number; steady: number }
export interface Report { id: string; name: string; kicks: number; any: number[]; wins: (Win | null)[]; ms: number }

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function study(l: Level, n: number, shakes = 60): Report {
  const t0 = performance.now(), R = rng(l.id.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), live = moves(l);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
  const same = l.stars.map((s, i) => l.stars.findIndex((q) => JSON.stringify(q.need) === JSON.stringify(s.need)) === i); // on a leg some stars ask for nothing extra
  const won: { k: Kick; w: number; px: [number, number] }[][] = [[], [], []], count = [0, 0, 0];
  const one = (px: number, py: number, w: number) => {
    const k = pull(l, px / TALL, py / TALL); if (!k) return null; const r = play(l, k, w, undefined, true);
    r.stars.forEach((s, i) => { if (s) { count[i]++; won[i].push({ k, w, px: [px, py] }); } }); return r.stars;
  };
  // nobody can kick while the camera is still flying in: half a second to pull after that
  const [id, part] = l.id.split("."), early = part ? Math.ceil(((LEVELS.find((x) => x.id === id)?.then?.[Number(part) - 2].secs ?? 1.5) * 0.85 + 0.45) / STEP) : Math.ceil(0.5 / STEP);
  // the sensible pulls: any strength, aimed within a hand's width of the target
  let kicks = 0;
  while (kicks < n) {
    const len = (0.12 + 0.88 * R()) * 0.235 * TALL, ang = (R() - 0.5) * 1.7;
    one(Math.sin(ang) * len, Math.cos(ang) * len, live ? early + Math.floor(R() * 900) : 0); kicks++;
  }
  const lucky = [...count]; // what follows searches near the wins, so it must not be counted as luck
  // round every win, look closer: the middle of the biggest patch is the pull a person learns
  const done: (Win | null)[] = [], wins = won.map((list, i): Win | null => { const w = same[i] ? hunt(list, i) : done[l.stars.findIndex((q) => JSON.stringify(q.need) === JSON.stringify(l.stars[i].need))]; done[i] = w; return w; });
  function hunt(list: (typeof won)[0], i: number): Win | null {
    if (!list.length) { // nothing yet: search harder near the wins of the easier star
      const near = won[0].length ? won[0] : null; let tries = 0;
      while (!won[i].length && tries++ < n * 2) { const b = near ? near[Math.floor(R() * near.length)] : null; const px = b ? b.px[0] + gauss() * 14 : (R() - 0.5) * 240, py = b ? b.px[1] + gauss() * 14 : 30 + R() * 170; one(px, py, live ? early + Math.floor(R() * 900) : 0); }
      if (!won[i].length) return null; list = won[i];
    }
    const near = (a: (typeof list)[0], b: (typeof list)[0]) => Math.hypot(a.px[0] - b.px[0], a.px[1] - b.px[1]) + Math.abs(a.w - b.w) * 0.6;
    const pick = list.slice(0, 400).map((a) => ({ a, c: list.slice(0, 400).filter((b) => near(a, b) < 16).length })).sort((x, y) => y.c - x.c).slice(0, 6);
    let best: Win | null = null;
    const test = (px: number, py: number, w: number, m: number) => { let ok = 0; for (let q = 0; q < m; q++) { const k = pull(l, (px + gauss() * 3) / TALL, (py + gauss() * 3) / TALL); if (k && play(l, k, live ? Math.max(early, w + Math.round(gauss() * 8)) : w, undefined, true).stars[i]) ok++; } return ok / m; };
    for (const { a } of pick) {
      let [px, py] = a.px, s = test(px, py, a.w, 16);
      for (let q = 0; q < 10; q++) { const x = px + gauss() * 5, y = py + gauss() * 5, v = test(x, y, a.w, 16); if (v > s) { s = v; px = x; py = y; } }
      const k = pull(l, px / TALL, py / TALL)!, clean = play(l, k, a.w).stars[i];
      const steady = test(px, py, a.w, shakes), win = { kick: clean ? k : a.k, wait: a.w, steady };
      if (!best || win.steady > best.steady) best = win;
    }
    return best;
  }
  return { id: l.id, name: l.name, kicks, any: lucky.map((c) => c / kicks), wins, ms: performance.now() - t0 };
}

const HERE = fileURLToPath(import.meta.url), WINS = new URL("./wins.json", import.meta.url);
if (!isMainThread) { // a second kick starts from where the first one's own winning kick really left the ball
  const { id, n } = workerData, L = LEVELS.find((l) => l.id === id)!, a = study(leg(L, 0), n), out = [a];
  if (legsOf(L) > 1 && a.wins.every(Boolean)) {
    const by = L.stars.map((s, i) => a.wins[legOfStar(L, s) === 0 ? i : 0]!), done = new Map<Win, Report>(); // one study a landing
    for (const w of by) if (!done.has(w)) done.set(w, study(legFrom(L, 1, play(leg(L, 0), w.kick, w.wait).sim), Math.ceil(n * 0.7), 40));
    const all = by.map((w) => done.get(w)!); out.push({ ...all[0], any: all.map((r, i) => r.any[i]), wins: all.map((r, i) => r.wins[i]), ms: all.reduce((s, r) => s + r.ms, 0) });
  }
  parentPort!.postMessage(out);
}
else if (process.argv[1] && fileURLToPath(new URL(`file://${process.argv[1]}`)) === HERE) {
  const args = process.argv.slice(2), at = args.indexOf("--n"), n = at >= 0 ? Number(args[at + 1]) : 3000, ids = args.filter((a, i) => !a.startsWith("--") && i !== at + 1 || (i === 0 && at < 0 && !a.startsWith("--"))), list = LEVELS.filter((l) => !ids.length || ids.includes(l.id) || ids.includes(l.set));
  const out: Report[] = []; const queue = [...list];
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, async () => {
    for (let l = queue.shift(); l; l = queue.shift()) out.push(...await new Promise<Report[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { id: l!.id, n } }); w.once("message", (m: Report[]) => { if (args.includes("--v")) for (const r of m) console.log("…", r.id, `${(r.ms / 1000).toFixed(0)}s`, r.wins.map((x) => (x ? x.steady.toFixed(2) : "NONE")).join(" ")); ok(m); }); w.once("error", no); }));
  }));
  const place = (r: Report) => list.findIndex((l) => l.id === r.id.split(".")[0]) + (r.id.includes(".") ? 0.5 : 0); out.sort((a, b) => place(a) - place(b));
  const pc = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`.padStart(6);
  console.log(`${"level".padEnd(22)}${"any pull: 1st 2nd 3rd star".padEnd(30)}steady thumb: 1st 2nd 3rd star`);
  let bad = 0;
  for (const r of out) { console.log(`${r.id.padEnd(5)} ${r.name.padEnd(18)}${r.any.map(pc).join(" ").padEnd(30)}${r.wins.map((w) => (w ? pc(w.steady) : "  NONE")).join(" ")}   ${(r.ms / 1000).toFixed(1)}s`); bad += r.wins.filter((w) => !w).length; }
  const order = [...out].sort((a, b) => (b.wins[0]?.steady ?? 0) + b.any[0] * 2 - (a.wins[0]?.steady ?? 0) - a.any[0] * 2);
  console.log(`easiest to hardest (first star): ${order.map((r) => r.id).join(" ")}`);
  console.log(bad ? `${bad} STARS NOBODY CAN WIN` : `all stars of ${out.length} kicks can be won`);
  if (args.includes("--write")) {
    const old = existsSync(WINS) ? JSON.parse(readFileSync(WINS, "utf8")) : {};
    for (const r of out) old[r.id] = r.wins.map((w) => w && { kick: w.kick, wait: w.wait, steady: Math.round(w.steady * 100) / 100 });
    writeFileSync(WINS, JSON.stringify(old, null, 1).replace(/\{\s+"power": ([^\n]+)\s+"yaw": ([^\n]+)\s+"sx": ([^\n]+)\s+"sy": ([^\n]+)\s+\}/g, '{ "power": $1 "yaw": $2 "sx": $3 "sy": $4 }') + "\n");
    console.log("wrote tools/toss/wins.json");
  }
  process.exit(bad ? 1 : 0);
}
