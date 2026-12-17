// Style tests, step 1: build the made-up island and one mid-war moment (SEED 1 only, never the locked war).
// node build-scene.mjs <out/scene.json>      needs UCLIMP_LIBS = folder holding node_modules with d3
// The island: real cities are spread out (rank + real distance), relaxed into even cells inside a
// hand-feeling coast, so real neighbours stay neighbours. Borders wobble; both sides share one line.
import fs from "fs"; import path from "path"; import { createRequire } from "module";
import { CLUBS as UCL_CLUBS, setup, runWar, mulberry32, bestXI, strengthOf, RULES } from "../engine.mjs";
const require = createRequire(import.meta.url);
const d3 = require(path.join(process.env.UCLIMP_LIBS, "node_modules/d3"));
const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2];
// Another war can build its island here: IMP_CFG = a module whose default export is { clubs, data, hand, seed, coast }
// (PL Past & Present: pl-past-present-imperialism/island/config.mjs). Without it, everything is the UCL war as before.
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
const CLUBS = CFG.clubs || UCL_CLUBS, DATA = CFG.data || path.join(here, "../data");
const SEED = CFG.seed || 1;                       // style tests only. The real war's seed is never read here.
const W = 1600, H = 900, CX = W / 2, CY = H / 2;
const rnd = mulberry32(CFG.coastSeed || 20261216);

// ---- coast: a rounded blob with bays and headlands, then fine hand jitter
const harm = []; for (let k = 2; k <= 7; k++) harm.push([k, 0.055 / Math.sqrt(k - 1) * (0.6 + rnd() * 0.8), rnd() * 6.283]);
for (let k = 9; k <= 46; k += 1 + Math.floor(rnd() * 3)) harm.push([k, 0.016 * (0.4 + rnd()) / Math.sqrt(k / 9), rnd() * 6.283]);
const coast = [];
for (let i = 0; i < 900; i++) {
  const th = i / 900 * 6.2832, c = Math.cos(th), s = Math.sin(th), a = 780, b = 432, n = 2.5;
  let r = 1 / Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), 1 / n);
  let m = 1; for (const [k, amp, ph] of harm) m += amp * Math.sin(k * th + ph);
  r *= m * (1 + (rnd() - 0.5) * 0.006);
  coast.push([CX + r * c, CY + r * s]);
}
const inside = p => d3.polygonContains(coast, p);

// ---- sites: lon/lat -> spread out -> Lloyd inside the coast
const raw = CLUBS.map(c => [c[3] * Math.cos(50 * Math.PI / 180), -c[2]]);
const rank = k => { const o = raw.map((p, i) => [p[k], i]).sort((a, b) => a[0] - b[0]); const r = []; o.forEach(([, i], n) => r[i] = n / (raw.length - 1)); return r; };
const lin = k => { const v = raw.map(p => p[k]), lo = Math.min(...v), hi = Math.max(...v); return v.map(x => (x - lo) / (hi - lo)); };
const rx = rank(0), ry = rank(1), lx = lin(0), ly = lin(1);
let pts = raw.map((_, i) => {
  const u = 0.62 * rx[i] + 0.38 * lx[i], v = 0.62 * ry[i] + 0.38 * ly[i];
  return [CX + (u - 0.5) * 1280 + (rnd() - 0.5) * 6, CY + (v - 0.5) * 660 + (rnd() - 0.5) * 6];
});
function clipCoast(cell) { // Sutherland-Hodgman: subject = coast, clip = convex voronoi cell
  let outp = coast; const n = cell.length - 1;
  const area2 = d3.polygonArea(cell.slice(0, n)); const sgn = area2 > 0 ? -1 : 1;
  for (let e = 0; e < n; e++) {
    const A = cell[e], B = cell[e + 1], inp = outp; outp = [];
    const side = P => sgn * ((B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]));
    for (let i = 0; i < inp.length; i++) {
      const P = inp[i], Q = inp[(i + 1) % inp.length], sp = side(P), sq = side(Q);
      if (sp >= 0) outp.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); outp.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    if (!outp.length) break;
  }
  return outp;
}
const BB = [-600, -600, W + 600, H + 600];
for (let it = 0; it < 60; it++) {
  const vor = d3.Delaunay.from(pts).voronoi(BB);
  pts = pts.map((p, i) => { const c = clipCoast(vor.cellPolygon(i)); if (c.length < 3) return [p[0] * 0.9 + CX * 0.1, p[1] * 0.9 + CY * 0.1];
    const g = d3.polygonCentroid(c); return [p[0] + (g[0] - p[0]) * 0.55, p[1] + (g[1] - p[1]) * 0.55]; });
}
const del = d3.Delaunay.from(pts), vor = del.voronoi(BB);

// ---- wobbly shared borders
const key = (p, q) => { const a = p.map(v => v.toFixed(1)).join(","), b = q.map(v => v.toFixed(1)).join(","); return a < b ? a + "|" + b : b + "|" + a; };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const wob = new Map();
function wobble(p, q) {
  const k = key(p, q), fwd = k.startsWith(p.map(v => v.toFixed(1)).join(",") + "|");
  if (!wob.has(k)) {
    const [a, b] = fwd ? [p, q] : [q, p], r = mulberry32(hash(k));
    let line = [a, b]; let amp = Math.min(34, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.13);
    for (let lvl = 0; lvl < 5; lvl++) {
      const nx = [];
      for (let i = 0; i < line.length - 1; i++) {
        const A = line[i], B = line[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = (r() - 0.5) * 2 * amp;
        nx.push(A, [(A[0] + B[0]) / 2 - (B[1] - A[1]) / L * d, (A[1] + B[1]) / 2 + (B[0] - A[0]) / L * d]);
      }
      nx.push(line[line.length - 1]); line = nx; amp *= 0.56;
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) / line.length < 7) break;
    }
    wob.set(k, line);
  }
  const l = wob.get(k); return fwd ? l : l.slice().reverse();
}
const owners = new Map(); // edge key -> cells
const cells = pts.map((p, i) => {
  const cp = vor.cellPolygon(i), poly = [];
  for (let e = 0; e < cp.length - 1; e++) { const w = wobble(cp[e], cp[e + 1]); poly.push(...w.slice(0, -1)); const k = key(cp[e], cp[e + 1]); (owners.get(k) || owners.set(k, []).get(k)).push(i); }
  const clip = clipCoast(cp), g = d3.polygonCentroid(clip);
  return { id: i, key: CLUBS[i][0], short: CLUBS[i][1], c1: CLUBS[i][4], c2: CLUBS[i][5], poly: poly.map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]),
    cx: +g[0].toFixed(1), cy: +g[1].toFixed(1), area: Math.round(Math.abs(d3.polygonArea(clip))) };
});
// badge spot: the point in the land furthest from its edges (near the centroid), so medallions never sit on a border
for (const c of cells) {
  const clip = clipCoast(vor.cellPolygon(c.id)); let best = [c.cx, c.cy], bd = -1;
  const edgeD = p => { let m = 1e9; for (let i = 0; i < clip.length; i++) { const A = clip[i], B = clip[(i + 1) % clip.length], dx = B[0] - A[0], dy = B[1] - A[1];
    const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p[0] - A[0] - dx * t, p[1] - A[1] - dy * t)); } return m; };
  for (let dx = -70; dx <= 70; dx += 7) for (let dy = -70; dy <= 70; dy += 7) { const p = [c.cx + dx, c.cy + dy]; if (!d3.polygonContains(clip, p)) continue;
    const d = edgeD(p) - Math.hypot(dx, dy) * 0.15; if (d > bd) { bd = d; best = p; } }
  c.bx = +best[0].toFixed(1); c.by = +best[1].toFixed(1); c.room = Math.round(edgeD(best));
}
const edges = [], adj = cells.map(() => []);
for (const [k, cs] of owners) {
  if (cs.length !== 2) continue; const line = wob.get(k); let len = 0;
  for (let i = 0; i < line.length - 1; i++) { const m = [(line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2]; if (inside(m)) len += Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); }
  if (len < 26) continue;
  edges.push({ a: cs[0], b: cs[1], pts: line.map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]) }); adj[cs[0]].push(cs[1]); adj[cs[1]].push(cs[0]);
}

// the island's borders are the war's map: pick.mjs locks the war on this exact adjacency
fs.writeFileSync(path.join(DATA, "island-adj.json"), JSON.stringify({ why: "Island borders (club id -> neighbour ids), written by style/build-scene.mjs. pick.mjs uses these.", adj }));

// a 1-3 word style tag for the dugout row (no numbers on screen: Harry, 16 Dec 2026 "hide ratings")
const styleTag = t => !t ? "" : t.press >= 4 && t.line >= 4 ? "high press" : t.line <= 2 && (t.tempo >= 4 || t.buildUp === "direct") ? "counter-attack"
  : t.line <= 2 ? "low block" : t.buildUp === "direct" ? "direct" : t.buildUp === "short" && t.tempo <= 3 ? "possession" : t.press >= 4 ? "pressing" : "balanced";

// ---- the war (seed 1) and one good mid-war moment
const squads = JSON.parse(fs.readFileSync(path.join(DATA, "squads.json")));
const managers = JSON.parse(fs.readFileSync(path.join(DATA, "managers.json")));
const opt = f => { const q = path.join(DATA, f); return fs.existsSync(q) ? JSON.parse(fs.readFileSync(q)) : {}; };
const tactics = opt("tactics.json"), posPatch = opt("positions-patch.json");
const clubs = setup(squads, managers, tactics, posPatch, CLUBS), run = runWar(clubs, adj, SEED);
const state = { owner: cells.map((_, i) => i), squad: clubs.map(c => c.squad.map(p => ({ ...p }))), alive: clubs.map(() => true) };
const lands = id => state.owner.filter(o => o === id).length;
const snaps = [];
for (const ev of run.events) {
  const mine = state.owner.map((o, t) => o === ev.att ? t : -1).filter(t => t >= 0);
  const from = mine.filter(t => adj[t].includes(ev.targetLand)).sort((a, b) => Math.hypot(cells[a].cx - cells[ev.targetLand].cx, cells[a].cy - cells[ev.targetLand].cy) - Math.hypot(cells[b].cx - cells[ev.targetLand].cx, cells[b].cy - cells[ev.targetLand].cy))[0];
  const risk = id => bestXI(state.squad[id], clubs[id].formation, clubs[id].picks).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3).map(p => ({ name: p.name, ovr: p.ovr, pos: (p.pos[0] || "").split(",")[0], from: p.from }));
  const xi = id => bestXI(state.squad[id], clubs[id].formation, clubs[id].picks).map(p => ({ name: p.name, ovr: p.ovr, pos: p.slot || (p.pos[0] || "").split(",")[0], slot: p.slot, from: p.from })); // each club's own shape (data/managers.json); every player carries his slot
  snaps.push({ game: ev.turn, n: snaps.length + 1, owner: state.owner.slice(), alive: state.alive.map((a, i) => a ? i : -1).filter(i => i >= 0), att: ev.att, def: ev.def,
    targetLand: ev.targetLand, fromLand: from, homeLand: ev.homeLand, sA: ev.sA, sD: ev.sD, landsAtt: lands(ev.att), landsDef: lands(ev.def), riskAtt: risk(ev.att), riskDef: risk(ev.def),
    giant: Math.abs(ev.sA - ev.sD) >= RULES.giantKiller, xiAtt: xi(ev.att), xiDef: xi(ev.def), formAtt: clubs[ev.att].formation, formDef: clubs[ev.def].formation, coachAtt: clubs[ev.att].coach, coachDef: clubs[ev.def].coach, tagAtt: styleTag(clubs[ev.att].tac), tagDef: styleTag(clubs[ev.def].tac) });
  for (const t of ev.landsTaken) state.owner[t] = ev.winner; state.alive[ev.loser] = false;
  for (const s of ev.steals) { const i = state.squad[ev.loser].findIndex(p => p.name === s.name && p.from === s.from); if (i >= 0) state.squad[ev.winner].push(...state.squad[ev.loser].splice(i, 1)); }
  if (ev.rebellion) { state.owner[ev.rebellion.club] = ev.rebellion.club; state.alive[ev.rebellion.club] = true; }
}
if (process.argv.includes("--list")) for (const s of snaps) console.log(s.n, "alive", s.alive.length, cells[s.att].short, s.landsAtt, "v", cells[s.def].short, s.landsDef, s.sA, s.sD, s.homeLand ? "home" : "");
const want = +(process.argv[process.argv.indexOf("--game") + 1] || 0);
const score = s => (s.alive.length >= 12 && s.alive.length <= 20 ? 5 : 0) + Math.min(s.landsAtt, 5) + Math.min(s.landsDef, 4) * 1.2 + (s.landsAtt >= 3 && s.landsDef >= 2 ? 4 : 0);
const moment = want ? snaps[want - 1] : snaps.slice().sort((a, b) => score(b) - score(a))[0];

// ---- map colours: club colour first, pushed apart where two live empires would look alike
const lab = c => d3.lab(c), dist = (a, b) => { const A = lab(a), B = lab(b); return Math.hypot(A.l - B.l, A.a - B.a, A.b - B.b); };
const cand = c => { const h1 = d3.hsl(c.c1), h2 = d3.hsl(c.c2), o = [c.c1];
  const ok = h => !(h.l < 0.16 || (h.l > 0.9));
  if (ok(h2)) o.push(c.c2);
  for (const [dh, dl] of [[0, 0.16], [0, -0.16], [22, 0.06], [-22, 0.06], [40, -0.05], [-40, 0.12]]) { const h = d3.hsl(c.c1); if (h.s < 0.15) continue; h.h += dh; h.l = Math.max(0.24, Math.min(0.74, h.l + dl)); o.push(h.formatHex()); }
  for (const x of ["#8e5bd6", "#f08a24", "#27b3a5", "#e667b0", "#8a5a2b", "#9bd13c", "#5d6bd8", "#f2c230", "#3fb7ee", "#c94a4a", "#2e8b57", "#b9a27a"]) o.push(x);
  return o; };
const order = moment.alive.slice().sort((a, b) => moment.owner.filter(o => o === b).length - moment.owner.filter(o => o === a).length);
const colour = {}; const used = [];
for (const id of [...order, ...cells.map(c => c.id).filter(i => !order.includes(i))]) {
  const cs = cand(cells[id]); let best = cs[0], bs = -1;
  cs.forEach((c, n) => { const h = d3.hsl(c); const base = h.l < 0.14 ? "#2b2f3a" : c; const m = used.length ? Math.min(...used.map(u => dist(base, u))) : 99; const sc = Math.min(m, 34) - n * 2.2; if (sc > bs) { bs = sc; best = base; } });
  colour[id] = d3.color(best).formatHex(); if (order.includes(id)) used.push(colour[id]);
}
// hand-set where the club colour clashes with a neighbour's or reads badly on a map
const HAND = { LASK: "#9aa3b8", Roma: "#9b1c31", Stuttgart: "#f6d21f", "Real Madrid": "#f4f1e8", "Man United": "#2a2b33", "Fenerbahçe": "#1d4b8f", "Slavia Praha": "#ef5fa0",
  Arsenal: "#e8202a", Galatasaray: "#ff7a1a", Sporting: "#0a9a5f", "Club Brugge": "#2f7df0", PSV: "#ff8d85", Lens: "#b7e23a" };
cells.forEach(c => c.col = (CFG.hand || HAND)[c.key] || colour[c.id]);
const board = order.map(id => ({ id, lands: moment.owner.filter(o => o === id).length })).slice(0, 5);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ W, H, coast: coast.map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]), cells, edges, adj, moment, board, games: run.events.length }));
console.log("moment: game", moment.n, "of", run.events.length, "|", cells[moment.att].short, moment.landsAtt, "lands v", cells[moment.def].short, moment.landsDef, "lands |", moment.alive.length, "clubs left | min room", Math.min(...cells.map(c => c.room)));
