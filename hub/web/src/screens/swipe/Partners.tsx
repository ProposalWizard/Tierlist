/** Creators to work with: who they are, the idea, how far the talking has got, and who is on it. */
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { cleanLink, linkIn, makerFromLink, openWeb, SITE_NAMES } from "../../../../shared/link";
import type { Partner } from "../../../../shared/types";
import { Answer, Button, Dialog, Empty, Field, FilterBar, IconButton, Input, Menu, PersonPick, Pick, PlatformMark, TextBox, toast, Top, useFilters, Who } from "../../kit";
import { useAct, useQ, type ArgsOf } from "../../lib/hub";
import { useMe, useSpace } from "../../lib/me";
import { full, short } from "../../lib/words";
import { choicesIn, followersOf } from "./find";
import { useOpen } from "./open";
import css from "./partners.module.css";
import page from "./swipe.module.css";

type State = Partner["state"];
const STATES: { value: State; label: string }[] = [{ value: "idea", label: "Idea" }, { value: "asked", label: "Asked" }, { value: "talking", label: "Talking" }, { value: "yes", label: "Yes" }, { value: "no", label: "No" }], NAME = Object.fromEntries(STATES.map((s) => [s.value, s.label])) as Record<State, string>;
const siteName = (p: string | null) => (p ? SITE_NAMES[p] ?? p : null);
/** "youtube.com/@name": enough to recognise a page by. */
const page_ = (l: string) => { try { const u = new URL(l); return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`; } catch { return l; } };

export function Partners({ tabs }: { tabs: ReactNode }) {
  const { may } = useSpace(), fl = useFilters({ q: "", state: "", platform: "", who: "", away: "" }), away = fl.f.away === "yes", q = useQ("partners.list", away ? { archived: true } : {}, { keep: true }), at = useOpen(), [adding, setAdding] = useState(false);
  const all = q.data ?? [], f = useDeferredValue(fl.f), words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(() => all.filter((p) => (!f.state || p.state === f.state) && (!f.platform || p.platform === f.platform) && (!f.who || (f.who === "none" ? !p.who : p.who === f.who)) && words.every((w) => `${p.name} ${p.idea ?? ""} ${p.link ?? ""} ${siteName(p.platform) ?? ""}`.toLowerCase().includes(w))), [all, f]), groups = STATES.map((s) => ({ ...s, rows: shown.filter((p) => p.state === s.value) })).filter((g) => g.rows.length), one = all.find((p) => p.id === at.id);
  const add = may.edit && <Button go icon={Plus} onClick={() => setAdding(true)}>Add a partner</Button>;
  return (
    <>
      <Top title="Swipe file" sub="Creators to make something with.">{add}</Top>
      {tabs}
      <Answer of={q}>{() => !all.length && !away ? <Empty title="No partners yet" action={add || undefined}>See a creator who would fit us? Paste a link to their page.</Empty> : (
        <>
          <FilterBar of={fl} search="Search partners" views="partners" items={[
            { label: "State", key: "state", show: <Pick aria-label="State" empty="Any state" value={fl.f.state || null} onValue={(v) => fl.set({ state: v ?? "" })} options={STATES} /> },
            { label: "Platform", key: "platform", show: <Pick aria-label="Platform" empty="Any platform" value={fl.f.platform || null} onValue={(v) => fl.set({ platform: v ?? "" })} options={platformsIn(all)} /> },
            { label: "Who is on it", key: "who", show: <PersonPick aria-label="Who is on it" empty="Anyone" value={fl.f.who || null} onValue={(v) => fl.set({ who: v ?? "" })} /> },
            { label: "Put away", key: "away", more: true, show: <Pick aria-label="Put away" empty="Only the ones in use" value={fl.f.away || null} onValue={(v) => fl.set({ away: v ?? "" })} options={[{ value: "yes", label: "Only the ones put away" }]} /> },
          ]} />
          {groups.length ? groups.map((g) => <section key={g.value} className={css.group} aria-label={g.label}><h2>{g.label}<i>{g.rows.length}</i></h2>{g.rows.map((p) => <Row key={p.id} p={p} onOpen={() => at.open(p.id)} />)}</section>)
            : <Empty action={fl.n ? <Button onClick={fl.clear}>Clear the filters</Button> : undefined}>{away && !all.length ? "Nobody is put away." : "Nobody matches that."}</Empty>}
        </>
      )}</Answer>
      {adding && <Edit onClose={() => setAdding(false)} />}
      {one && (may.edit ? <Edit key={one.id} p={one} onClose={at.close} /> : <Look p={one} onClose={at.close} />)}
    </>
  );
}
const platformsIn = (list: Partner[]) => { return choicesIn(list, (p) => [p.platform]).map((v) => ({ value: v, label: siteName(v)! })).sort((a, b) => a.label.localeCompare(b.label)); };

/** Changes one partner at once, on every open list. */
function useChange() {
  return useAct("partner.save", { first: (see, a) => see("partners.list", (l) => l.map((p) => (p.id === a.id ? { ...p, ...a, id: p.id } as Partner : p))) });
}
function Row({ p, onOpen }: { p: Partner; onOpen: () => void }) {
  const { may } = useSpace(), save = useChange(), away = useAct("partner.archive");
  const move = async (state: State) => { const was = p.state; if (state !== was && (await save.run({ id: p.id, state }))) toast(`${p.name}: ${NAME[state]}`, { label: "Undo", go: () => void save.run({ id: p.id, state: was }) }); };
  const put = async () => { if (await away.run({ id: p.id, on: !p.archivedAt })) toast(p.archivedAt ? `${p.name} is back on the list.` : `${p.name} is put away.`, p.archivedAt ? undefined : { label: "Undo", go: () => void away.run({ id: p.id, on: false }) }); };
  return (
    <div className={css.row}>
      <div className={css.who}>
        {p.platform && SITE_NAMES[p.platform] ? <PlatformMark platform={p.platform} size={22} /> : <span aria-hidden className={css.dot} />}
        <div><button type="button" className={css.name} onClick={onOpen}>{p.name}</button><span className={css.under}>{p.link ? <a href={p.link} target="_blank" rel="noreferrer">{page_(p.link)}</a> : p.platform && <span>{siteName(p.platform)}</span>}{p.followers != null && <span className={css.few}>{short(p.followers)} followers</span>}</span></div>
      </div>
      <div className={css.many} title={p.followers == null ? undefined : `${full(p.followers)} followers`}>{p.followers == null ? "" : short(p.followers)}</div>
      <p className={css.idea}>{p.idea}</p>
      {may.edit ? <><Pick quiet aria-label={`${p.name}, state`} value={p.state} onValue={(v) => void move(v as State)} options={STATES} className={css.state} /><span className={css.person}><PersonPick quiet aria-label={`${p.name}, who is on it`} empty="Nobody on it" value={p.who} onValue={(who) => void save.run({ id: p.id, who })} /></span></>
        : <><span className={css.state}>{NAME[p.state]}</span><span className={css.person}>{p.who && <Who id={p.who} />}</span></>}
      {may.edit && <Menu end items={[{ label: "Change it", icon: Pencil, onPick: onOpen }, { label: p.archivedAt ? "Bring back" : "Put away", icon: p.archivedAt ? ArchiveRestore : Archive, onPick: () => void put() }]} button={(b) => <IconButton {...b} icon={MoreHorizontal} label={`More for ${p.name}`} className={css.more} />} />}
    </div>
  );
}
function Look({ p, onClose }: { p: Partner; onClose: () => void }) {
  return <Dialog title={p.name} onClose={onClose} foot={<Button go onClick={onClose}>Close</Button>}><p className="row">{p.platform && <PlatformMark platform={p.platform} named />}{p.followers != null && <span className="dim">{short(p.followers)} followers</span>}<span className="dim">{NAME[p.state]}</span></p>{p.link && <p><a href={p.link} target="_blank" rel="noreferrer">{page_(p.link)}</a></p>}{p.idea && <p style={{ whiteSpace: "pre-line" }}>{p.idea}</p>}</Dialog>;
}

/** Add one, or change one. A link is enough: it says the platform and the name. */
function Edit({ p, onClose }: { p?: Partner; onClose: () => void }) {
  const { person } = useMe(), [why, setWhy] = useState<{ at: "link" | "name" | "many" | "all"; says: string } | null>(null), save = useAct("partner.save", { failed: (says) => setWhy({ at: "all", says }) }), first = useRef<HTMLInputElement>(null), [last, setLast] = useState<string | null>(null);
  const start = { link: p?.link ?? "", name: p?.name ?? "", platform: p?.platform ?? null, many: p?.followers == null ? "" : full(p.followers), idea: p?.idea ?? "", state: p?.state ?? ("idea" as State), who: p ? p.who : person.id }, [f, setF] = useState(start), put = (x: Partial<typeof f>) => { setF((o) => ({ ...o, ...x })); setWhy(null); };
  const link = f.link.trim() ? linkIn(f.link) : null, from = link && openWeb(link) ? makerFromLink(link) : null, name = f.name.trim() || from?.name || "", n = f.many.trim() ? followersOf(f.many) : null;
  async function done(more: boolean) {
    if (save.busy) return; if (f.link.trim() && (!link || !openWeb(link))) return setWhy({ at: "link", says: "That isn't a web link. It should start with https://" }); if (!name) return setWhy({ at: "name", says: link ? "This link doesn't say who it is. Type their name." : "Paste a link to their page, or type their name." }); if (f.many.trim() && n === null) return setWhy({ at: "many", says: "Type a number, like 42K or 1.2M." });
    const now = { name, link: link ? cleanLink(link) : null, platform: (link ? from?.platform : null) ?? f.platform, followers: n, idea: f.idea.trim() || null, state: f.state, who: f.who }, was = p && { name: p.name, link: p.link, platform: p.platform, followers: p.followers, idea: p.idea, state: p.state, who: p.who };
    // Only what changed is sent, so two people can each change their part.
    const a = (was ? Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== was[k as keyof typeof was])) : now) as ArgsOf<"partner.save">;
    if (p && !Object.keys(a).length) return onClose(); const r = await save.run(p ? { ...a, id: p.id } : a); if (!r) return;
    if (more) { setF({ ...start, state: f.state, who: f.who }); setLast(r.name); first.current?.focus(); } else { onClose(); if (!p) toast(`${r.name} is on the list.`); }
  }
  return (
    <Dialog title={p ? p.name : "Add a partner"} onClose={onClose} onSubmit={() => void done(false)} foot={<>{p ? <Button onClick={onClose}>Cancel</Button> : <Button onClick={() => void done(true)} disabled={save.busy}>Save and add another</Button>}<Button go submit busy={save.busy}>Save</Button></>}>
      <Field label="Link to their page" error={why?.at === "link" ? why.says : null}><Input ref={first} autoFocus={!p} inputMode="url" value={f.link} onValue={(v) => put({ link: v })} maxLength={1000} placeholder="youtube.com/@name" bad={why?.at === "link"} /></Field>
      <div className={page.two}>
        <Field label="Name" error={why?.at === "name" ? why.says : null}><Input value={f.name} onValue={(v) => put({ name: v })} maxLength={120} placeholder={from?.name} bad={why?.at === "name"} /></Field>
        <Field label="Followers" error={why?.at === "many" ? why.says : null}><Input value={f.many} onValue={(v) => put({ many: v })} maxLength={20} placeholder="42K" bad={why?.at === "many"} /></Field>
      </div>
      <Field label="The idea"><TextBox value={f.idea} onValue={(v) => put({ idea: v })} maxLength={3000} rows={3} placeholder="What would we make together?" /></Field>
      <div className={page.two}>
        <Field label="State"><Pick value={f.state} onValue={(v) => put({ state: v as State })} options={STATES} /></Field>
        <Field label="Who is on it"><PersonPick empty="Nobody" value={f.who} onValue={(who) => put({ who })} /></Field>
      </div>
      <p role="status" className={why?.at === "all" ? css.bad : "dim s"}>{why?.at === "all" ? why.says : last && `${last} is on the list.`}</p>
    </Dialog>
  );
}
