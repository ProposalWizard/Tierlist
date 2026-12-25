/** Every place we post to, in groups, so one video can go to a whole group. */
import { ArrowDown, ArrowUp, Ellipsis, ListOrdered, Pencil, Plus, Trash2, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useSearchParams } from "wouter";
import { HOW_NAMES, PLATFORM } from "../../../../shared/lists";
import type { Group } from "../../../../shared/types";
import { Answer, Button, cx, Dialog, Empty, IconButton, Menu, Notice, toast, Top } from "../../kit";
import { change, useAct, useQ, type ResultOf } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { takeSaid } from "../../lib/said";
import { useTitle } from "../../lib/title";
import { short } from "../../lib/words";
import { SortList } from "../settings/bits";
import css from "./accounts.module.css";
import { Add } from "./Add";
import { Choose } from "./Choose";
import { GroupName } from "./GroupName";
import { One } from "./One";
import { Connect, Face, isOn, KeysFirst, useDoors, useOpen, weekWords, type Doors, type View } from "./parts";

export default function Accounts() {
  useTitle("Accounts"); const q = useQ("accounts.list", {}); return <Answer of={q} lines={8}>{(d) => <Page {...d} />}</Answer>;
}

/** Coming back from a platform's sign-in page, the address says how it went. We read it once and clean it up. */
function useBack() {
  const [params, set] = useSearchParams(), [said, setSaid] = useState<string | null>(() => (params.get("said") ? takeSaid() : null)), [fresh, setFresh] = useState<string[]>(() => (params.get("joined") ?? "").split(",").filter(Boolean)), [choose, setChoose] = useState<string | null>(() => params.get("choose"));
  useEffect(() => { if (["said", "joined", "choose"].some((k) => params.has(k))) set((p) => { for (const k of ["said", "joined", "choose"]) p.delete(k); return p; }, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { said, setSaid, fresh, setFresh, choose, setChoose };
}

function Page({ groups, accounts }: ResultOf<"accounts.list">) {
  const { may, name: place } = useSpace(), doors = useDoors(), back = useBack(), [open, setOpen, shut] = useOpen("open"), [add, setAdd] = useState<{ to?: string } | null>(null), [naming, setNaming] = useState<Group | "new" | null>(null), [sorting, setSorting] = useState<Group | null>(null), one = accounts.find((a) => a.id === open);
  const waiting = accounts.filter((a) => a.state !== "ok").map((a) => a.platform), told = useRef(false), was = useRef<View | null>(null), empty = !accounts.length && groups.length < 2;
  // Someone else put it away while you had it open, or the link is an old one: say so, don't just close.
  useEffect(() => { if (one) was.current = one; else if (open) { toast(was.current?.id === open ? `Someone just put ${was.current.name} away` : "That account isn't here any more"); shut(); } }, [open, one]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const a = accounts.find((x) => x.id === back.fresh[0]); if (!a || told.current) return; told.current = true; toast(back.fresh.length > 1 ? `${back.fresh.length} accounts connected` : `${a.name} is connected${a.handle ? ` as ${a.handle}` : ""}`); document.getElementById(`account-${a.id}`)?.scrollIntoView({ block: "center" }); }, [back.fresh, accounts]);
  return (
    <>
      <Top title="Accounts">{may.edit && <><Button onClick={() => setNaming("new")}>New group</Button>{!empty && <Button go icon={Plus} onClick={() => setAdd({})}>Add an account</Button>}</>}</Top>
      <div className={css.news}>
        {back.said && <Notice tone="bad" action={<IconButton icon={X} small label="Close this message" onClick={() => back.setSaid(null)} />}>{back.said}</Notice>}
        {may.edit && <KeysFirst platforms={waiting} doors={doors} />}
      </div>
      {empty && <Empty title="No accounts yet" action={may.edit && <Button go icon={Plus} onClick={() => setAdd({ to: groups[0]?.id })}>Add an account</Button>}>{may.edit ? "Add the places you post to. They sit in groups, so one video can go to a whole group." : `Someone who works on ${place} can add them.`}</Empty>}
      {!empty && groups.map((g, i) => <Section key={g.id} group={g} all={groups} at={i} accounts={accounts.filter((a) => a.groupId === g.id)} doors={doors} fresh={back.fresh} onOpen={setOpen} onAdd={() => setAdd({ to: g.id })} onName={() => setNaming(g)} onSort={() => setSorting(g)} />)}
      <PutAway />
      {one && may.edit && <One key={one.id} account={one} onClose={shut} />}
      {add && <Add groupId={add.to} onClose={() => setAdd(null)} onAdded={(id) => { setAdd(null); back.setFresh([id]); told.current = true; setTimeout(() => document.getElementById(`account-${id}`)?.scrollIntoView({ block: "center" }), 300); }} />}
      {naming && <GroupName group={naming === "new" ? undefined : naming} onClose={() => setNaming(null)} />}
      {sorting && <Sort group={sorting} accounts={accounts.filter((a) => a.groupId === sorting.id)} onClose={() => setSorting(null)} />}
      {back.choose && <Choose id={back.choose} onClose={() => back.setChoose(null)} onJoined={(ids) => { back.setChoose(null); told.current = true; back.setFresh(ids); }} />}
    </>
  );
}

function Section({ group: g, all, at, accounts, doors, fresh, onOpen, onAdd, onName, onSort }: { group: Group; all: Group[]; at: number; accounts: View[]; doors: Doors; fresh: string[]; onOpen: (id: string) => void; onAdd: () => void; onName: () => void; onSort: () => void }) {
  const { may } = useSpace(), order = useAct("group.order", { first: (see, a) => see("accounts.list", (l) => ({ ...l, groups: a.ids.map((id) => l.groups.find((x) => x.id === id)!).filter(Boolean) })) }), away = useAct("group.remove", { says: `${g.name} is gone` });
  const shift = (d: number) => { const ids = all.map((x) => x.id); ids.splice(at, 1); ids.splice(at + d, 0, g.id); void order.run({ ids }); };
  return (
    <section className={css.group}>
      <header><h2>{g.name}</h2>{may.edit && <Menu items={[
        { label: "Add an account", icon: Plus, onPick: onAdd }, { label: "Rename", icon: Pencil, onPick: onName }, accounts.length > 1 && { label: "Order of its accounts", icon: ListOrdered, onPick: onSort },
        at > 0 && { label: "Move the group up", icon: ArrowUp, onPick: () => shift(-1) }, at < all.length - 1 && { label: "Move the group down", icon: ArrowDown, onPick: () => shift(1) },
        "line", { label: "Take the group away", note: accounts.length ? "Move its accounts out first" : undefined, icon: Trash2, danger: !accounts.length, off: !!accounts.length, onPick: () => void away.run({ id: g.id }) },
      ]} button={(p) => <IconButton icon={Ellipsis} label={`Change the group ${g.name}`} {...p} />} />}</header>
      {accounts.length ? <ul>{accounts.map((a) => <Row key={a.id} of={a} doors={doors} fresh={fresh.includes(a.id)} onOpen={onOpen} />)}</ul> : <p className="dim">Nothing in this group yet.</p>}
    </section>
  );
}

function Row({ of: a, doors, fresh, onOpen }: { of: View; doors: Doors; fresh: boolean; onOpen: (id: string) => void }) {
  const { may } = useSpace(), when = useWhen(), week = weekWords(a), on = isOn(a), auto = a.how === "own" || a.how === "service", can = may.edit && auto && a.state !== "ok" && doors.open(a.platform), lost = auto && a.state === "lost", note = lost ? a.stateNote : a.state === "ok" ? a.syncNote : null;
  return (
    <li id={`account-${a.id}`} className={cx(css.row, fresh && css.fresh)}>
      <Face platform={a.platform} picture={a.picture} />
      <div className={css.name}>{may.edit ? <button type="button" onClick={() => onOpen(a.id)}>{a.name}</button> : a.url ? <a href={a.url} target="_blank" rel="noreferrer">{a.name}</a> : <b>{a.name}</b>}<small>{a.platform === "practice" ? "Nothing goes out here" : PLATFORM[a.platform].name}{a.handle && a.handle !== a.name && ` · ${a.handle}`}</small></div>
      <div className={css.week}>{week.words.length > 0 || on ? <><span className={cx("nums", week.done && css.done)}>{week.words.length ? week.words.map((w, i) => <Fragment key={w}>{i > 0 && ", "}<span className={css.whole}>{w}</span></Fragment>) : "Nothing posted"}</span><small> this week<span className={css.last}>{a.lastPostAt ? `, last post ${when.ago(a.lastPostAt)}` : ""}</span></small></> : a.lastPostAt && <small>Last post {when.ago(a.lastPostAt)}</small>}</div>
      <div className={css.reach}>{a.followers != null && <span className="nums">{short(a.followers)} followers</span>}{a.syncedAt && auto && <small>Numbers {when.ago(a.syncedAt)}</small>}</div>
      <div className={cx(css.state, can && css.has)}>
        {a.how === "hand" ? <b className={css.hand}>{HOW_NAMES.hand}</b> : a.how === "practice" ? <span className="dim">Pretend</span> : a.state === "ok" ? <span>Posts itself</span> : lost ? !can && <b className={css.bad}>Needs reconnecting</b> : <span className="dim">Not connected yet</span>}
        {auto && a.state === "ok" && <small>Connected</small>}{can && <Connect of={a} doors={doors} small>{lost ? "Connect again" : "Connect"}</Connect>}
      </div>
      {note && <p className={lost ? css.bad : css.warn}>{lost && can && <b>Needs reconnecting. </b>}{note}</p>}
    </li>
  );
}

function Sort({ group, accounts, onClose }: { group: Group; accounts: View[]; onClose: () => void }) {
  const { id } = useSpace(), save = (ids: string[]) => void change(id, "account.order", { ids }, { first: (see) => see("accounts.list", (l) => ({ ...l, accounts: [...l.accounts].sort((a, b) => (ids.includes(a.id) && ids.includes(b.id) ? ids.indexOf(a.id) - ids.indexOf(b.id) : 0)) })) });
  return <Dialog title={`Order of ${group.name}`} onClose={onClose} foot={<Button go onClick={onClose}>Done</Button>}><SortList items={accounts} id={(a) => a.id} name={(a) => a.name} onOrder={save} className={css.sort}>{(a, grip) => <div>{grip}<Face platform={a.platform} picture={a.picture} size={32} /><span className="cut">{a.name}</span></div>}</SortList></Dialog>;
}

/** Accounts that were put away can come back. */
function PutAway() {
  const { may } = useSpace(), q = useQ("accounts.list", { archived: true }), [open, setOpen] = useState(false), back = useAct("account.archive", { says: "It's back" }), all = q.data?.accounts ?? []; if (!all.length) return null;
  return (
    <>
      <Button text onClick={() => setOpen(true)}>Put away ({all.length})</Button>
      {open && <Dialog title="Put away" onClose={() => setOpen(false)} foot={<Button go onClick={() => setOpen(false)}>Done</Button>}><ul className={css.away}>{all.map((a) => <li key={a.id}><Face platform={a.platform} picture={a.picture} size={32} /><span><b>{a.name}</b><small>{PLATFORM[a.platform].name}</small></span>{may.own && <Button small busy={back.busy} onClick={() => void back.run({ id: a.id, on: false })}>Bring back</Button>}</li>)}</ul>{!may.own && <p className="dim s">Someone who runs this profile can bring them back.</p>}</Dialog>}
    </>
  );
}
