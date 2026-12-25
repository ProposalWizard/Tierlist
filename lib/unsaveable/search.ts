/**
 * UNSAVEABLE: finding a name while you type.
 *
 * Letters only, so "vandijk", "van dijk" and "dijk" all find Virgil van Dijk,
 * accents never matter and one wrong letter is forgiven. The list comes from
 * every player we know, best known first, so it never gives the answer away.
 */
import { fold, type Player } from "./data";

export interface Hit { name: string; also?: string; players: Player[] }

interface Row { p: Player; flat: string; starts: number; also?: string }
const letters = (s: string) => s.replace(/[^a-z]/g, "");
/** Letters only, with a bit set where each word begins (first 30 letters). */
function row(p: Player, key: string, also?: string): Row {
  let flat = "", starts = 0, fresh = true;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    if (c < 97 || c > 122) { fresh = true; continue; }
    if (fresh && flat.length < 30) starts |= 1 << flat.length;
    flat += key[i];
    fresh = false;
  }
  return { p, flat, starts, also };
}

/** Is `q` the start of `s` from `at`, give or take one letter? */
function nearly(s: string, at: number, q: string): boolean {
  let i = at, j = 0;
  while (j < q.length && s[i] === q[j]) { i++; j++; }
  if (j === q.length) return true;
  const rest = (a: number, b: number) => { while (b < q.length) { if (s[a++] !== q[b++]) return false; } return true; };
  return rest(i + 1, j + 1) || rest(i + 1, j) || rest(i, j + 1) || (s[i] === q[j + 1] && s[i + 1] === q[j] && rest(i + 2, j + 2));
}

export class Finder {
  private rows: Row[] = [];
  add(players: Player[]) {
    for (const p of players) {
      this.rows.push(row(p, p.keys[0]));
      for (let k = 1; k < p.keys.length; k++) this.rows.push(row(p, p.keys[k], p.keys[k]));
    }
  }
  get size() { return this.rows.length; }

  find(typed: string, most = 3): Hit[] {
    const q = letters(fold(typed));
    if (q.length < 2) return [];
    const got: { r: Row; s: number }[] = [];
    const seen = new Set<number>();
    const take = (r: Row, s: number) => { if (!seen.has(r.p.i)) { seen.add(r.p.i); got.push({ r, s }); } };
    for (const r of this.rows) {
      let at = r.flat.indexOf(q);
      while (at >= 0) {
        if (at < 30 && r.starts & (1 << at)) { take(r, r.also && r.flat.length !== q.length ? r.p.fame * 0.2 : r.p.fame + (at + q.length === r.flat.length ? 40 : 0)); break; }
        at = r.flat.indexOf(q, at + 1);
      }
    }
    // a slip of the thumb: one letter wrong, missing, extra or swapped
    if (new Set(got.map((g) => g.r.p.name)).size < most && q.length >= 5) {
      for (const r of this.rows) {
        if (seen.has(r.p.i)) continue;
        for (let at = 0; at < Math.min(30, r.flat.length); at++) if (r.starts & (1 << at) && r.flat[at] === q[0] && nearly(r.flat, at, q)) { take(r, r.p.fame / 1e4 - 1); break; }
      }
    }
    got.sort((a, b) => b.s - a.s || a.r.p.i - b.r.p.i);
    // one line for a name, however many footballers have it: any of them counts
    const out = new Map<string, Hit>();
    for (const { r } of got) {
      const k = r.p.keys[0], had = out.get(k);
      if (had) had.players.push(r.p);
      else if (out.size < most) out.set(k, { name: r.p.name, also: r.also, players: [r.p] });
    }
    const list = Array.from(out.values());
    // you typed his whole name: he is always there to tap, however unknown he is
    const exact = got.filter((g) => !g.r.also && g.r.flat === q).map((g) => g.r.p);
    if (exact.length && !list.some((h) => h.players.includes(exact[0]))) list.splice(1, list.length >= most ? 1 : 0, { name: exact[0].name, players: exact });
    return list;
  }

  /** Everyone with exactly this name. */
  named(name: string): Player[] {
    const k = fold(name);
    return this.rows.filter((r) => !r.also && r.p.keys[0] === k).map((r) => r.p);
  }
}
