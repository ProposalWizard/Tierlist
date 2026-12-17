// The whole video as a run sheet, built from a PRACTICE war (never the locked one).
// buildPlan(seed) -> { segments, snaps, run, clubs, summary }
// Every segment: { id, kind, game, t, dur, label, speak?, prompt?, cut?, slot3d?, draw }
// Pacing (Harry, 17 Dec 2026): quick cuts, every goal of every game; a small game shows goals only;
// big games get highlights (big goals, reds, very close misses, funny moments). Fast middle, slower as clubs drop out.
import { practiceWar } from "./war.mjs";
import { bestXI, RULES } from "../engine.mjs";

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
};
const TYPE3D = { goal: "goal", ownGoal: "own goal", save: "big save", woodwork: "woodwork", offTheLine: "off the line", openGoalMiss: "open-goal miss", red: "red card", shootout: "shootout" };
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
const PACE = {
  teach:  { wheel: 4, arrow: 3, card: 4.5, lineups: 0, goal: 4, other: 3.5, extras: 2, shootout: 10, result: 3.5, steal: 3.5, after: 2.5 },
  quick:  { wheel: 2, arrow: 1.4, card: 2, lineups: 0, goal: 2.2, smallGoal: 1.8, other: 2.2, extras: 1, shootout: 6, result: 1.8, steal: 1.8, after: 1.4 },
  middle: { wheel: 2.4, arrow: 1.8, card: 2.6, lineups: 0, goal: 2.8, other: 2.6, extras: 1, shootout: 8, result: 2.4, steal: 2.2, after: 1.8 },
  build:  { wheel: 3, arrow: 2.2, card: 3.4, lineups: 0, goal: 3.6, other: 3.2, extras: 3, shootout: 10, result: 3.2, steal: 3, after: 2.6 },
  last:   { wheel: 4, arrow: 3, card: 5, lineups: 4, goal: 5.5, other: 4.5, extras: 9, shootout: 14, result: 5, steal: 4.2, after: 4 },
  final:  { wheel: 0, arrow: 4, card: 7, lineups: 6, goal: 8, other: 6, extras: 9, shootout: 24, result: 8, steal: 0, after: 6 },
};
// which non-goal moments a big game keeps when only a few fit: red first, then funny, then the rest by time
const rankExtra = m => (m.type === "red" ? 0 : m.funny ? 1 : m.type === "woodwork" || m.type === "offTheLine" ? 2 : 3);

export function buildPlan(seed = 5001) {
  const { run, clubs, adj, drama } = practiceWar(seed);
  const rankOf = []; run.initial.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).forEach(([, i], k) => rankOf[i] = k);
  const N = run.events.length, short = i => clubs[i].short;
  const windowGame = (run.events.find(e => e.window) || { turn: Math.round(N / 2) }).turn;
  // ---- board snapshots (the same replay as style/build-scene.mjs, plus wildcards and the window)
  const state = { owner: clubs.map((_, i) => i), squad: clubs.map(c => c.squad.map(p => ({ ...p }))), alive: clubs.map(() => true) };
  const lands = id => state.owner.filter(o => o === id).length;
  const snaps = [], tally = {}, boots = [];
  for (const ev of run.events) {
    const mine = state.owner.map((o, t) => o === ev.att ? t : -1).filter(t => t >= 0);
    const from = ev.wildcard ? ev.targetLand : mine.filter(t => adj[t].includes(ev.targetLand))[0] ?? mine[0];
    const xi = id => bestXI(state.squad[id], clubs[id].formation, clubs[id].picks).map(p => ({ name: p.name, ovr: p.ovr, pos: p.slot, slot: p.slot, from: p.from }));
    const risk = id => xi(id).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
    const snap = { game: ev.turn, n: ev.turn, owner: state.owner.slice(), alive: state.alive.map((a, i) => a ? i : -1).filter(i => i >= 0), att: ev.att, def: ev.def,
      targetLand: ev.targetLand, fromLand: from, homeLand: ev.homeLand, sA: ev.sA, sD: ev.sD, landsAtt: lands(ev.att), landsDef: lands(ev.def),
      riskAtt: risk(ev.att), riskDef: risk(ev.def), giant: Math.abs(ev.sA - ev.sD) >= RULES.giantKiller, xiAtt: xi(ev.att), xiDef: xi(ev.def),
      formAtt: clubs[ev.att].formation, formDef: clubs[ev.def].formation, coachAtt: clubs[ev.att].coach, coachDef: clubs[ev.def].coach, wildcard: !!ev.wildcard };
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
    snaps.push(snap);
  }

  // ---- segments
  const segs = []; let t = 0;
  const add = s => { s.t = +t.toFixed(2); s.dur = +s.dur.toFixed(2); t += s.dur; s.id = `s${String(segs.length).padStart(3, "0")}`; segs.push(s); return s; };
  const call = (prompt, dur, cut, extra = {}) => add({ kind: "call", speak: true, prompt, dur, cut, label: "YOUR CALL", ...extra });

  add({ kind: "cold", dur: 22, label: "Cold open: 20 s teaser + your hook line", speak: true, prompt: "(recorded BEFORE, see guide) Hook: 36 clubs, one island, one survives.", cut: "made in the edit", separate: "before" });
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

  for (const ev of run.events) {
    const g = ev.turn, ph = phaseOf(g, N, windowGame), P = PACE[ph], sn = snaps[g - 1];
    const A = short(ev.att), D = short(ev.def), big = ev.bigGame;
    const gs = { game: g, phase: ph };
    if (ev.wildcard) add({ ...gs, kind: "wild", dur: ph === "quick" ? 4 : 5, label: `WILDCARD: ${A} comes back for its home city`, });
    if (ph !== "final") add({ ...gs, kind: "wheel", dur: P.wheel, label: ev.wildcard ? `Wheel lands on WILDCARD` : `Wheel: ${A} attacks` });
    add({ ...gs, kind: "arrow", dur: P.arrow, label: `Arrow: ${A} → ${D}${ev.homeLand ? " (home land)" : ""}` });
    // YOUR CALL before the result: which games get one
    const top8 = id => rankOf[id] < 8, bothBig = top8(ev.att) && top8(ev.def);
    const preCall = ph === "teach" ? g === 1 : ph === "quick" ? (bothBig || ev.wildcard) : ph === "middle" ? g % 3 === 0 || ev.wildcard : ph === "build" ? g % 2 === 0 || ev.wildcard : ph !== "final";
    add({ ...gs, kind: "card", dur: P.card, label: `Match card: ${A} v ${D} (${sn.landsAtt + sn.landsDef} lands at stake)` });
    if (P.lineups) { add({ ...gs, kind: "lineup", side: "att", dur: P.lineups, label: `Line-up: ${A}` }); add({ ...gs, kind: "lineup", side: "def", dur: P.lineups, label: `Line-up: ${D}` }); }
    if (ph === "final") call("THE FINAL. Who wins it, and what's the score?", 30, "keep", gs);
    else if (preCall) call(ev.wildcard ? `Wildcard! Can ${A} take its home back from ${D}?` : ph === "last" ? `${sn.alive.length} left. ${A} or ${D}? Who goes through?` : `${A} v ${D}: who wins this?`, ph === "last" ? 12 : ph === "build" ? 7 : 5, ph === "last" ? "keep" : "trim to 4 s, or cut", gs);
    add({ ...gs, kind: "kickoff", dur: ph === "quick" ? 0.6 : ph === "final" ? 3 : 1, label: "Kick-off: scoreboard 0-0" });
    // match moments: every goal; big games add extras
    const goals = ev.moments.filter(m => m.type === "goal" || m.type === "ownGoal");
    let extras = big ? ev.moments.filter(m => !["goal", "ownGoal", "shootout"].includes(m.type)) : [];
    extras = extras.slice().sort((a, b) => rankExtra(a) - rankExtra(b) || a.min - b.min).slice(0, P.extras);
    const shown = [...goals, ...extras].sort((a, b) => a.min - b.min);
    let sc = [0, 0];
    for (const m of shown) {
      if (m.type === "goal") sc[m.side === "att" ? 0 : 1]++;
      if (m.type === "ownGoal") sc[m.side === "att" ? 0 : 1]++;
      const isGoal = m.type === "goal" || m.type === "ownGoal";
      const dur = isGoal ? (!big && P.smallGoal ? P.smallGoal : P.goal) : P.other;
      const who = m.name ? sur(m.name) : "";
      const desc = m.type === "red" ? `${who} sent off (${NICE[m.finish] || m.finish})` : m.type === "save" ? `${sur(m.by || "keeper")} denies ${who} (${NICE[m.finish] || m.finish})`
        : m.type === "offTheLine" ? `${sur(m.by || "defender")} clears ${who}'s shot (${NICE[m.finish] || m.finish})` : `${who}: ${NICE[m.finish] || m.finish}${m.foot && m.foot !== "head" && isGoal ? `, ${m.foot} foot` : ""}`;
      add({ ...gs, kind: "slot3d", dur, label: `3D: ${desc}, ${m.min}'`, slot3d: { type: m.type, what: TYPE3D[m.type], name: m.name, finish: m.finish, foot: m.foot, buildUp: m.buildUp, passes: m.passes,
        min: m.min, side: m.side, club: m.side === "att" ? ev.att : ev.def, score: sc.slice(), replay: ph === "last" || ph === "final", key: `${g}|${m.type}|${m.min}|${m.name}` } });
    }
    add({ ...gs, kind: "fulltime", dur: ph === "quick" ? 0.8 : 1.2, label: `Full time ${ev.score.join("-")}` });
    if (ev.pens) add({ ...gs, kind: "slot3d", dur: P.shootout, label: `3D: penalty shootout ${ev.pens.join("-")}`, slot3d: { type: "shootout", what: "shootout", score: ev.pens, club: ev.winner, key: `${g}|shootout` } });
    add({ ...gs, kind: "result", dur: P.result, label: `Result: ${short(ev.winner)} win${ev.pens ? " on penalties" : ""}${ev.loser != null ? `, ${short(ev.loser)} out` : ""}` });
    const shock = ev.upsetBy >= 6 || ev.pens || ev.wildcard || (ph === "last" && ev.score[0] + ev.score[1] >= 4);
    if (shock && ph !== "final") add({ ...gs, kind: "react", speak: true, dur: ph === "quick" ? 4 : ph === "last" ? 7 : 5, label: "React", prompt: ev.pens ? "Penalties! Your reaction." : ev.upsetBy >= 6 ? "A giant just fell. Your reaction." : ev.wildcard ? "The wildcard is done. Your reaction." : "What a game. Your reaction.", cut: "trim to what you said" });
    for (const [k, s] of ev.steals.entries()) add({ ...gs, kind: "steal", dur: k ? Math.max(1.4, P.steal * 0.6) : P.steal, label: `Steal: ${short(ev.winner)} take ${s.name} from ${short(ev.loser)}`, steal: s });
    if (ev.wildcard?.reclaimed?.length) add({ ...gs, kind: "reclaim", dur: 4, label: `${A} takes back ${ev.wildcard.reclaimed.length} stolen players` });
    if (ph !== "final") add({ ...gs, kind: "after", dur: P.after, label: `Board: ${ev.landsTaken.length} land${ev.landsTaken.length === 1 ? "" : "s"} to ${short(ev.winner)} · ${ev.alive} clubs left` });
    if (ev.rebellion) { add({ ...gs, kind: "rebel", dur: 6, label: `REBELLION: ${short(ev.rebellion.club)} rises up against ${short(ev.rebellion.from)}` });
      call(`${short(ev.rebellion.club)} are back. Can they last?`, 8, "trim to 5 s", gs); }
    if (ev.window) {
      add({ ...gs, kind: "windowIntro", dur: 5, label: `HALFWAY: transfer window, ${ev.alive} clubs left, weakest picks first` });
      call("Halfway. Who's your favourite now? And who should the weakest club sign?", 18, "trim to 10 s", gs);
      const per = 6; for (let i = 0; i < ev.window.length; i += per) add({ ...gs, kind: "window", dur: 7, label: `Window picks ${i + 1}-${Math.min(ev.window.length, i + per)}`, picks: ev.window.slice(i, i + per) });
      add({ ...gs, kind: "boot", dur: 4, label: "Golden Boot so far" });
    }
    if ([10, 30].includes(g)) add({ ...gs, kind: "boot", dur: 4, label: "Golden Boot so far" });
    if (ev.alive === 8 && ph !== "final") call("8 clubs left. Rank them: who's winning this now?", 20, "trim to 12 s", gs);
    if (g === N - 1) { add({ ...gs, kind: "boot", dur: 5, label: "Golden Boot before the final" }); }
  }
  const fin = run.events.at(-1);
  add({ game: N, kind: "winner", dur: 10, label: `WINNER: ${short(run.champion)}` });
  call("They've done it. Your reaction.", 30, "keep (the best bit)", { game: N, tag: "winner" });
  add({ game: N, kind: "recap", dur: 14, label: "Recap: the island game by game (fast replay of the board)" });
  add({ game: N, kind: "boot", dur: 6, label: "Final Golden Boot" });
  add({ kind: "outro", dur: 40, speak: true, label: "Outro: your verdict + what next", prompt: "(recorded AFTER) Your verdict, best moment, who you'd have bet on, what we do next.", separate: "after", cut: "keep" });
  add({ kind: "end", dur: 8, label: "End card" });

  const speak = segs.filter(s => s.speak);
  const live = speak.filter(s => !s.separate), sep = speak.filter(s => s.separate);
  const slot3d = segs.filter(s => s.kind === "slot3d");
  const byType = {}; for (const s of slot3d) byType[s.slot3d.what] = (byType[s.slot3d.what] || 0) + 1;
  const summary = { seed, drama, games: N, champion: "PRACTICE ONLY", total: +t.toFixed(1), totalMin: `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`,
    segments: segs.length, speakingLive: live.length, liveTalk: +live.reduce((a, s) => a + s.dur, 0).toFixed(1), separate: sep.length, separateTalk: +sep.reduce((a, s) => a + s.dur, 0).toFixed(1),
    cuttable: +speak.filter(s => /trim|cut/.test(s.cut || "")).reduce((a, s) => a + s.dur, 0).toFixed(1),
    slot3d: slot3d.length, slot3dSeconds: +slot3d.reduce((a, s) => a + s.dur, 0).toFixed(1), slot3dByType: byType,
    phases: Object.fromEntries(["teach", "quick", "middle", "build", "last", "final"].map(p => { const ss = segs.filter(s => s.phase === p); return [p, ss.length ? `${fmt(ss[0].t)}-${fmt(ss.at(-1).t + ss.at(-1).dur)}` : "-"]; })) };
  return { segments: segs, snaps, boots, run, clubs, summary };
}
export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
