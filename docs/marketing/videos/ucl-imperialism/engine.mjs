// Champions League 2026/27 Imperialism: the engine.
// One run = a whole war from 36 clubs to 1. Pure and seeded: same seed, same war.
// Score model: the game's own league sim (lib/star/season.ts simulateFixtureScore:
// base 1.5 xG, 0.065 per rating point, clamped 0.4-3.5, small home nudge).

export const CLUBS = [
  // key, short name, city lat, lon, colour, second colour
  ["PSG","PSG",48.84,2.25,"#0b2a5c","#d4213d"],["Bayern","Bayern",48.22,11.62,"#dc052d","#ffffff"],
  ["Real Madrid","Real Madrid",40.53,-3.69,"#f2f2f2","#febe10"],["Liverpool","Liverpool",53.43,-2.96,"#c8102e","#f6eb61"],
  ["Inter","Inter",45.48,9.12,"#0068a8","#111111"],["Man City","Man City",53.62,-2.05,"#6cabdd","#1c2c5b"],
  ["Arsenal","Arsenal",51.55,-0.11,"#ef0107","#ffffff"],["Barcelona","Barcelona",41.38,2.12,"#a50044","#004d98"],
  ["Atlético","Atlético",40.30,-3.52,"#cb3524","#272e61"],["Dortmund","Dortmund",51.49,7.45,"#fde100","#111111"],
  ["Roma","Roma",41.93,12.45,"#8e1f2f","#f0bc42"],["Sporting","Sporting",38.76,-9.16,"#008057","#ffffff"],
  ["Aston Villa","Aston Villa",52.51,-1.88,"#670e36","#95bfe5"],["Porto","Porto",41.16,-8.58,"#00428c","#ffffff"],
  ["Man United","Man United",53.36,-2.40,"#da291c","#fbe122"],["Club Brugge","Club Brugge",51.19,3.18,"#0b3d91","#111111"],
  ["Real Betis","Real Betis",37.36,-5.98,"#00954c","#ffffff"],["PSV","PSV",51.44,5.47,"#ed1c24","#ffffff"],
  ["Feyenoord","Feyenoord",51.89,4.52,"#e31e24","#ffffff"],["Lille","Lille",50.61,3.13,"#e01e13","#20325f"],
  ["Bodø/Glimt","Bodø/Glimt",67.28,14.40,"#fde100","#111111"],["Napoli","Napoli",40.83,14.25,"#12a0d7","#ffffff"],
  ["Leipzig","Leipzig",51.35,12.35,"#dd0741","#ffffff"],["Villarreal","Villarreal",39.94,-0.10,"#ffe667","#005187"],
  ["Fenerbahçe","Fenerbahçe",40.99,29.04,"#ffed00","#163962"],["Shakhtar","Shakhtar",47.90,37.80,"#f37021","#111111"],
  ["Galatasaray","Galatasaray",41.10,28.99,"#a90432","#fdb912"],["Slavia Praha","Slavia",50.07,14.47,"#e30613","#ffffff"],
  ["Slovan Bratislava","Slovan",48.16,17.13,"#58b2e8","#ffffff"],["Stuttgart","Stuttgart",48.79,9.23,"#e32219","#ffffff"],
  ["AEK Athens","AEK",38.04,23.75,"#ffde00","#111111"],["LASK","LASK",48.30,14.29,"#111111","#ffffff"],
  ["Como","Como",45.81,9.09,"#1b3a6b","#ffffff"],["Lens","Lens",50.43,2.82,"#ffd200","#e30613"],
  ["Viking","Viking",58.97,5.73,"#0057a8","#ffffff"],["Sabah","Sabah",40.40,49.87,"#0a5ea8","#ffffff"],
];

// Map projection shared with the renderer: conic conformal fitted to UEFA Europe, 1920x1080.
export const VIEW = { w: 1920, h: 1080 };
export const BBOX = { type: "MultiPoint", coordinates: [[-10.5, 36], [50, 36], [-10.5, 69.5], [50, 69.5], [20, 34.5]] };
export function makeProjection(d3) {
  return d3.geoConicConformal().rotate([-15, 0]).parallels([40, 60])
    .fitExtent([[40, 150], [VIEW.w - 40, VIEW.h - 10]], BBOX);
}

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poisson(l, r) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }

const LINES = { GK: ["GK"], DEF: ["CB", "LB", "RB", "LWB", "RWB"], MID: ["CDM", "CM", "CAM", "LM", "RM"], ATT: ["ST", "CF", "LW", "RW"] };
const NEED = { GK: 1, DEF: 4, MID: 3, ATT: 3 };
function lineOf(p) { const pos = p.pos[0]; for (const [l, ps] of Object.entries(LINES)) if (ps.includes(pos)) return l; return "MID"; }

// Best 4-3-3 from a squad; strength = its average rating.
// Best 4-3-3, slot by slot (a player fits a slot if ANY of his positions does), scarce slots first.
const SLOTS = [["GK", ["GK"]], ["ST", ["ST", "CF"]], ["LB", ["LB", "LWB"]], ["RB", ["RB", "RWB"]],
  ["LW", ["LW", "LM"]], ["RW", ["RW", "RM"]], ["CB", ["CB"]], ["CB", ["CB"]],
  ["CM", ["CDM", "CM", "CAM"]], ["CM", ["CDM", "CM", "CAM"]], ["CM", ["CDM", "CM", "CAM", "LM", "RM"]]];
const ORDER = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];
export function bestXI(squad) {
  const used = new Set(), picked = [];
  for (const [slot, fits] of SLOTS) {
    let c = squad.filter(p => !used.has(p.name) && p.pos.some(x => fits.includes(x))).sort((a, b) => b.ovr - a.ovr)[0];
    if (!c && slot !== "GK") c = squad.filter(p => !used.has(p.name) && !p.pos.includes("GK")).sort((a, b) => b.ovr - a.ovr)[0];
    if (c) { used.add(c.name); picked.push({ slot, p: c }); }
  }
  const left = [...picked]; const xi = [];
  for (const s of ORDER) { const i = left.findIndex(x => x.slot === s); if (i >= 0) { const x = left.splice(i, 1)[0]; xi.push({ ...x.p, slot: x.slot }); } }
  return xi;
}
export const strengthOf = squad => { const xi = bestXI(squad); return xi.reduce((s, p) => s + p.ovr, 0) / Math.max(1, xi.length); };

const SCORE_W = { ST: 6, CF: 6, LW: 4, RW: 4, CAM: 3, LM: 2, RM: 2, CM: 1.3, CDM: 0.6, LB: 0.5, RB: 0.5, LWB: 0.6, RWB: 0.6, CB: 0.5, GK: 0 };
function pickScorer(xi, r) {
  const w = xi.map(p => (SCORE_W[p.slot === "CM" ? (p.pos.find(x => ["CDM","CM","CAM"].includes(x)) || "CM") : p.slot] ?? 1) * Math.max(1, p.ovr - 60) ** 1.3);
  let t = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xi.length; i++) { t -= w[i]; if (t <= 0) return xi[i]; }
  return xi[0];
}

// RULES (all on by default; Claude-the-referee explains each on screen)
export const RULES = {
  homeBonus: 2,        // defending your own land: +2 rating
  overstretchFrom: 5,  // holding 5+ territories: -0.4 per extra, max -3
  giantKiller: 4,      // beat a side 4+ points stronger: steal TWO players
  rebellionChance: 0.07, // after a conquest, an empire of 6+ lands may see one land rise up
};

export function setup(squads) {
  const clubs = CLUBS.map(([key, short, lat, lon, c1, c2], i) => ({
    id: i, key, short, lat, lon, c1, c2, squad: (squads[key]?.players || []).map(p => ({ ...p, pos: (p.pos || []).flatMap(s => String(s).split(",")).map(s => s.trim()).filter(Boolean), from: key })),
    pot: squads[key]?.pot, country: squads[key]?.country,
  }));
  return clubs;
}

// Territory neighbours: Delaunay edges of the projected cities, minus the very long
// ones (cells that only touch far out at sea), then re-joined if that splits the map.
export function neighbours(points, Delaunay, maxLen = 430) {
  const d = Delaunay.from(points), n = points.length, edges = [];
  for (let i = 0; i < n; i++) for (const j of d.neighbors(i)) if (j > i)
    edges.push([i, j, Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1])]);
  edges.sort((a, b) => a[2] - b[2]);
  const adj = points.map(() => []), par = points.map((_, i) => i);
  const f = x => par[x] === x ? x : (par[x] = f(par[x]));
  for (const [i, j, L] of edges) if (L <= maxLen) { adj[i].push(j); adj[j].push(i); par[f(i)] = f(j); }
  for (const [i, j] of edges) if (f(i) !== f(j)) { adj[i].push(j); adj[j].push(i); par[f(i)] = f(j); }
  return adj;
}

export function runWar(clubs0, adj, seed, rules = RULES) {
  const r = mulberry32(seed);
  const clubs = clubs0.map(c => ({ ...c, squad: c.squad.map(p => ({ ...p })), alive: true }));
  const owner = clubs.map((_, i) => i);           // territory i -> club id
  const goals = {};                                // "name|from" -> {name, club, n}
  const events = [];
  const lands = id => owner.reduce((n, o) => n + (o === id ? 1 : 0), 0);
  const str = id => {
    const base = strengthOf(clubs[id].squad), n = lands(id);
    return base - (n >= rules.overstretchFrom ? Math.min(3, 0.4 * (n - rules.overstretchFrom + 1)) : 0);
  };
  const initial = clubs.map(c => strengthOf(c.squad));
  let turn = 0;
  while (clubs.filter(c => c.alive).length > 1 && turn < 200) {
    turn++;
    const alive = clubs.filter(c => c.alive);
    const att = alive[Math.floor(r() * alive.length)];
    // targets: clubs owning a land next to any of att's lands
    const mine = owner.map((o, t) => o === att.id ? t : -1).filter(t => t >= 0);
    const cand = new Map();
    for (const t of mine) for (const nb of adj[t]) if (owner[nb] !== att.id) cand.set(nb, owner[nb]);
    if (!cand.size) continue;
    const arr = [...cand.entries()];
    const [targetLand, defId] = arr[Math.floor(r() * arr.length)];
    const def = clubs[defId];
    const homeLand = owner[def.id] === def.id;      // defending its own home city?
    const sA = str(att.id), sD = str(def.id) + rules.homeBonus;
    const xgA = Math.max(0.4, Math.min(3.5, 1.5 + (sA - sD) * 0.065));
    const xgD = Math.max(0.4, Math.min(3.5, 1.5 + (sD - sA) * 0.065));
    let ga = poisson(xgA, r), gd = poisson(xgD, r);
    const xiA = bestXI(att.squad), xiD = bestXI(def.squad);
    const scorers = [];
    const goalOf = (xi, side) => { const p = pickScorer(xi, r); const k = p.name + "|" + p.from;
      goals[k] = goals[k] || { name: p.name, from: p.from, n: 0 }; goals[k].n++;
      scorers.push({ side, name: p.name, min: 1 + Math.floor(r() * 90) }); };
    for (let i = 0; i < ga; i++) goalOf(xiA, "att"); for (let i = 0; i < gd; i++) goalOf(xiD, "def");
    scorers.sort((a, b) => a.min - b.min);
    let pens = null;
    if (ga === gd) { // penalties: slight edge to the stronger side
      let pa = 0, pd = 0; const pA = 0.75 + (sA - sD) * 0.004, pD = 0.75 + (sD - sA) * 0.004;
      for (let k = 0; k < 5; k++) { if (r() < pA) pa++; if (r() < pD) pd++; }
      while (pa === pd) { if (r() < pA) pa++; if (r() < pD) pd++; }
      pens = [pa, pd];
    }
    const attWon = ga > gd || (pens && pens[0] > pens[1]);
    const W = attWon ? att : def, L = attWon ? def : att;
    const upsetBy = (attWon ? sD - sA : sA - sD);
    // land change
    const before = owner.slice();
    for (let t = 0; t < owner.length; t++) if (owner[t] === L.id) owner[t] = W.id;
    L.alive = false;
    // steals: the player who lifts the winner's XI most (Claude's pick)
    const nSteal = upsetBy >= rules.giantKiller ? 2 : 1;
    const steals = [];
    for (let s = 0; s < nSteal && L.squad.length; s++) {
      const base = strengthOf(W.squad);
      let best = null, gain = -1e9;
      for (const p of L.squad) { const g = strengthOf([...W.squad, p]) - base + p.ovr * 0.001; if (g > gain) { gain = g; best = p; } }
      L.squad = L.squad.filter(p => p !== best); W.squad.push(best);
      steals.push({ name: best.name, ovr: best.ovr, pos: best.pos[0], from: best.from, gain: +gain.toFixed(2) });
    }
    const ev = { turn, att: att.id, def: def.id, targetLand, homeLand, sA: +sA.toFixed(1), sD: +sD.toFixed(1),
      score: [ga, gd], pens, winner: W.id, loser: L.id, upsetBy: +upsetBy.toFixed(1), steals, scorers,
      landsTaken: before.map((o, t) => o === L.id ? t : -1).filter(t => t >= 0), alive: clubs.filter(c => c.alive).length };
    // rebellion: one conquered home city of a big empire rises up with its leftover squad
    if (lands(W.id) >= 6 && clubs.filter(c => c.alive).length > 2 && r() < rules.rebellionChance) {
      const homes = owner.map((o, t) => (o === W.id && t !== W.id && !clubs[t].alive && clubs[t].squad.length >= 11) ? t : -1).filter(t => t >= 0);
      if (homes.length) {
        const t = homes[Math.floor(r() * homes.length)];
        owner[t] = t; clubs[t].alive = true;
        ev.rebellion = { club: t, from: W.id, squadLeft: clubs[t].squad.length };
        ev.alive = clubs.filter(c => c.alive).length;
      }
    }
    events.push(ev);
  }
  const champ = clubs.find(c => c.alive);
  const scorersTable = Object.values(goals).sort((a, b) => b.n - a.n);
  return { seed, events, champion: champ.id, scorers: scorersTable, initial };
}

// How good a story is this run? Higher = better video.
export function dramaScore(run, clubs) {
  const ev = run.events, n = ev.length;
  const rank = run.initial.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const top5 = new Set(rank.slice(0, 5));
  const upsets = ev.filter(e => e.upsetBy >= 3).length;
  const bigUpsets = ev.filter(e => e.upsetBy >= 6).length;
  const rebels = ev.filter(e => e.rebellion).length;
  const fin = ev[n - 1], semi = ev.slice(-3);
  const finalClose = fin && (fin.pens || Math.abs(fin.score[0] - fin.score[1]) === 1);
  const champFav = rank.indexOf(run.champion);
  // a stolen star who scores later for a new club = a storyline
  const stolen = new Map(); ev.forEach(e => e.steals.forEach(s => stolen.set(s.name, e.turn)));
  const stolenGoals = ev.reduce((a, e) => a + e.scorers.filter(s => stolen.has(s.name) && stolen.get(s.name) < e.turn).length, 0);
  // lead changes in the golden boot
  let lead = null, changes = 0; const tally = {};
  ev.forEach(e => e.scorers.forEach(s => { tally[s.name] = (tally[s.name] || 0) + 1;
    const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0]; if (top !== lead) { changes++; lead = top; } }));
  const top5InSemis = semi.filter(e => top5.has(e.winner) || top5.has(e.loser)).length;
  let s = 0;
  s += Math.min(upsets, 8) * 2 + Math.min(bigUpsets, 3) * 3;
  s += rebels === 1 ? 6 : rebels === 2 ? 8 : rebels > 2 ? 2 : 0;
  s += finalClose ? 6 : 0;
  s += champFav === 0 ? -4 : champFav <= 4 ? 4 : champFav <= 12 ? 7 : 3; // a surprise-but-credible winner
  s += Math.min(stolenGoals, 10) * 0.8;
  s += Math.min(changes, 12) * 0.5;
  s += top5InSemis >= 2 ? 3 : 0;
  s -= Math.max(0, n - 42) * 0.5; // too long
  return +s.toFixed(1);
}
