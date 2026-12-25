/** Which accounts the page is about: one pick-list for all of them, a group or a site, and a button for each account. The first tap shows only that account, the next ones add to it. */
import { useLayoutEffect, useRef, useState } from "react";
import { Button, cx, Dialog, Pick, PlatformMark } from "../../kit";
import { many } from "../../lib/words";
import { type Data, type F } from "./look";
import { GROUP, idsOf, shortNames, siteName, siteOf } from "./names";
import css from "./results.module.css";

type Which = { accounts: string; platform: string };
/** The accounts to choose from, in the order of the Accounts page. */
const liveOf = (g: Data) => { const order = new Map(g.groups.map((x, i) => [x.id, i])); return g.accounts.filter((a) => !a.archivedAt).map((a, i) => ({ a, i })).sort((p, q) => (order.get(p.a.groupId ?? "") ?? 99) - (order.get(q.a.groupId ?? "") ?? 99) || p.i - q.i).map((x) => x.a); };
/** What the choice is called: "Main", "YouTube", an account's name, or "3 accounts". */
export function whichSays(g: Data, f: Pick<F, "accounts" | "platform">): string {
  if (f.platform && !f.accounts) return siteName(f.platform); const ids = idsOf(g, f); if (!ids) return "Accounts";
  if (f.accounts.startsWith(GROUP)) return g.groups.find((x) => GROUP + x.id === f.accounts)?.name ?? "Accounts"; return ids.length === 1 ? g.accounts.find((a) => a.id === ids[0])!.name : many(ids.length, "account");
}

/** Is there anything to choose? With one account there isn't. */
export const choice = (g: Data) => g.accounts.filter((a) => !a.archivedAt || g.rows.some((r) => r.accountId === a.id)).length > 1;
/** Room for the "3 more" button. */
const MORE = 78;
/** Keeps the buttons to one row: how many of them fit. The others are hidden, and "3 more" opens the whole list. */
function useRow(names: string, off: boolean | undefined) {
  const box = useRef<HTMLDivElement>(null), [fit, setFit] = useState(Infinity);
  useLayoutEffect(() => {
    const el = box.current; if (!el || off) return;
    const see = () => {
      const all = [...el.querySelectorAll<HTMLElement>("[data-acct]")]; for (const b of all) b.hidden = false;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0, wide = all.map((b) => b.offsetWidth + gap), whole = wide.reduce((s, w) => s + w, -gap) <= el.clientWidth; let n = 0, used = MORE;
      if (whole) n = all.length; else while (n < all.length - 2 && used + wide[n]! <= el.clientWidth) used += wide[n++]!;
      all.forEach((b, i) => { b.hidden = i >= n; }); setFit(n);
    };
    see(); const o = new ResizeObserver(see); o.observe(el); void document.fonts?.ready.then(() => { if (el.isConnected) see(); }); return () => o.disconnect();
  }, [names, off]);
  return { box, fit };
}

export function Accounts({ g, f, onPick, full }: { g: Data; f: Pick<F, "accounts" | "platform">; onPick: (w: Which) => void; /** Whole names, where there is room for them. */ full?: boolean }) {
  const live = liveOf(g), names = shortNames(live, g.name), ids = idsOf(g, f), all = !ids && !f.platform, on = new Set(live.filter((a) => (!ids || ids.includes(a.id)) && (!f.platform || siteOf(a.platform) === siteOf(f.platform))).map((a) => a.id)), put = (s: Set<string>) => onPick({ platform: "", accounts: !s.size || s.size === live.length ? "" : live.filter((a) => s.has(a.id)).map((a) => a.id).join(",") });
  const groups = g.groups.filter((x) => live.some((a) => a.groupId === x.id)), sites = [...new Set(live.map((a) => siteOf(a.platform)))], old = g.accounts.filter((a) => a.archivedAt && g.rows.some((r) => r.accountId === a.id));
  const now = all ? "" : f.accounts.startsWith(GROUP) ? f.accounts : f.platform && !f.accounts ? `site.${siteOf(f.platform)}` : ids?.length === 1 && old.some((a) => a.id === ids[0]) ? ids[0]! : "some";
  const options = [...(now === "some" ? [{ value: "some", label: many(on.size, "account") }] : []), ...(groups.length > 1 ? groups.map((x) => ({ value: GROUP + x.id, label: x.name, group: "Groups" })).sort((a, b) => a.label.localeCompare(b.label)) : []), ...(sites.length > 1 ? sites.map((p) => ({ value: `site.${p}`, label: siteName(p), group: "Sites" })).sort((a, b) => a.label.localeCompare(b.label)) : []), ...old.map((a) => ({ value: a.id, label: a.name, group: "Put away" }))];
  const pick = (v: string | null) => { if (v === "some") return; onPick(!v ? { accounts: "", platform: "" } : v.startsWith("site.") ? { accounts: "", platform: v.slice(5) } : { accounts: v, platform: "" }); };
  const { box, fit } = useRow(live.map((a) => names.get(a.id)).join("/"), full), [open, setOpen] = useState(false), rest = live.slice(fit);
  if (!choice(g)) return null;
  return (
    <div className={cx(css.accts, full && css.whole)}>
      {options.length > 0 && <Pick aria-label="Which accounts" className={cx(css.which1, !all && css.lit)} value={now || null} empty="All accounts" options={options} onValue={pick} />}
      <div role="group" aria-label="Accounts" ref={box}>{live.map((a) => <button type="button" key={a.id} data-acct className={css.acct} data-all={all || undefined} aria-pressed={!all && on.has(a.id)} aria-label={`${a.name}, ${siteName(a.platform)}`} title={full ? undefined : a.name} onClick={() => { const s = new Set(all ? [] : on); if (s.has(a.id)) s.delete(a.id); else s.add(a.id); put(s); }}><PlatformMark platform={a.platform} size={full ? 20 : 16} /><span>{full ? a.name : names.get(a.id)}</span></button>)}{!full && rest.length > 0 && <button type="button" className={css.acct} data-all={all || undefined} aria-pressed={!all && rest.some((a) => on.has(a.id))} onClick={() => setOpen(true)}>{rest.length} more</button>}</div>
      {open && <Dialog title="Accounts" onClose={() => setOpen(false)} foot={<Button go onClick={() => setOpen(false)}>Show them</Button>}><Accounts g={g} f={f} onPick={onPick} full /></Dialog>}
    </div>
  );
}
