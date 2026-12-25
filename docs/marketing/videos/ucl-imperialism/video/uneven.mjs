// BE UNEVEN: which games run long, which are over in eight seconds (25 Dec 2026, from the breakdown of the 224,000-view
// Russian Champions League film, docs/marketing/research/ref-breakdowns/D1.md: nine long games of 35 take 58% of his time,
// about one every two minutes; 17 games get 2 to 8 s; about 7 s between two games).
// THE RULE, fixed before the war that is filmed was drawn, so nobody sees or picks a result:
//   1. every game gets points for what a viewer would tell a friend about (POINTS);
//   2. game 1 and every game from six sides left are always long, and each of those last ones has one piece of play of 12 s
//      or more, from early in the move; the final is the longest football of all (100 s or more);
//   3. of the games between, the set with the most points runs long, with 3 to 7 short games between any two;
//      how many: the number that brings the film nearest to LONG.aim;
//   4. the rest show one goal each, two or three games on one card.
// The line about a side is said over the first football of its game, never on a card.
// A war turns it on from its config: usePlan({ uneven: true }). Without it the plan is the one from before.
export const POINTS = { derby: 5, pens: 4, back: 4, giant: 3, giantMore: 0.2, twoBig: 2, empire: 2, wildcard: 2, hero: 1, goal: 0.2 };
export const LONG = { counts: [7, 6, 5, 8, 4, 9, 3], gap: [4, 8], aim: 26 * 60, left: 6 };
const isGoal = m => m.type === "goal" || m.type === "ownGoal";
const sameClub = (ev, clubs) => clubs[ev.att].clubKey != null && clubs[ev.att].clubKey === clubs[ev.def].clubKey;
// two goals down, then level: whoever did it
export function twoBack(ev) { let d = 0, two = 0; for (const m of ev.moments.filter(isGoal)) { d += m.side === "att" ? 1 : -1; if (Math.abs(d) >= 2) two = 1; if (two && !d) return true; } return false; }
export function pointsOf(ev, clubs, rankOf, snap) {
  const P = POINTS;
  return (sameClub(ev, clubs) ? P.derby : 0) + (ev.pens ? P.pens : 0) + (twoBack(ev) ? P.back : 0) + (ev.upsetBy >= 6 ? P.giant + Math.min(2, (ev.upsetBy - 6) * P.giantMore) : 0)
    + (rankOf[ev.att] < 8 && rankOf[ev.def] < 8 ? P.twoBig : 0) + (ev.landsTaken.length >= 4 ? P.empire : 0) + (ev.wildcard ? P.wildcard : 0) + (snap.hero ? P.hero : 0) + P.goal * (ev.score[0] + ev.score[1]);
}
// the first game that starts with LONG.left sides or fewer: from there on every game runs long
export const tailFrom = run => { const N = run.events.length, i = run.events.findIndex(e => e.alive <= LONG.left); return Math.min(N - 3, i < 0 ? N : i + 2); };
// the best set of k long games among games 2..tail-1: LONG.gap apart, the first within reach of game 1, the last within reach of the tail
export function pickLong(pts, tail, k) {
  const [lo, hi] = LONG.gap, last = tail - 1, best = Array.from({ length: k + 1 }, () => ({}));   // best[j][g] = [points, game before]
  for (let g = 2; g <= last; g++) if (g - 1 >= lo - 1 && g - 1 <= hi) best[1][g] = [pts[g - 1], 0];
  for (let j = 2; j <= k; j++) for (let g = 2; g <= last; g++) for (let p = g - lo; p >= Math.max(2, g - hi); p--) { const b = best[j - 1][p]; if (b && (!best[j][g] || b[0] + pts[g - 1] > best[j][g][0] + 1e-9)) best[j][g] = [b[0] + pts[g - 1], p]; }
  let end = 0; for (const g of Object.keys(best[k]).map(Number)) { const free = tail - g; if (free >= lo - 1 && free <= hi && (!end || best[k][g][0] > best[k][end][0] + 1e-9)) end = g; }
  if (!end) return null;
  const out = []; for (let j = k, g = end; j >= 1; g = best[j][g][1], j--) out.unshift(g);
  return out;
}
// short games side by side go on one card, two or three at a time. Every map, card and count of the group shows the board as it
// was before the group, so nothing gives the first result away: that only works when all its sides are different, and when
// nothing but the games themselves changes the board before the last of them
export function groupShort(list, run, clubs, alone = () => false) {
  const ev = g => run.events[g - 1], odd = g => ev(g).wildcard || sameClub(ev(g), clubs) || alone(g), after = g => ev(g).rebellion || ev(g).window || ev(g).alive === 8;
  const ok = gs => gs.length === 1 || (!gs.some(odd) && !gs.slice(0, -1).some(after) && new Set(gs.flatMap(g => [ev(g).att, ev(g).def])).size === 2 * gs.length);
  const cost = [0], from = [0];   // cost[i] = the first i games shared out
  for (let i = 1; i <= list.length; i++) for (const [n, c] of [[2, 1], [3, 1.3], [1, 3]]) { if (n > i || !ok(list.slice(i - n, i))) continue; const v = cost[i - n] + c; if (cost[i] == null || v < cost[i] - 1e-9) { cost[i] = v; from[i] = i - n; } }
  const out = []; for (let i = list.length; i > 0; i = from[i]) out.unshift(list.slice(from[i], i));
  return out;
}

// ---- the football: which moments, and how many seconds of each
const REP = 4.6;   // one replay on screen
const LIVE = { red: 5.2, var_check: 6.2, injury: 5.4, yellow_bad_tackle: 4.6 };
// "spell" = a spell of open play in the final with nothing in it: we cut away before any shot, so it claims nothing the engine did not say
const calmStart = m => m.type === "spell" || isGoal(m) || ["save", "woodwork", "offTheLine", "openGoalMiss"].includes(m.type);   // it opens with open play: room for a line about a side
// one item: { m, live, reps, tail } or { pens: kicks }. live = seconds of the first run, tail = how long after the ball is in, reps = replays
export function football(ev, extras, o) {
  const goals = ev.moments.filter(isGoal), G = goals.length, F = o.final, items = goals.map(m => ({ m, reps: 0, live: F ? (G <= 2 ? 15 : G === 3 ? 13 : G === 4 ? 11 : G <= 6 ? 8.5 : 7.4) : G <= 2 ? 8.2 : G <= 4 ? 6.8 : G <= 6 ? 5.4 : 4.6, tail: F ? 2.2 : G <= 4 ? 1.5 : 1.1 }));
  const pens = ev.pens ? { pens: F ? 5 : 4, each: F ? 4.8 : 4.5 } : null, sum = () => items.reduce((a, x) => a + x.live + x.reps * REP, 0) + (pens ? pens.pens * pens.each : 0);
  const room = (n = 0) => sum() + n <= o.secs + 1.5;
  // the final opens on play, and shows its near things: a save, a post (only what the engine gave this game)
  if (F) { items.push({ m: { type: "spell", min: 1, side: "att" }, reps: 0, live: 12, tail: 0 }); const near = extras.filter(m => calmStart(m)).slice(0, 2); for (const m of near) items.push({ m, reps: 0, live: 7.4, tail: 1.9 }); extras = extras.filter(m => !near.includes(m)); }
  // one long piece: the first open play of the game runs from early in the move (12 s or more), from six sides left
  const longest = () => { const x = o.piece && items.slice().sort((a, b) => a.m.min - b.m.min).find(y => calmStart(y.m)); if (x) x.live = Math.max(x.live, o.piece); };
  longest();
  // the goal that settled it is seen again: the winner's goal that nobody answered, or the last one
  let d = 0, key = null; const w = ev.winner === ev.att ? 1 : -1; for (const x of items) if (isGoal(x.m)) { const was = d * w; d += x.m.side === "att" ? 1 : -1; if (d * w > 0 && was <= 0) key = x; if (d * w <= 0) key = null; }
  const again = [key, ...items.filter(x => isGoal(x.m) && x !== key).reverse()].filter(Boolean);
  if (again[0] && !ev.pens && (F || room(REP))) again[0].reps = 1;
  if (F) for (const x of again) if (room(REP)) x.reps = Math.max(x.reps, 1);
  for (const m of extras) { const live = LIVE[m.type] ?? (F ? 7.4 : 5.4); if (items.length < (F ? 16 : 9) && room(live)) items.push({ m, reps: 0, live, tail: F ? 1.9 : 1.5 }); }
  longest();
  // still short: replays of the other goals, of the near things, a second angle; the final then gets more open play
  const more = [...again, ...items.filter(x => !isGoal(x.m) && x.m.type !== "spell" && calmStart(x.m))];
  for (const n of [1, 2]) for (const x of more) if (x.reps < n && room(REP) && (n === 1 || F)) x.reps++;
  if (F) for (const min of [47, 71, 24, 84, 12]) if (sum() < o.least) items.push({ m: { type: "spell", min, side: items.length % 2 ? "att" : "def" }, reps: 0, live: Math.min(12, Math.max(8, o.least - sum())), tail: 0 });
  items.sort((a, b) => a.m.min - b.m.min);
  return { items, pens };
}
// the one goal of a short game: the man with a story, else the winner's last; after penalties the last kick (null)
export const oneGoal = (ev, hero) => { if (ev.pens) return null; const g = ev.moments.filter(isGoal), own = g.filter(m => (m.side === "att" ? ev.att : ev.def) === ev.winner);
  return (hero && g.filter(m => m.type === "goal" && m.name === hero.name).at(-1)) || own.at(-1) || g.at(-1) || null; };

// ---- every side a man has had, and the two men at the top of the scoring list, game by game (for the steal card and the
// corner of a celebration)
export function paths(run, clubs) {
  const at = clubs.map(c => c.squad.map(p => ({ k: p.name + "|" + p.from }))), way = {}, id = Object.fromEntries(clubs.map(c => [c.key, c.id]));
  const start = (name, from) => (way[name + "|" + from] ||= [id[from]]), move = (name, from, to) => { const w = start(name, from); if (w.at(-1) !== to) w.push(to); return w.slice(); };
  return run.events.map(ev => { const r = {};
    if (ev.wildcard?.won) for (const x of ev.wildcard.reclaimed) move(x.name, clubs[ev.wildcard.club].key, ev.wildcard.club);
    r.steals = ev.steals.map(s => move(s.name, s.from, ev.winner));
    if (ev.rebellion) for (const x of ev.rebellion.reclaimed) move(x.name, clubs[ev.rebellion.club].key, ev.rebellion.club);
    if (ev.window) for (const w of ev.window) move(w.name, w.from, w.club);
    return r; });
}
// the race: after each goal, the two men with the most, when the scorer is one of them and has three or more
export function race(tally, name) {
  const two = Object.values(tally).sort((a, b) => b.n - a.n || (b.name === name) - (a.name === name)).slice(0, 2);
  return two.length === 2 && two.some(x => x.name === name) && tally[name].n >= 3 && two[1].n >= 2 ? two.map(x => ({ ...x })) : null;
}

// ---- the games, as segments. k = what plan.mjs hands over: its lists, its add() and call(), its words
export function unevenGames(k, nLong) {
  const { run, clubs, snaps, N, add, call, first, short, sur, P: paceOf, phaseOf, unit, heroLine, slotOf, facts, rankOf, stretchFrom, homeBonus } = k, ev = g => run.events[g - 1];
  const pts = run.events.map((e, i) => pointsOf(e, clubs, rankOf, snaps[i])), tail = tailFrom(run), mid = pickLong(pts, tail, nLong); if (!mid) return null;
  const long = new Set([1, ...mid, ...Array.from({ length: N - tail + 1 }, (_, i) => tail + i)]), way = paths(run, clubs), told = clubs.map(() => 0), tally = {}, war = {}, heroes = new Set();
  const firstTwo = run.events.find(e => e.steals.length > 1)?.turn;   // the first giant-killer explains the rule on a card of its own
  // a line about a side: its two facts first, then what it has done in this war so far. One line only (a short game): the
  // attacker's fact, unless he has had both of his and the other side has not. Never chosen by who wins
  const won = clubs.map(() => 0), scored = clubs.map(() => 0), done = e => { won[e.winner]++; scored[e.att] += e.score[0]; scored[e.def] += e.score[1]; };
  const line = (id, record = true) => { const l = facts[id]?.[told[id]]; if (l) { told[id]++; return { club: id, text: l }; } return facts[id] && record && won[id] > 1 ? { club: id, text: `Beaten ${won[id]} ${unit}s, scored ${scored[id]} goals.` } : null; };
  const oneLine = e => line(e.att, false) || line(e.def, false) || line(e.att) || line(e.def);
  const tip = g => { const e = ev(g), sn = snaps[g - 1];
    return first("home", e.homeLand) ? { head: "HOME CROWD", body: `${short(e.def)} are at home: +${homeBonus} to their rating` }
      : first("stretch", Math.max(sn.landsAtt, sn.landsDef) >= stretchFrom) ? { head: "STRETCHED", body: `${stretchFrom} lands or more makes you weaker` } : null; };
  const goalsOf = (e, upto, had = 0) => { const sc = [0, 0]; for (const m of e.moments.filter(isGoal)) { sc[m.side === "att" ? 0 : 1]++; if (m === upto) break; } return sc; };
  // every goal counts for the race, shown or not
  const count = (e, m) => { if (m.type !== "goal") return null; war[m.name] = (war[m.name] || 0) + 1; (tally[m.name] ||= { name: m.name, n: 0 }).n++; tally[m.name].club = m.side === "att" ? e.att : e.def; return race(tally, m.name); };
  const names = e => `${short(e.att)} ${e.score.join("-")} ${short(e.def)}${e.pens ? ` (${e.pens.join("-")} on penalties)` : ""}`;
  const steals = g => ev(g).steals.map((s, i) => ({ ...s, way: way[g - 1].steals[i] }));

  const shortGames = gs => {   // one card, one goal each, one card of results
    const g0 = gs[0], ph = phaseOf(g0), P = paceOf(ph, g0), gs0 = { game: g0, phase: ph, group: gs }, e0 = ev(g0), n = gs.length, derby = sameClub(e0, clubs);
    if (e0.wildcard) { const tell = first("wildcard", true); add({ ...gs0, kind: "wild", dur: tell ? 5.5 : 4, label: `WILDCARD: ${short(e0.att)} comes back for its home city`, ...(tell && { explain: `A beaten ${unit} gets one shot at its home.` }) }); }
    add({ ...gs0, kind: "wheel", dur: n > 1 ? 0.55 + n * 0.72 : g0 <= 3 ? 2.2 : 1.2, label: `Wheel: ${gs.map(g => short(ev(g).att)).join(", then ")}` });
    let tp = null; for (const g of gs) tp ||= tip(g);   // one rule a card: a second one waits for its next game
    add({ ...gs0, kind: n === 1 ? "arrow" : "arrows", quiet: true, dur: Math.max(n === 1 ? 1.4 : 0.5 + n * 0.85, tp ? 3 : 0), ...(tp && { tip: tp }), label: gs.map(g => `${short(ev(g).att)} → ${short(ev(g).def)}`).join(" · ") });
    if (n > 1) add({ ...gs0, kind: "gcard", dur: 1.1 + n * 0.62, label: `Card: ${gs.map(g => `${short(ev(g).att)} v ${short(ev(g).def)}`).join(" · ")}` });
    gs.forEach((g, i) => { const e = ev(g), m = oneGoal(e, snaps[g - 1].hero), at = { game: g, phase: ph, group: gs };
      let r = null; for (const x of e.moments.filter(isGoal)) { const q = count(e, x); if (x === m) r = q; }
      const fact = oneLine(e), more = { facts: fact ? [fact] : null };   // on screen from the first frame until the ball is in: 3.5 s or more
      if (m) add({ ...at, kind: "slot3d", dur: 4.5, ...slotOf(e, m, goalsOf(e, m), { war: war[m.name] && countAt(e, m), tail: 0.85, reps: 0, race: r, ...more }) });
      else add({ ...at, kind: "slot3d", dur: 4.5, ...slotOf(e, null, e.pens, { kicks: 1, ...more }) }); });
    gs.forEach(g => done(ev(g)));
    const tell = n === 1 && g0 === firstTwo && first("giant", true);
    add({ ...gs0, kind: "verdict", games: gs, steals: gs.map(steals), dur: tell ? 4 : n === 1 ? 2.6 : 1.9 + n * 0.8, ...(tell && { tip: { head: "GIANT-KILLER", body: `Beat a far better side, steal two` } }),
      label: gs.map(g => `${names(ev(g))}: ${ev(g).loser != null ? short(ev(g).loser) + " out" : short(ev(g).winner) + " back"}${ev(g).steals.length ? `, ${ev(g).steals.map(s => s.name).join(" and ")} stolen` : ""}`).join(" · ") });
    aftermath(gs);
  };
  // a man's war goals when this goal goes in (later goals of the same game do not count yet)
  function countAt(e, m) { if (m.type !== "goal") return undefined; const later = e.moments.filter(x => x.type === "goal" && x.name === m.name); return war[m.name] - (later.length - 1 - later.indexOf(m)); }

  const longGame = g => {
    const e = ev(g), sn = snaps[g - 1], F = g === N, lastFew = !F && g >= tail, ph = phaseOf(g), P = paceOf(ph, g), at = { game: g, phase: ph }, A = short(e.att), D = short(e.def), derby = sameClub(e, clubs);
    if (e.wildcard) { const tell = first("wildcard", true); add({ ...at, kind: "wild", dur: tell ? 5.5 : 4, label: `WILDCARD: ${A} comes back for its home city`, ...(tell && { explain: `A beaten ${unit} gets one shot at its home.` }) }); }
    if (!F) add({ ...at, kind: "wheel", dur: g === 1 ? 3.4 : lastFew ? 2.2 : P.wheel, label: e.wildcard ? "Wheel lands on WILDCARD" : `Wheel: ${A} attacks` });
    const tp = tip(g);
    add({ ...at, kind: "arrow", dur: Math.max(g === 1 ? 2.6 : F ? 2.6 : lastFew ? 1.8 : 1.4, tp ? 3 : 0), ...(tp && { tip: tp }), label: `Arrow: ${A} → ${D}${e.homeLand ? " (home land)" : ""}` });
    add({ ...at, kind: "card", dur: g === 1 ? 2.6 : F ? 3.2 : 2.4, label: `Match card: ${A} v ${D} (${sn.landsAtt + sn.landsDef} lands at stake)` });
    if (F || g >= N - 2) for (const [side, who] of [["att", A], ["def", D]]) add({ ...at, kind: "lineup", side, dur: F ? 4.6 : 3, label: `Line-up: ${who}` });
    if (F) call("THE FINAL. Who wins it, and what's the score?", 13, "keep", at);
    else if (g > 1) call(e.wildcard ? `Wildcard! Can ${A} take its home back from ${D}?` : lastFew ? `${sn.alive.length} left. ${A} or ${D}? Who goes through?` : derby ? `CIVIL WAR. ${clubs[e.att].clubShort}: then or now? Who wins this?` : `${A} v ${D}: who wins this?`, lastFew ? 9 : 5.5, lastFew ? "keep" : "trim to 4 s, or cut", { ...at, tag: "long" });
    else call(`${A} or ${D}?`, 4, "trim to 3 s, or cut", { ...at, tag: "long" });
    // the match
    const extras = e.moments.filter(m => !isGoal(m) && m.type !== "shootout").sort((a, b) => k.rankExtra(a) - k.rankExtra(b) || a.min - b.min);
    const { items, pens } = football(e, extras, { final: F, secs: F ? 104 : g === 1 ? 24 : lastFew ? 44 : 40, least: F ? 102 : 0, piece: F ? 12 : lastFew ? 13 : 0 });
    // the two sides' lines go over the first two stretches of open play; when there is only one, both go there, one after the other
    const open = items.filter(x => calmStart(x.m)), said = [e.att, e.def].map(id => line(id)).filter(Boolean), both = said.length > 1 && (open.length === 1 || (open[0]?.live ?? 0) >= 12);
    if (!open.length) { if (pens) pens.facts = said; } else if (both) { open[0].facts = said; open[0].live = Math.max(open[0].live, 10.5); } else said.forEach((f, i) => { const x = open[i]; x.facts = [f]; x.live = Math.max(x.live, i ? 6.4 : 7.6); });
    let half = false, sc = [0, 0]; const goals = e.moments.filter(isGoal), lead = x => Math.sign(x[0] - x[1]);
    for (const x of items) { const m = x.m, before = lead(sc); let r = null;
      if (F && !half && m.min > 45 && x !== items[0]) { half = true; call(`Half time: ${A} ${sc[0]}-${sc[1]} ${D}. Who wins it from here?`, 9, "keep", { ...at, tag: "half-time" }); }
      if (isGoal(m)) { sc[m.side === "att" ? 0 : 1]++; r = count(e, m); }
      add({ ...at, kind: "slot3d", dur: x.live + x.reps * REP, ...slotOf(e, m, sc.slice(), { war: m.type === "goal" ? war[m.name] : undefined, tail: x.tail, reps: x.reps, rep: REP, race: r, facts: x.facts || null }) });
      if (F && isGoal(m) && (goals.length <= 3 || lead(sc) !== before || m === goals.at(-1))) add({ ...at, kind: "react", speak: true, dur: 4, label: "React", cut: "keep",
        prompt: `${sc[0]}-${sc[1]}. ${m.type === "ownGoal" ? "An own goal, in the final!" : war[m.name] >= 4 ? `${sur(m.name)} again: ${war[m.name]} goals in this war.` : `${sur(m.name)} scores.`} Your reaction.` }); }
    if (pens) add({ ...at, kind: "slot3d", dur: pens.pens * pens.each, ...slotOf(e, null, e.pens, { kicks: pens.pens, facts: pens.facts?.length ? pens.facts : null }) });
    // his face, then the result and the steal on one card
    const shock = g === 1 || e.upsetBy >= 6 || e.pens || e.wildcard || derby || (lastFew && e.score[0] + e.score[1] >= 4), key = sn.hero && sn.hero.name + (sn.hero.old || ""), named = key && !heroes.has(key) && !!heroes.add(key);
    if (!F && (shock || named)) add({ ...at, kind: "react", speak: true, dur: lastFew ? 6 : 4.5, label: "React", cut: "trim to what you said",
      prompt: `${g === 1 ? `The first ${unit} is gone.` : e.pens ? "Penalties!" : derby ? "Then or now: that's one answer." : e.upsetBy >= 6 ? "A giant just fell." : e.wildcard ? "The wildcard is done." : shock ? "What a game." : ""}${sn.hero ? " " + heroLine(sn.hero) : ""} Your reaction.`.trim() });
    done(e);
    if (F) { add({ ...at, kind: "result", dur: 5, label: `Result: ${names(e)}` }); return; }
    const tell = e.steals.length > 1 && first("giant", true);
    add({ ...at, kind: "verdict", games: [g], steals: [steals(g)], dur: tell ? 4.4 : g === 1 ? 4 : lastFew ? 3.6 : 3.1, ...(tell && { tip: { head: "GIANT-KILLER", body: `Beat a far better side, steal two` } }), label: `Result: ${names(e)}${e.steals.length ? `. ${short(e.winner)} steal ${e.steals.map(s => s.name).join(" and ")}` : ""}` });
    aftermath([g]);
  };
  // what comes after a card of results: the map only when it says something new (the first take, or an empire falls)
  function aftermath(gs) {
    const g = gs.at(-1), e = ev(g), ph = phaseOf(g), P = paceOf(ph, g), at = { game: g, phase: ph };
    for (const x of gs) { const q = ev(x), a = { ...at, game: x };
      if (q.wildcard?.reclaimed?.length) add({ ...a, kind: "reclaim", dur: 3.6, label: `${short(q.att)} takes back ${q.wildcard.reclaimed.length} stolen players` });
      if (x === 1 || q.landsTaken.length >= 4) add({ ...a, kind: "after", dur: x === 1 ? 2.6 : x >= N - 3 ? 3 : 2.4, label: `Board: ${q.landsTaken.length} land${q.landsTaken.length === 1 ? "" : "s"} to ${short(q.winner)} · ${q.alive} left` }); }
    if (gs.includes(1)) call("One down. Who wins the whole thing? Pick one club, and one dark horse.", 8, "trim to 6 s", { ...at, tag: "pre-war" });
    if (e.rebellion) { add({ ...at, kind: "rebel", dur: 5, ...(first("rebellion", true) && { explain: `${short(e.rebellion.club)} rise up inside a big empire. They take back their land and their stolen players.` }), label: `REBELLION: ${short(e.rebellion.club)} rises up against ${short(e.rebellion.from)}` });
      call(`${short(e.rebellion.club)} are back. Can they last?`, 6, "trim to 4 s", { ...at, tag: "rebellion" }); }
    if (e.window) {
      add({ ...at, kind: "windowIntro", dur: 4.6, label: `HALFWAY: transfer window, ${e.alive} ${unit}s left, weakest picks first` });
      call(`Halfway. Who's your favourite now? And who should the weakest ${unit} sign?`, 15, "trim to 10 s", { ...at, tag: "window" });
      const per = 7; for (let i = 0; i < e.window.length; i += per) add({ ...at, kind: "window", dur: 5.6, label: `Window picks ${i + 1}-${Math.min(e.window.length, i + per)}`, picks: e.window.slice(i, i + per) }); }
    if (e.window || gs.includes(10) || g === N - 1) add({ ...at, kind: "boot", dur: g === N - 1 ? 5 : 4, label: "Golden Boot so far" });
    if (e.alive === 8 && g < N - 1) call("8 clubs left. Rank them: who's winning this now?", 18, "trim to 12 s", { ...at, tag: "eight" });
  }

  let run2 = [];
  const flush = () => { groupShort(run2, run, clubs, g => g === firstTwo).forEach(shortGames); run2 = []; };
  for (let g = 1; g <= N; g++) if (long.has(g)) { flush(); longGame(g); } else run2.push(g);
  return { long: [...long], tail, points: pts };
}
