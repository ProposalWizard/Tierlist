/**
 * A STORY WAITS WHILE SIMPLE MODE IS ON (simpleMode.ts). Pure.
 *
 *   pauseStories(career)  once a moment while it is on: notes the week it went off (life.off), once.
 *   wakeStories(career)   the next moment with it off again: every date a story is counting to moves on by the
 *                         weeks it was off, so promises, offers, visits and "two weeks later" all stand exactly
 *                         where you left them. arcMoment calls it first, so nobody can forget to.
 *
 * What does NOT move: what people remember (time did pass, memories still fade), and what has already happened.
 * What you did while it was off is not news when you come back: the milestone snapshot starts again.
 */
import type { CareerState } from "../types";
import type { LifeState } from "./types";
import { lifeWeek } from "./people";

/** Is there anything here that could go off while nobody is looking? */
const waiting = (l: LifeState): boolean =>
  Object.values(l.arcs ?? {}).some((r) => !r.done || Object.keys(r.s).length > 0) || !!l.pending?.length || !!l.ech?.length || (l.promises ?? []).some((p) => p.st === "open") || (l.mp ?? []).some((m) => m.u !== undefined) || !!l.ms;

export function pauseStories(c: CareerState): CareerState {
  if (!c.life || c.life.off !== undefined || !waiting(c.life)) return c;
  return { ...c, life: { ...c.life, off: lifeWeek(c) } };
}

export function wakeStories(c: CareerState): CareerState {
  const l = c.life;
  if (!l || l.off === undefined) return c;
  const by = Math.max(0, lifeWeek(c) - l.off);
  const { off, ms, msw, ...rest } = l;
  void off;
  if (!by) return { ...c, life: { ...rest, ...(ms ? { ms } : {}), ...(msw ? { msw } : {}) } };
  const life: LifeState = { ...rest };
  if (l.arcs) life.arcs = Object.fromEntries(Object.entries(l.arcs).map(([id, r]) => {
    const s = Object.fromEntries(Object.entries(r.s).map(([b, w]) => [b, w + by]));
    if (r.done) return [id, { ...r, s }];
    return [id, { ...r, at: r.at + by, f: Object.fromEntries(Object.entries(r.f).map(([b, w]) => [b, w.map((x) => x + by)])), s, ...(r.o ? { o: [r.o[0], r.o[1], r.o[2] + by] as [string, string, number] } : {}) }];
  }));
  if (l.promises) life.promises = l.promises.map((p) => (p.st === "open" ? { ...p, made: p.made + by, due: p.due < 0 ? p.due : p.due + by } : p));
  if (l.pending?.length) life.pending = l.pending.map((p) => ({ ...p, due: p.due + by }));
  if (l.ech) life.ech = l.ech.map((e) => [e[0] + by, e[1], e[2], e[3]]);
  if (l.mp) life.mp = l.mp.map((m) => (m.u === undefined ? m : { ...m, u: m.u + by }));
  return { ...c, life };
}
