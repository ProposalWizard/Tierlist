/** Names for things: the accounts in tight places. */
import { PLATFORM, type Platform } from "../../../../shared/lists";
import type { Acc } from "../../../../shared/results";

/** A Facebook page and a Facebook profile are both on Facebook. */
export const siteOf = (p: string) => (p.startsWith("facebook") ? "facebook" : p), siteName = (p: string) => (p === "facebook" ? "Facebook" : (PLATFORM[p as Platform]?.name ?? p));
/** "See it on Facebook", "See it on its site". */
export const onSite = (p: string) => (p === "other" ? "its site" : siteName(siteOf(p)));
const WORDS: Record<string, RegExp> = { youtube: /\b(you ?tube|yt)\b/gi, tiktok: /\b(tik ?tok|tt)\b/gi, instagram: /\b(instagram|insta|ig)\b/gi, facebook: /\b(facebook|fb)\b/gi, x: /\b(x|twitter)\b/gi };

/** "Knowitball TikTok" is Knowitball beside TikTok's mark, and "Knowitball Page" is Page. Two that would read the same keep their whole names. */
export function shortNames(accounts: readonly Pick<Acc, "id" | "name" | "platform">[], profile: string): Map<string, string> {
  const cut = (a: Pick<Acc, "name" | "platform">) => { const site = WORDS[siteOf(a.platform)], one = (site ? a.name.replace(site, " ") : a.name).replace(/\s+/g, " ").trim() || a.name, p = profile.trim().toLowerCase(), rest = p && one.toLowerCase().startsWith(`${p} `) ? one.slice(p.length).trim() : ""; return rest || one; };
  const short = accounts.map(cut); return new Map(accounts.map((a, i) => [a.id, accounts.some((b, k) => k !== i && siteOf(b.platform) === siteOf(a.platform) && short[k]!.toLowerCase() === short[i]!.toLowerCase()) ? a.name : short[i]!]));
}
/** A whole group is kept by its id, so an account that joins it later counts too. */
export const GROUP = "group.";
/** The accounts chosen, or null for all of them. Ones that no longer exist are passed over. */
export function idsOf(g: { accounts: readonly Pick<Acc, "id" | "groupId" | "archivedAt">[] }, f: { accounts: string }): string[] | null { const ids = f.accounts.startsWith(GROUP) ? g.accounts.filter((a) => GROUP + a.groupId === f.accounts && !a.archivedAt).map((a) => a.id) : f.accounts.split(",").filter((id) => g.accounts.some((a) => a.id === id)); return ids.length ? ids : null; }

