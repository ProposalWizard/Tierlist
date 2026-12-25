/** What lies over the whiteboard while you work: corners to size by, the + to go on from, lines that show things line up, what is half made, and who changed what. */
import { Plus } from "lucide-react";
import { useSyncExternalStore, type CSSProperties } from "react";
import { around, type Rect } from "../../../../shared/board";
import { usePeople } from "../../lib/me";
import css from "./board.module.css";
import { isLine, type Corner, type Side } from "./desk";
import { arrowPaths, curve, penPath } from "./geo";
import { useDesk } from "./things";

const CORNERS: Corner[] = ["nw", "ne", "sw", "se"], SIDES: Side[] = ["t", "l", "b", "r"], O = { x: 0, y: 0 };
export function Over() {
  const desk = useDesk(), { store, view } = desk, people = usePeople();
  useSyncExternalStore(desk.on, desk.stamp); useSyncExternalStore(view.on, view.stamp); useSyncExternalStore(store.onAny, store.stampAny);
  const at = (r: Rect): CSSProperties => { const a = view.toScreen(r); return { left: a.x, top: a.y, width: a.w, height: a.h }; };
  const d = desk.draft, one = desk.edit ? desk.one : null, r = one && store.rect(one.id), s = r && view.toScreen(r), free = !desk.busy && !d && !desk.writing && !desk.frame && desk.tool === "pick" && !desk.several, big = !!s && s.w > 46 && s.h > 32, touch = desk.touch;
  const all = desk.picked.size > 1 && !desk.frame ? around([...desk.picked].map((i) => store.rect(i)).filter((x): x is Rect => !!x)) : null, ends = one?.kind === "arrow" && !desk.busy && !d && !desk.writing ? store.ends(one) : null;
  const tips = ends && (() => { const c = view, { p } = curve(ends.a, ends.b); return [["from", p[0]], ["to", p[3]]].map(([w, q]) => ({ which: w as string, ...c.toScreen({ ...(q as { x: number; y: number }), w: 0, h: 0 }) })); })();
  /** The sides where an arrow comes in: a + there would hide its point. */
  const taken = new Set(one && r && !isLine(one) ? store.tiedTo(one.id).flatMap((i) => { const a = store.shown.get(i); if (a?.data.toId !== one.id) return []; const { x, y } = store.arrow(a).p[3], far: [Side, number][] = [["l", Math.abs(x - r.x)], ["r", Math.abs(x - r.x - r.w)], ["t", Math.abs(y - r.y)], ["b", Math.abs(y - r.y - r.h)]]; return [far.reduce((m, f) => (f[1] < m[1] ? f : m))[0]]; }) : []);
  const g = `translate(${view.x} ${view.y}) scale(${view.k})`;
  return (
    <div className={`${css.over} ${touch ? css.touch : ""}`} aria-hidden>
      {all && <i className={css.joint} style={at({ x: all.x - 6 / view.k, y: all.y - 6 / view.k, w: all.w + 12 / view.k, h: all.h + 12 / view.k })} />}
      {desk.guides.map((l, i) => { const a = view.toScreen(l.flat ? { x: l.from, y: l.at, w: l.to - l.from, h: 0 } : { x: l.at, y: l.from, w: 0, h: l.to - l.from }); return <i key={i} className={css.guide} data-flat={l.flat || undefined} data-gap={l.gap || undefined} style={l.flat ? { left: a.x, top: a.y, width: Math.max(1, a.w), height: 1 } : { left: a.x, top: a.y, width: 1, height: Math.max(1, a.h) }} />; })}
      {desk.frame && <i className={css.frame} style={at(desk.frame)} />}
      {d?.is === "box" && <i className={css.drawing} style={at(d.r)} />}
      {d?.is === "pen" && <svg className={css.sketch} data-colour={desk.pen.colour ?? undefined} style={desk.pen.colour ? undefined : { stroke: "var(--ink)" }}><path transform={g} d={penPath(d.points)} strokeWidth={desk.pen.size} /></svg>}
      {d?.is === "arrow" && (() => { const { line, head } = arrowPaths(curve(d.a, d.b), O); return <svg className={css.sketch}><g transform={g}><path d={line} strokeWidth={2.5} /><path d={head} className={css.head} /></g></svg>; })()}
      {[...store.tags].map(([id, who]) => { const q = store.rect(id), p = people.get(who); if (!q || !p) return null; const a = view.toScreen(q); return <span key={id} className={css.tag} style={{ left: Math.max(4, Math.min(view.w - 60, a.x)), top: Math.max(30, a.y), background: p.colour }}>{p.name}</span>; })}
      {tips?.map((e) => <i key={e.which} className={css.end} data-end={e.which} style={{ left: e.x, top: e.y }} />)}
      {free && s && one && !ends && (
        <>
          {CORNERS.filter((c) => big || c === "se").map((c) => <i key={c} className={css.corner} data-size={c} style={{ left: c[1] === "w" ? s.x - 1 : s.x + s.w + 1, top: c[0] === "n" ? s.y - 1 : s.y + s.h + 1 }} />)}
          {!isLine(one) && s.w > 30 && SIDES.filter((e) => !taken.has(e) && (!touch || e === "r" || e === "b")).map((e) => {
            const off = touch ? 34 : 27, half = touch ? 22 : 15, left = e === "l" ? s.x - off : e === "r" ? s.x + s.w + off : s.x + s.w / 2, top = e === "t" ? s.y - off : e === "b" ? s.y + s.h + off : s.y + s.h / 2, c = view.toBoard({ x: left - half, y: top - half });
            // Only where it lies on nothing: over a neighbour it would catch the taps meant for that one.
            return desk.clear({ ...c, w: (half * 2) / view.k, h: (half * 2) / view.k }, one.id) && <i key={e} className={css.plus} data-plus={e} title="One more, joined to this. Or pull it to something to join them." style={{ left, top }}><Plus aria-hidden /></i>;
          })}
        </>
      )}
      {desk.dropping && <div className={css.dropping}>Drop it here</div>}
    </div>
  );
}
