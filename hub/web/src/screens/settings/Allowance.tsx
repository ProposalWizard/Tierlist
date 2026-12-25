/** How much of the day's free Cloudflare allowance is gone, and the days before. Quiet while there is plenty; loud once posts could stop. */
import { ChevronDown } from "lucide-react";
import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { addDays, daysBetween, niceDay } from "../../../../shared/time";
import { Answer, Notice } from "../../kit";
import type { ResultOf } from "../../lib/hub";
import { useMe, useWhen } from "../../lib/me";
import css from "./settings.module.css";

type Used = ResultOf<"usage">;
/** From here the Plan sends people to this page (WARN in worker/core/usage.ts). */
const HOT = 0.7, DAY = 86_400_000;
export const nearlyGone = (u: Used | undefined) => !!u?.most && u.used >= HOT;
const share = (n: number) => (n > 0 && n < 0.01 ? "less than 1%" : `${Math.min(100, Math.floor(n * 100))}%`);

export function Allowance({ of: q }: { of: UseQueryResult<Used, Error> }) {
  const [open, setOpen] = useState(false), id = useId(), when = useWhen(), { person } = useMe();
  return (
    <Answer of={q} wait={<div className={css.allow}><p className="dim">Free allowance today</p><Gauge at={0} /></div>}>{(u) => {
      if (!u.most) return <p className={css.allow}>No daily limit: the hub is on Cloudflare's paid plan.</p>;
      // Cloudflare's day ends at midnight in Greenwich. That is what the clock says here then.
      const clock = when.clock((Math.floor(Date.now() / DAY) + 1) * DAY), until = clock === "00:00" ? "midnight" : clock, out = u.used >= 1, hot = nearlyGone(u);
      const why = <p>{out ? "Everything stops" : "At 100% everything stops"} until {until}, posts too. Cloudflare's $5 a month plan has no daily limit.{person.admin && <> <a className={css.go} href="https://dash.cloudflare.com/?to=/:account/workers/plans" target="_blank" rel="noreferrer">See the plan</a></>}</p>;
      const more = (words: string) => <button type="button" className={css.open} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span>{words}</span><ChevronDown aria-hidden /></button>;
      if (hot) return <Notice tone={out ? "bad" : "warn"}><div className={css.hot}><b>{out ? "Today's free allowance is used up" : `${share(u.used)} of today's free allowance is used`}</b><Gauge at={u.used} tone={out ? "bad" : "warn"} />{why}{u.days.length > 0 && more("The days before")}{open && <div id={id}><Days u={u} /></div>}</div></Notice>;
      return <div className={css.allow}>{u.days.length ? more(`Free allowance today: ${share(u.used)} used`) : <p>Free allowance today: {share(u.used)} used</p>}<Gauge at={u.used} />{open && <div id={id} className={css.under2}><Days u={u} />{why}</div>}</div>;
    }}</Answer>
  );
}

const Gauge = ({ at, tone }: { at: number; tone?: "warn" | "bad" }) => <div className={css.gauge} data-tone={tone} role="meter" aria-label="Free allowance used today" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.floor(at * 100))}><i style={{ width: `${Math.min(100, at * 100)}%` }} /></div>;

/** One thin column a day, today last. Pointing, touching and the arrow keys name a day; until then the line says which day was the fullest. */
function Days({ u }: { u: Used }) {
  const [at, setAt] = useState<number | null>(null), by = new Map(u.days.map((d) => [d.day, d.used])), first = u.days.at(-1)?.day ?? u.day, n = Math.min(30, daysBetween(first, u.day)) + 1;
  const all = Array.from({ length: n }, (_, i) => { const day = addDays(u.day, i - n + 1); return { day, used: i === n - 1 ? u.used : (by.get(day) ?? 0) }; });
  const top = all.slice(0, -1).reduce((a, b) => (b.used > a.used ? b : a)), name = (d: string) => (d === u.day ? "Today" : niceDay(d, u.day)), hit = at === null ? null : all[at]!;
  const pick = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))); };
  const key = (e: KeyboardEvent<HTMLElement>) => { const step = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key]; if (step) { e.preventDefault(); setAt((x) => Math.max(0, Math.min(n - 1, (x ?? n - 1) + step))); } else if (e.key === "Escape" && at !== null) { e.preventDefault(); e.stopPropagation(); setAt(null); } };
  return (
    <div className={css.days}>
      <p><span aria-live="polite">{hit ? <>{name(hit.day)}: <b>{share(hit.used)}</b></> : <>Fullest day, {niceDay(top.day, u.day)}: <b>{share(top.used)}</b></>}</span><span>100%</span></p>
      <div className={css.cols} role="group" tabIndex={0} aria-label="How much was used each day. The left and right arrows move along the days." onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }} onBlur={() => setAt(null)} onKeyDown={key}>{all.map((d, i) => <i key={d.day} data-at={i === at || undefined}><i style={{ height: `${Math.min(100, d.used * 100)}%` }} /></i>)}</div>
      <div className={css.ends}><span>{niceDay(all[0]!.day, u.day)}</span><span>Today</span></div>
    </div>
  );
}
