/** Drawn charts for the Results pages. Widths are measured, so letters and lines keep their real size on every screen. Every value is also written out beside or under the chart. */
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { Left, Usual } from "../../../../shared/results";
import { full, short } from "../../lib/words";
import css from "./results.module.css";

export function useWidth<E extends HTMLElement>(): [RefObject<E | null>, number] {
  const ref = useRef<E>(null), [w, setW] = useState(0);
  useLayoutEffect(() => { const e = ref.current; if (!e) return; setW(e.clientWidth); const o = new ResizeObserver(() => setW(e.clientWidth)); o.observe(e); return () => o.disconnect(); }, []);
  return [ref, w];
}
/** Round steps from 0 to at least `max`: 0, 2,000, 4,000, 6,000. */
export function steps(max: number, want = 4): number[] {
  if (!(max > 0)) return [0, 1]; const raw = max / want, p = 10 ** Math.floor(Math.log10(raw)), s = Math.max(1, [1, 2, 5, 10].map((m) => m * p).find((x) => x >= raw - 1e-9)!), out = [0]; while (out.at(-1)! < max) out.push(out.at(-1)! + s); return out;
}
const line = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

/** A small box beside the point it is about. */
const Tip = ({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) => <div className={css.tip} style={{ top: Math.max(0, y), ...(x > w / 2 ? { right: w - x + 12 } : { left: x + 12 }) }}>{children}</div>;
/** Pointing, touching and the arrow keys all pick one of `n` places. */
function usePlace(n: number, at: (e: PointerEvent<HTMLElement>) => number | null) {
  const [i, setI] = useState<number | null>(null);
  return { i: i != null && i < n ? i : null, on: {
    onPointerMove: (e: PointerEvent<HTMLElement>) => setI(at(e)), onPointerDown: (e: PointerEvent<HTMLElement>) => setI(at(e)), onPointerLeave: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === "mouse") setI(null); }, onBlur: () => setI(null), onFocus: (e: { target: HTMLElement }) => { if (e.target.matches(":focus-visible")) setI((x) => x ?? n - 1); },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => { const by = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key]; if (by) { e.preventDefault(); setI((x) => Math.max(0, Math.min(n - 1, (x ?? n - 1) + by))); } else if (e.key === "Escape" && i != null) { e.preventDefault(); e.stopPropagation(); setI(null); } },
  } };
}
const ageSays = (d: number) => (d < 1 ? `${Math.max(1, Math.round(d * 24))} hours` : `${d < 10 && d % 1 > 0.05 && d % 1 < 0.95 ? d.toFixed(1) : Math.round(d)} day${Math.round(d) === 1 && !(d % 1 > 0.05 && d % 1 < 0.95) ? "" : "s"}`);

/** Views of one post since it went out, over what a post here usually has. Both start at 0. */
export function Climb({ mine, usual, to }: { mine: { day: number; views: number }[]; usual: Usual[]; /** Days along the bottom. */ to: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = w < 480 ? 210 : 240, L = 46, R = 56, T = 14, B = 28;
  const seen = useMemo(() => { const p = mine.filter((m) => m.day <= to); return p.length ? p : mine.slice(0, 1); }, [mine, to]), base = useMemo(() => usual.filter((u) => u.age <= to), [usual, to]);
  const max = Math.max(1, ...seen.map((m) => m.views), ...base.map((u) => u.high)), ys = steps(max, 3), top = ys.at(-1)!, X = (d: number) => L + (d / to) * Math.max(1, w - L - R), Y = (v: number) => T + (1 - v / top) * (H - T - B);
  const { i, on } = usePlace(seen.length, (e) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; let best = 0; seen.forEach((m, k) => { if (Math.abs(X(m.day) - x) < Math.abs(X(seen[best]!.day) - x)) best = k; }); return seen.length ? best : null; });
  const xs = to <= 3 ? [0, 1, 2, 3] : to <= 7 ? [0, 1, 3, 5, 7] : to <= 14 ? [0, 3, 7, 10, 14] : to <= 28 ? [0, 7, 14, 21, 28] : steps(to, w < 480 ? 3 : 5).filter((x) => x <= to), all: Usual[] = [{ age: 0, low: 0, mid: 0, high: 0, n: 0 }, ...base];
  const near = (day: number) => { const k = all.findIndex((u) => u.age >= day); if (k <= 0) return k === 0 ? all[0]! : null; const a = all[k - 1]!, b = all[k]!, s = (day - a.age) / (b.age - a.age), m = (p: number, q: number) => p + (q - p) * s; return { low: m(a.low, b.low), mid: m(a.mid, b.mid), high: m(a.high, b.high) }; };
  const last = seen.at(-1), end = base.at(-1), hit = i == null ? null : seen[i]!, usualNow = hit && base.length ? near(hit.day) : null; let ly = last ? Y(last.views) : 0, uy = end ? Y(end.mid) : 0; if (last && end && Math.abs(X(last.day) - X(end.age)) < 40 && Math.abs(ly - uy) < 16) { const up = ly <= uy; const mid = (ly + uy) / 2; ly = mid + (up ? -8 : 8); uy = mid + (up ? 8 : -8); }
  return (
    <div ref={ref} className={css.chart} style={{ height: H }} tabIndex={0} role="group" aria-label={`Views since it went out${base.length ? ", against a usual post here" : ""}. The left and right arrows move along it.`} {...on}>
      {w > 0 && <svg width={w} height={H} aria-hidden>
        {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v ? css.rule : css.base} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
        {xs.map((d) => <text key={d} x={X(d)} y={H - 7} textAnchor={d === 0 ? "start" : "middle"}>{d === 0 ? "Out" : d === xs.at(-1) && w > 480 ? `${d} days` : d}</text>)}
        {base.length > 0 && <><path d={`${line(all.map((u) => [X(u.age), Y(u.high)]))}${line([...all].reverse().map((u) => [X(u.age), Y(u.low)])).replace("M", "L")}Z`} className={css.band} /><path d={line(all.map((u) => [X(u.age), Y(u.mid)]))} className={css.usual} /></>}
        {end && <text x={X(end.age) + 8} y={uy + 4} className={css.dimt}>{short(end.mid)}</text>}
        {seen.length > 0 && <path d={line([[X(0), Y(0)], ...seen.map((m) => [X(m.day), Y(m.views)] as const)])} className={css.mine} />}
        {last && <><circle cx={X(last.day)} cy={Y(last.views)} r={4.5} className={css.dot} /><text x={X(last.day) + 9} y={ly + 4} className={css.strong}>{short(last.views)}</text></>}
        {hit && <><line x1={X(hit.day)} x2={X(hit.day)} y1={T} y2={H - B} className={css.cross} /><circle cx={X(hit.day)} cy={Y(hit.views)} r={5} className={css.dot} />{usualNow && <circle cx={X(hit.day)} cy={Y(usualNow.mid)} r={4} className={css.udot} />}</>}
      </svg>}
      <div aria-live="polite">{hit && <Tip x={X(hit.day)} y={T} w={w}><span className="dim">After {ageSays(hit.day)}</span><b><i className={css.kmine} />{full(hit.views)} views</b>{usualNow && <span><i className={css.kusual} />Usual {full(usualNow.mid)}</span>}{usualNow && usualNow.high > 0 && <span className="dim">Half land between {short(usualNow.low)} and {short(usualNow.high)}</span>}</Tip>}</div>
    </div>
  );
}

/** How many are still watching along the video. */
export function Watching({ left, seconds, drop, says }: { left: Left[]; seconds: number | null; drop: { at: number; lost: number } | null; /** A place in the video: "0:12", or "24% in" */ says: (at: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = w < 480 ? 180 : 200, L = 46, R = 14, T = 14, B = 28, top = Math.max(1, Math.ceil(Math.max(...left.map((p) => p.left)) * 4 - 0.02) / 4), X = (a: number) => L + a * Math.max(1, w - L - R), Y = (v: number) => T + (1 - v / top) * (H - T - B);
  const { i, on } = usePlace(left.length, (e) => { const a = (e.clientX - e.currentTarget.getBoundingClientRect().left - L) / Math.max(1, w - L - R); let best = 0; left.forEach((p, k) => { if (Math.abs(p.at - a) < Math.abs(left[best]!.at - a)) best = k; }); return best; }), hit = i == null ? null : left[i]!;
  const pts = left.map((p) => [X(p.at), Y(p.left)] as const), from = drop && left.find((p) => p.at === drop.at), ys = top > 1.01 ? [0, 0.5, 1, top].filter((v, k, a) => a.indexOf(v) === k) : [0, 0.5, 1], under = from ? Y(from.left) < 46 : false;
  return (
    <div ref={ref} className={css.chart} style={{ height: H }} tabIndex={0} role="group" aria-label="How many are still watching. The left and right arrows move along the video." {...on}>
      {w > 0 && <svg width={w} height={H} aria-hidden>
        {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v ? css.rule : css.base} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{Math.round(v * 100)}%</text></g>)}
        {[0, 0.5, 1].map((a) => <text key={a} x={X(a)} y={H - 7} textAnchor={a === 0 ? "start" : a === 1 ? "end" : "middle"}>{a === 0 ? (seconds ? "0:00" : "Start") : a === 1 && !seconds ? "End" : says(a)}</text>)}
        <path d={`${line(pts)}L${pts.at(-1)![0].toFixed(1)} ${Y(0)}L${pts[0]![0].toFixed(1)} ${Y(0)}Z`} className={css.wash} /><path d={line(pts)} className={css.mine} />
        {from && <><circle cx={X(from.at)} cy={Y(from.left)} r={4.5} className={css.dot} /><text x={X(from.at) + (X(from.at) > w * 0.6 ? -10 : 10)} y={under ? Y(from.left) + 20 : Y(from.left) - 10} textAnchor={X(from.at) > w * 0.6 ? "end" : "start"} className={css.strong}>Biggest drop, {says(from.at)}</text></>}
        {hit && <><line x1={X(hit.at)} x2={X(hit.at)} y1={T} y2={H - B} className={css.cross} /><circle cx={X(hit.at)} cy={Y(hit.left)} r={5} className={css.dot} /></>}
      </svg>}
      <div aria-live="polite">{hit && <Tip x={X(hit.at)} y={T} w={w}><span className="dim">At {says(hit.at)}</span><b>{Math.round(hit.left * 100)}% still watching</b></Tip>}</div>
    </div>
  );
}

export interface Dot { id: string; at: number; times: number; mine: boolean; title: string; sub: string }
/** Every post in view as a dot: when it went out, and how it did against normal. The ones being looked at are filled. */
export function Dots({ dots, onOpen, day }: { dots: Dot[]; onOpen: (id: string) => void; /** "Mon 7 Dec" */ day: (ms: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = 210, L = 40, R = 52, T = 12, B = 28, lg = (t: number) => Math.log2(Math.max(t, 0.06));
  const s = useMemo(() => [...dots].sort((a, b) => a.at - b.at), [dots]), mine = useMemo(() => s.filter((d) => d.mine), [s]), a = Math.min(...s.map((d) => d.at)), b = Math.max(...s.map((d) => d.at)), lo = Math.min(-1, Math.floor(Math.min(...s.map((d) => lg(d.times))) * 2) / 2), hi = Math.max(1, Math.ceil(Math.max(...s.map((d) => lg(d.times))) * 2) / 2);
  const X = (t: number) => (b === a ? (L + w - R) / 2 : L + 8 + ((t - a) / (b - a)) * Math.max(1, w - L - R - 16)), Y = (t: number) => T + (1 - (lg(t) - lo) / (hi - lo)) * (H - T - B), ticks = [0.0625, 0.125, 0.25, 0.5, 1, 2, 4, 8, 16, 32].filter((t) => lg(t) >= lo - 0.01 && lg(t) <= hi + 0.01);
  const pick = (e: PointerEvent<HTMLElement>) => { const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top; let best = -1, far = 30; s.forEach((d, k) => { const m = Math.hypot(X(d.at) - x, Y(d.times) - y) - (d.mine ? 6 : 0); if (m < far) { far = m; best = k; } }); return best < 0 ? null : best; }, { i, on } = usePlace(s.length, pick), hit = i == null ? null : s[i]!;
  return (
    <div ref={ref} className={css.chart} style={{ height: H, cursor: hit ? "pointer" : undefined }} aria-hidden {...{ onPointerMove: on.onPointerMove, onPointerDown: on.onPointerDown, onPointerLeave: on.onPointerLeave }} onClick={() => { if (hit && matchMedia("(hover: hover)").matches) onOpen(hit.id); }}>
      {w > 0 && <svg width={w} height={H}>
        {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className={t === 1 ? css.normal : css.rule} /><text x={L - 7} y={Y(t) + 4} textAnchor="end">{t < 0.2 ? t.toFixed(2) : t}x</text></g>)}
        <text x={w - R + 7} y={Y(1) + 4}>Normal</text><text x={L} y={H - 7}>{day(a)}</text>{b > a && <text x={w - R} y={H - 7} textAnchor="end">{day(b)}</text>}
        {s.filter((d) => !d.mine).map((d) => <circle key={d.id} cx={X(d.at)} cy={Y(d.times)} r={4} className={css.other} />)}{mine.map((d) => <circle key={d.id} cx={X(d.at)} cy={Y(d.times)} r={5.5} className={css.dot} />)}
        {hit && <circle cx={X(hit.at)} cy={Y(hit.times)} r={8} className={css.ring} />}
      </svg>}
      {hit && <Tip x={X(hit.at)} y={Math.min(Y(hit.times) - 10, H - 92)} w={w}><b>{hit.title}</b><span>{hit.sub}</span></Tip>}
    </div>
  );
}

/** A small line without numbers: they stand beside it. */
export function Spark({ values, w = 84, h = 24 }: { values: number[]; w?: number; h?: number }) {
  if (values.length < 2) return null; const lo = Math.min(...values), hi = Math.max(...values), X = (i: number) => 3 + (i / (values.length - 1)) * (w - 8), Y = (v: number) => (hi === lo ? h / 2 : 4 + (1 - (v - lo) / (hi - lo)) * (h - 8));
  return <svg width={w} height={h} className={css.spark} aria-hidden><path d={line(values.map((v, i) => [X(i), Y(v)]))} /><circle cx={X(values.length - 1)} cy={Y(values.at(-1)!)} r={3} /></svg>;
}
/** Parts of a whole, longest first, each with its number. */
export const Bars = ({ parts }: { parts: { name: string; share: number }[] }) => { const most = Math.max(...parts.map((p) => p.share), 0.01); return <ul className={css.bars}>{parts.map((p) => <li key={p.name}><span title={p.name}>{p.name}</span><i aria-hidden><i style={{ width: `${Math.max(1, (100 * p.share) / most)}%` }} /></i><b>{p.share < 0.01 ? "under 1" : Math.round(p.share * 100)}%</b></li>)}</ul>; };
/** Followers of one account over the days. The side does not start at 0, so its numbers are written out. */
export function Follow({ days, says }: { days: { day: string; n: number }[]; /** "Mon 7 Dec" */ says: (d: string) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>(), H = 170, L = 52, R = 56, T = 12, B = 26, at = (d: string) => Date.parse(`${d}T12:00:00Z`), a = at(days[0]!.day), b = at(days.at(-1)!.day);
  const ns = days.map((d) => d.n), low = Math.min(...ns), high = Math.max(...ns), step = steps(Math.max(3, high - low), 3)[1]!, lo = Math.max(0, Math.floor(low / step) * step), hi = Math.max(lo + step, Math.ceil(high / step) * step), ys: number[] = []; for (let v = lo; v <= hi + 0.5; v += step) ys.push(v);
  const X = (d: string) => L + ((at(d) - a) / Math.max(1, b - a)) * Math.max(1, w - L - R), Y = (n: number) => T + (1 - (n - lo) / (hi - lo)) * (H - T - B), last = days.at(-1)!;
  const { i, on } = usePlace(days.length, (e) => { const x = e.clientX - e.currentTarget.getBoundingClientRect().left; let best = 0; days.forEach((d, k) => { if (Math.abs(X(d.day) - x) < Math.abs(X(days[best]!.day) - x)) best = k; }); return best; }), hit = i == null ? null : days[i]!;
  return (
    <div ref={ref} className={css.chart} style={{ height: H }} tabIndex={0} role="group" aria-label={`Followers from ${says(days[0]!.day)} to ${says(last.day)}. The left and right arrows move along it.`} {...on}>
      {w > 0 && <svg width={w} height={H} aria-hidden>
        {ys.map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={css.rule} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{hi - lo < 1000 && hi >= 1000 ? full(v) : short(v)}</text></g>)}
        <text x={L} y={H - 6}>{says(days[0]!.day)}</text><text x={w - R} y={H - 6} textAnchor="end">{says(last.day)}</text>
        <path d={line(days.map((d) => [X(d.day), Y(d.n)]))} className={css.mine} /><circle cx={X(last.day)} cy={Y(last.n)} r={4.5} className={css.dot} /><text x={X(last.day) + 9} y={Y(last.n) + 4} className={css.strong}>{full(last.n)}</text>
        {hit && <><line x1={X(hit.day)} x2={X(hit.day)} y1={T} y2={H - B} className={css.cross} /><circle cx={X(hit.day)} cy={Y(hit.n)} r={5} className={css.dot} /></>}
      </svg>}
      <div aria-live="polite">{hit && <Tip x={X(hit.day)} y={T} w={w}><span className="dim">{says(hit.day)}</span><b>{full(hit.n)} followers</b></Tip>}</div>
    </div>
  );
}
