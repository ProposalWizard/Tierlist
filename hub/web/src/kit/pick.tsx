/** Pickers that know the profile: people, hooks, series, audiences, stages, formats, accounts. */
import { useState } from "react";
import { CHOICE_NAMES, KINDS, KIND_NAMES, STAGES, STAGE_NAMES, type ChoiceList, type Kind, type Stage } from "../../../shared/lists";
import type { Account, Group } from "../../../shared/types";
import { useAct, useQ } from "../lib/hub";
import { useBasics, usePeople, useSpace } from "../lib/me";
import { Button, cx, Field, Input, Pick } from "./controls";
import css from "./kit.module.css";
import { Dialog } from "./overlay";
import { PlatformMark } from "./show";

interface P<V> { value: V | null | undefined; onValue: (v: V | null) => void; quiet?: boolean; empty?: string; disabled?: boolean; "aria-label"?: string }

export const KindPick = ({ empty, ...p }: P<Kind>) => <Pick {...p} empty={empty} options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] })).sort((a, b) => a.label.localeCompare(b.label))} onValue={(v) => p.onValue(v as Kind | null)} />;
/** Stages keep their working order, idea to posted. */
export const StagePick = ({ empty, ...p }: P<Stage>) => <Pick {...p} empty={empty} options={STAGES.map((s) => ({ value: s, label: STAGE_NAMES[s] }))} onValue={(v) => p.onValue(v as Stage | null)} />;
export const PersonPick = ({ empty = "Nobody yet", ...p }: P<string>) => { const { list } = usePeople(); return <Pick {...p} empty={empty} options={list.map((x) => ({ value: x.id, label: x.name }))} />; };

const NEW = "\u0000new";
/** A hook, series or audience. The last line adds a new one to the list. */
export function ChoicePick({ list, empty, adds = true, ...p }: P<string> & { list: ChoiceList; /** false in a filter: only what is there. */ adds?: boolean }) {
  const { choices } = useBasics(), { may } = useSpace(), [open, setOpen] = useState(false), name = CHOICE_NAMES[list];
  return (
    <>
      <Pick {...p} empty={empty ?? `No ${name.toLowerCase()}`} options={[...choices[list], ...(adds && may.edit ? [{ value: NEW, label: `Add a new ${name.toLowerCase()}…` }] : [])]} onValue={(v) => (v === NEW ? setOpen(true) : p.onValue(v))} />
      {open && <NewChoice list={list} onClose={() => setOpen(false)} onAdded={(v) => { setOpen(false); p.onValue(v); }} />}
    </>
  );
}
function NewChoice({ list, onClose, onAdded }: { list: ChoiceList; onClose: () => void; onAdded: (v: string) => void }) {
  const [v, setV] = useState(""), [why, setWhy] = useState<string | null>(null), name = CHOICE_NAMES[list].toLowerCase();
  const add = useAct("choice.add", { failed: setWhy, done: (all) => onAdded(all[list].find((x) => x.toLowerCase() === v.trim().toLowerCase()) ?? v.trim()) });
  return <Dialog title={`New ${name}`} onClose={onClose} onSubmit={() => (v.trim() ? void add.run({ list, value: v.trim() }) : setWhy("Give it a name."))} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={add.busy}>Add it</Button></>}><Field label="Name" error={why}><Input autoFocus value={v} onValue={(x) => { setV(x); setWhy(null); }} maxLength={60} /></Field></Dialog>;
}

/** Accounts with their groups, in the order set on the Accounts page. */
export function useAccounts() {
  const q = useQ("accounts.list", {}), groups = q.data?.groups ?? [], accounts = q.data?.accounts ?? [];
  return { q, accounts, groups: groups.map((g) => ({ ...g, accounts: accounts.filter((a) => a.groupId === g.id) })).filter((g) => g.accounts.length), get: (id: string | null | undefined) => accounts.find((a) => a.id === id) ?? null };
}
/** Accounts as on/off buttons, one group at a time, with "All" and one button per group. Used to filter. */
export function AccountToggles({ value, onValue, practice }: { /** The ids that are on. null means all of them. */ value: string[] | null; onValue: (v: string[] | null) => void; /** Show the Practice account too. */ practice?: boolean }) {
  const all = useAccounts(), real = (a: Account) => practice || a.platform !== "practice", accounts = all.accounts.filter(real), groups = all.groups.map((g) => ({ ...g, accounts: g.accounts.filter(real) })).filter((g) => g.accounts.length), on = new Set(value ?? accounts.map((a) => a.id)), set = (ids: Set<string>) => onValue(ids.size === accounts.length ? null : accounts.filter((a) => ids.has(a.id)).map((a) => a.id));
  const whole = (g: Group & { accounts: Account[] }) => g.accounts.every((a) => on.has(a.id)) && on.size === g.accounts.length;
  return (
    <div className="stack">
      <div className={css.togs} role="group" aria-label="Groups of accounts"><button type="button" className={css.tog} aria-pressed={value === null} onClick={() => onValue(null)}>All accounts</button>{groups.length > 1 && groups.map((g) => <button type="button" key={g.id} className={css.tog} aria-pressed={value !== null && whole(g)} onClick={() => set(new Set(g.accounts.map((a) => a.id)))}>{g.name}</button>)}</div>
      <div className={css.togs} role="group" aria-label="Accounts">{groups.flatMap((g) => g.accounts).map((a) => <button type="button" key={a.id} className={cx(css.tog)} aria-pressed={on.has(a.id)} onClick={() => { const n = new Set(on); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); set(n.size ? n : new Set(accounts.map((x) => x.id))); }}><PlatformMark platform={a.platform} />{a.name}</button>)}</div>
    </div>
  );
}
