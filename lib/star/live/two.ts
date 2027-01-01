/**
 * LIVE MATCH: TWO PEOPLE IN ONE MATCH. Everything the game knows about "you"
 * (your thumbs, the man coming in on you, what they've learnt about you) is
 * kept once more for your friend, in S.pal. `flip` turns the whole match round:
 * the pitch by half a turn, the teams swapped, and "you" is now the other one.
 * Flip it twice and you are back. So the same rules serve both of you, and
 * neither side of the pitch is any better than the other.
 */
import { L, W, other, type Ev, type Man, type Pal, type Side, type State } from "./base";

const N = 11, id = (i: number) => (i < 0 ? i : i < N ? i + N : i - N), at = (o: { x: number; y: number }) => { o.x = W - o.x; o.y = L - o.y; }, go = (o: { vx: number; vy: number }) => { o.vx = -o.vx; o.vy = -o.vy; };
export const PAL_KEYS = ["you", "human", "ctl", "queued", "call", "dummy", "lunge", "lungeOk", "slide", "seen", "still", "straight", "wayA", "habits", "feet", "me", "rival", "rivalDuels", "help"] as const;
const half = (a: number) => (a > 0 ? a - Math.PI : a + Math.PI);
function round(p: Pal) {
  p.you = id(p.you); p.rival = id(p.rival); p.ctl.mx = -p.ctl.mx; p.ctl.my = -p.ctl.my; if (p.queued) { p.queued.dx = -p.queued.dx; p.queued.dy = -p.queued.dy; }
  if (p.call) at(p.call); if (p.lunge) { p.lunge.by = id(p.lunge.by); go(p.lunge); } if (p.wayA !== undefined) p.wayA = half(p.wayA); const f = p.feet; f.oa = half(f.oa); f.a = half(f.a); f.f = half(f.f); f.ty = half(f.ty); f.nut = id(f.nut);
}
export const flipEv = (e: Ev): Ev => ({ ...e, who: e.who === undefined ? undefined : id(e.who), to: e.to === undefined ? undefined : id(e.to), team: e.team === undefined ? undefined : other(e.team) });
const swap = <T>(a: [T, T]) => { const t = a[0]; a[0] = a[1]; a[1] = t; };
export function flip(S: State) {
  const pal = S.pal!, men = S.men; S.men = [...men.slice(N), ...men.slice(0, N)];
  for (const m of S.men as Man[]) {
    m.id = id(m.id); m.team = other(m.team); at(m); go(m); m.face += m.face > 0 ? -Math.PI : Math.PI; m.tx = W - m.tx; m.ty = L - m.ty; m.lx = W - m.lx; m.ly = L - m.ly; m.mark = id(m.mark); if (m.run) at(m.run);
  }
  at(S.ball); go(S.ball); S.owner = id(S.owner); S.last = id(S.last); S.prevToucher = id(S.prevToucher); S.scorer = id(S.scorer); S.assist = id(S.assist); S.lastPasser = id(S.lastPasser); S.offs = S.offs.map(id);
  if (S.pass) { S.pass.from = id(S.pass.from); S.pass.to = id(S.pass.to); at(S.pass); } if (S.shot) { S.shot.by = id(S.shot.by); S.shot.x = W - S.shot.x; }
  const r = S.restart; if (r) { r.team = other(r.team); at(r); r.taker = id(r.taker); r.wall = r.wall.map(id); }
  S.lastTeam = other(S.lastTeam); S.kickTeam = other(S.kickTeam); if (S.first !== undefined) S.first = other(S.first); if (S.pens !== undefined) S.pens = other(S.pens); S.momentum = -S.momentum;
  swap(S.score); swap(S.stats); swap(S.plan); for (const p of S.plan) { p.chase = id(p.chase); p.chase2 = id(p.chase2); p.cover = id(p.cover); p.marks = p.marks.map(id); }
  if (S.ev.length) S.ev = S.ev.map(flipEv);
  const s = S as unknown as Record<string, unknown>, o = pal as unknown as Record<string, unknown>; for (const k of PAL_KEYS) { const t = s[k]; s[k] = o[k]; o[k] = t; }
  round(S as unknown as Pal); round(pal); S.men[S.you].you = true; S.men[pal.you].you = false;
}
/** Somebody is playing this man. */
export const played = (S: State, m: Man) => m.you && S.human || S.pal?.you === m.id;
/** Whose ball it is, near enough. */
export function having(S: State): Side { return S.phase === "dead" && S.restart ? S.restart.team : S.owner >= 0 ? S.men[S.owner].team : S.pass ? S.men[S.pass.from].team : S.lastTeam; }
