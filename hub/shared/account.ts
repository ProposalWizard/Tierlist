/** Changing one thing about an account and leaving the rest, the same on the page and in the rules: so two people can change one account at once. */
import { KINDS, type Kind, type Platform } from "./lists";
import type { Account } from "./types";

type Goals = Partial<Record<Kind, number>>;
/** Goals a week. Only the kinds that are named change, 0 takes one away, null takes all of them away. */
export function goalsWith(was: Goals | null | undefined, set: Goals | null): Goals | null { if (!set) return null; const all: Goals = { ...was, ...set }; for (const k of KINDS) if (!all[k]) delete all[k]; return Object.keys(all).length ? all : null; }

/** Usual times to post, in order, each once. */
export const timesWith = (was: readonly string[] | null | undefined, add?: string, drop?: string): string[] | null => { const all = [...new Set([...(was ?? []), ...(add ? [add] : [])])].filter((t) => t !== drop).sort(); return all.length ? all : null; };

interface Words { hashtags?: string[]; footer?: string }
/** The words on every caption. What isn't named stays. */
export function wordsWith(was: Words | null | undefined, set: Words | null): Words | null { if (!set) return null; const all: Words = { ...was, ...set }; if (!all.hashtags?.length) delete all.hashtags; if (!all.footer) delete all.footer; return Object.keys(all).length ? all : null; }

/* ---------------------------------------------------------------- which card is it, when somebody comes back from a platform's sign-in page */
type Card = Pick<Account, "id" | "platform" | "name" | "handle" | "url" | "how" | "externalId">;
/** What a platform showed us. */
export interface Shown { platform: Platform; name: string; handle?: string | null }
const at = (s: string | null | undefined) => (s ?? "").trim().replace(/^@/, "").toLowerCase(), word = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** The handle in an address like tiktok.com/@knowitball or instagram.com/knowitball. */
const inLink = (url: string | null | undefined) => { try { const p = new URL(url ?? "").pathname.split("/").filter(Boolean); return p.length === 1 && /^@?[\w.-]*[a-z_][\w.-]*$/i.test(p[0]!) && !p[0]!.endsWith(".php") ? at(p[0]) : ""; } catch { return ""; } };
export const handleOf = (a: Pick<Card, "handle" | "url">) => at(a.handle) || inLink(a.url);
/** Is this card that account? By the handle when both have one, else by the name. null: it can't be told. */
export function isCard(a: Card, f: Shown): boolean | null {
  const mine = handleOf(a), theirs = at(f.handle); if (mine && theirs) return mine === theirs;
  return (!!word(a.name) && [f.name, f.handle].some((x) => word(x) === word(a.name))) || null;
}
/** The card that still waits for a sign-in to exactly this account. None when two could be meant. */
export function cardFor<A extends Card>(cards: readonly A[], f: Shown): A | null {
  const l = cards.filter((a) => a.platform === f.platform && !a.externalId && a.how !== "hand" && isCard(a, f)), sure = l.filter((a) => handleOf(a) && at(f.handle)), best = sure.length ? sure : l; return best.length === 1 ? best[0]! : null;
}

/** YouTube shows a channel's newest videos and their views to everyone. So when we know which channel an account is, its numbers can be read before it is connected, and after its sign-in ended (worker/engine/platforms/youtube-open.ts). */
export const isPublic = (a: Pick<Account, "platform" | "how" | "externalId">) => a.platform === "youtube" && a.how === "own" && /^UC[\w-]{22}$/.test(a.externalId ?? "");
/** Can the hub read this one's numbers by itself right now? */
export const canRead = (a: Pick<Account, "platform" | "how" | "externalId" | "state" | "archivedAt">) => !a.archivedAt && a.how !== "hand" && (a.state === "ok" || isPublic(a));
