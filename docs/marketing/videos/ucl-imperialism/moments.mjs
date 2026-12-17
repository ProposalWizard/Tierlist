// How each moment LOOKS: the finish type, foot, build-up and kind of save/tackle for every 3D moment.
// Seeded per war seed + game, on its own random stream, so it never changes a result (no re-lock needed).
// Harry, 17 Dec 2026: "if its a left foot goal show that, if its a finesse show it, long shot from 50 yards,
// own goals, bicycle kick etc ... a few passes, show red cards/tackles too".
import { mulberry32 } from "./engine.mjs";

// finish types by the scorer's position (weights). Rare ones (bicycle, 40-yard, Panenka) stay rare.
const FINISH = {
  ST:  { placed: 18, power: 12, tap_in: 16, header: 14, diving_header: 4, volley: 8, half_volley: 5, chip: 5, finesse: 7, long_shot: 3, bicycle: 1.2, penalty: 6 },
  W:   { finesse: 22, placed: 16, power: 10, tap_in: 8, header: 5, volley: 5, chip: 5, long_shot: 8, half_volley: 4, bicycle: 0.6, penalty: 3 },
  AM:  { finesse: 20, placed: 14, long_shot: 16, power: 10, volley: 6, half_volley: 6, chip: 6, tap_in: 6, header: 4, free_kick: 6, penalty: 6, worldie_50y: 0.8 },
  MID: { long_shot: 22, power: 14, placed: 12, volley: 8, half_volley: 8, header: 8, finesse: 10, tap_in: 6, free_kick: 4, worldie_50y: 1 },
  DEF: { header: 34, diving_header: 6, tap_in: 16, volley: 8, power: 10, long_shot: 8, placed: 8, half_volley: 6, bicycle: 0.4 },
};
const GROUP = s => ["ST", "CF"].includes(s) ? "ST" : ["LW", "RW", "LM", "RM", "LAM", "RAM"].includes(s) ? "W" : ["AM", "CAM"].includes(s) ? "AM"
  : ["CM", "DM", "CDM"].includes(s) ? "MID" : "DEF";
const BUILD = { tap_in: ["cutback", "low_cross", "rebound"], header: ["cross", "corner", "free_kick_cross"], diving_header: ["low_cross", "cross"],
  volley: ["cross", "cleared_corner", "lofted"], half_volley: ["cleared_corner", "knockdown"], bicycle: ["cross", "corner"],
  chip: ["through_ball", "counter"], placed: ["through_ball", "one_two", "counter", "dribble"], power: ["counter", "dribble", "one_two"],
  finesse: ["cut_inside", "one_two", "dribble"], long_shot: ["lay_off", "loose_ball", "counter"], worldie_50y: ["loose_ball", "kick_off_restart"],
  free_kick: ["foul"], penalty: ["foul_in_box"] };
const pick = (r, w) => { const e = Object.entries(w); let t = r() * e.reduce((a, [, v]) => a + v, 0); for (const [k, v] of e) if ((t -= v) <= 0) return k; return e[0][0]; };

export function flavour(run, clubs, likeness = {}) {
  for (const ev of run.events) {
    const r = mulberry32(run.seed * 1000 + ev.turn * 7 + 13);
    const xiOf = side => (side === "att" ? ev.xiAtt : ev.xiDef) || [];
    for (const m of ev.moments || []) {
      const club = clubs[m.side === "att" ? ev.att : ev.def], lk = likeness[club?.key]?.[m.name] || {};
      const foot = lk.foot === "left" ? "left" : lk.foot === "both" ? (r() < 0.5 ? "left" : "right") : r() < 0.12 ? "left" : "right"; // even right-footers use the left now and then
      m.passes = 2 + Math.floor(r() * 4);           // build-up length
      if (m.type === "goal") {
        const slot = (xiOf(m.side).find(p => p.name === m.name) || {}).slot || "ST";
        m.finish = pick(r, FINISH[GROUP(slot)]);
        m.buildUp = (BUILD[m.finish] || ["through_ball"])[Math.floor(r() * (BUILD[m.finish] || [1]).length)];
        m.foot = ["header", "diving_header"].includes(m.finish) ? "head" : foot;
        if (m.finish === "penalty" && r() < 0.12) m.finish = "panenka";
        if (m.howler) m.finish = ["spill", "through_legs", "fumble_cross"][Math.floor(r() * 3)], m.funny = true;
      } else if (m.type === "ownGoal") m.finish = ["deflection", "back_pass_miss", "header_into_own_net", "keeper_palm_in"][Math.floor(r() * 4)];
      else if (m.type === "save") m.finish = ["fingertip_over", "low_dive", "point_blank", "one_on_one_spread", "double_save"][Math.floor(r() * 5)];
      else if (m.type === "woodwork") m.finish = ["post", "bar", "post_and_out_along_line", "bar_down_not_in"][Math.floor(r() * 4)], m.foot = foot;
      else if (m.type === "offTheLine") m.finish = ["slide_clear", "header_clear", "overhead_hook"][Math.floor(r() * 3)];
      else if (m.type === "openGoalMiss") m.finish = ["skied", "wide_from_2_yards", "fell_over"][Math.floor(r() * 3)], m.foot = foot;
      else if (m.type === "red") m.finish = ["two_footed_slide", "last_man_trip", "studs_up", "second_yellow", "elbow"][Math.floor(r() * 5)];
    }
    incidents(run, ev);
  }
  return run;
}

// VAR checks, injuries and bad-tackle yellows (Harry, 17 Dec 2026). Big games only (only big games show extras).
// Their OWN random stream (seed + game + 977), drawn AFTER the engine and the flavour above, so no score, scorer,
// result or old flavour changes for any seed (proof: video/incidents-proof.mjs hashes every war before and after).
// The engine never rules a goal out, so every VAR check STANDS: we never invent a score change.
// 3D names: var_check -> "var", injury -> "injury", yellow_bad_tackle -> "yellow" (m.kind3d).
const CHECK = { goal: ["offside", "offside", "handball", "foul_in_build_up"], penalty: ["penalty_review"] };
const INJ = ["hamstring", "ankle_knock", "head_clash", "cramp", "dead_leg"];
const TACKLE = ["late_slide", "cynical_trip", "shirt_pull", "studs_on_ankle", "clipped_heels"];
function incidents(run, ev) {
  if (!ev.bigGame || !ev.moments) return;
  const r = mulberry32(run.seed * 1000 + ev.turn * 7 + 977);
  const xi = side => ((side === "att" ? ev.xiAtt : ev.xiDef) || []).filter(p => p.slot !== "GK");
  const reds = new Set(ev.moments.filter(m => m.type === "red").map(m => m.name));
  const add = [];
  for (const m of ev.moments) if (m.type === "goal" && r() < (m.finish === "penalty" || m.finish === "panenka" ? 0.6 : 0.2))
    add.push({ type: "var_check", kind3d: "var", min: m.min, side: m.side, name: m.name, check: (m.finish === "penalty" || m.finish === "panenka" ? CHECK.penalty : CHECK.goal)[Math.floor(r() * (m.finish === "penalty" || m.finish === "panenka" ? 1 : 4))], outcome: "stands", after: true });
  if (r() < 0.22) {
    const side = r() < 0.5 ? "att" : "def", pool = xi(side).filter(p => !reds.has(p.name)), p = pool[Math.floor(r() * pool.length)];
    if (p) { const min = 5 + Math.floor(r() * 80), later = ev.moments.some(m => m.name === p.name && m.min > min);
      add.push({ type: "injury", kind3d: "injury", min, side, name: p.name, finish: INJ[Math.floor(r() * INJ.length)], outcome: later ? "plays_on" : r() < 0.5 ? "plays_on" : "limps_off" }); }   // never off if he does something later
  }
  const ny = r() < 0.35 ? 0 : r() < 0.75 ? 1 : 2;
  for (let i = 0; i < ny; i++) {
    const side = r() < 0.5 ? "att" : "def", pool = xi(side).filter(p => !reds.has(p.name)), p = pool[Math.floor(r() * pool.length)], o = xi(side === "att" ? "def" : "att");
    if (p) add.push({ type: "yellow_bad_tackle", kind3d: "yellow", min: 3 + Math.floor(r() * 86), side, name: p.name, on: o.length ? o[Math.floor(r() * o.length)].name : null, finish: TACKLE[Math.floor(r() * TACKLE.length)] });
  }
  for (const a of add) a.passes = 0;
  ev.moments = [...ev.moments.filter(m => m.type !== "shootout"), ...add].sort((a, b) => a.min - b.min || (a.after ? 1 : 0) - (b.after ? 1 : 0)).concat(ev.moments.filter(m => m.type === "shootout"));
}
