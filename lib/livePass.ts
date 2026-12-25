/**
 * lib/livePass.ts — two small signed tokens for live share (server only).
 *
 *  - THE PASS. Checking who you are and this month's spend takes three trips
 *    to the database, before every spoken answer and every picture. So an
 *    admin's browser is checked once and given a pass that lasts four minutes
 *    (it fetches a new one about every minute). With a good pass a question
 *    goes straight to the AI. The pass also carries the month's spend, so the
 *    limit is still checked before every call.
 *  - THE SHARE KEY. Pasted into one Claude chat with the code. It lets that
 *    chat say things back into that one share, nothing else.
 *
 * Both are signed with a secret only the server has. Nothing is stored.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";

export const PASS_MS = 4 * 60_000;
export { PASS_HEADER } from "@/lib/liveShare";

const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY || (offlineDevPlayEnabled() ? "local dev copy" : null);
function sign(what: string): string | null {
  const s = secret();
  return s ? createHmac("sha256", s).update(`kib live share: ${what}`).digest("hex") : null;
}
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** For an admin, just checked. `usd` = this month's spend so far (null = couldn't be read: the talk route then reads it itself). */
export function makePass(month: string, usd: number | null, now = Date.now()): string | null {
  const body = `${now + PASS_MS}.${month}.${usd == null ? "x" : Math.ceil(usd * 1e6)}`;
  const sig = sign(`pass ${body}`);
  return sig ? `${body}.${sig}` : null;
}
export function readPass(pass: string | null | undefined, now = Date.now()): { month: string; usd: number | null } | null {
  const m = (pass ?? "").match(/^((\d{13})\.(\d{4}-\d{2})\.(\d{1,12}|x))\.([a-f0-9]{64})$/);
  if (!m || Number(m[2]) < now || Number(m[2]) > now + PASS_MS + 1000) return null;
  const sig = sign(`pass ${m[1]}`);
  return sig && same(sig, m[5]) ? { month: m[3], usd: m[4] === "x" ? null : Number(m[4]) / 1e6 } : null;
}

export const shareKey = (code: string): string | null => sign(`share ${code}`)?.slice(0, 12) ?? null;
export function shareKeyOk(code: string, key: string | null | undefined): boolean {
  const good = shareKey(code);
  return !!good && !!key && same(good, key);
}
