/** The platform let us in and there was more than one account there: which ones belong in this profile? */
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { cardFor, handleOf, isCard } from "../../../../shared/account";
import { PLATFORM, type Platform } from "../../../../shared/lists";
import { Answer, Button, Check, Dialog, Pick, toast, useAccounts } from "../../kit";
import { call, HubError, saying } from "../../lib/api";
import { refresh } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { many, short } from "../../lib/words";
import css from "./accounts.module.css";
import { Face, GroupPick } from "./parts";

interface Found { platform: Platform; externalId: string; name: string; handle?: string | null; url?: string | null; pictureUrl?: string | null; followers?: number | null; /** Why it can't be connected. */ stop?: string | null; already: string | null }
interface Listed { /** What they came to connect. */ platform: Platform | null; account: string | null; group: string | null; found: Found[] }
const NEW = "\u0000new";
const about = (f: Found) => <small>{[PLATFORM[f.platform].name, f.handle !== f.name && f.handle, f.followers != null && many(f.followers, "follower").replace(/^[\d,]+/, short(f.followers))].filter(Boolean).map((x, i) => <Fragment key={i}>{i > 0 && " · "}<span className={css.bit}>{x}</span></Fragment>)}</small>;

export function Choose({ id, onClose, onJoined }: { id: string; onClose: () => void; onJoined: (ids: string[]) => void }) {
  const { id: space, name } = useSpace(), q = useQuery<Listed, HubError>({ queryKey: ["found", id], queryFn: async () => (await call<Listed>(`/connect/found?${new URLSearchParams({ space, id })}`)).value, staleTime: Infinity, retry: 1 }), here = useAccounts().q;
  // What is ticked at the start depends on the cards that are here, so both have to be in.
  if (!q.data || !here.data) return <Dialog wide title="Which ones?" onClose={onClose}>{q.data ? <Answer of={here}>{() => null}</Answer> : <Answer of={q}>{() => null}</Answer>}</Dialog>;
  return <List key={id} id={id} listed={q.data} space={space} spaceName={name} onClose={onClose} onJoined={onJoined} />;
}

function List({ id, listed, space, spaceName, onClose, onJoined }: { id: string; listed: Listed; space: string; spaceName: string; onClose: () => void; onJoined: (ids: string[]) => void }) {
  const { accounts, q } = useAccounts(), card = listed.account ? accounts.find((a) => a.id === listed.account) ?? null : null, one = !!listed.account;
  /** Cards of this platform that nothing is connected to yet. */
  const cards = (f: Found) => accounts.filter((a) => a.platform === f.platform && !a.externalId && a.how !== "hand"), key = (f: Found) => `${f.platform}/${f.externalId}`, alike = (f: Found) => cardFor(accounts, f)?.id ?? null, taken = (f: Found) => (one && f.already && f.already !== listed.account ? accounts.find((a) => a.id === f.already)?.name ?? "another card" : null);
  /** Somebody who is adding finds ticked what has a card here already, waiting for its sign-in, and the one they came for when there is only one. */
  const open = listed.found.filter((f) => !f.stop && !f.already), came = open.filter((f) => f.platform === listed.platform);
  const [on, setOn] = useState<Set<string>>(() => new Set(one ? [] : open.filter((f) => alike(f) || (came.length === 1 && f === came[0])).map(key))), [reasons, setReasons] = useState(false), [to, setTo] = useState<Record<string, string>>({}), [group, setGroup] = useState<string | null>(listed.group), [busy, setBusy] = useState(false), [why, setWhy] = useState<string | null>(null);
  const inGroup = group ?? q.data?.groups[0]?.id ?? null, az = [...listed.found].sort((a, b) => a.name.localeCompare(b.name)), found = az.filter((f) => !f.stop), shut = az.filter((f) => f.stop), picks = found.filter((f) => on.has(key(f)) && !taken(f)), places = (f: Found) => to[key(f)] ?? alike(f) ?? NEW, fresh = !one && picks.some((f) => !f.already && places(f) === NEW);
  const tick = (f: Found, v: boolean) => { setWhy(null); setOn((s) => { const n = new Set(one ? [] : s); if (v) n.add(key(f)); else n.delete(key(f)); return n; }); };
  const twice = picks.map(places).filter((v, i, all) => v !== NEW && !picks[i]!.already && all.indexOf(v) !== i)[0];
  const send = async (picked = picks) => {
    if (!picked.length) { setWhy(one ? "Pick one." : "Tick at least one."); return; } if (!one && twice) { setWhy(`Two of these are going to ${accounts.find((a) => a.id === twice)?.name}. Give each its own place.`); return; }
    setBusy(true); try { const { value } = await call<{ joined: string[] }>("/connect/pick", { space, id, picks: picked.map((f) => ({ platform: f.platform, externalId: f.externalId, ...(one ? { accountId: listed.account } : f.already ? {} : places(f) === NEW ? { groupId: inGroup } : { accountId: places(f) }) })) }); refresh(space, ["accounts", "posts"]); toast(value.joined.length === 1 ? "Connected" : `${value.joined.length} accounts connected`); onJoined(value.joined); } catch (e) { setWhy(saying(e)); setBusy(false); }
  };
  // One account, and it may be the wrong one: one plain question instead of a list.
  const only = one && card && found.length === 1 && !taken(found[0]!) ? found[0]! : null;
  if (only) { const other = cardFor(accounts.filter((a) => a.id !== card!.id), only), says = isCard(card!, only) === false ? `The card says ${card!.handle ?? `@${handleOf(card!)}`}.` : other ? `This looks like ${other.name}.` : ""; return (
    <Dialog title={`Is this ${card!.name}?`} onClose={onClose} foot={<>{why && <span role="alert" className={css.why}>{why}</span>}<Button onClick={onClose}>No, go back</Button><Button go busy={busy} onClick={() => void send([only])}>Yes, connect it</Button></>}>
      <div className={css.is}><Face platform={only.platform} picture={only.pictureUrl} /><div><b>{only.name}</b>{about(only)}</div></div>
      <p>{says} To connect another account, sign in to it on {PLATFORM[only.platform].name} first, then come back here.</p>
    </Dialog>); }
  return (
    <Dialog wide title={one ? `Which one is ${card?.name ?? "it"}?` : `Which ones belong in ${spaceName}?`} onClose={onClose} foot={<>{why && <span role="alert" className={css.why}>{why}</span>}<Button onClick={onClose}>Cancel</Button><Button go busy={busy} onClick={() => void send()}>{picks.length > 1 ? `Connect ${picks.length} accounts` : "Connect it"}</Button></>}>
      <ul className={css.found}>{found.map((f) => { const k = key(f), mine = cards(f); return (
        <li key={k}>
          <Check className={taken(f) ? css.none : undefined} checked={on.has(k)} disabled={!!taken(f)} onChecked={(v) => tick(f, v)} label={f.name} /><Face platform={f.platform} picture={f.pictureUrl} />
          <div onClick={() => { if (!taken(f)) tick(f, !on.has(k)); }}><b>{f.name}</b>{about(f)}{taken(f) ? <small>Connected already, as {taken(f)}</small> : f.already ? <small>Already here. Tick it to connect it again.</small> : null}</div>
          {on.has(k) && !one && !f.already && mine.length > 0 && <Pick aria-label={`Where ${f.name} goes`} value={places(f)} onValue={(v) => setTo({ ...to, [k]: v ?? NEW })} options={[...mine.map((a) => ({ value: a.id, label: `It is ${a.name}` })).sort((a, b) => a.label.localeCompare(b.label)), { value: NEW, label: "Add it as a new account" }]} />}
        </li>); })}</ul>
      {fresh && <label className={css.into}><span>New ones go in</span><GroupPick value={inGroup} onValue={setGroup} /></label>}
      {shut.length > 0 && <div className={css.shut}><button type="button" aria-expanded={reasons} onClick={() => setReasons(!reasons)}>{many(shut.length, "other")} can't be connected<ChevronDown aria-hidden /></button>{reasons && <ul>{shut.map((f) => <li key={key(f)}><b>{f.name}</b><small>{f.stop}</small></li>)}</ul>}</div>}
    </Dialog>
  );
}
