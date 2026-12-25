/** Which accounts the page is about: one pick-list for all of them, a group or a site, and a button for each account. The first tap shows only that account, the next ones add to it. */
import { PLATFORM, type Platform } from "../../../../shared/lists";
import type { Acc } from "../../../../shared/results";
import { cx, Pick, PlatformMark } from "../../kit";
import { many } from "../../lib/words";
import { GROUP, idsOf, type Data, type F } from "./look";
import css from "./results.module.css";

type Which = { accounts: string; platform: string };
/** A Facebook page and a Facebook profile are both on Facebook. */
const siteOf = (p: string) => (p.startsWith("facebook") ? "facebook" : p), siteName = (p: string) => (p === "facebook" ? "Facebook" : (PLATFORM[p as Platform]?.name ?? p));
const WORDS: Record<string, RegExp> = { youtube: /\b(you ?tube|yt)\b/gi, tiktok: /\b(tik ?tok|tt)\b/gi, instagram: /\b(instagram|insta|ig)\b/gi, facebook: /\b(facebook|fb)\b/gi, x: /\b(x|twitter)\b/gi };

/** "Knowitball TikTok" is Knowitball beside TikTok's mark, and "Knowitball Page" is Page. Two that would read the same keep their whole names. */
export function shortNames(accounts: readonly Pick<Acc, "id" | "name" | "platform">[], profile: string): Map<string, string> {
  const cut = (a: Pick<Acc, "name" | "platform">) => { const site = WORDS[siteOf(a.platform)], one = (site ? a.name.replace(site, " ") : a.name).replace(/\s+/g, " ").trim() || a.name, p = profile.trim().toLowerCase(), rest = p && one.toLowerCase().startsWith(`${p} `) ? one.slice(p.length).trim() : ""; return rest || one; };
  const short = accounts.map(cut); return new Map(accounts.map((a, i) => [a.id, accounts.some((b, k) => k !== i && siteOf(b.platform) === siteOf(a.platform) && short[k]!.toLowerCase() === short[i]!.toLowerCase()) ? a.name : short[i]!]));
}
/** The accounts to choose from, in the order of the Accounts page. */
const liveOf = (g: Data) => { const order = new Map(g.groups.map((x, i) => [x.id, i])); return g.accounts.filter((a) => !a.archivedAt).map((a, i) => ({ a, i })).sort((p, q) => (order.get(p.a.groupId ?? "") ?? 99) - (order.get(q.a.groupId ?? "") ?? 99) || p.i - q.i).map((x) => x.a); };
/** What the choice is called: "Main", "YouTube", an account's name, or "3 accounts". */
export function whichSays(g: Data, f: Pick<F, "accounts" | "platform">): string {
  if (f.platform && !f.accounts) return siteName(f.platform); const ids = idsOf(g, f); if (!ids) return "Accounts";
  if (f.accounts.startsWith(GROUP)) return g.groups.find((x) => GROUP + x.id === f.accounts)?.name ?? "Accounts"; return ids.length === 1 ? g.accounts.find((a) => a.id === ids[0])!.name : many(ids.length, "account");
}

export function Accounts({ g, f, onPick, full }: { g: Data; f: Pick<F, "accounts" | "platform">; onPick: (w: Which) => void; /** Whole names, where there is room for them. */ full?: boolean }) {
  const live = liveOf(g), names = shortNames(live, g.name), ids = idsOf(g, f), all = !ids && !f.platform, on = new Set(live.filter((a) => (!ids || ids.includes(a.id)) && (!f.platform || siteOf(a.platform) === siteOf(f.platform))).map((a) => a.id)), put = (s: Set<string>) => onPick({ platform: "", accounts: !s.size || s.size === live.length ? "" : live.filter((a) => s.has(a.id)).map((a) => a.id).join(",") });
  const groups = g.groups.filter((x) => live.some((a) => a.groupId === x.id)), sites = [...new Set(live.map((a) => siteOf(a.platform)))], old = g.accounts.filter((a) => a.archivedAt && g.rows.some((r) => r.accountId === a.id));
  const now = all ? "" : f.accounts.startsWith(GROUP) ? f.accounts : f.platform && !f.accounts ? `site.${siteOf(f.platform)}` : ids?.length === 1 && old.some((a) => a.id === ids[0]) ? ids[0]! : "some";
  const options = [...(now === "some" ? [{ value: "some", label: many(on.size, "account") }] : []), ...(groups.length > 1 ? groups.map((x) => ({ value: GROUP + x.id, label: x.name, group: "Groups" })).sort((a, b) => a.label.localeCompare(b.label)) : []), ...(sites.length > 1 ? sites.map((p) => ({ value: `site.${p}`, label: siteName(p), group: "Sites" })).sort((a, b) => a.label.localeCompare(b.label)) : []), ...old.map((a) => ({ value: a.id, label: a.name, group: "Put away" }))];
  const pick = (v: string | null) => { if (v === "some") return; onPick(!v ? { accounts: "", platform: "" } : v.startsWith("site.") ? { accounts: "", platform: v.slice(5) } : { accounts: v, platform: "" }); };
  if (live.length < 2 && !old.length) return null;
  return (
    <div className={cx(css.accts, full && css.whole)}>
      {options.length > 0 && <Pick aria-label="Which accounts" className={cx(css.which1, !all && css.lit)} value={now || null} empty="All accounts" options={options} onValue={pick} />}
      <div role="group" aria-label="Accounts">{live.map((a) => <button type="button" key={a.id} className={css.acct} data-all={all || undefined} aria-pressed={!all && on.has(a.id)} aria-label={`${a.name}, ${siteName(a.platform)}`} title={full ? undefined : a.name} onClick={() => { const s = new Set(all ? [] : on); if (s.has(a.id)) s.delete(a.id); else s.add(a.id); put(s); }}><PlatformMark platform={a.platform} size={full ? 20 : 16} />{full ? a.name : names.get(a.id)}</button>)}</div>
    </div>
  );
}
