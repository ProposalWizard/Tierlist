// The season: 22 real rounds, Man United run by a plan. Pure and seeded: same seed + same plan = same season, always.
// The score model is the game's own (lib/star/season.ts simulateFixtureScore): goals expected = 1.5 + 0.065 x (rating gap),
// +3 rating points for the home side, never under 0.4 or over 3.5. Here it runs minute by minute, so orders can change a game.
// Every number a manager could care about is in tuning.json and is printed in RULES.md. Nothing here is hidden from the AIs.
import fs from "fs"; import path from "path";
export const here = path.dirname(new URL(import.meta.url).pathname);
const J = f => JSON.parse(fs.readFileSync(path.join(here, f), "utf8"));
export const T = J("tuning.json"), L = J("data/league.json"), U = J("data/united.json");
export const CAL = fs.existsSync(path.join(here, "calibration.json")) ? J("calibration.json") : null;
export const ME = "Man United";
export const TEAMS = Object.keys(L.clubs), TI = Object.fromEntries(TEAMS.map((t, i) => [t, i])), MEI = TI[ME];

// ---- dice
export const mulberry32 = seed => { let t = seed >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const xg = (att, def, home) => clamp(T.score.baseXg + (home ? att + T.score.home - def : att - def - T.score.home) * T.score.slope, T.score.minXg, T.score.maxXg);   // home = the side scoring is at home

// ---- fixtures: 22 rounds of 10. rounds[r].me = United's game
export const dayOf = iso => Math.floor(Date.parse(iso) / 86400000);
export const ROUNDS = (() => { const by = {}; for (const f of L.left) (by[f.round] ||= []).push(f);
  return Object.keys(by).map(Number).sort((a, b) => a - b).map(r => { const all = by[r].map((f, i) => ({ ...f, id: `${f.home} v ${f.away}`, h: TI[f.home], a: TI[f.away] })); return { round: r, me: all.find(f => f.home === ME || f.away === ME), others: all.filter(f => f.home !== ME && f.away !== ME) }; }); })();
export const GAMES = ROUNDS.map((r, i) => { const home = r.me.home === ME, opp = home ? r.me.away : r.me.home, day = dayOf(r.me.at); return { n: i + 1, round: r.round, home, opp, at: r.me.at, date: r.me.at.slice(0, 10), day, id: r.me.id }; });
GAMES.forEach((g, i) => { g.rest = i ? g.day - GAMES[i - 1].day : 7; });   // 20 Dec (Arsenal away) to 27 Dec = 7 days

// ---- ratings
const kindOf = slot => slot.replace(/\d+$/, "");
export const fits = (p, kind) => p.pos.some(x => T.slots[kind].fit.includes(x));
const plain = (p, kind) => (kind === "GK") !== p.pos.includes("GK") ? T.outfieldInGoal : p.ovr - (fits(p, kind) ? 0 : T.wrongPosition);
export function effective(p, kind, energy = 100) { return (p.at?.[kind] ?? plain(p, kind)) - (energy < T.energy.tiredBelow ? (T.energy.tiredBelow - energy) / T.energy.perPoint : 0); }
// a team's attack and defence number: the average of the eleven, weighted by what each position does
export function numbers(formation, rating) {
  let a = 0, aw = 0, d = 0, dw = 0;
  for (const s of T.formations[formation].slots) { const k = T.slots[kindOf(s)], r = rating(s, kindOf(s)); a += k.att * r; aw += k.att; d += k.def * r; dw += k.def; }
  return [a / aw, d / dw];
}
// United's own numbers: today's number, moved by how much better or worse this eleven is than the usual one. worth = 1.45 is measured:
// over ten real seasons one rating point was worth 0.189 goals a game (see CALIBRATION.md), the game's plain model says 0.130
export const mineAtt = v => CAL.me.att + T.score.worth * (v - CAL.me.att0), mineDef = v => CAL.me.def + T.score.worth * (v - CAL.me.def0);
export const PLAYERS = Object.fromEntries([...U.squad.map(p => [p.name, { ...p, mine: true }]), ...U.targets.map(p => [p.name, { ...p, mine: false }])]);
for (const p of Object.values(PLAYERS)) { p.gk = p.pos.includes("GK"); p.at = Object.fromEntries(Object.keys(T.slots).map(k => [k, plain(p, k)])); p.can = Object.fromEntries(Object.keys(T.slots).map(k => [k, fits(p, k)])); }

/** Prices are whole millions, or halves under 10. RULES.md prints these same numbers. */
export const million = v => v >= 10 ? Math.round(v) : Math.round(v * 2) / 2;
export const salePrice = p => million(p.value * T.market.saleShare);

// ---- one season's dice: everything that is luck, decided before anybody picks a team, so all three saves get the same luck
export function makeDice(seed) {
  const res = [];
  for (const r of ROUNDS) {
    const others = r.others.map(f => {
      const R = mulberry32(hash(seed + "|" + f.id)), ph = xg(CAL.att[f.h], CAL.def[f.a], true) / 90, pa = xg(CAL.att[f.a], CAL.def[f.h], false) / 90, goals = [];
      let hs = 0, as = 0;
      for (let m = 1; m <= 90; m++) { const u = R(), v = R(); if (u < ph) { hs++; goals.push(m); } if (v < pa) { as++; goals.push(-m); } }
      return { h: f.h, a: f.a, hs, as, goals };   // +minute = home goal, -minute = away goal
    });
    const R = mulberry32(hash(seed + "|" + r.me.id)), home = new Float64Array(91), away = new Float64Array(91);
    for (let m = 1; m <= 90; m++) { home[m] = R(); away[m] = R(); }
    res.push({ others, own: r.me.home === ME ? home : away, against: r.me.home === ME ? away : home });
  }
  const one = k => mulberry32(hash(seed + "|" + k))();
  const ask = Object.fromEntries(U.targets.map(t => { const v = t.value * (T.market.askLow + (T.market.askHigh - T.market.askLow) * one("ask|" + t.name)); return [t.name, million(v)]; }));
  const hurt = {}; for (const n in PLAYERS) { const R = mulberry32(hash(seed + "|hurt|" + n)), v = new Float64Array(44); for (let i = 0; i < 44; i++) v[i] = R(); hurt[n] = v; }   // an injury roll per player per game
  return { seed, res, ask, hurt, one };
}

const START = TEAMS.map(t => L.table[t]);
const order = (pts, gd, gf) => TEAMS.map((_, i) => i).sort((x, y) => pts[y] - pts[x] || gd[y] - gd[x] || gf[y] - gf[x] || x - y);
export const START_ORDER = order(START.map(r => r.pts), START.map(r => r.gf - r.ga), START.map(r => r.gf));
const placeOf = (pts, gd, gf, me = MEI) => { let p = 1; for (let i = 0; i < pts.length; i++) if (i !== me && (pts[i] - pts[me] || gd[i] - gd[me] || gf[i] - gf[me] || me - i) > 0) p++; return p; };

/** Play the 22 games. plan = the checked plan (plan.mjs). opts.log keeps everything the film needs. */
export function playSeason(dice, plan, opts = {}) {
  const log = opts.log ? { games: [], market: null, notes: [] } : null;
  const P = {}; for (const p of U.squad) P[p.name] = { p: PLAYERS[p.name], energy: 100, here: true, out: p.back ? dayOf(p.back) : 0 };
  const eleven = { ...plan.eleven }, backups = Object.fromEntries(Object.entries(plan.backups || {}).map(([k, v]) => [k, v.slice()]));
  const slots = T.formations[plan.formation].slots, shape = T.shape[T.formations[plan.formation].shape];
  let attack = plan.attack, press = plan.press, febDone = false;
  const pts = START.map(r => r.pts), gd = START.map(r => r.gf - r.ga), gf = START.map(r => r.gf);
  let points = 0, money = T.market.budget; const bought = [], sold = [];
  const always = new Set(plan.alwaysPlay || []);

  for (let g = 0; g < 22; g++) {
    const G = GAMES[g], D = dice.res[g], opp = TI[G.opp], can = n => { const x = P[n]; return !!x && x.here && x.out <= G.day; };
    if (g) for (const n in P) P[n].energy = Math.min(100, P[n].energy + T.energy.perDay * G.rest);
    // ---- January: sales first, then bids in the plan's order. You pay the club's price, never more than your limit
    if (g + 1 === T.market.firstGame) {
      const deals = [];
      for (const n of plan.sell || []) { const x = P[n]; if (!x) continue; x.here = false; const got = salePrice(x.p); money += got; sold.push(n); deals.push({ sell: n, got }); }
      for (const b of plan.buy || []) { if (bought.length >= T.market.maxBuys) break; if (bought.includes(b.name)) continue;   // up to 3 signings, however long the list is; a man who has signed is passed over
        const t = PLAYERS[b.name], ask = dice.ask[b.name], yes = b.max >= ask && money >= ask;
        deals.push({ buy: b.name, max: b.max, ask, yes, money: +money.toFixed(1), slot: b.slot || null, why: b.why || "" });
        if (!yes) continue; money -= ask; bought.push(b.name); P[b.name] = { p: t, energy: 100, here: true, out: 0 };
        if (b.slot) { const k = kindOf(b.slot), was = eleven[b.slot]; eleven[b.slot] = b.name; (backups[k] ||= []).unshift(was); } else for (const k of Object.keys(T.slots)) if (fits(t, k)) (backups[k] ||= []).push(b.name); }
      if (log) log.market = { deals, left: +money.toFixed(1), budget: T.market.budget };
    }
    // ---- the eleven
    const short = G.rest <= T.energy.shortRest, named = new Set(plan.restGames?.[g + 1] || []), xi = {}, used = new Set(), gaps = [], rested = [], resting = new Set();
    // the first fit man on the backup list; if there is none, the best fit man left (inPlace = only one who is listed for the position)
    const backupFor = (kind, skip, inPlace) => {
      const free = n => n !== skip && !used.has(n) && can(n) && !named.has(n) && !resting.has(n);
      for (const n of backups[kind] || []) if (free(n)) return n;
      let best = null, bv = -1; for (const n in P) if (free(n) && (!inPlace || P[n].p.can[kind])) { const v = effective(P[n].p, kind, P[n].energy); if (v > bv) { bv = v; best = n; } }
      return best;
    };
    for (const s of slots) { const n = eleven[s], fit = can(n), tired = fit && !named.has(n) && P[n].energy < (plan.restBelow || 0) && !always.has(n);
      if (fit && !named.has(n) && !tired) { xi[s] = n; used.add(n); } else { gaps.push(s); if (tired) resting.add(n); } }
    for (const s of gaps) { const n = eleven[s], k = kindOf(s), tired = resting.has(n), b = backupFor(k, n, tired);
      if (tired && (!b || P[b].energy <= P[n].energy)) { xi[s] = n; used.add(n); resting.delete(n); continue; }   // nobody fresher: he plays
      if (b) { xi[s] = b; used.add(b); } if (can(n)) rested.push(n); }
    const start = { ...xi };
    // ---- numbers for minutes 1-60, and again after the substitutions
    const val = team => numbers(plan.formation, (s, k) => { const n = team[s]; return n ? effective(P[n].p, k, P[n].energy) : T.outfieldInGoal; });
    let [att, def] = val(xi); const A1 = mineAtt(att), D1 = mineDef(def);
    let myX = xg(A1, CAL.def[opp], G.home), theirX = xg(CAL.att[opp], D1, !G.home);
    const level = attack[CAL.games[g].cls], pr = short ? press.short : press.normal;
    let mine = 0, theirs = 0, cost = 0, cost60 = 0, hurtW = 0, hurtW60 = 0; const goals = [], changes = [], subs = [];
    const lastDay = g === 21, live = lastDay && (plan.orders?.lastDay || log); let lp, lg, lf, livePlace = 0, dirty = true; const lo = lastDay ? D.others.map(() => [0, 0]) : null;
    if (live) { lp = pts.slice(); lg = gd.slice(); lf = gf.slice(); }
    const placeNow = () => { for (let i = 0; i < 20; i++) { lp[i] = pts[i]; lg[i] = gd[i]; lf[i] = gf[i]; }
      const put = (h, a, x, y) => { lp[h] += x > y ? 3 : x === y ? 1 : 0; lp[a] += y > x ? 3 : x === y ? 1 : 0; lg[h] += x - y; lg[a] += y - x; lf[h] += x; lf[a] += y; };
      D.others.forEach((o, i) => put(o.h, o.a, lo[i][0], lo[i][1])); put(MEI, opp, mine, theirs); return placeOf(lp, lg, lf); };
    let mode = "", rA = 0, rB = 0, eM = 0, iM = 0;
    const own = D.own, against = D.against, OR = plan.orders || {};
    for (let m = 1; m <= 90; m++) {
      let lv = level, pp = pr, now = "plan";
      if (live && dirty) { livePlace = placeNow(); dirty = false; }
      if (lastDay && OR.lastDay && livePlace >= 18) { lv = OR.lastDay.attack; pp = OR.lastDay.press; now = "lastDay"; }
      else if (m >= T.orders.losingFrom && mine < theirs && OR.losing) { lv = OR.losing.attack; pp = OR.losing.press; now = "losing"; }
      else if (m >= T.orders.winningFrom && mine > theirs && OR.winning) { lv = OR.winning.attack; pp = OR.winning.press; now = "winning"; }
      if (now !== mode || m === T.orders.subMinute + 1) {
        if (now !== mode && !(m === 1 && now === "plan")) changes.push([m, now]); mode = now;
        const PR = T.press[pp], AT = T.attack[lv]; rA = myX * shape[0] * AT[0] * PR.own / 90; rB = theirX * shape[1] * AT[1] * PR.against / 90; eM = PR.energy / 90; iM = PR.injury / 90;
      }
      const a = own[m] < rA, b = against[m] < rB; cost += eM; hurtW += iM;
      if (a) { mine++; dirty = true; if (log) goals.push({ m, us: true, order: mode }); }
      if (b) { theirs++; dirty = true; if (log) goals.push({ m, us: false }); }
      if (lastDay) D.others.forEach((o, i) => { for (const q of o.goals) if (q === m) { lo[i][0]++; dirty = true; } else if (q === -m) { lo[i][1]++; dirty = true; } });
      if (m === T.orders.subMinute) {
        cost60 = cost; hurtW60 = hurtW;
        const tired = slots.filter(s => s !== "GK" && xi[s] && !always.has(xi[s])).sort((x, y) => P[xi[x]].energy - P[xi[y]].energy || P[xi[y]].p.age - P[xi[x]].p.age);
        let left = plan.subs || 0; for (const s of tired) { if (!left) break; const b2 = backupFor(kindOf(s), xi[s], true); if (!b2) continue; subs.push({ slot: s, off: xi[s], on: b2 }); used.add(b2); xi[s] = b2; left--; }
        if (subs.length) { [att, def] = val(xi); myX = xg(mineAtt(att), CAL.def[opp], G.home); theirX = xg(CAL.att[opp], mineDef(def), !G.home); }
      }
    }
    // ---- legs and injuries
    const hurt = [], off = new Set(subs.map(x => x.off)), on = new Set(subs.map(x => x.on));
    const energyWas = log ? Object.fromEntries(Object.entries(P).map(([n, x]) => [n, Math.round(x.energy)])) : null;
    for (const n of new Set([...Object.values(start), ...on])) {
      const x = P[n], gk = x.p.gk, share = off.has(n) ? cost60 : on.has(n) ? cost - cost60 : cost, w = off.has(n) ? hurtW60 : on.has(n) ? hurtW - hurtW60 : hurtW;
      const chance = (T.injury.base + T.injury.perTenBelow * Math.max(0, T.energy.tiredBelow - x.energy) / 10) * w, u = dice.hurt[n][2 * g], v = dice.hurt[n][2 * g + 1];
      if (!gk) x.energy = Math.max(0, x.energy - share * (x.p.age >= T.energy.oldAge ? T.energy.oldCost : 1));
      if (u < chance) { let acc = 0, len = T.injury.lengths.at(-1)[0]; for (const [d, q] of T.injury.lengths) { acc += q; if (v < acc) { len = d; break; } } x.out = G.day + len; hurt.push({ name: n, days: len }); }
    }
    // ---- the table
    const add = (i, x, y) => { pts[i] += x > y ? 3 : x === y ? 1 : 0; gd[i] += x - y; gf[i] += x; };
    for (const o of D.others) { add(o.h, o.hs, o.as); add(o.a, o.as, o.hs); }
    add(MEI, mine, theirs); add(opp, theirs, mine); points += mine > theirs ? 3 : mine === theirs ? 1 : 0;
    const place = placeOf(pts, gd, gf);
    if (log) log.games.push({ n: g + 1, round: G.round, date: G.date, opp: G.opp, home: G.home, us: mine, them: theirs, goals, changes, subs, start, rested, hurt, energy: energyWas, level, press: pr, att: A1, def: D1, xgFor: myX, xgAgainst: theirX, place, pts: pts[MEI], table: order(pts, gd, gf).map(i => [i, pts[i], gd[i], gf[i]]) });
    if (g + 1 === T.orders.febGame && plan.orders?.feb && place >= 18) { febDone = true; attack = plan.orders.feb.attack; press = plan.orders.feb.press; if (log) log.notes.push({ after: g + 1, order: "feb" }); }
  }
  const place = placeOf(pts, gd, gf);
  return { place, points: pts[MEI], won: points, gd: gd[MEI], gf: gf[MEI], stayed: place <= 17, bought, sold, feb: febDone, final: opts.table || log ? order(pts, gd, gf).map(i => [i, pts[i], gd[i], gf[i]]) : null, log };
}
