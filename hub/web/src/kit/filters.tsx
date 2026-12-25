/**
 * Filters for a list, the same on every page. They live in the page's address, so Back, a refresh or a link brings them back.
 *   const fl = useFilters({ q: "", stage: "", who: "" });                     everything is text; "" means "any"
 *   <FilterBar of={fl} search="Search videos" views="plan" items={[
 *     { label: "Stage", key: "stage", show: <StagePick empty="Any stage" value={…fl.f.stage || null} onValue={(v) => fl.set({ stage: v ?? "" })} /> },
 *     { label: "Series", key: "series", more: true, show: … },               only behind "More filters"
 *   ]} />
 * On a phone only the search box and one Filters button show; the button opens the rest.
 */
import { BookmarkPlus, ListFilter, SlidersHorizontal, Trash2 } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "wouter";
import { useAct } from "../lib/hub";
import { useBasics, useSpace } from "../lib/me";
import { Button, cx, Field, IconButton, Input, SearchBox } from "./controls";
import css from "./kit.module.css";
import { Dialog, Menu } from "./overlay";

export interface Filters<K extends string = string> {
  f: Record<K, string>; set: (p: Partial<Record<K, string>>) => void; clear: () => void;
  /** How many are in use, and which. */ n: number; used: (k: K) => boolean;
  /** Only the ones in use: what a saved view keeps. */ data: Partial<Record<K, string>>;
  /** Puts a saved view in place. */ load: (d: Record<string, unknown>) => void;
}
/** `quiet`: keys that are a way of looking, not a filter (view=board, sort=…): kept in the address and in saved views, not counted, not cleared. */
export function useFilters<K extends string>(start: Record<K, string>, quiet: readonly NoInfer<K>[] = []): Filters<K> {
  const [sp, setSp] = useSearchParams(), first = useRef(start).current, keys = useRef(Object.keys(start) as K[]).current, still = useRef(new Set<string>(quiet)).current;
  const read = (p: URLSearchParams) => Object.fromEntries(keys.map((k) => [k, p.get(k) ?? first[k]])) as Record<K, string>;
  const [f, setF] = useState(() => read(sp)), now = useRef(f), wrote = useRef(sp.toString()), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { const s = sp.toString(); if (s !== wrote.current) { wrote.current = s; now.current = read(sp); setF(now.current); } }, [sp]);
  useEffect(() => () => clearTimeout(t.current), []);
  return useMemo(() => {
    const put = (next: Record<K, string>) => {
      now.current = next; setF(next); clearTimeout(t.current);
      // Typing changes the address once it stops for a moment: browsers refuse a hundred changes in a row.
      t.current = setTimeout(() => setSp((old) => { const p = new URLSearchParams(old); for (const k of keys) if (next[k] === first[k]) p.delete(k); else p.set(k, next[k]); wrote.current = p.toString(); return p; }, { replace: true }), 220);
    };
    const used = (k: K) => f[k] !== first[k], on = keys.filter(used);
    return { f, set: (p) => put({ ...now.current, ...p }), clear: () => put({ ...now.current, ...Object.fromEntries(keys.filter((k) => !still.has(k)).map((k) => [k, first[k]])) }), n: on.filter((k) => !still.has(k)).length, used, data: Object.fromEntries(on.map((k) => [k, f[k]])) as Partial<Record<K, string>>, load: (d) => put({ ...first, ...Object.fromEntries(keys.filter((k) => typeof d[k] === "string").map((k) => [k, d[k]])) }) };
  }, [f]);
}

export interface FilterItem<K extends string> { label: string; key: K; show: ReactNode; /** Only behind the button, on a computer too. */ more?: boolean }
export function FilterBar<K extends string>({ of, search, items, views, end, children }: { of: Filters<K>; /** "Search videos". Needs a "q" filter. */ search?: string; items: readonly (FilterItem<K> | false | null)[]; /** The name of this screen, to offer saved views. */ views?: string; /** Right-hand side: a Table | Board switch. */ end?: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false), all = items.filter((i): i is FilterItem<K> => !!i), more = all.filter((i) => i.more), n = more.filter((i) => of.used(i.key)).length, inBox = all.filter((i) => of.used(i.key)).length;
  return (
    <div className={css.filters}>
      {search && <SearchBox label={search} value={(of.f as Record<string, string>).q ?? ""} onValue={(q) => of.set({ q } as unknown as Partial<Record<K, string>>)} />}
      {all.filter((i) => !i.more).map((i) => <div key={i.key} className={cx(css.fitem, of.used(i.key) && css.fon)}>{i.show}</div>)}
      {children}
      {more.length > 0 && <Button className={css.fmore} icon={SlidersHorizontal} on={n > 0 || undefined} onClick={() => setOpen(true)}>{n ? `More filters (${n})` : "More filters"}</Button>}
      {all.length > 0 && <Button className={css.fphone} icon={ListFilter} on={inBox > 0 || undefined} onClick={() => setOpen(true)}>{inBox ? `Filters (${inBox})` : "Filters"}</Button>}
      {views && <SavedViews of={of} screen={views} />}
      {of.n > 0 && <Button text small className={css.fclear} onClick={of.clear}>Clear</Button>}
      {end && <div className={css.fend}>{end}</div>}
      {open && <Dialog title="Filters" onClose={() => setOpen(false)} onSubmit={() => setOpen(false)} foot={<>{of.n > 0 && <Button onClick={of.clear}>Clear all</Button>}<Button go submit>Show them</Button></>}>{all.map((i) => <Fragment key={i.key}><Field label={i.label}>{i.show}</Field></Fragment>)}</Dialog>}
    </div>
  );
}

/** Your saved ways of looking at this page. Everyone in the profile sees them. */
export function SavedViews<K extends string>({ of, screen }: { of: Filters<K>; screen: string }) {
  const { views } = useBasics(), { may } = useSpace(), mine = views.filter((v) => v.screen === screen), [ask, setAsk] = useState<"" | "new" | "tidy">(""), same = (d: Record<string, unknown>) => JSON.stringify(Object.entries(d).sort()) === JSON.stringify(Object.entries(of.data).sort()), can = may.edit;
  const has = Object.keys(of.data).length > 0; if (!mine.length && (!has || !can)) return null;
  return (
    <>
      <Menu items={[...mine.map((v) => ({ label: v.name, on: same(v.data), onPick: () => of.load(v.data) })), mine.length > 0 && can && ("line" as const), can && { label: "Save this view", note: has ? undefined : "Pick some filters first", icon: BookmarkPlus, off: !has, onPick: () => setAsk("new") }, can && mine.length > 0 && { label: "Rename or remove views", icon: SlidersHorizontal, onPick: () => setAsk("tidy") }]} button={(p) => <Button {...p} text className={css.fviews}>{mine.find((v) => same(v.data))?.name ?? "Saved views"}</Button>} />
      {ask === "new" && <NewView of={of} screen={screen} onClose={() => setAsk("")} />}{ask === "tidy" && <TidyViews screen={screen} onClose={() => setAsk("")} />}
    </>
  );
}
function NewView<K extends string>({ of, screen, onClose }: { of: Filters<K>; screen: string; onClose: () => void }) {
  const [name, setName] = useState(""), [why, setWhy] = useState<string | null>(null), save = useAct("view.save", { says: "Saved. It is in the list for everyone.", failed: setWhy, done: onClose });
  return <Dialog title="Save this view" onClose={onClose} onSubmit={() => (name.trim() ? void save.run({ name: name.trim(), screen, data: of.data }) : setWhy("Give it a name."))} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={save.busy}>Save it</Button></>}><Field label="Name" error={why} help="For example: Mikey's shorts this week"><Input autoFocus maxLength={60} value={name} onValue={(v) => { setName(v); setWhy(null); }} /></Field></Dialog>;
}
function TidyViews({ screen, onClose }: { screen: string; onClose: () => void }) {
  const { views } = useBasics(), mine = views.filter((v) => v.screen === screen), save = useAct("view.save"), remove = useAct("view.remove", { says: "Removed." });
  return <Dialog title="Saved views" onClose={onClose} foot={<Button go onClick={onClose}>Done</Button>}>{mine.length ? mine.map((v) => <div key={v.id} className="row" style={{ flexWrap: "nowrap" }}><Input aria-label={`Name of ${v.name}`} defaultValue={v.name} maxLength={60} onBlur={(e) => { const name = e.target.value.trim(); if (name && name !== v.name) void save.run({ id: v.id, name, screen, data: v.data }); }} /><IconButton icon={Trash2} label={`Remove ${v.name}`} onClick={() => void remove.run({ id: v.id })} /></div>) : <p>There are none left.</p>}</Dialog>;
}
