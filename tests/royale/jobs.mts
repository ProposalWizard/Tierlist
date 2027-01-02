/** Is either job the clear best? Plays a week three ways: only raids, only defends, does both. npx tsx tests/royale/jobs.mts */
import * as own from "../../lib/royale/base";
import { away } from "../../lib/royale/away";
import { LADS, LAD_IDS, type Kind } from "../../lib/royale/data";
import { FOES } from "../../lib/royale/foes";
import { RATED, someone } from "../../lib/royale/climb";
const grounds: Record<number, [Kind, number, number][]> = {
  1: [["stadium", 16, 16], ["turnstile", 26, 20], ["scout", 26, 15], ["training", 11, 11], ["cannon", 12, 18], ["tower", 20, 26], ["office", 20, 11], ["academy", 8, 22], ["changing", 11, 27]],
  2: [["stadium", 16, 16], ["turnstile", 26, 20], ["scout", 26, 15], ["training", 11, 11], ["cannon", 12, 18], ["cannon", 20, 26], ["tower", 25, 24], ["office", 20, 11], ["academy", 8, 22], ["changing", 11, 27], ["keeper", 30, 25], ["tackle", 6, 15], ["sprinkler", 13, 22], ["lobber", 30, 11]],
};
const MIN = 60e3, t0 = 1.8e12; let s = 9; const R = () => (s = (s * 48271) % 2147483647) / 2147483647;
type Way = "raids" | "defends" | "both";
function week(way: Way, lvl: number) {
  let now = t0, c: own.Club = { ...own.fresh(now), raids: 3, learnt: ["all"], things: grounds[lvl].map(([kind, x, y], i) => ({ id: i + 1, kind, level: lvl, x, y, from: now, done: 0 })) }; const got = { cash: 0, talent: 0, lost: 0, raids: 0, holds: 0, mins: 0 }, first = { ...c };
  const open = lvl === 1 ? [0, 1] : [0, 1, 2, 3];
  for (let day = 0; day < 7; day++) for (let sit = 0; sit < 3; sit++) {
    now = t0 + (day * 24 + [8, 13, 20][sit]) * 60 * MIN; { const a = c.cash + c.talent, before = c.log.length + c.met; c = away(c, now); got.lost += a - c.cash - c.talent; void before; } for (const t of c.things) { const r = own.collect(c, t.id, now); if (r.ok) c = r.club; }
    const end = now + 20 * MIN; while (now < end) { if (way !== "raids" && c.shield > now) c = own.dropShield(c, now);
      if (own.knocking(c, now)) { const you = way !== "raids", x = R(), stars = you ? (x < 0.25 ? 0 : x < 0.7 ? 1 : x < 0.9 ? 2 : 3) : x < 0.1 ? 0 : x < 0.25 ? 1 : x < 0.5 ? 2 : 3, b = own.asBase(c, now), k = [0.1, 0.5, 0.8, 0.9][stars], had = c.talent, v = own.visited(c, stars, { cash: Math.round(b.cash * k), talent: Math.round(b.talent * k) }, now, you); if (v.pay) { got.talent += v.pay - Math.round(b.talent * k); got.holds++; } else got.lost += Math.round((b.cash + b.talent) * k); void had; c = v.club; if (you) { now += 2 * MIN; got.mins += 2; } continue; }
      if (way !== "defends") { const six = [...open].sort((a, b) => own.till(c, b, now) * FOES[b].talent - own.till(c, a, now) * FOES[a].talent)[0], m = someone(c.cups, Math.floor(R() * 1e6)), k6 = own.till(c, six, now), made = m.talent > FOES[six].talent * k6, T = made ? m : FOES[six], k = made ? 1 : k6, x = R(), stars = x < 0.08 ? 0 : x < 0.25 ? 1 : x < 0.5 ? 2 : 3, take = [0.3, 0.6, 0.85, 0.95][stars], cost = LAD_IDS.reduce((n, l) => n + ({ leaguer: 14, half: 1, header: 2, kicker: 0, winger: 0 } as Record<string, number>)[l] * LADS[l].cost, 0) * 0.7 * lvl, cash = Math.round(T.cash * k * take), talent = Math.round(T.talent * k * take - cost); c = own.home(c, made ? m.rating : RATED[six], stars, cash, talent, c.army, now).club; if (!made) c = own.beat(c, six, stars, now, k * (1 - take)); got.cash += cash; got.talent += talent; got.raids++; now += 2.6 * MIN; got.mins += 2.6; } else now += MIN;
      for (const t of c.things) { const r = own.collect(c, t.id, now); if (r.ok) c = r.club; } // spends what he has, or the till would be full
      c = { ...c, cash: Math.min(c.cash, 900 * lvl), talent: Math.min(c.talent, 900 * lvl) };
    }
    c = { ...c, seen: now };
  }
  return { ...got, cups: c.cups - first.cups, finds: c.finds.length, came: c.log.length };
}
let bad = 0;
for (const lvl of [1, 2]) { const out = (["raids", "defends", "both"] as Way[]).map((w) => { s = 9; const r = week(w, lvl), sum = r.cash + r.talent - r.lost; console.log(`stadium ${lvl}  only ${w.padEnd(8)} raids ${String(r.raids).padStart(3)}  held ${String(r.holds).padStart(2)}  cash ${String(r.cash).padStart(6)}  talent ${String(r.talent).padStart(6)}  lost ${String(r.lost).padStart(5)}  cups ${String(r.cups).padStart(5)}  rare ${r.finds}  | all told ${sum}, ${Math.round(sum / r.mins)} a minute of play`); return { ...r, sum, per: sum / r.mins }; }); const [a, d, b] = out; for (const [what, ok] of [["both beats either alone", b.sum > a.sum && b.sum > d.sum], ["one raid seen off pays more than one raid out", d.talent / d.holds > (1.3 * (a.cash + a.talent)) / a.raids], ["a week of only defending is worth between a quarter and all of a week of only raiding", d.sum > a.sum * 0.25 && d.sum < a.sum], ["cups come from raids", d.cups < a.cups / 2], ["raiding alone never finds a rare thing", a.finds === 0 && b.finds > 0]] as [string, boolean][]) { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); } }
process.exit(bad ? 1 : 0);
