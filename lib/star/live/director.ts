/**
 * LIVE MATCH: THE DIRECTOR (v2). The match runs at real speed, all the time
 * you can be part of it. When the other side is knocking it about miles away,
 * or somebody is walking to take a throw-in, it cuts: a quick wipe, and you
 * are back when it matters. Nothing ever plays in fast forward.
 */
import { CX, U, hyp, type State } from "./base";

/** You can do something about this right now. */
export function near(S: State): boolean { const y = S.men[S.you]; return hyp(S.ball.x - y.x, S.ball.y - y.y) < 19; }

/** Nothing here for you: cut away? `spell`: seconds they have had it out of your reach. */
export function dull(S: State, spell: number, chasing: boolean): string | null {
  if (S.practice || S.adv || S.shot) return null; const r = S.restart;
  if (S.phase === "dead" && r) {
    if (r.taker === S.you || r.kind === "corner" || r.kind === "penalty" || r.kind === "kickoff" || r.direct && r.team === 0) return S.phase === "dead" && r.kind === "kickoff" && r.taker !== S.you ? "Kick-off" : null;
    return S.phaseT > 0.4 ? (r.kind === "throw-in" ? "Throw-in" : r.kind === "goal-kick" ? "Goal kick" : "Free kick") : null;
  }
  if (S.phase !== "play") return null; const o = S.owner >= 0 ? S.men[S.owner] : null;
  if (o ? o.team === 1 : S.lastTeam === 1) { if (U(1, S.ball.y) > 78) return null; return spell > (chasing ? 2.6 : 0.9) && !near(S) ? "They keep the ball" : null; }
  // your keeper or your back line has it and you're a long way up
  return o && U(0, S.ball.y) < 26 && spell > 2.5 && !near(S) ? "Building from the back" : null;
}

/** While cut away: is this the moment to come back? Says why. */
export function back(S: State, t: number): string | null {
  const r = S.restart, u = U(0, S.ball.y), o = S.owner >= 0 ? S.men[S.owner] : null, y = S.men[S.you], d = hyp(S.ball.x - y.x, S.ball.y - y.y);
  if (S.phase === "end" || S.phase === "break" || S.phase === "goal") return "";
  if (S.phase === "dead" && r) {
    if (r.taker === S.you && S.phaseT > 0.5) return r.kind === "penalty" ? "Penalty!" : "Your ball";
    if (r.kind === "corner" || r.kind === "penalty" || r.direct) return S.phaseT > 0.6 ? (r.team === 0 ? "Corner" : "Defend it") : null;
    return null;
  }
  if (S.pass?.to === S.you) return "To you!";
  if (o?.team === 0 && !o.keeper && S.t - S.ownT > 0.15 && u > 24) return u > 55 ? "On the attack" : "Come and get it";
  if (o?.team === 1 && d < 13 && U(1, S.ball.y) < 66) return "Win it back";
  if (o?.team === 1 && U(1, S.ball.y) > 80 && Math.abs(S.ball.x - CX) < 22 || S.shot) return "Danger!";
  return t > 45 ? "" : null;
}
