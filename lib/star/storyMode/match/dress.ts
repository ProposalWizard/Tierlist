/**
 * A FRAME OF THE REAL MATCH, DRESSED FOR THE STORY: whose shirts these are, which of them is Marv, who is standing
 * about, the run he is making. A copy: the match never sees it, so nothing here can change where a ball goes.
 */
import type { EngineFrame, EngineFrameFigure } from "../../engineFrame";
import type { StoryMoment } from "../types";
import type { GroundId } from "./ground";
import { planFor } from "./moments";
import { extraSid, namesOf } from "./pictures";
import { dressBar, dressJoy, noBar } from "./joy";
import { setupFor } from "./teams";

/** How high the thing behind the painted goal goes: the cage's boards and wire, the garage doors. 0: there is a net, or nothing. */
export const wallHeight = (g: GroundId): number => (g === "cage" ? 4 : g === "garages" ? 2.6 : 0);

/** Who runs to him: the men of his side in this picture, by name first; then the rest of the eleven. On your own by a garage: nobody. */
function joyMates(ground: GroundId, plan: ReturnType<typeof planFor>, names: Record<string, string>, figures: EngineFrameFigure[]): string[] {
  if (ground === "cage" || ground === "garages" || ground === "training") return [];
  const known = new Set(Object.values(names)), ours = figures.filter((g) => g.team === "us" && g.sid !== "you").map((g) => g.sid);
  return [...ours.filter((s) => known.has(s)), ...ours.filter((s) => !known.has(s)), "joy0", "joy1", "joy2", "joy3"].slice(0, plan.crowd ?? 3);
}

/** The stands wear the two clubs' colours. One object a match: the 3D repaints them when it changes. */
const STANDS = new Map<string, NonNullable<EngineFrame["clubs"]>>();
function standsOf(matchId: string) {
  let c = STANDS.get(matchId);
  if (!c) { const { us, them } = setupFor(matchId); STANDS.set(matchId, (c = { home: { shirt: us.shirt, trim: us.shorts }, away: { shirt: them.shirt, trim: them.shorts } })); }
  return c;
}

/** `got`: the pass has reached him. */
export function dressFrame(f: EngineFrame, matchId: string, m: StoryMoment, got = false): EngineFrame {
  const setup = setupFor(matchId), plan = planFor(matchId, m.id), names = namesOf(plan);
  // the cage, his go; or his penalty, against your own keeper
  const other = (setup.board === "duel" || matchId === "hispen") && m.as === "marv";
  const us = other ? setup.them : setup.us, them = other ? setup.us : setup.them;
  const figures: EngineFrameFigure[] = f.figures.map((g) => ({ ...g, shirt: g.team === "us" ? us.shirt : them.shirt, shorts: g.team === "us" ? us.shorts : them.shorts, sid: names[g.sid] ?? g.sid }));
  (plan.extras ?? []).forEach((e, i) => { const k = e.side === "us" ? us : them; figures.push({ sid: extraSid(e, i), x: e.x, y: e.y, shirt: k.shirt, shorts: k.shorts, team: e.side, kick: false, kickFoot: 1, drawn: true }); });
  const gk = plan.keeperKit ?? them.keeper;
  // the run he is making, drawn on the grass while you aim
  const runs = f.phase === "aim" ? (plan.mates ?? []).flatMap((r, i) => { const g = f.figures.find((x) => x.sid === `run${i}`); return r.go && g ? [{ from: { x: g.x, y: g.y }, to: { x: r.go[0], y: r.go[1] } }] : []; }) : [];
  // boards, or garage doors, where a net would be: it comes back off them (the match has it lying behind the line)
  const wall = wallHeight(setup.ground), off = 0.13;
  const ball = f.ball && wall && f.ball.y < off && f.ball.z < wall ? { ...f.ball, y: off + (off - f.ball.y) * 0.6 } : f.ball;
  const film = got && plan.nod;
  if (!film) noBar();
  const nod = film ? dressBar({ ...f, ball, keeper: f.keeper && { ...f.keeper, shirt: gk.shirt, shorts: gk.shorts } }, figures) : null;
  return {
    ...f, clubs: standsOf(matchId), figures: dressJoy(f, figures, joyMates(setup.ground, plan, names, figures)), ball,
    keeper: f.keeper && { ...f.keeper, shirt: gk.shirt, shorts: gk.shorts },
    ...nod,
    ...(runs.length ? { orders: { pickable: [], runs, relay: null, drag: null } } : {}),
  };
}
