/**
 * lib/guest/xpBank.ts: KNOWITBALL XP FROM THE CAREER GAME (card C1).
 *
 * The site has had these awards since the start (lib/xp.ts: a season 15, a Ballon d'Or top three 30, winning it 60, a
 * finished career 50) and the server takes them (/api/xp), but the game never asked for them. Now each finished season
 * is written down here once, on this device, for whoever is playing. A guest's stay here and move into the account
 * when they sign in; an account's are sent straight away. Nothing leaves the list until the server has said "paid",
 * "paid already" or "never": no signal, a full day (10 of each a day) or an error only means later.
 */
import { XP_AWARDS } from "@/lib/xp";
import type { CareerState } from "@/lib/star/types";
import { accountOfScope } from "@/lib/star/hallOfFame";
import { ANON_SCOPE } from "@/lib/star/storage";

export type CareerXp = "bdo_season" | "bdo_podium" | "bdo_win" | "bdo_career";
interface Owed { t: CareerXp; r: string }
export interface XpBank { owed: Owed[]; done: string[] }

const KEY = "kib-xp-bank-v1";
const keyOf = (scope: string) => `${KEY}::${accountOfScope(scope)}`;
const idOf = (o: Owed) => `${o.t}|${o.r}`;

export function readBank(scope: string): XpBank {
  try {
    const b = JSON.parse(localStorage.getItem(keyOf(scope)) ?? "null") as Partial<XpBank> | null;
    return {
      owed: Array.isArray(b?.owed) ? b!.owed.filter((o) => o && typeof o.t === "string" && typeof o.r === "string") : [],
      done: Array.isArray(b?.done) ? b!.done.filter((x) => typeof x === "string") : [],
    };
  } catch { return { owed: [], done: [] }; }
}
function writeBank(scope: string, b: XpBank): boolean {
  try { localStorage.setItem(keyOf(scope), JSON.stringify(b)); return true; } catch { return false; }
}

/** A career's own key, the same on every device and in every slot: who he is and when he started. */
export function careerRef(career: CareerState): string {
  const p = career.player;
  const text = JSON.stringify([p.firstName, p.lastName, p.nationality, p.startYear ?? 0]);
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return `rgb:${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

/** Everything this career has earned so far. */
export function xpEarnedBy(career: CareerState): Owed[] {
  const who = careerRef(career), out: Owed[] = [];
  for (const row of career.seasonHistory ?? []) {
    const r = `${who}:s${row.season}`;
    out.push({ t: "bdo_season", r });
    const rank = row.ballonDor?.yourRank ?? 0;
    if (rank === 1) out.push({ t: "bdo_win", r });
    else if (rank === 2 || rank === 3) out.push({ t: "bdo_podium", r });
  }
  if (career.retired) out.push({ t: "bdo_career", r: `${who}:end` });
  return out;
}

/** Write down anything new. Never twice. */
export function noteCareerXp(scope: string, career: CareerState): void {
  const b = readBank(scope);
  const have = new Set([...b.done, ...b.owed.map(idOf)]);
  const fresh = xpEarnedBy(career).filter((o) => !have.has(idOf(o)));
  if (fresh.length) writeBank(scope, { ...b, owed: [...b.owed, ...fresh] });
}

export const xpWaiting = (scope: string): number =>
  readBank(scope).owed.reduce((n, o) => n + (XP_AWARDS[o.t] ?? 0), 0);

/** A guest signed in: what they earned is the account's now. Returns the XP that came along. */
export function moveXpBank(userId: string, from = ANON_SCOPE): number {
  const guest = readBank(from), mine = readBank(userId);
  const have = new Set([...mine.done, ...mine.owed.map(idOf)]);
  const fresh = guest.owed.filter((o) => !have.has(idOf(o)));
  if (!guest.owed.length) return 0;
  if (!writeBank(userId, { ...mine, owed: [...mine.owed, ...fresh] })) return 0;
  try { localStorage.removeItem(keyOf(from)); } catch { /* counted once all the same: the server knows each season */ }
  return fresh.reduce((n, o) => n + (XP_AWARDS[o.t] ?? 0), 0);
}

export type Paid = "paid" | "already" | "full" | "never" | "later";
/** Ask the server for one award. */
export async function askForXp(event_type: string, event_ref?: string): Promise<{ said: Paid; xp: number }> {
  try {
    const res = await fetch("/api/xp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event_type, event_ref }) });
    if (res.status === 400) return { said: "never", xp: 0 };
    if (!res.ok) return { said: "later", xp: 0 };
    const d = await res.json() as { capped?: boolean; duplicate?: boolean; xp_awarded?: number };
    if (d.capped) return { said: "full", xp: 0 };
    if (d.duplicate) return { said: "already", xp: 0 };
    return typeof d.xp_awarded === "number" ? { said: "paid", xp: d.xp_awarded } : { said: "later", xp: 0 };
  } catch { return { said: "later", xp: 0 }; }
}

let sending = false;
/** Send what is waiting, one at a time. Returns the XP paid. */
export async function sendXpBank(userId: string): Promise<number> {
  if (sending || userId === ANON_SCOPE) return 0;
  sending = true;
  let paid = 0;
  const fullToday = new Set<string>();
  try {
    for (const o of readBank(userId).owed) {
      if (fullToday.has(o.t)) continue;
      const { said, xp } = await askForXp(o.t, o.r);
      if (said === "later") break;
      if (said === "full") { fullToday.add(o.t); continue; }
      paid += xp;
      const now = readBank(userId); // read again: a season may have been written down meanwhile
      writeBank(userId, { owed: now.owed.filter((x) => idOf(x) !== idOf(o)), done: [...now.done, idOf(o)] });
    }
  } finally { sending = false; }
  return paid;
}
