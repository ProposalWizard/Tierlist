/** The words people pick from: hooks, series and audiences. Renaming one changes it everywhere it is used. */
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChoiceList } from "../../../../shared/lists";
import { Answer, Button, Dialog, Err, Field, IconButton, Input, Pick, Seg, sure, toast } from "../../kit";
import { change, useQ, type ResultOf } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { many } from "../../lib/words";
import { AddLine, Part, reason, SortList, useKeep } from "./bits";
import css from "./settings.module.css";

const WORDS: Record<ChoiceList, { all: string; one: string; a: string; eg: string }> = { hook: { all: "Hooks", one: "hook", a: "a hook", eg: "A question first" }, series: { all: "Series", one: "series", a: "a series", eg: "Born as" }, audience: { all: "Audiences", one: "audience", a: "an audience", eg: "United fans" } };
type Row = ResultOf<"choices.list">["hook"]["rows"][number];
const uses = (r: Row) => [r.videos && many(r.videos, "video"), r.examples && many(r.examples, "example")].filter(Boolean).join(", ");

export default function Lists() {
  const [list, setList] = useState<ChoiceList>("hook");
  return <Part title="Lists" sub="The words you pick from. Tap one to rename it, and it changes everywhere."><div><Seg label="Which list" value={list} onValue={setList} options={(["audience", "hook", "series"] as const).map((v) => ({ value: v, label: WORDS[v].all }))} /></div><One key={list} list={list} /></Part>;
}

function One({ list }: { list: ChoiceList }) {
  const space = useSpace(), q = useQ("choices.list", {}), keep = useKeep(), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), [out, setOut] = useState<Row | null>(null), w = WORDS[list];
  const add = async (value: string) => { if (q.data?.[list].rows.some((r) => r.value.toLowerCase() === value.toLowerCase())) { setWhy(`"${value}" is on the list already.`); return false; } setBusy(true); setWhy(null); const r = await keep(change(space.id, "choice.add", { list, value }, { failed: setWhy })); setBusy(false); return !!r; };
  const order = (values: string[] | null) => void keep(change(space.id, "choice.order", { list, values }));
  return (
    <Answer of={q} lines={5}>{(all) => { const { own, rows } = all[list]; return (
      <div className={css.words}>
        {rows.length > 1 && <p className="dim s">{own ? <>In your own order. <Button text onClick={() => order(null)}>Back to A to Z</Button></> : "A to Z. Drag one to make your own order."}</p>}
        {rows.length ? <SortList items={rows} id={(r) => r.value} name={(r) => r.value} onOrder={order}>{(r, grip) => <Word key={r.value} of={r} list={list} rows={rows} grip={grip} onOut={() => (uses(r) ? setOut(r) : void away(r))} />}</SortList> : <p className="dim">No {w.all.toLowerCase()} yet. Add the first one here.</p>}
        <AddLine label={`Add ${w.a}`} busy={busy} error={why} onAdd={add} placeholder={w.eg} />
        {out && <Swap of={out} list={list} rows={rows} onClose={() => setOut(null)} />}
      </div>); }}</Answer>
  );
  async function away(r: Row) {
    const before = q.data?.[list], ok = await keep(change(space.id, "choice.remove", { list, value: r.value }));
    if (ok && before) toast(`"${r.value}" is off the list`, { label: "Undo", go: () => void change(space.id, "choice.add", { list, value: r.value }).then((x) => { if (x && before.own) order(before.rows.map((b) => b.value)); }) });
  }
}

function Word({ of: r, list, rows, grip, onOut }: { of: Row; list: ChoiceList; rows: Row[]; grip: ReactNode; onOut: () => void }) {
  const space = useSpace(), keep = useKeep(), [draft, setDraft] = useState<string | null>(null), [why, setWhy] = useState<string | null>(null), busy = useRef(false), used = uses(r), btn = useRef<HTMLButtonElement>(null);
  // Someone else renamed it or took it away while you were typing: the row is gone, so say what happened to your words.
  const now = useRef(""); now.current = draft?.trim() ?? ""; useEffect(() => () => { if (now.current && now.current !== r.value && !busy.current) toast.bad(`Someone else just changed "${r.value}". "${now.current}" wasn't saved.`); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const stop = () => { setDraft(null); setWhy(null); setTimeout(() => btn.current?.focus({ preventScroll: true }), 0); };
  const save = async (left?: boolean) => {
    if (draft === null || busy.current) return; const to = draft.trim(); if (!to || to === r.value) { if (left || to) { setDraft(null); setWhy(null); } else setWhy("Give it a name."); if (!left && to) stop(); return; }
    const twin = rows.find((x) => x.value !== r.value && x.value.toLowerCase() === to.toLowerCase()); busy.current = true;
    if (twin && !(await sure({ title: `Join "${r.value}" with "${twin.value}"?`, text: `"${twin.value}" is on the list already. ${used ? `What uses "${r.value}" (${used}) moves to it. ` : ""}This can't be undone.`, yes: "Join them" }))) { busy.current = false; stop(); return; }
    const w = await keep(reason((failed) => change(space.id, "choice.rename", { list, from: r.value, to }, { failed })), (x) => x === null); busy.current = false; if (w) setWhy(w); else { setDraft(null); setWhy(null); }
  };
  return (
    <>
      {grip}
      {draft === null ? <button ref={btn} type="button" className={css.word} title="Rename it" onClick={() => setDraft(r.value)}><b>{r.value}</b><small>{used || "Not used yet"}</small></button>
        : <div className={css.edit}><Input aria-label={`New name for ${r.value}`} ref={(el) => { if (el && !el.dataset.on) { el.dataset.on = "1"; el.focus(); el.select(); } }} value={draft} onValue={(v) => { setDraft(v); setWhy(null); }} maxLength={60} bad={!!why} enterKeyHint="done" onBlur={() => void save(true)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stop(); } }} />{why && <Err>{why}</Err>}</div>}
      <IconButton icon={X} label={`Take "${r.value}" off the list`} onClick={onOut} />
    </>
  );
}

/** Something still uses this word: pick what it becomes. */
function Swap({ of: r, list, rows, onClose }: { of: Row; list: ChoiceList; rows: Row[]; onClose: () => void }) {
  const space = useSpace(), [to, setTo] = useState<string | null>(null), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), rest = rows.map((x) => x.value).filter((v) => v !== r.value).sort((a, b) => a.localeCompare(b)), n = r.videos + r.examples;
  const go = async () => { if (!to) { setWhy("Pick one first."); return; } setBusy(true); const ok = await change(space.id, "choice.rename", { list, from: r.value, to }, { says: `Now "${to}" everywhere`, failed: setWhy }); setBusy(false); if (ok) onClose(); };
  if (!rest.length) return <Dialog title={`"${r.value}" is still used`} onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}><p>{uses(r)} use{n === 1 ? "s" : ""} it, and there is no other {WORDS[list].one} to change to. Add another one first.</p></Dialog>;
  return <Dialog title={`Take "${r.value}" off the list?`} onClose={onClose} onSubmit={() => void go()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>Change and take off</Button></>}><p>{uses(r)} still use{n === 1 ? "s" : ""} it.</p><Field label={n === 1 ? "What should it say instead?" : "What should they say instead?"} error={why}><Pick value={to} onValue={(v) => { setTo(v); setWhy(null); }} options={rest} empty="Pick one" aria-invalid={!!why || undefined} /></Field></Dialog>;
}
