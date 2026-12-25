/** Changing one thing about an account and leaving the rest, the same on the page and in the rules: so two people can change one account at once. */
import { KINDS, type Kind } from "./lists";

type Goals = Partial<Record<Kind, number>>;
/** Goals a week. Only the kinds that are named change, 0 takes one away, null takes all of them away. */
export function goalsWith(was: Goals | null | undefined, set: Goals | null): Goals | null { if (!set) return null; const all: Goals = { ...was, ...set }; for (const k of KINDS) if (!all[k]) delete all[k]; return Object.keys(all).length ? all : null; }

/** Usual times to post, in order, each once. */
export const timesWith = (was: readonly string[] | null | undefined, add?: string, drop?: string): string[] | null => { const all = [...new Set([...(was ?? []), ...(add ? [add] : [])])].filter((t) => t !== drop).sort(); return all.length ? all : null; };

interface Words { hashtags?: string[]; footer?: string }
/** The words on every caption. What isn't named stays. */
export function wordsWith(was: Words | null | undefined, set: Words | null): Words | null { if (!set) return null; const all: Words = { ...was, ...set }; if (!all.hashtags?.length) delete all.hashtags; if (!all.footer) delete all.footer; return Object.keys(all).length ? all : null; }
