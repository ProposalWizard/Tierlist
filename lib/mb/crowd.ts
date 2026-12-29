/**
 * lib/mb/crowd.ts — somebody is always about (Mikey, 29 Dec 2026: one creature in the picture was too few, two to four is
 * right). After a place is laid out by hand this walks through it and puts small groups where nobody lives: pairs and threes
 * that march together on open ground, one that rolls over the long hills, flyers over the wide gaps, fish in the pools. It
 * keeps away from the start, the lanterns, the friends' pads, landings, and anything else that can hurt you.
 */
import { SLOPE } from "./sim"; import type { Foe, Level, Theme } from "./make";
type Kind = Foe["kind"];
/** Who walks, who flies. */
const CREW: Record<string, [Kind[], Kind[]]> = {
  plot: [["chick", "dozer", "drip", "burr"], ["moth", "wasp"]], roots: [["dozer", "drip", "chick", "burr"], ["moth"]], shed: [["chick", "dozer", "burr"], ["moth", "wasp"]],
  hearth: [["cinder", "dozer", "burr"], ["moth", "wasp"]], flue: [["dozer", "cinder", "burr"], ["moth", "wasp"]], sands: [["dozer", "chick", "drip", "burr"], ["wasp", "moth"]], reef: [["dozer", "chick", "burr"], ["moth"]],
  snow: [["chick", "drip", "dozer", "burr"], ["moth", "wasp"]], ice: [["drip", "chick", "burr"], ["moth"]], fair: [["chick", "drip", "dozer", "burr"], ["moth", "wasp"]], tent: [["drip", "chick", "burr"], ["moth", "wasp"]],
  brass: [["dozer", "chick", "burr"], ["wasp", "moth"]], pipes: [["dozer", "drip", "burr"], ["wasp"]], cake: [["chick", "drip", "burr", "dozer"], ["moth", "wasp"]], truffle: [["drip", "chick", "burr"], ["moth"]], dragon: [["goon", "cinder", "burr"], ["wasp", "moth"]], keep: [["goon", "cinder", "burr"], ["wasp"]],
};
export function crowd(lv: Level, opening: number) {
  const crew = CREW[lv.theme as Theme]; if (!crew) return; const G = lv.g, W = lv.w, H = lv.h, at = (x: number, y: number) => G[y]?.[x] ?? " ", top = (x: number) => { let y = 0; while (y < H && at(x, y) === "#") y++; return y; };
  const bare = (x: number, y: number) => [0, 1, 2].every((k) => " d".includes(at(x, y + k))); const tops = Array.from({ length: W }, (_, x) => top(x)); let k = lv.id, made = 0; const most = Math.round(W / 7);
  /** Places nobody may be put: [from, to]. */ const keep: [number, number][] = [[-9, 13.5], [lv.goal.x - 8, W + 9]];
  for (const l of lv.lamps) keep.push([l.x - 2.5, l.x + 4]); for (const d of lv.duets) keep.push([d.x - 1.5, d.x + d.w + 1.5]); for (const j of lv.jets ?? []) keep.push([j.x - (j.kind === "burn" ? 2.5 : 1), j.x + j.w + (j.kind === "burn" ? 2.5 : 1)]); for (const s of lv.stamps ?? []) keep.push([s.x - 1.5, s.x + s.w + 1.5]); for (const r of lv.rollers ?? []) keep.push([r.x - 5, r.to + 4]); if (lv.boss) keep.push([lv.boss.a - 4, lv.boss.b + 4]);
  for (const p of lv.plates ?? []) keep.push([p.x - 1.5, p.x + 2]); for (const w of lv.winds) keep.push([w.x - 1, w.x + w.w + 1]); for (const v of lv.waters) keep.push([v.x - 0.5, v.x + v.w + 0.5]); for (const c of lv.rushes) keep.push([c.x - 1, c.x + 2]); for (const s of lv.swings ?? []) keep.push([s.x - s.len * 0.8, s.x + s.len * 0.8]); for (const t of lv.tides ?? []) keep.push([t.x - 1, t.x + t.w + 1]);
  const ok = (x: number) => !keep.some(([a, b]) => x + 1 > a && x < b);
  const here = (a: number, b: number, y: number) => lv.foes.filter((f) => f.kind !== "fin" && f.kind !== "jelly" && Math.max(f.a, f.b) > a - 0.5 && Math.min(f.a, f.b) < b + 1.5 && f.y > y - 3 && f.y < y + 5).length;
  const add = (kind: Kind, a: number, b: number, y: number, o: Partial<Foe> = {}) => { if (made >= most) return; made++; lv.foes.push({ kind, a: a + 0.5, b: b + 0.5, y, speed: kind === "moth" ? 2.6 : kind === "drip" ? 1.5 : 2, phase: (lv.foes.length * 0.37) % 1, amp: kind === "wasp" ? 2.2 : 1.1, face: -1, ...o }); };
  /** A group on flat ground from a to b, keeping step. */
  const march = (a: number, b: number, y: number, n: number) => { const kind = crew[0][k++ % crew[0].length], span = b - a, ph = ((k * 0.29) % 1 + 1) % 1; if (kind === "drip" && (at(a, y + 4) !== " " || at(b, y + 4) !== " ")) return void march(a, b, y, n); for (let i = 0; i < (kind === "burr" ? Math.min(2, n) : n); i++) add(kind, a, b, y, { phase: (ph + (i * 1.8) / (2 * span)) % 1 }); };
  // Open ground, stretch by stretch.
  for (let x = 1; x < W; ) {
    const y = tops[x]; if (!y || y > H - 4) { x++; continue; } let e = x; while (e < W && tops[e] === y && bare(e, y)) e++; if (e - x < 5) { x = Math.max(e, x + 1); continue; }
    // the free parts of it, clear of every landing
    let a = x + ((tops[x - 1] ?? 0) < y - 2 || !tops[x - 1] ? 3 : 1); const end = e - 1; for (; a < end; ) { while (a < end && !ok(a)) a++; let b = a; while (b < end && ok(b + 1) && b + 1 < end) b++; const n = b - a; if (n >= 3 && b < end + 1) { const has = here(a, b, y), want = n >= 13 ? 4 : n >= 7 ? 3 : n >= 5 ? 2 : 1; if (!has) { if (n > 13) { const h = Math.floor((a + b) / 2); march(a, h - 1, y, 2); march(h + 1, b, y, 2); } else march(a, b, y, Math.min(3, want)); } else if (has < want) march(a, b, y, Math.min(2, want - has)); } a = b + 2; }
    x = e;
  }
  // Long hills: one that rolls up and down them.
  const S = "ab12345ef67890/\\"; for (let x = opening; x < W - 8; x++) { if (!S.includes(at(x, tops[x])) || at(x, tops[x]) === " ") continue; let e = x; while (e < W && S.includes(at(e, tops[e])) && at(e, tops[e]) !== " ") e++; const n = e - x; if (n >= 8 && Array.from({ length: n }, (_, i) => x + i).every(ok) && !lv.foes.some((f) => Math.max(f.a, f.b) > x - 1 && Math.min(f.a, f.b) < e + 1 && Math.abs(f.y - tops[x]) < 14 && (f.kind === "spud" || f.kind === "pill"))) { const ys: number[] = [], a = x + 1, b = e - 2; for (let i = 0; i <= (b - a) * 4; i++) { const q = a + 0.5 + i / 4, tx = Math.floor(q), s = SLOPE[at(tx, tops[tx])]; ys.push(tops[tx] + (s ? s[0] + (s[1] - s[0]) * (q - tx) : 0)); } add("pill", a, b, ys[0], { speed: 3.4, ys }); } x = e; }
  // Wide gaps: something in the air over them, one tile above a jump's middle, so it is seen and can be stepped on.
  for (let x = opening; x < W; x++) { if (tops[x]) continue; let e = x; while (e < W && !tops[e]) e++; const n = e - x; if (n >= 9 && e < W) { let y = Math.max(tops[x - 1] ?? 0, tops[e]); for (let q = x; q < e; q++) for (let j = 0; j < Math.min(H, y + 6); j++) if ("=c<>%q".includes(at(q, j)) && at(q, j + 1) !== at(q, j)) y = Math.max(y, j + 1); const free = lv.foes.filter((f) => Math.max(f.a, f.b) > x && Math.min(f.a, f.b) < e).length, want = n >= 18 ? 3 : 2; for (let i = free; i < want; i++) { const w = n / (want - free), a = Math.round(x + 1 + (i - free) * w), b = Math.max(a + 3, Math.round(a + w - 2)), Y = y + 3.6 + (i % 2) * 1.2; let clear = Y < H - 2; for (let q = a; q <= b && clear; q++) for (let j = Math.floor(Y - 2); j <= Y + 2; j++) if ("#%".includes(at(q, j))) clear = false; if (clear && b < e) add(crew[1][k++ % crew[1].length], a, b, crew[1][(k - 1) % crew[1].length] === "wasp" ? Y + 1 : Y); } } x = e; }
  // Pools: fish, at a depth where there is room to pass them.
  for (const v of lv.waters) for (let x = v.x + 2; x < v.x + v.w - 4; x += 8) { const has = lv.foes.some((f) => Math.max(f.a, f.b) > x - 1 && Math.min(f.a, f.b) < x + 8 && f.y > v.y - 2 && f.y < v.y + v.h + 1); if (has || made >= most) continue; for (let y = Math.round(v.y + v.h - 3); y > v.y + 0.5; y--) { let n = 0; while (n < 7 && x + n < v.x + v.w - 2 && [-1, 0, 1, 2].every((j) => " d".includes(at(x + n, y + j)))) n++; if (n >= 4) { add("fin", x, x + n - 1, y, { amp: 0.6 }); break; } } }
}
