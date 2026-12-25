// Where every shirt and every name of one eleven stands on its half of the screen. Each row of the formation gets the same height, with room
// for a name under the shirt, and the men in a row are pushed apart until no two names touch. sheet-test.mjs checks every formation.
import { width, surname, clamp, lerp, pitch } from "./kit.mjs";
export const FIELD = [0, 1].map(i => [24 + i * 960, 116, 912, 668]);
const ROWS = [s => s === "GK", s => /^CB/.test(s) || s === "LB" || s === "RB", s => s === "DM" || s === "DM1" || s === "DM2", s => /^CM/.test(s) || s === "LM" || s === "RM", s => s === "LWB" || s === "RWB", s => /^AM/.test(s) || s === "LW" || s === "RW", s => /^ST/.test(s)];
/** The rows of a formation, from our goal up. Wing-backs stand with a back four's midfield when there are two in the middle, on a row of their own when there are three (a 5-3-2 has them deeper) */
export function rowsOf(slots) {
  const wide = slots.includes("LWB"), three = slots.includes("CM3"), rows = ROWS.map(f => slots.filter(f)); if (wide && !three) { rows[3] = ["LWB", ...rows[3], "RWB"]; rows[4] = []; } else if (wide && slots.indexOf("LWB") < slots.indexOf("CB1")) { const w = rows[4]; rows[4] = rows[3]; rows[3] = w; }
  if (rows[6].length === 1 && rows[5].length === 2 && slots.includes("LW")) { rows[5] = [rows[5].find(s => s === "LW"), rows[6][0], rows[5].find(s => s === "RW")]; rows[6] = []; }   // a front three is one row
  const order = { LB: 0, LWB: 0, LM: 0, LW: 0, RB: 9, RWB: 9, RM: 9, RW: 9 }; return rows.filter(r => r.length).map(r => r.slice().sort((a, b) => (order[a] ?? 5) - (order[b] ?? 5) || a.localeCompare(b)));
}
const AT = { 1: [.5], 2: [.31, .69], 3: [.17, .5, .83], 4: [.115, .37, .63, .885], 5: [.09, .29, .5, .71, .91] };
/** -> [{ slot, name, text, diff, x, y, size, fs, shirt: box, label: box }]. diff: the places of the men this side picked and the other one didn't: bigger, with a plate behind the name */
export function sheet(x, field, slots, eleven, diff = []) {
  const [X, Y, W, H] = field, P = pitch(...field), rows = rowsOf(slots), top = Y + 8, rh = (H - 16) / rows.length, out = [], GAP = 10;
  rows.forEach((row, r) => { const base = Y + H - 8 - r * rh - Math.max(0, (rh - 126) / 2) * 1, wide = row.length === 2 && row[0] === "LWB" ? [.12, .88] : AT[row.length];   // base: the lowest line of this row
    const cap = (P.edge(base - 126)[1] - P.edge(base - 126)[0] - 24) / row.length - GAP;   // only for a name wider than any in the player list: it is squeezed into its share of the row
    for (let shrink = 0; ; shrink++) { const men = row.map((s, i) => { const d = diff.includes(s), name = eleven[s], text = surname(name), size = d ? 84 : 76, fs = Math.max(36, (d ? 46 : 42) - shrink), lh = d ? 50 : 44, own = width(x, text, "Anton", fs) + (d ? 26 : 6), w = Math.min(own, shrink > 11 ? cap : 1e9), h = size * .94, ly = base - lh, sy = ly + 8 - size * .48; return { slot: s, name, text, diff: d, size, fs, w: Math.max(w, size * 1.12), lw: w, squeeze: w / own, y: sy, ly, lh, h, u: wide[i] }; });
      const y0 = Math.min(...men.map(m => m.y - m.size * .46)), [l, rr] = P.edge(y0), lo = l + 6, hi = rr - 6; men.forEach(m => { m.x = clamp(lerp(l, rr, m.u), lo + m.w / 2, hi - m.w / 2); });
      for (let k = 0; k < 60; k++) for (let i = 1; i < men.length; i++) { const a = men[i - 1], b = men[i], over = a.x + a.w / 2 + GAP - (b.x - b.w / 2); if (over > 0) { a.x -= over / 2; b.x += over / 2; men.forEach(m => { m.x = clamp(m.x, lo + m.w / 2, hi - m.w / 2); }); } }
      const tight = men.some((m, i) => i && men[i - 1].x + men[i - 1].w / 2 + GAP - 1 > m.x - m.w / 2); if (tight && shrink < 13) continue;
      men.forEach(m => out.push({ ...m, shirt: { x: m.x - m.size * .56, y: m.y - m.size * .46, w: m.size * 1.12, h: m.size * .94 }, label: { x: m.x - m.lw / 2, y: m.ly, w: m.lw, h: m.lh } })); break; } });
  return out;
}
