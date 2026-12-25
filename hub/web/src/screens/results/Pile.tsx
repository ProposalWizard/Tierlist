/** The posts behind one line of the page: how far apart they are, and each of them. */
import { useMemo, useState } from "react";
import { PLATFORM } from "../../../../shared/lists";
import { beat, posts, proof } from "../../../../shared/reading";
import { pile, timesWord, verdictOf, type Finding } from "../../../../shared/results";
import { Button, ButtonLink, Dialog, Empty } from "../../kit";
import { useWhen } from "../../lib/me";
import { full } from "../../lib/words";
import type { Start } from "../plan/NewVideo";
import { Times } from "./bits";
import { Dots, Follow, type Dot } from "./charts";
import { TrustMark } from "./Found";
import { usePictures, type Seen } from "./look";
import { PostLine } from "./Posts";
import css from "./results.module.css";

export interface Heap { title: string; ids: readonly string[]; finding?: Finding; /** A new video like these. */ start?: Start; /** All of one account: its followers show too. */ account?: string }
const STEP = 30;

export function PileWindow({ s: { g, sc, r, open }, of, onClose, onPlan, onOnly }: { s: Seen; of: Heap; onClose: () => void; onPlan?: (s: Start) => void; /** Shows the whole page for this account only. */ onOnly?: () => void }) {
  const when = useWhen(), [n, setN] = useState(STEP), ids = useMemo(() => new Set(of.ids), [of]), rows = useMemo(() => g.rows.filter((x) => ids.has(x.id)).sort((a, b) => (sc.get(b.id)?.times ?? -1) - (sc.get(a.id)?.times ?? -1) || b.at - a.at), [g, sc, ids]), p = useMemo(() => pile("", rows, sc), [rows, sc]);
  const dots = useMemo(() => { const seen = new Set(rows.map((x) => x.id)), rest = r.rows.filter((x) => !seen.has(x.id)).slice(0, 600); return [...rows, ...rest].flatMap((x): Dot[] => { const t = sc.get(x.id)?.times; return t == null ? [] : [{ id: x.id, at: x.at, times: t, mine: seen.has(x.id), title: x.title, sub: `${timesWord(t)}, ${when.date(when.dayOf(x.at))}` }]; }); }, [rows, r, sc, when]);
  const acc = of.account ? g.accounts.find((a) => a.id === of.account) : null, days = useMemo(() => (acc ? g.days.filter((d) => d.accountId === acc.id && d.followers != null && (!r.span.fromDay || d.day >= r.span.fromDay) && d.day <= r.span.toDay).map((d) => ({ day: d.day, n: d.followers! })) : []), [acc, g, r]);
  const pictures = usePictures(rows.slice(0, n).map((x) => x.videoId)), others = dots.some((d) => !d.mine);
  return (
    <Dialog title={of.title} wide onClose={onClose} foot={<>{acc?.url && <ButtonLink href={acc.url}>Open it on {PLATFORM[acc.platform].name}</ButtonLink>}{onOnly && <Button onClick={onOnly}>Show only this account</Button>}{onPlan && of.start && p.n > 0 && verdictOf(p.videos, p.times) !== "rethink" && <Button go onClick={() => onPlan(of.start!)}>Plan one like this</Button>}</>}>
      {!rows.length ? <Empty>Nothing went out here in these dates.</Empty> : <>
        <div className={css.sum1}><Times of={{ times: p.times, why: "Too early to say" }} big /><div><b>{p.times == null ? `${posts(p.n)}, too early to compare` : `${proof(p)}, ${beat(p)}`}</b><small>{p.views == null ? "No views known yet" : `${full(p.views)} views so far`}</small></div>{of.finding && <TrustMark of={of.finding.trust} />}</div>
        {dots.length > 2 && <figure><Dots dots={dots} onOpen={open} day={(ms) => when.date(when.dayOf(ms)).slice(4)} /><figcaption className={css.key}><i className={css.kdot} /><span>These posts</span>{others && <><i className={css.kother} /><span>Everything else in view</span></>}<i className={css.kusual} /><span>Normal for its account</span></figcaption></figure>}
        {days.length > 2 && <figure><h3>Followers</h3><Follow days={days} says={(d) => when.date(d).slice(4)} /></figure>}
        <ul className={css.lines}>{rows.slice(0, n).map((x) => <PostLine key={x.id} r={x} sc={sc.get(x.id)} g={g} pictures={pictures} onOpen={open} />)}</ul>
        {rows.length > n && <button type="button" className={css.link} onClick={() => setN(n + 60)}>Show more ({rows.length - n})</button>}
      </>}
    </Dialog>
  );
}
