/**
 * What holds for everything that was asked to go public and wasn't refused, the same in every platform file that uses this.
 *
 * "Yes, done" counts just like no answer at all: it may be out, whatever the platform shows for a while. So for a quarter of an hour nothing is thrown away
 * and nothing new is made. Only the very same one may be asked for again. After that the hub still never makes a second one by itself: people are told to
 * look, the step stays, and "Try again" looks first. Only then, when it still isn't there, does it start from the beginning.
 */
import { settle } from "../../core/posts";
import type * as T from "../../../shared/types";
import type { Engine } from "../engine";
import { Plain, type Going, type Step } from "../platform";

/** A platform has to say for this long that something isn't out before the hub believes it. */
export const SURE = 15 * 60_000;
export interface Told { /** People were told to look, with these words. */ told?: string; /** And since then one of them said: once more. */ more?: boolean; /** Since when the platform says, without a break, that it isn't out. */ denies?: number }
/**
 * For how long it has been saying so. That counts from when it began, not from when the hub asked: it may have worked on a video for an hour, and have put it out a
 * minute ago. Whoever calls this reads the step again afterwards.
 */
export function denied(g: Going, asked: number): number { const s = g.step as Told; if (s.denies == null) g.save({ ...s, denies: g.now }); return g.now - Math.max(asked, (g.step as Told).denies!); }
/** It is still at work on it, or it sees it again. */
export function notDenied(g: Going): void { const { denies, ...s } = g.step as Told; if (denies != null) g.save(s); }
/** What is out isn't what people have in the hub by now: they changed it after it was sent, because nobody could tell that it was out. */
export const BEFORE = "It was out already, the way it was before the last change here.";

/** Comes first when something was asked for. Has anyone pressed "Try again" since people were told to look? That is what takes it out of "checking". When the hub stopped before it could tell them, nobody has: then they hear it first. */
export function sinceTold(g: Going): Step { const { told, ...s } = g.step as Told; if (told) { if (g.target.state === "checking") throw new Plain(told); g.save({ ...s, more: true }); } return g.step; }
/** The hub can't do more, so a person looks. The engine adds where: this step stays "maybe live". */
export function tell(g: Going, why: string): never { const { more: _, ...s } = g.step as Told; g.save({ ...s, told: why }, "checking"); throw new Plain(why); }

/* ------------------------------------------------------------ when the numbers are read */
/** What the hub is putting on this account right now. It says so itself when one is out. Taken for something that a person posted by hand, it would stop itself. */
export const underWay = (e: Engine, a: T.Account) => e.t.targets.where("accountId=? AND step IS NOT NULL AND state NOT IN ('done','failed')", a.id);
/** The numbers the platform gave to everything the hub has up there and isn't done with, also what it gave up on. */
export const ownUploads = (e: Engine, a: T.Account) => new Set(e.t.targets.where("accountId=? AND step IS NOT NULL AND state<>'done'", a.id).flatMap((t) => [t.step!.id, t.step!.post]).filter((x): x is string => typeof x === "string"));
/**
 * The hub gave up on it and told people to look, and now the platform lists it as out: somebody put it out there, or the platform was slow to say so. One more
 * look marks it as posted. Only once for each: when a platform says both, a person has the last word. `is` says what the look goes by, or null when it isn't there.
 */
export function turnedUp(e: Engine, a: T.Account, is: (s: Step, t: T.Target) => Step | null) {
  for (const t of e.t.targets.where("accountId=? AND state='failed' AND step IS NOT NULL", a.id)) {
    const { told: _t, more: _m, ...s } = t.step as Step & Told, by = s.turned ? null : is(s, t); if (!by) continue;
    e.within((c) => { c.t.targets.patch(t.id, { state: "checking", step: { ...s, ...by, turned: true }, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); c.job("post.step", t.id); settle(c, t.postId); });
  }
}
