/** The swipe file: videos from anywhere that are worth learning from, and creators to work with. */
import { Check, Plus } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "wouter";
import { KIND_NAMES, KINDS } from "../../../../shared/lists";
import { SITE_NAMES } from "../../../../shared/link";
import type { SwipeView } from "../../../../shared/types";
import { Answer, Button, Empty, FilterBar, ForClaude, Pick, PlatformMark, Tabs, Top, useFilters } from "../../kit";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { AddExample, type Begin } from "./Add";
import { canTake, Picture } from "./bits";
import { choicesIn, fits, linkOf } from "./find";
import { FromAnywhere } from "./FromAnywhere";
import { OneExample } from "./One";
import { Partners } from "./Partners";
import css from "./swipe.module.css";

export default function Swipe() {
  const [sp, setSp] = useSearchParams(), partners = sp.get("view") === "partners"; useTitle(partners ? "Partners" : "Swipe file"); useEffect(() => keepList("/swipe"), [sp]);
  const tabs = <Tabs label="Swipe file" className={css.tabs} value={partners ? "partners" : "examples"} onValue={(v) => setSp(v === "partners" ? { view: "partners" } : {})} options={[{ value: "examples", label: "Examples" }, { value: "partners", label: "Partners" }]} />;
  return partners ? <Partners tabs={tabs} /> : <Examples tabs={tabs} />;
}

/** The address holds which example is open, so Back closes it and a link opens it. */
function useOpen() {
  const [sp, setSp] = useSearchParams(), id = sp.get("open"), pushed = useRef(false), put = (to: string | null, replace: boolean) => setSp((old) => { const p = new URLSearchParams(old); if (to) p.set("open", to); else p.delete("open"); return p; }, { replace });
  return { id, open: (to: string) => { pushed.current = true; put(to, false); }, move: (to: string) => put(to, true), close: () => { if (pushed.current) { pushed.current = false; history.back(); } else put(null, true); }, mark: () => { pushed.current = true; } };
}

const NONE = { q: "", platform: "", tag: "", kind: "", hook: "", read: "", away: "" };
function Examples({ tabs }: { tabs: React.ReactNode }) {
  const { may } = useSpace(), fl = useFilters(NONE), away = fl.f.away === "yes", q = useQ("swipes.list", away ? { archived: true } : {}, { keep: true }), at = useOpen(), [adding, setAdding] = useState<Begin | null>(null), [how, setHow] = useState(false), over = useDrop(may.edit && !adding && !at.id, setAdding);
  const all = q.data ?? [], f = useDeferredValue(fl.f), shown = useMemo(() => all.filter((s) => fits(s, f)), [all, f]), link = linkOf(fl.f.q), unread = all.filter((s) => s.state !== "read").length;
  const pick = (key: "platform" | "tag" | "hook", empty: string, options: { value: string; label: string }[]) => <Pick aria-label={empty} empty={empty} value={fl.f[key] || null} onValue={(v) => fl.set({ [key]: v ?? "" })} options={options} />, plain = (l: string[]) => l.map((v) => ({ value: v, label: v }));
  const platforms = choicesIn(all, (s) => [s.platform]).map((v) => ({ value: v, label: SITE_NAMES[v] ?? v })).sort((a, b) => a.label.localeCompare(b.label));
  return (
    <>
      <Top title="Swipe file" sub={<><span className={css.computer}>Save any video you like. </span>Claude writes down why it works.</>}>{may.edit && <><Button className={css.half} onClick={() => setHow(true)}><span className={css.computer}>Save from any page</span><span className={css.phone}>From your phone</span></Button><Button go icon={Plus} className={css.half} onClick={() => setAdding({})}>Save an example</Button></>}</Top>
      {tabs}
      <Answer of={q} lines={8}>{() => !all.length && !away ? <Empty title="Nothing saved yet" action={may.edit && <Button go icon={Plus} onClick={() => setAdding({})}>Save an example</Button>}>See a video you wish we had made? Paste its link here.</Empty> : (
        <>
          <FilterBar of={fl} search="Search the swipe file" views="swipe" items={[
            { label: "Platform", key: "platform", show: pick("platform", "Any platform", platforms) },
            { label: "Tag", key: "tag", show: pick("tag", "Any tag", plain(choicesIn(all, (s) => s.tags ?? []))) },
            { label: "Read by Claude", key: "read", show: <Pick aria-label="Read by Claude" empty="Read or not" value={fl.f.read || null} onValue={(v) => fl.set({ read: v ?? "" })} options={[{ value: "no", label: "Not read yet" }, { value: "yes", label: "Read" }]} /> },
            { label: "Format", key: "kind", more: true, show: <Pick aria-label="Format" empty="Any format" value={fl.f.kind || null} onValue={(v) => fl.set({ kind: v ?? "" })} options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] })).sort((a, b) => a.label.localeCompare(b.label))} /> },
            { label: "Hook", key: "hook", more: true, show: pick("hook", "Any hook", plain(choicesIn(all, (s) => [s.hook]))) },
            { label: "Put away", key: "away", more: true, show: <Pick aria-label="Put away" empty="Only the ones in use" value={fl.f.away || null} onValue={(v) => fl.set({ away: v ?? "" })} options={[{ value: "yes", label: "Only the ones put away" }]} /> },
          ]} />
          {unread > 1 && may.edit && !away && !fl.n && <div className={css.line}><span className="dim s">Claude hasn't read {unread} of these.</span><ForClaude small kind="other" job="Write up the examples in the swipe file that have no write-up yet, newest first. For each one look at its contact sheet or picture in the hub, then save the hook, the beats with their times, why it works and what we should copy. Skip the ones with no frames, and tell me which those are.">For Claude</ForClaude></div>}
          {shown.length ? <div className={css.grid}>{shown.map((s) => <Card key={s.id} s={s} sp={at} />)}</div>
            : link && may.edit && !away ? <Empty title="Not saved yet" action={<Button go icon={Plus} onClick={() => { setAdding({ link }); fl.clear(); }}>Save it</Button>}>{link}</Empty> : <Empty action={<Button onClick={fl.clear}>Clear the filters</Button>}>{away && !all.length ? "Nothing is put away." : "Nothing matches that."}</Empty>}
        </>
      )}</Answer>
      {at.id && <OneExample key={at.id} id={at.id} first={all.find((s) => s.id === at.id)} onClose={at.close} onMoved={at.move} />}
      {adding && <AddExample start={adding} onClose={() => setAdding(null)} onOpen={at.open} />}
      {how && <FromAnywhere onClose={() => setHow(false)} />}
      {over && <div className={css.over}>Drop it to save it</div>}
    </>
  );
}

/** The whole card opens it. It is a real link, so it can open in a new tab too. */
function Card({ s, sp }: { s: SwipeView; sp: ReturnType<typeof useOpen> }) {
  const [now] = useSearchParams(), to = new URLSearchParams(now); to.set("open", s.id);
  return (
    <Link href={`/swipe?${to}`} className={css.card} onClick={sp.mark}>
      <Picture of={s} />
      <div className={css.words}>
        <h3>{s.title}</h3>
        <div className={css.meta}><PlatformMark platform={s.platform} size={16} /><span className="cut">{s.looking && s.titleGuess ? "Getting its title…" : s.author ?? SITE_NAMES[s.platform]}</span>{s.state === "read" && <span className={css.read}><Check aria-hidden />Read</span>}</div>
        {s.note && <p className={css.said}>{s.note}</p>}
      </div>
    </Link>
  );
}

/** Drop a file or a link anywhere on the page, or paste one while no box is in use, and the save window opens with it. */
function useDrop(on: boolean, start: (b: Begin) => void): boolean {
  const [over, setOver] = useState(false), go = useRef(start); go.current = start;
  useEffect(() => {
    if (!on) return; let deep = 0; const has = (e: DragEvent) => [...(e.dataTransfer?.types ?? [])].some((t) => t === "Files" || t === "text/uri-list");
    const enter = (e: DragEvent) => { if (has(e)) { deep++; setOver(true); } }, move = (e: DragEvent) => { if (has(e)) e.preventDefault(); }, leave = (e: DragEvent) => { if (has(e) && --deep <= 0) { deep = 0; setOver(false); } };
    const drop = (e: DragEvent) => { if (!has(e)) return; e.preventDefault(); deep = 0; setOver(false); const d = e.dataTransfer!, files = [...d.files].filter(canTake), link = linkOf(d.getData("text/uri-list") || d.getData("text/plain")); if (files.length) go.current({ files }); else if (link) go.current({ link }); };
    const paste = (e: ClipboardEvent) => { const t = e.target as HTMLElement; if (t.closest?.("input,textarea,[contenteditable],dialog")) return; const d = e.clipboardData, files = [...(d?.files ?? [])].filter(canTake), link = linkOf(d?.getData("text/plain") ?? ""); if (files.length) go.current({ files }); else if (link) go.current({ link }); else return; e.preventDefault(); };
    document.addEventListener("dragenter", enter); document.addEventListener("dragover", move); document.addEventListener("dragleave", leave); document.addEventListener("drop", drop); document.addEventListener("paste", paste);
    return () => { document.removeEventListener("dragenter", enter); document.removeEventListener("dragover", move); document.removeEventListener("dragleave", leave); document.removeEventListener("drop", drop); document.removeEventListener("paste", paste); setOver(false); };
  }, [on]);
  return over;
}
