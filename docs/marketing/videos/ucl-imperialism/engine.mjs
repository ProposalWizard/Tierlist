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
// Each club plays its own real shape (data/managers.json). A slot takes a player if ANY of his
// positions fits; scarce slots fill first, then the XI is listed back to front.
const FIT = { GK: ["GK"], LB: ["LB", "LWB"], RB: ["RB", "RWB"], CB: ["CB"], LWB: ["LWB", "LB", "LM"], RWB: ["RWB", "RB", "RM"],
  DM: ["CDM", "CM"], CM: ["CM", "CDM", "CAM"], AM: ["CAM", "CF", "CM"], LAM: ["LW", "LM", "CAM"], RAM: ["RW", "RM", "CAM"],
  LM: ["LM", "LW"], RM: ["RM", "RW"], LW: ["LW", "LM"], RW: ["RW", "RM"], ST: ["ST", "CF"] };
export const FORMATIONS = {
  "4-3-3": ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"],
  "4-2-3-1": ["GK", "LB", "CB", "CB", "RB", "DM", "DM", "LAM", "AM", "RAM", "ST"],
  "4-1-4-1": ["GK", "LB", "CB", "CB", "RB", "DM", "LM", "CM", "CM", "RM", "ST"],
  "4-4-2": ["GK", "LB", "CB", "CB", "RB", "LM", "CM", "CM", "RM", "ST", "ST"],
  "4-4-1-1": ["GK", "LB", "CB", "CB", "RB", "LM", "CM", "CM", "RM", "AM", "ST"],
  "4-3-1-2": ["GK", "LB", "CB", "CB", "RB", "CM", "DM", "CM", "AM", "ST", "ST"],
  "3-4-2-1": ["GK", "CB", "CB", "CB", "LWB", "CM", "CM", "RWB", "LAM", "RAM", "ST"],
  "3-4-3": ["GK", "CB", "CB", "CB", "LWB", "CM", "CM", "RWB", "LW", "ST", "RW"],
  "3-5-2": ["GK", "CB", "CB", "CB", "LWB", "CM", "DM", "CM", "RWB", "ST", "ST"],
  "5-3-2": ["GK", "LWB", "CB", "CB", "CB", "RWB", "CM", "DM", "CM", "ST", "ST"],
  "5-4-1": ["GK", "LWB", "CB", "CB", "CB", "RWB", "LM", "CM", "CM", "RM", "ST"],
};
const FILL = ["GK", "ST", "LB", "RB", "LWB", "RWB", "LW", "RW", "LAM", "RAM", "LM", "RM", "CB", "AM", "DM", "CM"];
// A manager's real picks (data/managers.json): "pin" puts a player in a slot (Valverde at RB),
// "bench" marks a player who rarely starts (he still plays if nobody else fits).
export function bestXI(squad, formation = "4-3-3", picks = null) {
  const shape = FORMATIONS[formation] || FORMATIONS["4-3-3"];
  const pin = picks?.pin || {}, bench = new Set(picks?.bench || []);
  const fits = (p, slot) => p.pos.some(x => FIT[slot].includes(x)) || pin[p.name] === slot;
  // a player in his main position beats a slightly better one playing out of position (6 points)
  const score = (p, slot) => !p ? -1e6 : !fits(p, slot) ? (slot === "GK" || p.pos.includes("GK") ? -1e6 : p.ovr - 30)
    : p.ovr - (FIT[slot].includes(p.pos[0]) || pin[p.name] === slot ? 0 : 6) - (bench.has(p.name) ? 10 : 0) + (pin[p.name] === slot ? 50 : 0);
  // score every player in every slot once (players by index; -1 = empty)
  const n = shape.length, m = squad.length, M = squad.map(p => shape.map(slot => score(p, slot)));
  const sc = (k, i) => k < 0 ? -1e6 : M[k][i];
  const order = shape.map((slot, i) => ({ slot, i })).sort((a, b) => FILL.indexOf(a.slot) - FILL.indexOf(b.slot));
  const used = new Uint8Array(m), xi = new Array(n).fill(-1);
  for (const { i } of order) {
    let c = -1; for (let k = 0; k < m; k++) if (!used[k] && (c < 0 || M[k][i] > M[c][i])) c = k;
    if (c >= 0 && M[c][i] > -1e5) { used[c] = 1; xi[i] = c; }
  }
  // then improve: swap two starters, or bring a sub in and move a starter into the gap he leaves
  for (let pass = 0, better = true; better && pass < 6; pass++) {
    better = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
      if (sc(xi[j], i) + sc(xi[i], j) > sc(xi[i], i) + sc(xi[j], j) + 1e-9) { [xi[i], xi[j]] = [xi[j], xi[i]]; better = true; }
    for (let k = 0; k < m; k++) { if (used[k]) continue;
      let bi = -1, bj = -1, bd = 1e-9;
      for (let i = 0; i < n; i++) { const pi = M[k][i]; if (pi < -1e5) continue;
        if (pi - sc(xi[i], i) > bd) { bd = pi - sc(xi[i], i); bi = i; bj = i; }
        for (let j = 0; j < n; j++) if (j !== i) { const d = pi + sc(xi[i], j) - sc(xi[i], i) - sc(xi[j], j); if (d > bd) { bd = d; bi = i; bj = j; } } }
      if (bi >= 0) { const out = bi === bj ? xi[bi] : xi[bj]; if (bi !== bj) xi[bj] = xi[bi]; xi[bi] = k; used[k] = 1; if (out >= 0) used[out] = 0; better = true; }
    }
  }
  return xi.map((k, i) => k >= 0 && { ...squad[k], slot: shape[i] }).filter(Boolean);
}
// How much each slot counts for attack and for defence. A shape with more forwards attacks
// better and defends worse, so the same players in a different shape play differently.
const ATT_W = { GK: 0, CB: 0.05, LB: 0.25, RB: 0.25, LWB: 0.45, RWB: 0.45, DM: 0.2, CM: 0.45, AM: 0.85, LAM: 0.85, RAM: 0.85, LM: 0.6, RM: 0.6, LW: 0.95, RW: 0.95, ST: 1 };
const DEF_W = { GK: 1.3, CB: 1, LB: 0.8, RB: 0.8, LWB: 0.6, RWB: 0.6, DM: 0.75, CM: 0.45, AM: 0.12, LAM: 0.12, RAM: 0.12, LM: 0.3, RM: 0.3, LW: 0.1, RW: 0.1, ST: 0.05 };
const wavg = (xi, W) => { let s = 0, w = 0; for (const p of xi) { s += W[p.slot] * p.ovr; w += W[p.slot]; } return w ? s / w : 0; };
// intent: how attacking the shape is (4-3-3 = 0; 3-4-3 above, 5-4-1 below)
const intentRaw = slots => slots.reduce((s, k) => s + ATT_W[k] - DEF_W[k], 0) / 11;
export const INTENT0 = intentRaw(FORMATIONS["4-3-3"]);
const intentOf = xi => intentRaw(xi.map(p => p.slot)) - INTENT0;
export function profile(squad, formation, manager = 3, picks = null) {
  const xi = bestXI(squad, formation, picks), boost = (manager - 3) * 0.75;   // standing 1-5: -1.5 .. +1.5
  return { xi, att: wavg(xi, ATT_W) + boost, def: wavg(xi, DEF_W) + boost, intent: intentOf(xi),
    avg: xi.reduce((s, p) => s + p.ovr, 0) / Math.max(1, xi.length) };
}
export const strengthOf = (squad, formation, picks = null) => { const xi = bestXI(squad, formation, picks); return xi.reduce((s, p) => s + p.ovr, 0) / Math.max(1, xi.length); };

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
  tactics: 1,          // style clashes (press v build-up, high line v pace, low block, set pieces); 0 = off
  adapt: 1,            // managers change things at half time; better managers more often (0 = off)
  revenge: 1,          // a club that rises up takes back every player stolen from it (0 = off)
  windowAt: 18,
  wildcard: 0.08,      // each turn from game 7: chance the wheel lands on WILDCARD - a knocked-out club
                       // (the more it was robbed, the likelier) gets one match to win its home city back
  wildcardFrom: 7,
  redCard: 0.07,       // chance each side gets a man sent off; that side then makes ~30% fewer chances
  ownGoal: 0.04,       // share of goals that are own goals
  howler: 0.05,        // share of goals that are a keeper mistake (a funny moment)
  bigFrom: 12,         // a "big game" (every moment shown in 3D) has a top-12 club, a 4+ land empire, 8 or fewer clubs left, a wildcard or a giant-killing        // when this many clubs are left: a transfer window, weakest club picks first (0 = off)
};
// Chance a manager changes the game at half time, by standing 1..5, when behind (half that when level)
const ADAPT_P = [0.05, 0.15, 0.3, 0.5, 0.7];

// list: another war's club rows in the same [key, short, lat, lon, c1, c2] shape (PL Past & Present passes its 40 sides)
export function setup(squads, managers = {}, tactics = {}, posPatch = {}, list = CLUBS) {
  const clubs = list.map(([key, short, lat, lon, c1, c2], i) => ({
    id: i, key, short, lat, lon, c1, c2,
    formation: FORMATIONS[managers[key]?.formation] ? managers[key].formation : "4-3-3",
    manager: managers[key]?.standing ?? 3, coach: managers[key]?.coach ?? null, picks: managers[key]?.picks || null, tac: tactics[key] || null, squad: (squads[key]?.players || []).map(p => { let pos = (p.pos || []).flatMap(s => String(s).split(",")).map(s => s.trim()).filter(x => x && x !== "null");
      if (!pos.length) pos = posPatch[key]?.[p.name] || ["CM"];   // missing in our data: data/positions-patch.json
      return { ...p, pos, from: key }; }),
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

// Style clash: how much more (or less) A creates against B because of how both play.
// Small on purpose: at most +-15% on A's chances, so players and luck still decide most games.
export function clash(a, b) {
  if (!a || !b) return 1;
  const n = (x, d = 3) => (typeof x === "number" ? x : d);
  let m = 1;
  // A presses high: wins the ball near goal against a side that plays out short, gets bypassed by a direct one
  if (b.buildUp === "short") m += 0.04 * (n(a.press) - 3); else if (b.buildUp === "direct") m -= 0.03 * Math.max(0, n(a.press) - 3);
  // B holds a high line: A's fast, direct play gets in behind it
  if (n(b.line) >= 4 && (n(a.tempo) >= 4 || a.buildUp === "direct")) m += 0.04 * (n(b.line) - 3) * (n(a.tempo) >= 4 ? 1 : 0.6);
  // B sits in a low block: a slow, patient A struggles to break it
  if (n(b.line) <= 2 && n(a.tempo) <= 3 && a.buildUp !== "direct") m -= 0.05 * (3 - n(b.line));
  // set pieces
  m += 0.025 * (n(a.setPieces) - 3);
  return Math.max(0.85, Math.min(1.15, m));
}

export function runWar(clubs0, adj, seed, rules = RULES) {
  const r = mulberry32(seed);
  const clubs = clubs0.map(c => ({ ...c, squad: c.squad.map(p => ({ ...p })), alive: true }));
  const owner = clubs.map((_, i) => i);           // territory i -> club id
  const goals = {};                                // "name|from" -> {name, club, n}
  const events = [];
  const lands = id => owner.reduce((n, o) => n + (o === id ? 1 : 0), 0);
  const stretch = id => { const n = lands(id); return n >= rules.overstretchFrom ? Math.min(3, 0.4 * (n - rules.overstretchFrom + 1)) : 0; };
  const prof = id => { const c = clubs[id], pr = profile(c.squad, c.formation, c.manager, c.picks), x = stretch(id);
    return { ...pr, att: pr.att - x, def: pr.def - x }; };
  const initial = clubs.map(c => strengthOf(c.squad, c.formation, c.picks));
  const initialRank = []; initial.map((v, i) => i).sort((a, b) => initial[b] - initial[a]).forEach((id, k) => initialRank[id] = k + 1);
  let turn = 0, windowDone = false;
  while (clubs.filter(c => c.alive).length > 1 && turn < 200) {
    turn++;
    const alive = clubs.filter(c => c.alive);
    // WILDCARD: a knocked-out club gets one shot at its home city; the most robbed are likeliest
    let wild = null;
    if (rules.wildcard && turn >= rules.wildcardFrom && r() < rules.wildcard) {
      const out = clubs.filter(c => !c.alive && !c.wildUsed && c.squad.length >= 11);
      const w = out.map(c => 1 + Math.max(0, clubs0[c.id].squad.length - c.squad.length));
      let t = r() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < out.length; i++) { t -= w[i]; if (t <= 0) { wild = out[i]; break; } }
    }
    let att, targetLand, def;
    if (wild) { att = wild; targetLand = wild.id; def = clubs[owner[wild.id]]; wild.wildUsed = true; }
    else {
      att = alive[Math.floor(r() * alive.length)];
      // targets: clubs owning a land next to any of att's lands
      const mine = owner.map((o, t) => o === att.id ? t : -1).filter(t => t >= 0);
      const cand = new Map();
      for (const t of mine) for (const nb of adj[t]) if (owner[nb] !== att.id) cand.set(nb, owner[nb]);
      if (!cand.size) continue;
      const arr = [...cand.entries()];
      [targetLand] = arr[Math.floor(r() * arr.length)]; def = clubs[owner[targetLand]];
    }
    const homeLand = targetLand === def.id;         // defending its own home city
    const pA = prof(att.id), pD = prof(def.id), hb = homeLand ? rules.homeBonus : 0;
    pD.att += hb; pD.def += hb;
    if (wild) { pA.att += rules.homeBonus; pA.def += rules.homeBonus; }   // the wildcard plays in front of its own crowd
    const sA = (pA.att + pA.def) / 2, sD = (pD.att + pD.def) / 2;
    // chances: my attack against your defence; attacking shapes make more chances and leave more space
    const clamp = x => Math.max(0.4, Math.min(3.5, x));
    const xgA = clamp((1.5 + (pA.att - pD.def) * 0.065) * (1 + 0.3 * pA.intent + 0.2 * pD.intent));
    const xgD = clamp((1.5 + (pD.att - pA.def) * 0.065) * (1 + 0.3 * pD.intent + 0.2 * pA.intent));
    const tw = rules.tactics ?? 0, cA = 1 + tw * (clash(att.tac, def.tac) - 1), cD = 1 + tw * (clash(def.tac, att.tac) - 1);
    // red cards are decided first: a man down from minute m makes fewer chances and leaves more space
    const xiA = pA.xi, xiD = pD.xi, reds = [];
    const redMin = { att: null, def: null };
    for (const [side, xi] of [["att", xiA], ["def", xiD]]) if (rules.redCard && r() < rules.redCard) {
      const out = xi.filter(p => p.slot !== "GK"), w = out.map(p => 0.4 + DEF_W[p.slot]);
      let t = r() * w.reduce((a, b) => a + b, 0), who = out[0]; for (let i = 0; i < out.length; i++) { t -= w[i]; if (t <= 0) { who = out[i]; break; } }
      redMin[side] = 10 + Math.floor(r() * 80); reds.push({ type: "red", side, name: who.name, min: redMin[side] });
    }
    // how much of a half each side plays a man down (0..1)
    const down = (side, half) => { const m = redMin[side]; if (m == null) return 0; const a = half === 1 ? 0 : 45; return Math.max(0, Math.min(1, (a + 45 - m) / 45)); };
    const redF = (side, half) => { const o = side === "att" ? "def" : "att"; return (1 - 0.3 * down(side, half)) * (1 + 0.25 * down(o, half)); };
    // first half, then each manager may change it: chase the game, fix a bad matchup, or shut up shop
    const h1A = poisson(clamp(xgA * cA) / 2 * redF("att", 1), r), h1D = poisson(clamp(xgD * cD) / 2 * redF("def", 1), r);
    let mA = cA, mD = cD;
    const adapts = [];
    if (rules.adapt) for (const [side, me, my, op, diff] of [["att", att, h1A, h1D, h1A - h1D], ["def", def, h1D, h1A, h1D - h1A]]) {
      const pr = ADAPT_P[Math.max(1, Math.min(5, me.manager)) - 1] * (diff < 0 ? 1 : diff === 0 ? 0.5 : 0.35);
      if (r() >= pr) continue;
      const kind = diff < 0 ? "chase" : diff === 0 ? "fix" : "shut";
      const min = 46 + Math.floor(r() * 25);
      if (side === "att") {
        if (kind === "shut") { mD *= 0.85; mA *= 0.9; } else { mA = Math.max(mA, 1) * (kind === "chase" ? 1.12 : 1.06); mD = 1 + (mD - 1) / 2; }
      } else {
        if (kind === "shut") { mA *= 0.85; mD *= 0.9; } else { mD = Math.max(mD, 1) * (kind === "chase" ? 1.12 : 1.06); mA = 1 + (mA - 1) / 2; }
      }
      adapts.push({ side, coach: me.coach, kind, min });
    }
    const ga = h1A + poisson(clamp(xgA * mA) / 2 * redF("att", 2), r), gd = h1D + poisson(clamp(xgD * mD) / 2 * redF("def", 2), r);
    const scorers = [];
    const gkOf = xi => xi.find(p => p.slot === "GK")?.name || null;
    const defOf = xi => { const d = xi.filter(p => ["CB", "LB", "RB", "LWB", "RWB", "DM"].includes(p.slot)); return (d.length ? d : xi)[Math.floor(r() * (d.length || xi.length))].name; };
    const goalOf = (xi, side, half) => {
      const min = half === 1 ? 1 + Math.floor(r() * 45) : 46 + Math.floor(r() * 45), oppXi = side === "att" ? xiD : xiA, x = r();
      if (x < rules.ownGoal) { scorers.push({ side, name: defOf(oppXi), og: true, min }); return; }   // own goal: not in the Golden Boot
      const p = pickScorer(xi, r); const k = p.name + "|" + p.from;
      goals[k] = goals[k] || { name: p.name, from: p.from, n: 0 }; goals[k].n++;
      const g = { side, name: p.name, min };
      if (x < rules.ownGoal + rules.howler) g.howler = gkOf(oppXi);   // the keeper's mistake
      scorers.push(g); };
    for (let i = 0; i < ga; i++) goalOf(xiA, "att", i < h1A ? 1 : 2); for (let i = 0; i < gd; i++) goalOf(xiD, "def", i < h1D ? 1 : 2);
    // near misses: big chances that did not go in (woodwork, a big save, cleared off the line, an open goal missed)
    const misses = [];
    for (const [side, xg, xi, oppXi] of [["att", xgA * mA, xiA, xiD], ["def", xgD * mD, xiD, xiA]]) {
      const n = Math.min(3, poisson(clamp(xg) * 0.35, r));   // only VERY close ones
      for (let i = 0; i < n; i++) { const p = pickScorer(xi, r), y = r(), min = 1 + Math.floor(r() * 90);
        const type = y < 0.35 ? "woodwork" : y < 0.8 ? "save" : y < 0.92 ? "offTheLine" : "openGoalMiss";
        misses.push({ type, side, name: p.name, min, by: type === "save" ? gkOf(oppXi) : type === "offTheLine" ? defOf(oppXi) : null, funny: type === "openGoalMiss" || undefined }); }
    }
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
    const before = owner.slice(), steals = [];
    let wildcard = null;
    if (wild) {
      wildcard = { club: wild.id, holder: def.id, won: attWon, reclaimed: [] };
      if (attWon) {   // back from the dead: home city back, and every stolen player comes home
        owner[wild.id] = wild.id; wild.alive = true;
        for (const c of clubs) if (c.id !== wild.id) for (const p of c.squad.filter(p => p.from === wild.key)) {
          c.squad = c.squad.filter(q => q !== p); wild.squad.push(p); wildcard.reclaimed.push({ name: p.name, ovr: p.ovr, holder: c.id });
        }
      }
    } else {
      // land change
      for (let t = 0; t < owner.length; t++) if (owner[t] === L.id) owner[t] = W.id;
      L.alive = false;
      // steals: the player who lifts the winner's XI most (Claude's pick)
      const nSteal = upsetBy >= rules.giantKiller ? 2 : 1;
      for (let s = 0; s < nSteal && L.squad.length; s++) {
        const base = strengthOf(W.squad, W.formation, W.picks);
        let best = null, gain = -1e9;
        const floorW = Math.min(...bestXI(W.squad, W.formation, W.picks).map(p => p.ovr));
        for (const p of L.squad) { if (p.ovr <= floorW && best) continue; const g = strengthOf([...W.squad, p], W.formation, W.picks) - base + p.ovr * 0.001; if (g > gain) { gain = g; best = p; } }
        L.squad = L.squad.filter(p => p !== best); W.squad.push(best);
        steals.push({ name: best.name, ovr: best.ovr, pos: best.pos[0], from: best.from, gain: +gain.toFixed(2) });
      }
    }
    const ev = { turn, att: att.id, def: def.id, targetLand, homeLand, sA: +sA.toFixed(1), sD: +sD.toFixed(1),
      score: [ga, gd], half: [h1A, h1D], adapts, reds, misses, pens,
      xiAtt: xiA.map(p => ({ name: p.name, slot: p.slot, from: p.from })), xiDef: xiD.map(p => ({ name: p.name, slot: p.slot, from: p.from })), winner: W.id, loser: wild ? (attWon ? null : wild.id) : L.id, wildcard, upsetBy: +upsetBy.toFixed(1), steals, scorers,
      landsTaken: wild ? (attWon ? [wild.id] : []) : before.map((o, t) => o === L.id ? t : -1).filter(t => t >= 0), alive: clubs.filter(c => c.alive).length };
    // rebellion: one conquered home city of a big empire rises up with its leftover squad
    if (lands(W.id) >= 6 && clubs.filter(c => c.alive).length > 2 && r() < rules.rebellionChance) {
      const homes = owner.map((o, t) => (o === W.id && t !== W.id && !clubs[t].alive && clubs[t].squad.length >= 11) ? t : -1).filter(t => t >= 0);
      if (homes.length) {
        const t = homes[Math.floor(r() * homes.length)];
        owner[t] = t; clubs[t].alive = true;
        const reclaimed = [];
        if (rules.revenge) for (const c of clubs) if (c.id !== t) for (const p of c.squad.filter(p => p.from === clubs[t].key)) {
          c.squad = c.squad.filter(q => q !== p); clubs[t].squad.push(p); reclaimed.push({ name: p.name, ovr: p.ovr, holder: c.id });
        }
        ev.rebellion = { club: t, from: W.id, squadLeft: clubs[t].squad.length, reclaimed };
        ev.alive = clubs.filter(c => c.alive).length;
      }
    }
    // halfway transfer window: once, when few enough clubs are left; weakest club picks first
    if (rules.windowAt && !windowDone && clubs.filter(c => c.alive).length <= rules.windowAt) {
      windowDone = true;
      const pool = () => clubs.filter(c => !c.alive).flatMap(c => c.squad.map(p => ({ p, c })));
      const order = clubs.filter(c => c.alive).sort((a, b) => strengthOf(a.squad, a.formation, a.picks) - strengthOf(b.squad, b.formation, b.picks));
      ev.window = [];
      for (const c of order) {
        const base = strengthOf(c.squad, c.formation, c.picks); let best = null, gain = -1e9;
        const floorC = Math.min(...bestXI(c.squad, c.formation, c.picks).map(p => p.ovr));
        for (const x of pool()) { if (x.p.ovr <= floorC && best) continue; const g = strengthOf([...c.squad, x.p], c.formation, c.picks) - base + x.p.ovr * 0.001; if (g > gain) { gain = g; best = x; } }
        if (!best) break;
        best.c.squad = best.c.squad.filter(q => q !== best.p); c.squad.push(best.p);
        ev.window.push({ club: c.id, name: best.p.name, ovr: best.p.ovr, pos: best.p.pos[0], from: best.p.from, gain: +gain.toFixed(2) });
      }
    }
    // what gets 3D: a big game shows every moment; a small game (two small sides) shows goals only
    const lands0 = Math.max(ev.landsTaken.length, 0), aliveNow = clubs.filter(c => c.alive).length;
    const topN = id => initialRank[id] <= rules.bigFrom;
    ev.bigGame = !!(topN(att.id) || topN(def.id) || lands(att.id) >= 4 || lands(def.id) >= 4 || before.filter(o => o === def.id).length >= 4 || aliveNow <= 8 || ev.wildcard || Math.abs(ev.upsetBy) >= rules.giantKiller);
    const goalsM = scorers.map(g => ({ ...g, type: g.og ? "ownGoal" : "goal", funny: g.og || !!g.howler || undefined }));
    ev.moments = [...goalsM, ...(ev.bigGame ? [...reds, ...misses] : [])].sort((a, b) => a.min - b.min);
    if (pens && ev.bigGame) ev.moments.push({ type: "shootout", min: 120, score: pens });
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
