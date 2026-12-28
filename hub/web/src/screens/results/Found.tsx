/** Keep doing, Rethink, Not tried yet: three short lists in the profile's colour. A line opens the posts behind it. */
import { CircleCheck, Dices, EqualApproximately, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { beat, cap, ideaSays, listOf, says } from "../../../../shared/reading";
import { timesShort, TRUST_NAMES, type Finding, type Idea, type Trust } from "../../../../shared/results";
import { cx } from "../../kit";
import type { Seen } from "./look";
import css from "./results.module.css";

const ICON: Record<Trust, LucideIcon> = { clear: CircleCheck, likely: EqualApproximately, luck: Dices };
/** How sure we are, with a sign and a word. */
export const TrustMark = ({ of }: { of: Trust }) => { const I = ICON[of]; return <span className={css.trust}><I size={15} aria-hidden />{TRUST_NAMES[of]}</span>; };
const FEW = 3;

export function Found({ s: { g, r }, onOpen, onPlan }: { s: Seen; onOpen: (f: Finding) => void; /** Not given to people who can only look. */ onPlan?: (i: Idea) => void }) {
  const [all, setAll] = useState(false), some = <X,>(xs: X[]) => (all ? xs : xs.slice(0, FEW)), more = Math.max(r.keep.length, r.rethink.length, r.ideas.length) > FEW;
  const line = (f: Finding) => <li key={`${f.dim}/${f.key}/${f.with?.key ?? ""}`}><button type="button" className={css.find} onClick={() => onOpen(f)}><span><b>{says(g, f)}</b><strong>{timesShort(f.times)}</strong></span><small><span>{cap(beat(f))}</span><TrustMark of={f.trust} /></small></button></li>;
  const where = (i: Idea) => { const ids = new Set(i.from!.rows); return `${timesShort(i.from!.times)} in ${listOf([...new Set(r.rows.filter((x) => ids.has(x.id)).map((x) => ({ short: "Shorts", long: "long videos", static: "statics" })[x.kind]))])}`; };
  // Nothing to keep and nothing to rethink: the headline has said so, and only what was never tried is left to show.
  const bare = !r.keep.length && !r.rethink.length; if (bare && !r.ideas.length) return null;
  return (
    <section className={cx(css.panel, bare && css.bare)} aria-label="What to keep doing, what to rethink and what was never tried">
      {!bare && <><div><h2>Keep doing</h2>{r.keep.length ? <ul>{some(r.keep).map(line)}</ul> : <p>Nothing stands out yet.</p>}</div>
      <div><h2>Rethink</h2>{r.rethink.length ? <ul>{some(r.rethink).map(line)}</ul> : <p>Nothing stands out as weak.</p>}</div></>}
      <div><h2>Not tried yet</h2>{r.ideas.length ? <ul>{some(r.ideas).map((i) => <li key={ideaSays(i)} className={css.idea}><div><b>{ideaSays(i)}</b>{i.from && <small>{where(i)}</small>}</div>{onPlan && <button type="button" onClick={() => onPlan(i)} aria-label={`Plan one: ${ideaSays(i)}`}>Plan one</button>}</li>)}</ul> : <p>{r.ever.length ? (r.unsorted || r.ever.some((x) => !x.hook) ? "Shows up once nearly every post says its hook." : "Every choice on the lists has been used.") : "Shows up after the first posts."}</p>}</div>
      {more && <button type="button" className={css.all} aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : "Show all"}</button>}
    </section>
  );
}
