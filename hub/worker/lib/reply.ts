import { Oops, type Trouble } from "../core/kit";
/** What crosses between the parts: the answer, or a plain sentence about why not. */
/** `changed` says which areas an action touched, so a screen without a live line still refreshes the right parts. */
export type Reply<T> = { ok: true; value: T; changed?: string[] } | { ok: false; code: Trouble; message: string };
export function sorry(e: unknown): { ok: false; code: Trouble; message: string } {
  if (e instanceof Oops) return { ok: false, code: e.code, message: e.message };
  console.error("hub error", e instanceof Error ? e.stack : e); return { ok: false, code: "bad", message: "Something went wrong on our side. Try again in a moment." };
}
export const attempt = <T>(fn: () => T): Reply<T> => { try { return { ok: true, value: fn() }; } catch (e) { return sorry(e); } };
export const attemptLater = async <T>(fn: () => Promise<T>): Promise<Reply<T>> => { try { return { ok: true, value: await fn() }; } catch (e) { return sorry(e); } };
/** Turns a reply back into a value or a thrown Oops. */
export const got = <T>(r: Reply<T>): T => { if (r.ok) return r.value; throw new Oops(r.code, r.message); };

const STATUS: Record<Trouble, number> = { bad: 400, login: 401, no: 403, gone: 404, clash: 409, slow: 429 };
const HEAD = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
export const json = (v: unknown, status = 200, head: Record<string, string> = {}) => new Response(JSON.stringify(v ?? null), { status, headers: { ...HEAD, ...head } });
export const answer = (r: Reply<unknown>, head: Record<string, string> = {}) => (r.ok ? json({ value: r.value ?? null, ...(r.changed?.length ? { changed: r.changed } : {}) }, 200, head) : json({ code: r.code, message: r.message }, STATUS[r.code] ?? 400, head));
export const refuse = (code: Trouble, message: string) => answer({ ok: false, code, message });
