/** Finds puzzles: lets the computer play itself and keeps every position with exactly one way to force a goal. Nothing is guessed: each is proven by trying every answer.
 *    node find.js <seed> <seconds> <file> [three]      (bundle it first, see the README) */
import fs from "node:fs";
import * as R from "../../lib/footballchess/rules";
import { Thinker, chance } from "../../lib/footballchess/think";
import * as P from "../../lib/footballchess/puzzle";
let sd = Number(process.argv[2]); const SEC = Number(process.argv[3]), out = process.argv[4], n = process.argv.includes("three") ? 3 : 2;
const rnd = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const T = new Thinker(), t0 = Date.now(), seen = new Set<string>(); let tried = 0, found = 0;
while (Date.now() - t0 < SEC * 1000) {
  const g = R.newGame(rnd() < 0.5 ? 0 : 1); T.forget();
  for (let i = 0; i < 90 && !g.over; i++) {
    if (!g.passed && g.clock > 5) {
      let p: P.Turn["end"] = { men: g.men.slice(), ball: g.ball, turn: g.turn, passed: 0, clock: -100000, gone: 0 }; if (p.turn) p = P.swap(p); const key = P.write(p), men = Array.from(p.men).filter(Boolean).length;
      if (men >= 5 && !seen.has(key)) {
        seen.add(key); tried++; const s = P.only(p, n);
        // `lure` = how many other turns also put a goal on, and so look right
        if (s) { found++; const lure = P.turns(P.read(key)).filter((t) => R.sideOf(t.end.men[t.end.ball]) === 0 && chance(t.end.men, t.end.ball, R.PASSES)).length; fs.appendFileSync(out, JSON.stringify({ k: n, p: key, s: s.moves, n: men, threat: lure, own: R.sideOf(p.men[p.ball]) === 0, first: R.what(p.men, s.moves[0]) }) + "\n"); }
      }
    }
    const l = T.rank(g, { depth: 4, nodes: 700, wide: 60 }), good = l.filter((x) => x.v >= l[0].v - 60); if (!l.length) break; R.play(g, (Math.abs(l[0].v) > 29000 && rnd() < 0.6 ? l[0] : good[Math.floor(rnd() * good.length)]).m);
  }
}
console.log(`${tried} positions, ${found} puzzles`);
