/** The match: who you meet, your people, the pitch, the numbers, your hand. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Card } from "@/lib/cuprun/cards";
import { EXTRA, KIND_NAME } from "@/lib/cuprun/cards";
import { goalsFor, MATCH_NAME, ROUND_NAME, SIDE_KITS } from "@/lib/cuprun/cup";
import { MANAGER, type Owned } from "@/lib/cuprun/managers";
import * as R from "@/lib/cuprun/run";
import { CardArt, Count, Icon, Item, KindSign, num, Person, Pips, Plates, Rival, tallyOf, times, Words } from "./bits";
import type { Game, View } from "./game";
import { Springs } from "./spring";
export type Mode = "phone" | "wide" | "short";
export type P = { g: Game; v: View; mode: Mode };

export function Top({ g, r, left, right }: { g: Game; r: R.Run; left?: string; right?: React.ReactNode }) {
  return <header className="cr-top"><button type="button" className="cr-menu" onClick={() => g.sheet({ is: "menu" })} aria-label="Menu"><Icon i="menu" /></button><b className="cr-where">{left ?? ROUND_NAME[r.round - 1]}{!left && <small>{r.party ? "Party cup" : MATCH_NAME[r.match]}</small>}</b>{right}<b className="cr-cash"><Item id="coins" />£<Count n={r.cash} />m</b></header>;
}
/** The people on the bench. Tap one to read him, drag one to move him along the row, hover on a computer. */
export function Bench({ g, v, r, big }: { g: Game; v: View; r: R.Run; big?: boolean }) {
  const drag = useRef<{ key: number; x: number; moved: boolean; el: HTMLElement; w: number } | null>(null), seats = Math.max(R.seatsOf(r), r.managers.length);
  const down = (e: React.PointerEvent, o: Owned) => { const el = e.currentTarget as HTMLElement; drag.current = { key: o.key, x: e.clientX, moved: false, el, w: el.offsetWidth + 8 }; el.setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d) return; const x = e.clientX - d.x; if (Math.abs(x) > 9) d.moved = true; if (d.moved) { d.el.style.transform = `translate(${x}px,-8px) rotate(${Math.max(-8, Math.min(8, x / 10))}deg) scale(1.06)`; d.el.style.zIndex = "9"; } };
  const up = (i: number, e?: React.PointerEvent) => { const d = drag.current; drag.current = null; if (!d) return; d.el.style.transform = ""; d.el.style.zIndex = ""; if (!e) return; if (!d.moved) return g.sheet({ is: "who", key: d.key }); const to = Math.max(0, Math.min(r.managers.length - 1, i + Math.round((e.clientX - d.x) / d.w))); if (to !== i) g.seat(d.key, to); };
  return <div className="cr-bench" data-big={big || undefined} style={{ ["--n" as string]: seats }}>{Array.from({ length: seats }, (_, i) => { const o = r.managers[i]; if (!o) return <span key={`e${i}`} className="cr-seat" data-empty />; const hop = v.hop?.key === o.key ? v.hop : null, quiet = r.phase === "match" && r.m.quiet === i, tl = tallyOf(o), m = MANAGER[o.id];
    return <button type="button" key={o.key} className="cr-seat" data-quiet={quiet || undefined} data-side={i < seats / 2 ? "l" : "r"} aria-label={m.name} onPointerDown={(e) => down(e, o)} onPointerMove={move} onPointerUp={(e) => up(i, e)} onPointerCancel={() => up(i)} onKeyDown={(e) => e.key === "Enter" && g.sheet({ is: "who", key: o.key })}>
      <span className="cr-hop" key={hop ? `h${hop.n}` : "h"} data-hop={hop ? "" : undefined}><Person id={o.id} /></span>{R.onLoan(o) && <small className="cr-loan">Loan</small>}{quiet && <small className="cr-loan" data-quiet>Quiet</small>}{hop && <b className="cr-pop" key={`p${hop.n}`} data-tone={hop.tone}>{hop.words}</b>}
      <span className="cr-tip"><b>{m.name}</b><span><Words t={m.line} n={r.m.favourite} /></span>{tl && <span><Words t={tl} /></span>}{!R.onLoan(o) && <small>Sells for £{R.worth(o)}m</small>}</span></button>; })}</div>;
}
export const foeOf = (r: R.Run, match = r.match) => (match === 2 ? r.rules[r.round - 1] : `side${R.kitOf(r, match)}`);
function Foe({ g, v, r }: { g: Game; v: View; r: R.Run }) {
  const n = goalsFor(r.match), rule = R.ruleOf(r), k = Math.min(1, v.score / r.m.target); void SIDE_KITS;
  return <section className="cr-foebox" data-big={r.match === 2 || undefined}><button type="button" className="cr-foetop" data-h="rule" onClick={() => rule && g.sheet({ is: "rule" })}><Rival id={foeOf(r)} /><span><small>{rule ? "The big tie" : "Against"}</small><b>{R.sideOf(r)}</b>{rule && <em><Words t={rule.line} /></em>}</span></button>
    <div className="cr-score"><b className="cr-have"><Count n={v.score} /></b><span>{r.party ? "your score" : <>to beat <b>{num(r.m.target)}</b></>}</span>{!r.party && <div className="cr-goals" aria-label={`${v.goals} of ${n} goals`}>{Array.from({ length: n }, (_, i) => <i key={i} data-on={i < v.goals || undefined}><Item id="ball" /></i>)}</div>}</div>
    {!r.party && <div className="cr-bar"><i style={{ transform: `scaleX(${k})` }} />{Array.from({ length: n - 1 }, (_, i) => <u key={i} style={{ left: `${((i + 1) / n) * 100}%` }} />)}</div>}</section>;
}
export function Match({ g, v, r, mode, extra }: P & { r: R.Run; extra?: React.ReactNode }) {
  const gap = useRef<HTMLDivElement>(null), sum = useRef<HTMLDivElement>(null), cards = g.hand(), learning = r.first && r.round === 1 && r.match === 0, rule = R.ruleOf(r);
  useEffect(() => { g.dress(); g.preview(); }, [g, r.round, r.match, r.seed]);
  useEffect(() => { const goals = R.goalsNow(r); if (!g.v.busy && (g.v.goals !== goals || g.v.score !== r.m.score)) g.set({ goals, score: r.m.score }); }, [g, r]);
  useLayoutEffect(() => { const el = gap.current!, f = () => { const a = el.getBoundingClientRect(), s = sum.current?.getBoundingClientRect(); g.stage?.frame({ x: a.left, y: a.top, w: a.width, h: a.height - (mode === "wide" && !g.v.busy ? 66 : 0) }); if (s) g.stage?.flames({ x: s.left, y: s.top, w: s.width, h: s.height }, g.v.fire); }; f(); const o = new ResizeObserver(f); o.observe(el); addEventListener("resize", f); const t = setTimeout(f, 250), t2 = setTimeout(f, 60); return () => { o.disconnect(); clearTimeout(t); clearTimeout(t2); removeEventListener("resize", f); if (!g.v.busy) g.stage?.flames(null, 0); }; }, [g, mode, learning, v.busy, v.finale]);
  useEffect(() => g.stage?.flames(null, v.fire), [g, v.fire]); useEffect(() => () => g.stage?.douse(), [g]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || g.v.sheet || (e.target as HTMLElement).tagName === "INPUT") return; const k = e.key.toLowerCase(), n = k === "0" ? 10 : +k; if (g.v.busy) { if (k === " " || k === "enter") { e.preventDefault(); g.faster(); } return; } if (n >= 1 && n <= 10) { const c = g.hand()[n - 1]; if (c) g.pick(c.id); } else if (k === "enter" || k === " ") { e.preventDefault(); void g.attack(); } else if (k === "s") (g.v.run?.m.swaps ? g.swap() : g.toast("No swaps left")); else if (k === "r") g.sort(); else if (k === "escape") g.set({ sel: [], show: null }); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [g]);
  const s = v.show, sel = v.sel, swaps = r.m.swaps, left = r.m.attacks - (v.busy ? 1 : 0), hot = v.fire > 0.3;
  return <main className="cr-match" data-learning={learning || undefined} data-busy={v.busy || undefined} data-finale={v.finale || undefined} data-rule={rule ? "" : undefined} onPointerDown={() => v.busy && g.faster()}>
    <Top g={g} r={r} /><Foe g={g} v={v} r={r} />{extra}<Bench g={g} v={v} r={r} />
    <div className="cr-gap" ref={gap}>{v.stamp && <b className="cr-stamp" key={v.stamp.n} data-tone={v.stamp.tone}>{v.stamp.text}</b>}</div>
    <section className="cr-sums" data-hot={hot || undefined}><button type="button" className="cr-movename" data-h="moves" onClick={() => !v.busy && g.sheet({ is: "moves" })}>{s ? <><b>{s.name}</b><small>{s.dead ? "They have seen it: worth nothing" : `Level ${R.levelOf(r, s.id)}`}</small></> : <><b>Pick your attack</b><small>{learning ? "Up to five cards" : "See every move"}</small></>}</button>
      <div className="cr-sum" ref={sum}>{s?.total != null ? <span className="cr-total" key={`t${s.pulse}`} data-big={s.total >= r.m.target || undefined}><Plates text={num(s.total)} t={s.total >= r.m.target ? "gold" : "white"} /></span> : <><span key={s?.hot === "power" ? `p${s.pulse}` : "p"} data-pop={s?.hot === "power" || undefined}><Plates text={num(s?.power ?? 0)} t="power" /></span><i>×</i><span key={s?.hot === "mult" ? `m${s.pulse}` : "m"} data-pop={s?.hot === "mult" || undefined}><Plates text={times(s?.mult ?? 0)} t="mult" /></span></>}</div></section>
    <Hand g={g} v={v} r={r} cards={cards} mode={mode} />
    <footer className="cr-acts"><button type="button" className="cr-attack" data-h="attack" data-off={!sel.length || v.busy || undefined} onClick={() => void g.attack()}><b>Attack</b><Pips n={left} of={Math.max(r.m.attacks, 4)} /><kbd>Enter</kbd></button>
      {!(learning && !r.m.made) && <button type="button" className="cr-swapbtn" data-h="swap" data-off={!sel.length || !swaps || v.busy || undefined} onClick={() => (swaps ? g.swap() : g.toast("No swaps left"))}><b><Icon i="swap" />Swap</b><Pips n={swaps} of={Math.max(swaps, 3)} /><kbd>S</kbd></button>}
      {!learning && <button type="button" className="cr-sortbtn" onClick={() => g.sort()} aria-label="Sort your hand">{v.sort === "num" ? <b>11-1</b> : <span><KindSign k="pass" c="#6fb2ff" /><KindSign k="shot" c="#ff8a7a" /></span>}<small>Sort</small></button>}</footer>
  </main>;
}
function Hand({ g, v, r, cards, mode }: P & { r: R.Run; cards: Card[] }) {
  const box = useRef<HTMLDivElement>(null), sp = useRef<Springs | null>(null), [size, set] = useState({ w: 374, h: 220 }), rule = R.ruleOf(r), [tip, setTip] = useState<number | null>(null), spots = useRef<{ id: number; x: number; y: number }[]>([]), lastPop = useRef(0);
  useLayoutEffect(() => { const el = box.current!; const f = () => set({ w: el.clientWidth, h: el.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, [mode]);
  const ready = () => { const el = box.current; if (!el) return null; if (!sp.current) { sp.current = new Springs(el, { tap: (id) => g.pick(id), hover: setTip, lift: () => setTip(null), free: () => !g.v.busy, order: (id, x, y) => { let at = -1, near = 1e9; spots.current.forEach((s, i) => { const d = Math.hypot(s.x - x, (s.y - y) * 1.6); if (d < near) { near = d; at = i; } }); if (at >= 0 && spots.current[at].id !== id) g.carry(id, at); } }); } sp.current.start = { x: el.clientWidth + 40, y: el.clientHeight * 0.4 }; const here = new Map<number, HTMLElement>(); el.querySelectorAll<HTMLElement>(".cr-card").forEach((c) => here.set(+c.dataset.id!, c)); sp.current.keep(here); return sp.current; };
  useEffect(() => () => { sp.current?.stop(); sp.current = null; }, []);
  const still = useRef(size); if (!v.busy || !still.current) still.current = size; const n = cards.length, { w, h } = size, H = still.current.h, two = mode === "phone" && n > 5, per = two ? Math.ceil(n / 2) : Math.max(1, n), rows = two ? 2 : 1;
  const cw = Math.floor(mode === "phone" ? Math.min(108, (w - 10) / Math.max(4, Math.min(per, 4)) - 4, (H - 18) / (two ? 2.1 : 1.5)) : Math.min(mode === "short" ? 92 : 158, (H - (mode === "short" ? 10 : 34)) / 1.4)), ch = cw * 1.4;
  useLayoutEffect(() => {
    const s = ready(); if (!s) return; const gone = v.gone, play = gone.length, out: typeof spots.current = [];
    cards.forEach((c, i) => {
      const k = gone.indexOf(c.id); if (k >= 0) { const spare = v.spare.includes(c.id), cut = v.cuts.includes(c.id), live = v.live === c.id, ps = Math.min(mode === "phone" ? 0.84 : 0.86, (h - 20) / ch), step = Math.min(cw * ps + 8, (w - cw * ps - 8) / Math.max(1, play - 1)), x = w / 2 - cw / 2 + (k - (play - 1) / 2) * step; return s.place(c.id, { x, y: (mode === "phone" ? 6 : -6) + (live ? -16 : 0) + (spare ? 20 : 0), r: (k - (play - 1) / 2) * 1.2, s: ps * (live ? 1.14 : 1), z: live ? 60 : 30 + k, dim: spare || cut ? 0.45 : 1, wait: k * 45 }); }
      if (v.out.includes(c.id)) return s.place(c.id, { x: w + 80, y: -40, r: 50, s: 0.8, z: 50, wait: v.out.indexOf(c.id) * 30 });
      const row = two ? Math.floor(i / per) : 0, col = two ? i % per : i, inRow = two ? (row === 0 ? per : n - per) : n, step = inRow > 1 ? Math.min(mode === "phone" ? cw + 4 : cw * 0.9, (w - cw - 4) / (inRow - 1)) : 0, mid = col - (inRow - 1) / 2, on = v.sel.includes(c.id), x = w / 2 - cw / 2 + mid * step, y0 = two ? row * (h - ch - 18) + 15 : mode === "phone" ? 12 : (mode === "short" ? 8 : 26) + Math.abs(mid) ** 1.75 * (mode === "short" ? 0.7 : 1.5); out.push({ id: c.id, x: x + cw / 2, y: y0 + ch / 2 });
      s.place(c.id, { x, y: y0 - (on ? (mode === "phone" ? 13 : 26) : 0) + (play ? h + 60 : 0), r: two ? mid * 0.8 : mid * (mode === "phone" ? 1 : 1.5), s: on ? 1.04 : 1, z: (two ? row * 12 : 0) + i, dim: play && v.live !== c.id ? 0.55 : 1, wait: play ? 0 : (i % 8) * 18 });
    }); spots.current = out;
  }, [cards, v.gone, v.out, v.sel, v.live, v.cuts, v.spare, w, h, mode, cw, ch, n, two, per, rows]);
  useEffect(() => { const p = v.pop; if (p && p.n !== lastPop.current) { lastPop.current = p.n; sp.current?.jolt(p.id, p.tone === "low" ? 0.7 : 1); } }, [v.pop]);
  return <section className="cr-hand" ref={box} style={{ ["--cw" as string]: `${cw}px` }}>{cards.map((c, i) => { const at = v.sel.indexOf(c.id), on = at >= 0, cut = rule?.cut?.(c, 9) && !v.gone.includes(c.id), gone = v.cuts.includes(c.id), pop = v.pop?.id === c.id ? v.pop : null, e = (f: (s: Springs, e: PointerEvent) => void) => (x: React.PointerEvent) => { if (sp.current) f(sp.current, Object.assign(x.nativeEvent, {})); };
    return <button type="button" key={c.id} data-id={c.id} className="cr-card" data-h={`card-${c.id}`} data-on={on || undefined} data-live={v.live === c.id || undefined} data-bad={cut || gone || undefined} aria-pressed={on} aria-label={`${c.num} ${c.kind}`} onPointerDown={(x) => { x.currentTarget.setPointerCapture(x.pointerId); sp.current?.down(c.id, x.nativeEvent); }} onPointerMove={e((s, n2) => s.move(c.id, n2))} onPointerUp={e((s, n2) => s.up(c.id, n2))} onPointerCancel={() => sp.current?.cancel()} onPointerLeave={() => sp.current?.leave(c.id)} onKeyDown={(k) => { if (k.key === "Enter" && !v.sel.length) { k.preventDefault(); k.stopPropagation(); g.pick(c.id); } }}>
      <span className="cr-tilt"><CardArt c={c} deck={r.deckId} />{(cut || gone) && <i className="cr-cut" />}</span>{on && <em className="cr-order">{at + 1}</em>}{mode === "wide" && !v.busy && !on && <kbd>{i + 1}</kbd>}{pop && <b className="cr-pop" key={pop.n} data-tone={pop.tone}>{pop.words}</b>}
      {tip === c.id && mode !== "phone" && !v.busy && <span className="cr-tip cr-cardtip"><b>{c.num} {KIND_NAME[c.kind].toLowerCase()}</b><span>{cut ? "Scores nothing in this match" : <Words t={`{p+${c.num}} when he plays`} />}</span>{c.extra && <span>{EXTRA[c.extra].name}: <Words t={EXTRA[c.extra].line} /></span>}</span>}</button>; })}</section>;
}
