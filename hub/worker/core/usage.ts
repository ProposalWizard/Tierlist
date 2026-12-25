/** How much of the daily allowance is gone, so nobody finds out by a post that didn't go. */
import { query, z, type Ctx } from "./kit";
import { ALLOWED, usedOf } from "../lib/durable";

/** From here people are told, and work that can wait (reading numbers, looking up links) waits for the new day. */
export const WARN = 0.7, SAVE = 0.85;
/** The share of today's allowance that is gone, once people should know. */
export const spent = (c: Ctx): number | null => { const u = c.out.paid || !c.out.meter ? 0 : usedOf(c.out.meter()); return u >= WARN ? Math.round(u * 100) / 100 : null; };
export const usageRules = {
  /** Today's share of Cloudflare's free allowance, and the days before. `most` is null on the paid plan, which has no daily stop. */
  usage: query(["settings"], z.object({}).strict(), (c) => { const m = c.out.meter?.(), paid = !!c.out.paid; return { day: m?.day ?? "", read: m?.read ?? 0, wrote: m?.wrote ?? 0, most: paid ? null : ALLOWED, used: m && !paid ? usedOf(m) : 0, days: (m?.days ?? []).map((d) => ({ ...d, used: paid ? 0 : usedOf(d) })) }; }, { fresh: true }),
};
