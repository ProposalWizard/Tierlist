// The whole video as a run sheet, built from a PRACTICE war (never the locked one).
// buildPlan(seed) -> { segments, snaps, run, clubs, summary }
// Every segment: { id, kind, game, t, dur, label, speak?, prompt?, cut?, slot3d?, draw }
// Pacing (Harry, 17 Dec 2026): quick cuts, every goal of every game; a small game shows goals only;
// big games get highlights (big goals, reds, very close misses, funny moments). Fast middle, slower as clubs drop out.
import { practiceWar } from "./war.mjs";
import { bestXI, RULES } from "../engine.mjs";
import { OPENING, theOpening, checkOpening } from "./opening.mjs";
import { loadFacts, cardLines, factsOf, readTime } from "./facts.mjs";
import { unevenGames, LONG } from "./uneven.mjs";

const NICE = {
  placed: "placed finish", power: "powered finish", tap_in: "tap-in", header: "header", diving_header: "diving header", volley: "volley",
  half_volley: "half-volley", chip: "chip", finesse: "curler", long_shot: "long shot", bicycle: "bicycle kick", penalty: "penalty",
  panenka: "Panenka penalty", free_kick: "free kick", worldie_50y: "50-yard worldie", spill: "keeper spills it in", through_legs: "through the keeper's legs",
  fumble_cross: "keeper fumbles a cross", deflection: "deflected own goal", back_pass_miss: "back-pass own goal", header_into_own_net: "headed own goal",
  keeper_palm_in: "keeper palms it in", fingertip_over: "fingertip save", low_dive: "low diving save", point_blank: "point-blank save",
  one_on_one_spread: "one-on-one save", double_save: "double save", post: "off the post", bar: "off the bar", post_and_out_along_line: "post, along the line, out",
  bar_down_not_in: "bar, down, not in", slide_clear: "sliding clearance off the line", header_clear: "headed off the line", overhead_hook: "hooked off the line",
  skied: "skies an open goal", wide_from_2_yards: "misses from 2 yards", fell_over: "falls over at the open goal", two_footed_slide: "two-footed slide",
  last_man_trip: "last-man trip", studs_up: "studs-up tackle", second_yellow: "second yellow", elbow: "elbow",
  offside: "offside", handball: "handball", foul_in_build_up: "a foul in the build-up", penalty_review: "the penalty",
  hamstring: "hamstring", ankle_knock: "ankle knock", head_clash: "clash of heads", cramp: "cramp", dead_leg: "dead leg",
  late_slide: "late slide", cynical_trip: "cynical trip", shirt_pull: "shirt pull", studs_on_ankle: "studs on the ankle", clipped_heels: "clips the heels",
};
const TYPE3D = { goal: "goal", ownGoal: "own goal", save: "big save", woodwork: "woodwork", offTheLine: "off the line", openGoalMiss: "open-goal miss", red: "red card", shootout: "shootout", var_check: "var", injury: "injury", yellow_bad_tackle: "yellow", spell: "open play" };
const sur = n => { const p = (n || "").split(" "); return p.length > 1 ? p.slice(1).join(" ") : n; };

// pace by phase. Numbers are seconds per screen.
function phaseOf(g, N, windowGame) {
  if (g === N) return "final";
  if (g >= N - 3) return "last";
  if (g <= 3) return "teach";
  if (g <= windowGame) return "quick";
  if (g <= windowGame + 7) return "middle";
  return "build";
}
// 17 Dec: tightened toward a cut every ~2.4 s outside the talk cards (Pazjor: 2.5 s World Cup, 3.0 s Past & Present;
// ours measured 2.63 s a screen). Board, card, result and steal holds come down most.
const PACE = {
  teach:  { wheel: 3.4, arrow: 2.6, card: 3.6, lineups: 0, goal: 3.6, other: 3.2, extras: 2, shootout: 10, result: 2.8, steal: 2.8, after: 2.1 },
  quick:  { wheel: 2, arrow: 1.4, card: 1.8, lineups: 0, goal: 2.2, smallGoal: 1.8, other: 2.2, extras: 1, shootout: 6, result: 1.6, steal: 1.6, after: 1.3 },
  middle: { wheel: 2.2, arrow: 1.6, card: 2.2, lineups: 0, goal: 2.6, other: 2.4, extras: 1, shootout: 8, result: 2, steal: 1.8, after: 1.5 },
  build:  { wheel: 2.5, arrow: 1.8, card: 2.7, lineups: 0, goal: 3, other: 2.8, extras: 3, shootout: 9, result: 2.4, steal: 2.2, after: 1.9 },
  last:   { wheel: 3.4, arrow: 2.6, card: 4.2, lineups: 3.6, goal: 5, other: 4.2, extras: 9, shootout: 14, result: 4, steal: 3.4, after: 3.2 },
  final:  { wheel: 0, arrow: 3.6, card: 6, lineups: 5, goal: 8, other: 6, extras: 9, shootout: 24, result: 7, steal: 0, after: 5 },
};
// the music under each part (our own tracks, public/star/music) and its tempo
export const MUSIC = { pre: { track: "01-turning-point", bpm: 86 }, teach: { track: "08-lobby", bpm: 92 }, quick: { track: "04-dribble", bpm: 103 },
  middle: { track: "10-good-spell", bpm: 118 }, build: { track: "02-working-it-out", bpm: 72 }, last: { track: "09-last-attack", bpm: 103 },
  final: { track: "11-final-boss", bpm: 92 }, end: { track: "03-winning", bpm: 103 } };
// a scorer with a story: his goal is against a club he was stolen from (either of its sides), or he has four or more in this war
function heroOf(ev, clubs, tally, stolen) {
  const same = (a, b) => a === b || (clubs[a].clubKey != null && clubs[a].clubKey === clubs[b].clubKey), out = [];
  for (const g of ev.scorers) if (!g.og && !out.some(h => h.name === g.name)) { const me = g.side === "att" ? ev.att : ev.def, opp = me === ev.att ? ev.def : ev.att;
    const ex = (stolen[g.name] || []).some(id => same(id, opp) && !same(me, opp)), n = tally[g.name].n;
    if (ex || n >= 4) out.push({ name: g.name, n, old: ex ? clubs[opp].clubShort || clubs[opp].short : null }); }
  return out.sort((a, b) => !!b.old - !!a.old || b.n - a.n)[0] || null;
}
const heroLine = h => (h.old ? `${sur(h.name)} scores against ${h.old}, the club he was stolen from.` : `${sur(h.name)} again: ${h.n} goals in this war.`);
// which non-goal moments a big game keeps when only a few fit: red first, then funny, then the rest by time
const rankExtra = m => (m.type === "red" ? 0 : m.funny ? 1 : m.type === "woodwork" || m.type === "offTheLine" ? 2 : 3);

// 17 Dec: the kick-off and full-time cards are gone by default (three stadium screens in a row read as one shot)
// 24 Dec: opening "new" = four spoken lines, then the wheel; "old" = 20 s of island, title, six rule pages, a 25 s YOUR CALL
// (IMP_OPENING=old, for anything filmed against a cut made before 24 Dec 2026)
// 25 Dec (breakdown of Pazjor's PL video, research/ref-breakdowns/D2.md): a war turns these on from its config (usePlan).
//   late:  the time goes to the end. Ordinary early games with a score two or more clear show one goal, the wheel is short
//          after game 5, and the final runs FINAL_MIN seconds or more, with a REACT after its goals and a question at half-time
//   facts: a file with two lines for each side, for the match card (facts.mjs)     unit: what one of them is called ("side")
//   uneven: a few games run long, picked by a rule, the rest are over in 8 seconds, two or three on one card (uneven.mjs)
export const OPTS = { kickoffCards: false, opening: OPENING, late: false, facts: null, unit: "club", uneven: false };
export const usePlan = o => Object.assign(OPTS, o);
export const dir3d = () => (OPTS.uneven ? "3d-u" : "3d");   // the uneven plan asks for other clips than the plan before it: they never share a folder
const LATE = { quick: { wheel: 1.17 }, middle: { wheel: 1.5 }, build: { wheel: 1.7 }, final: { card: 7, lineups: 6.5 } }, FINAL_MIN = 244, FINAL_EVEN = 150;
// a screen's length on the beat of the music under it
export const onBeat = s => { const beat = 60 / MUSIC[s.music].bpm, q = (beat > 0.75 ? beat / 2 : beat) / (s.kind === "open" ? 2 : 1);   // the spoken opening may cut on a half beat: a line needs its own length
  return +Math.max(q, Math.round(s.dur / q) * q).toFixed(3); };
export function buildPlan(seed = 5001) {
  if (!OPTS.uneven) return build(seed);
  // how many games run long: the number that brings the film nearest to the length aimed at (a derby gets a card of its own in the config: 4.5 s)
  const len = p => p.summary.total + 4.5 * p.run.events.filter(e => p.clubs[e.att].clubKey != null && p.clubs[e.att].clubKey === p.clubs[e.def].clubKey).length, off = p => Math.abs(len(p) - LONG.aim);
  const all = LONG.counts.map(n => build(seed, n)).filter(Boolean); if (!all.length) throw new Error("uneven: no set of long games fits this war");
  return all.reduce((a, b) => (off(b) < off(a) - 1e-9 ? b : a));
}
function build(seed, nLong = 0) {
  const opening = theOpening();
  const { run, clubs, adj, drama } = practiceWar(seed);
  const rankOf = []; run.initial.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).forEach(([, i], k) => rankOf[i] = k);
  const N = run.events.length, short = i => clubs[i].short;
  const windowGame = (run.events.find(e => e.window) || { turn: Math.round(N / 2) }).turn;
  // ---- board snapshots (the same replay as style/build-scene.mjs, plus wildcards and the window)
  const state = { owner: clubs.map((_, i) => i), squad: clubs.map(c => c.squad.map(p => ({ ...p }))), alive: clubs.map(() => true) };
  const lands = id => state.owner.filter(o => o === id).length;
  const snaps = [], tally = {}, boots = [], stolen = {};
  for (const ev of run.events) {
    const mine = state.owner.map((o, t) => o === ev.att ? t : -1).filter(t => t >= 0);
    const from = ev.wildcard ? ev.targetLand : mine.filter(t => adj[t].includes(ev.targetLand))[0] ?? mine[0];
    const xi = id => bestXI(state.squad[id], clubs[id].formation, clubs[id].picks).map(p => ({ name: p.name, ovr: p.ovr, pos: p.slot, slot: p.slot, from: p.from }));
    const risk = id => xi(id).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
    const snap = { game: ev.turn, n: ev.turn, owner: state.owner.slice(), alive: state.alive.map((a, i) => a ? i : -1).filter(i => i >= 0), att: ev.att, def: ev.def,
      targetLand: ev.targetLand, fromLand: from, homeLand: ev.homeLand, sA: ev.sA, sD: ev.sD, landsAtt: lands(ev.att), landsDef: lands(ev.def),
      riskAtt: risk(ev.att), riskDef: risk(ev.def), giant: Math.abs(ev.sA - ev.sD) >= RULES.giantKiller, xiAtt: xi(ev.att), xiDef: xi(ev.def),
      formAtt: clubs[ev.att].formation, formDef: clubs[ev.def].formation, coachAtt: clubs[ev.att].coach, coachDef: clubs[ev.def].coach, wildcard: !!ev.wildcard };
    snap.left = snap.alive.slice();   // who is in the count: a wildcard side is not, until it wins
    if (ev.wildcard) { snap.alive = [...new Set([...snap.alive, ev.att])]; }
    for (const t of ev.landsTaken) state.owner[t] = ev.winner;
    if (ev.loser != null) state.alive[ev.loser] = false;
    if (ev.wildcard?.won) { state.alive[ev.wildcard.club] = true; for (const r of ev.wildcard.reclaimed) { const i = state.squad[r.holder].findIndex(p => p.name === r.name); if (i >= 0) state.squad[ev.wildcard.club].push(...state.squad[r.holder].splice(i, 1)); } }
    for (const s of ev.steals) { const i = state.squad[ev.loser].findIndex(p => p.name === s.name && p.from === s.from); if (i >= 0) state.squad[ev.winner].push(...state.squad[ev.loser].splice(i, 1)); }
    if (ev.rebellion) { state.owner[ev.rebellion.club] = ev.rebellion.club; state.alive[ev.rebellion.club] = true;
      for (const r of ev.rebellion.reclaimed) { const i = state.squad[r.holder].findIndex(p => p.name === r.name); if (i >= 0) state.squad[ev.rebellion.club].push(...state.squad[r.holder].splice(i, 1)); } }
    if (ev.window) for (const w of ev.window) { for (const sq of state.squad) { const i = sq.findIndex(p => p.name === w.name && p.from === w.from); if (i >= 0) { state.squad[w.club].push(...sq.splice(i, 1)); break; } } }
    snap.ownerAfter = state.owner.slice(); snap.aliveAfter = state.alive.map((a, i) => a ? i : -1).filter(i => i >= 0);
    for (const g of ev.scorers) if (!g.og) { const k = g.name; tally[k] = tally[k] || { name: g.name, club: g.side === "att" ? ev.att : ev.def, n: 0 }; tally[k].n++; tally[k].club = g.side === "att" ? ev.att : ev.def; }
    boots.push(Object.values(tally).sort((a, b) => b.n - a.n).slice(0, 5).map(x => ({ ...x })));
    // the man to name on the REACT card: a scorer with four or more in this war, or one who scored against the side he came from
    snap.hero = OPTS.late ? heroOf(ev, clubs, tally, stolen) : null;
    for (const x of ev.steals) (stolen[x.name] ||= []).push(ev.loser);
    snaps.push(snap);
  }

  const factFile = loadFacts(OPTS.facts), lines = OPTS.uneven ? null : cardLines(run, clubs, factFile, OPTS.unit);   // uneven: the lines go over the first football, not on the card
  snaps.forEach((sn, i) => { sn.factAtt = lines?.[i].att ?? null; sn.factDef = lines?.[i].def ?? null; });

  // ---- segments
  const segs = []; let t = 0, bigCount = 0;
  const add = s => { s.t = +t.toFixed(2); s.dur = +s.dur.toFixed(2); t += s.dur; s.id = `s${String(segs.length).padStart(3, "0")}`; segs.push(s); return s; };
  const call = (prompt, dur, cut, extra = {}) => add({ kind: "call", speak: true, prompt, dur, cut, label: "YOUR CALL", ...extra });

  const fresh = OPTS.opening !== "old", once = new Set();
  // a detail rule, said on screen once: the first time it happens (true the first time it is asked for, then never again)
  const first = (rule, happened) => fresh && happened && !once.has(rule) && !!once.add(rule);
  if (fresh) {
    checkOpening(opening, clubs, adj);
    opening.lines.forEach((l, i) => add({ kind: "open", line: i, dur: l.dur, label: `Opening line ${i + 1}`, speak: true, prompt: l.say, cut: "keep", separate: "before" }));
  } else {
    // 17 Dec: no teaser (Pazjor has none, and a teaser risks a spoiler). Harry's premise line over a slow push across the island.
    add({ kind: "cold", dur: 20, label: "Opening: your premise line over the island", speak: true, prompt: "(recorded BEFORE, see guide) The premise, about 20 s: 36 Champions League clubs, one island. Spin the wheel, attack a neighbour, winner takes the land, loser is out. Last club standing wins. Then the question: who do you think survives?", cut: "keep", separate: "before" });
    add({ kind: "title", dur: 4, label: "Title: Champions League Imperialism" });
    const RULE_PAGES = [
      ["THE ISLAND", "36 Champions League clubs. Each one owns its home city.", "board"],
      ["THE WHEEL", "The wheel picks who attacks. The arrow picks who they attack.", "wheel"],
      ["ONE MATCH", "One game decides it. The winner takes every land the loser had.", "card"],
      ["STEAL A PLAYER", "The winner steals the loser's best player. Beat a side far better than you: steal two.", "steal"],
      ["THE TWISTS", "Home crowd +2. Big empires get stretched. Rebellions. Knocked-out clubs can come back once (wildcard). A transfer window at 18 clubs.", "board"],
      ["LAST CLUB STANDING", "Keep going until one club owns the whole island.", "board"],
    ];
    for (const [h, b, bg] of RULE_PAGES) add({ kind: "rule", dur: 11, label: `Rules: ${h}`, head: h, body: b, bg, speak: true, prompt: "(voice-over recorded BEFORE) read this rule", separate: "before", cut: "keep" });
    call("Before a ball is kicked: who wins the whole thing? Pick one club, and one dark horse.", 25, "trim to 15 s", { tag: "pre-war" });
  }

  // one 3D slot: what happens in it, and what the camera and the score board need to know (m = null: the shootout)
  const slotOf = (ev, m, score, o = {}) => { const g = ev.turn, isGoal = m && (m.type === "goal" || m.type === "ownGoal"), who = m?.name ? sur(m.name) : "";
    if (!m) return { label: `3D: penalty shootout ${ev.pens.join("-")}`, slot3d: { type: "shootout", what: "shootout", score: ev.pens, club: ev.winner, key: `${g}|shootout`, ...o } };
    const desc = m.type === "spell" ? "open play" : m.type === "var_check" ? `VAR checks ${who}'s goal for ${NICE[m.check] || m.check}: it stands` : m.type === "injury" ? `${who} down injured (${NICE[m.finish] || m.finish}), ${m.outcome === "limps_off" ? "limps off" : "plays on"}`
      : m.type === "yellow_bad_tackle" ? `${who} booked (${NICE[m.finish] || m.finish}${m.on ? ` on ${sur(m.on)}` : ""})` : m.type === "red" ? `${who} sent off (${NICE[m.finish] || m.finish})` : m.type === "save" ? `${sur(m.by || "keeper")} denies ${who} (${NICE[m.finish] || m.finish})`
      : m.type === "offTheLine" ? `${sur(m.by || "defender")} clears ${who}'s shot (${NICE[m.finish] || m.finish})` : `${who}: ${NICE[m.finish] || m.finish}${m.foot && m.foot !== "head" && isGoal ? `, ${m.foot} foot` : ""}`;
    return { label: `3D: ${desc}, ${m.min}'`, slot3d: { type: m.type, what: TYPE3D[m.type], name: m.name, finish: m.finish, foot: m.foot, buildUp: m.buildUp, passes: m.passes, check: m.check, outcome: m.outcome, on: m.on,
      min: m.min, side: m.side, club: m.side === "att" ? ev.att : ev.def, score, key: `${g}|${m.type}|${m.min}|${m.name}`, ...o } }; };
  let uneven = null;
  if (nLong) { uneven = unevenGames({ run, clubs, snaps, N, add, call, first, short, sur, unit: OPTS.unit, heroLine, slotOf, rankOf, rankExtra, stretchFrom: RULES.overstretchFrom, homeBonus: RULES.homeBonus,
      facts: clubs.map(c => factsOf(factFile, c)), phaseOf: g => phaseOf(g, N, windowGame), P: (ph, g) => (g > 1 ? { ...PACE[ph], ...LATE[ph] } : PACE[ph]) }, nLong); if (!uneven) return null; }
  const heroes = new Set(), war = {};   // every scorer's goals so far, counted goal by goal (a goal that is not shown still counts)
  for (const ev of nLong ? [] : run.events) {
    const g = ev.turn, ph = phaseOf(g, N, windowGame), late = OPTS.late, P = late && g > 5 && !ev.wildcard ? { ...PACE[ph], ...LATE[ph] } : PACE[ph], sn = snaps[g - 1];
    const A = short(ev.att), D = short(ev.def);
    // big game (our own rule; Harry 17 Dec: the engine's top-12 rule fired 37 of 39 times). A small side is outside the
    // top 8 at the start and holds 3 lands or fewer. Small v small (no wildcard, not the last 4 games) shows goals only.
    const smallSide = (id, l) => rankOf[id] >= 8 && l <= 3;
    const big = !(smallSide(ev.att, sn.landsAtt) && smallSide(ev.def, sn.landsDef)) || !!ev.wildcard || ph === "last" || ph === "final";
    const gs = { game: g, phase: ph };
    if (ev.wildcard) { const tell = first("wildcard", true);
      add({ ...gs, kind: "wild", dur: tell ? 5.5 : ph === "quick" ? 4 : 5, label: `WILDCARD: ${A} comes back for its home city`, ...(tell && { explain: `A beaten ${OPTS.unit} gets one shot at its home.` }) }); }
    if (ph !== "final") add({ ...gs, kind: "wheel", dur: P.wheel, label: ev.wildcard ? `Wheel lands on WILDCARD` : `Wheel: ${A} attacks` });
    const stretched = Math.max(sn.landsAtt, sn.landsDef) >= RULES.overstretchFrom;
    const tip = first("home", ev.homeLand) ? { head: "HOME CROWD", body: `${D} are at home: +${RULES.homeBonus} to their rating` }
      : first("stretch", stretched) ? { head: "STRETCHED", body: `${RULES.overstretchFrom} lands or more makes you weaker` } : null;
    add({ ...gs, kind: "arrow", dur: tip ? Math.max(P.arrow, 3) : P.arrow, ...(tip && { tip }), label: `Arrow: ${A} → ${D}${ev.homeLand ? " (home land)" : ""}` });
    // YOUR CALL before the result: which games get one
    const top8 = id => rankOf[id] < 8, bothBig = top8(ev.att) && top8(ev.def);
    const preCall = ph === "teach" ? g === 1 : ph === "quick" ? (bothBig || ev.wildcard) : ph === "middle" ? g % 3 === 0 || ev.wildcard : ph === "build" ? g % 2 === 0 || ev.wildcard : ph !== "final";
    add({ ...gs, kind: "card", dur: sn.factAtt || sn.factDef ? Math.max(P.card + 2.5, readTime([sn.factAtt, sn.factDef])) : P.card, label: `Match card: ${A} v ${D} (${sn.landsAtt + sn.landsDef} lands at stake)` });
    if (P.lineups) { add({ ...gs, kind: "lineup", side: "att", dur: P.lineups, label: `Line-up: ${A}` }); add({ ...gs, kind: "lineup", side: "def", dur: P.lineups, label: `Line-up: ${D}` }); }
    if (ph === "final") call("THE FINAL. Who wins it, and what's the score?", 30, "keep", gs);
    else if (preCall) call(ev.wildcard ? `Wildcard! Can ${A} take its home back from ${D}?` : ph === "last" ? `${sn.alive.length} left. ${A} or ${D}? Who goes through?` : `${A} v ${D}: who wins this?`, ph === "last" ? 12 : ph === "build" ? 7 : 5, ph === "last" ? "keep" : "trim to 4 s, or cut", gs);
    if (OPTS.kickoffCards) add({ ...gs, kind: "kickoff", dur: ph === "quick" ? 0.6 : ph === "final" ? 3 : 1, label: "Kick-off: scoreboard 0-0" });
    // match moments: every goal; big games add extras
    if (big) bigCount++;
    const goals = ev.moments.filter(m => m.type === "goal" || m.type === "ownGoal");
    let extras = big ? ev.moments.filter(m => !["goal", "ownGoal", "shootout"].includes(m.type)) : [];
    extras = extras.slice().sort((a, b) => rankExtra(a) - rankExtra(b) || a.min - b.min).slice(0, P.extras);
    let shown = [...goals, ...extras].sort((a, b) => a.min - b.min);
    // an ordinary early game that was never close: the goal that says it (the hero's, else the winner's last)
    const derby = clubs[ev.att].clubKey != null && clubs[ev.att].clubKey === clubs[ev.def].clubKey, plain = late && ["quick", "middle"].includes(ph) && !ev.wildcard && !ev.pens && !derby && ev.upsetBy < 6 && Math.abs(ev.score[0] - ev.score[1]) >= 2;
    if (plain) { const own = goals.filter(m => (m.side === "att" ? ev.att : ev.def) === ev.winner), one = goals.filter(m => sn.hero && m.name === sn.hero.name && m.type === "goal").at(-1) || own.at(-1) || goals.at(-1); shown = one ? [one] : shown; }
    let sc = [0, 0], half = false;
    const F = late && ph === "final", lead = x => Math.sign(x[0] - x[1]);
    for (const m of plain ? goals : shown) {
      if (F && !half && m.min > 45 && m !== shown[0]) { half = true; call(`Half time: ${A} ${sc[0]}-${sc[1]} ${D}. Who wins it from here?`, 18, "keep", { ...gs, tag: "half-time" }); }
      const before = lead(sc);
      if (m.type === "goal") sc[m.side === "att" ? 0 : 1]++;
      if (m.type === "ownGoal") sc[m.side === "att" ? 0 : 1]++;
      const isGoal = m.type === "goal" || m.type === "ownGoal";
      if (m.type === "goal") war[m.name] = (war[m.name] || 0) + 1;
      if (!shown.includes(m)) continue;   // not shown, but it counts on the score board
      const dur = isGoal ? (!big && P.smallGoal ? P.smallGoal : P.goal) : m.type === "var_check" ? 6 : m.type === "red" ? Math.max(4.5, P.other) : P.other;   // VAR: the review and the signal need 6 s   // a red needs time for the card to show
      const who = m.name ? sur(m.name) : "";
      add({ ...gs, kind: "slot3d", dur, ...slotOf(ev, m, sc.slice(), { replay: ph === "last" || ph === "final", ...(m.type === "goal" && { war: war[m.name] }) }) });
      // the final: his face after its goals (all of them up to four; in a wild one, those that change who is ahead, and the last)
      if (F && isGoal && (goals.length <= 4 || lead(sc) !== before || m === goals.at(-1))) add({ ...gs, kind: "react", speak: true, dur: 5, label: "React", cut: "keep",
        prompt: `${sc[0]}-${sc[1]}. ${m.type === "ownGoal" ? "An own goal, in the final!" : war[m.name] >= 4 ? `${who} again: ${war[m.name]} goals in this war.` : `${who} scores.`} Your reaction.` });
    }
    if (OPTS.kickoffCards) add({ ...gs, kind: "fulltime", dur: ph === "quick" ? 0.8 : 1.2, label: `Full time ${ev.score.join("-")}` });
    if (ev.pens) add({ ...gs, kind: "slot3d", dur: P.shootout, ...slotOf(ev, null, ev.pens) });
    add({ ...gs, kind: "result", dur: P.result, label: `Result: ${short(ev.winner)} win${ev.pens ? " on penalties" : ""}${ev.loser != null ? `, ${short(ev.loser)} out` : ""}` });
    // full-screen face moments (agreed list): the first knock-out, every giant that falls, penalties, a wildcard, big last games
    const shock = g === 1 || ev.upsetBy >= 6 || ev.pens || ev.wildcard || (ph === "last" && ev.score[0] + ev.score[1] >= 4);
    const named = sn.hero && !heroes.has(sn.hero.name + (sn.hero.old || "")) && !!heroes.add(sn.hero.name + (sn.hero.old || ""));   // the first time a man gets a line, he gets a REACT card of his own if the game has none
    if (!shock && named && ph !== "final") add({ ...gs, kind: "react", speak: true, dur: 4, label: "React", prompt: `${heroLine(sn.hero)} Your reaction.`, cut: "trim to what you said" });
    if (shock && ph !== "final") add({ ...gs, kind: "react", speak: true, dur: ph === "quick" ? 4 : ph === "last" ? 7 : 5, label: "React", prompt: `${g === 1 ? `The first ${OPTS.unit} is gone.` : ev.pens ? "Penalties!" : ev.upsetBy >= 6 ? "A giant just fell." : ev.wildcard ? "The wildcard is done." : "What a game."}${sn.hero ? " " + heroLine(sn.hero) : ""} Your reaction.`, cut: "trim to what you said" });
    const giant = first("giant", ev.steals.length > 1);
    for (const [k, s] of F ? [] : ev.steals.entries()) add({ ...gs, kind: "steal", ...(giant && !k && { tip: { head: "GIANT-KILLER", body: `Beat a far better side, steal two: ${s.name} first` } }), dur: giant && !k ? Math.max(3.4, P.steal) : k ? Math.max(1.4, P.steal * 0.6) : P.steal, label: `Steal: ${short(ev.winner)} take ${s.name} from ${short(ev.loser)}`, steal: s });
    if (ev.wildcard?.reclaimed?.length) add({ ...gs, kind: "reclaim", dur: 4, label: `${A} takes back ${ev.wildcard.reclaimed.length} stolen players` });
    if (ph !== "final") add({ ...gs, kind: "after", dur: P.after, label: `Board: ${ev.landsTaken.length} land${ev.landsTaken.length === 1 ? "" : "s"} to ${short(ev.winner)} · ${ev.alive} clubs left` });
    if (g === 1 && fresh) call("One down. Who wins the whole thing? Pick one club, and one dark horse.", 8, "trim to 6 s", { ...gs, tag: "pre-war" });
    if (ev.rebellion) { add({ ...gs, kind: "rebel", dur: 6, ...(first("rebellion", true) && { explain: `${short(ev.rebellion.club)} rise up inside a big empire. They take back their land and their stolen players.` }), label: `REBELLION: ${short(ev.rebellion.club)} rises up against ${short(ev.rebellion.from)}` });
      call(`${short(ev.rebellion.club)} are back. Can they last?`, 8, "trim to 5 s", gs); }
    if (ev.window) {
      add({ ...gs, kind: "windowIntro", dur: 5, label: `HALFWAY: transfer window, ${ev.alive} clubs left, weakest picks first` });
      call(`Halfway. Who's your favourite now? And who should the weakest ${OPTS.unit} sign?`, 18, "trim to 10 s", gs);
      const per = 6; for (let i = 0; i < ev.window.length; i += per) add({ ...gs, kind: "window", dur: 7, label: `Window picks ${i + 1}-${Math.min(ev.window.length, i + per)}`, picks: ev.window.slice(i, i + per) });
      add({ ...gs, kind: "boot", dur: 4, label: "Golden Boot so far" });
    }
    if ([10, 30].includes(g)) add({ ...gs, kind: "boot", dur: 4, label: "Golden Boot so far" });
    if (ev.alive === 8 && ph !== "final") call("8 clubs left. Rank them: who's winning this now?", 20, "trim to 12 s", gs);
    if (g === N - 1) { add({ ...gs, kind: "boot", dur: 5, label: "Golden Boot before the final" }); }
  }
  // the final gets its time (FINAL_MIN from its arrow to the end of his reaction to the winner): what it is short of goes to
  // the question at half-time, the prediction, the two line-ups and the last reaction, in that order, each up to its limit
  const stretch = () => { if (!OPTS.late) return; const fs = segs.filter(s => s.game === N), sum = () => segs.filter(s => s.game === N && s.kind !== "recap" && s.kind !== "boot").reduce((a, s) => a + s.dur, 0);
    for (const [test, max] of [[s => s.tag === "half-time", 28], [s => s.kind === "call" && !s.tag, 38], [s => s.kind === "lineup", 9], [s => s.tag === "winner", 40]]) for (const s of fs.filter(test)) { const need = (nLong ? FINAL_EVEN : FINAL_MIN) - sum(); if (need > 0) s.dur = Math.min(max, s.dur + need); } };
  const fin = run.events.at(-1);
  add({ game: N, kind: "winner", dur: 10, label: `WINNER: ${short(run.champion)}` });
  call("They've done it. Your reaction.", 30, "keep (the best bit)", { game: N, tag: "winner" });
  stretch();
  add({ game: N, kind: "recap", dur: 14, label: "Recap: the island game by game (fast replay of the board)" });
  add({ game: N, kind: "boot", dur: 6, label: "Final Golden Boot" });
  add({ kind: "outro", dur: 40, speak: true, label: "Outro: your verdict + what next", prompt: "(recorded AFTER) Your verdict, best moment, who you'd have bet on, what we do next.", separate: "after", cut: "keep" });
  add({ kind: "end", dur: 8, label: "End card" });

  // two goals by one man in one minute: the second one gets a key (and a clip) of its own
  if (nLong) { const seenKey = {}; for (const s of segs) if (s.slot3d) { const k = s.slot3d.key, n = seenKey[k] = (seenKey[k] || 0) + 1; if (n > 1) { s.slot3d.nth = n; s.slot3d.key = `${k}#${n}`; } } }

  // ---- cut on the beat: each screen's length snaps to the beat of the music under it (mix.py plays one of our own
  // tracks per part, from that part's first cut, so every cut lands on a beat). Tempos from tools/game-music/cues_all.py.
  let seen = false;
  for (const s of segs) { if (s.game) seen = true;
    s.music = ["winner", "recap", "outro", "end"].includes(s.kind) || s.tag === "winner" ? "end" : s.phase || (seen ? "end" : "pre");
    s.dur = onBeat(s); }
  t = 0; for (const s of segs) { s.t = +t.toFixed(3); t += s.dur; }
  const speak = segs.filter(s => s.speak);
  const live = speak.filter(s => !s.separate), sep = speak.filter(s => s.separate);
  const slot3d = segs.filter(s => s.kind === "slot3d");
  const byType = {}; for (const s of slot3d) byType[s.slot3d.what] = (byType[s.slot3d.what] || 0) + 1;
  const summary = { seed, drama, games: N, bigGames: bigCount, champion: "PRACTICE ONLY", total: +t.toFixed(1), totalMin: `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`,
    segments: segs.length, speakingLive: live.length, liveTalk: +live.reduce((a, s) => a + s.dur, 0).toFixed(1), separate: sep.length, separateTalk: +sep.reduce((a, s) => a + s.dur, 0).toFixed(1),
    cuttable: +speak.filter(s => /trim|cut/.test(s.cut || "")).reduce((a, s) => a + s.dur, 0).toFixed(1),
    slot3d: slot3d.length, slot3dSeconds: +slot3d.reduce((a, s) => a + s.dur, 0).toFixed(1), slot3dByType: byType,
    phases: Object.fromEntries(["teach", "quick", "middle", "build", "last", "final"].map(p => { const ss = segs.filter(s => s.phase === p); return [p, ss.length ? `${fmt(ss[0].t)}-${fmt(ss.at(-1).t + ss.at(-1).dur)}` : "-"]; })) };
  return { segments: segs, snaps, boots, run, clubs, summary, ...(uneven && { uneven }) };
}
export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
