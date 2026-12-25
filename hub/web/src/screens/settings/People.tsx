/** Who is in this profile, what they may do, and inviting someone with a private link. */
import { Ellipsis, KeyRound, LogOut, Share2, UserMinus } from "lucide-react";
import { useEffect, useState } from "react";
import { ROLE_NAMES, type Role } from "../../../../shared/lists";
import { Answer, Button, Check, Crest, Dialog, Field, IconButton, Input, Menu, Pick, sure, toast } from "../../kit";
import { askBook, cache, changeBook, refreshBook, saying, useBook, type BookResult } from "../../lib/hub";
import { useMe, useSpace, useWhen } from "../../lib/me";
import { CopyLine, Part, PickOne, useKeep } from "./bits";
import css from "./settings.module.css";

type Person = BookResult<"people.list">["people"][number];
const ROLES = (["owner", "member", "viewer"] as const).map((r) => ({ value: r, label: ROLE_NAMES[r] })).sort((a, b) => a.label.localeCompare(b.label));
const MEANS: Record<Role, string> = { owner: "Everything, also accounts, people and settings.", member: "Plans, writes, uploads and gets posts ready.", viewer: "Sees everything and can leave notes on videos. Changes nothing else." };

export default function People() {
  const space = useSpace(), q = useBook("people.list", { space: space.id }), [invite, setInvite] = useState(false), [link, setLink] = useState<Made | null>(null), when = useWhen();
  return (
    <Part title="People" sub={space.may.own ? undefined : `Who is in ${space.name}.`} action={space.may.own && <Button go onClick={() => setInvite(true)}>Invite someone</Button>}>
      <Answer of={q}>{({ people, invites }) => (
        <>
          <ul className={css.people} data-own={space.may.own || undefined}>{people.map((p) => <Row key={p.id} of={p} alone={p.role === "owner" && people.filter((x) => x.role === "owner").length === 1} onLink={setLink} />)}</ul>
          {invites.length > 0 && <div><p className={css.lab}>Invited, not here yet</p><ul className={css.rows}>{invites.map((i) => <li key={i.id}><span><b>{i.name || "Someone"}</b><small>{ROLE_NAMES[i.role]}{i.canApprove && ", may say yes to posts"}. The link runs out {when.date(when.dayOf(i.endsAt))}.</small></span><Button small onClick={() => void changeBook("people.uninvite", { space: space.id, id: i.id }, { says: "That link no longer works" })}>Take it back</Button></li>)}</ul></div>}
        </>)}</Answer>
      {invite && <Invite here={q.data?.people ?? []} onClose={() => setInvite(false)} onMade={(m) => { setInvite(false); setLink(m); }} />}
      {link && <LinkOnce {...link} onClose={() => setLink(null)} />}
    </Part>
  );
}

interface Rights { role?: Role; canApprove?: boolean }
function Row({ of: p, alone, onLink }: { of: Person; /** The only one who runs it: that can't change. */ alone: boolean; onLink: (m: Made) => void }) {
  const space = useSpace(), { person } = useMe(), when = useWhen(), keep = useKeep(), own = space.may.own, me = p.id === person.id;
  /** What you just picked, until the hub says the same. */
  const [mine, setMine] = useState<Rights>({}); useEffect(() => setMine({}), [p.role, p.canApprove]);
  const set = async (to: Rights) => {
    if (me && p.role === "owner" && to.role && to.role !== "owner" && !(await sure({ title: `Stop running ${space.name}?`, text: "You won't be able to change people or settings here any more. Someone else who runs it can give it back.", yes: "Stop running it", danger: true }))) return;
    setMine((m) => ({ ...m, ...to })); if (!(await keep(change(to)))) setMine({});
  };
  /** Changes one thing. The other is asked again first, so a right someone else just took away can't come back through this page. */
  const change = async (to: Rights) => {
    const all = await askBook("people.list", { space: space.id }).catch((e: unknown) => { toast.bad(saying(e)); return null; }), now = all?.people.find((x) => x.id === p.id); if (!all) return null;
    if (!now) { refreshBook(); toast.bad(`${p.name} isn't in ${space.name} any more.`); return null; }
    const role = to.role ?? now.role; return changeBook("people.set", { space: space.id, personId: p.id, role, canApprove: role !== "viewer" && (to.canApprove ?? now.canApprove) });
  };
  const out = async () => {
    if (!(await sure(me ? { title: `Leave ${space.name}?`, text: "You won't see it any more, and your keys for it stop at once. What you made stays.", yes: "Leave", danger: true } : { title: `Take ${p.name} out of ${space.name}?`, text: `${p.name} can't open it any more, and ${p.name}'s keys for it stop at once. What ${p.name} made stays.`, yes: `Take ${p.name} out`, danger: true }))) return;
    if (await changeBook("people.remove", { space: space.id, personId: p.id }, { says: me ? `You left ${space.name}` : `${p.name} is out` }) && me) { await cache.refetchQueries({ queryKey: ["me"] }); location.assign("/"); }
  };
  const role = mine.role ?? p.role;
  const fresh = async () => { if (!(await sure({ title: `Make ${p.name} a new sign-in link?`, text: "For when the password is forgotten. Opening it lets them pick a new one.", yes: "Make the link" }))) return; const r = await changeBook("people.newLink", { space: space.id, personId: p.id }); if (r) onLink({ name: p.name, token: r.token, days: 7, back: true }); };
  const items = [p.mayLink && { label: "New sign-in link", note: "When the password is forgotten", icon: KeyRound, onPick: () => void fresh() }, me ? !alone && { label: `Leave ${space.name}`, icon: LogOut, danger: true, onPick: () => void out() } : own && !alone && { label: `Take ${p.name} out`, icon: UserMinus, danger: true, onPick: () => void out() }].filter((x) => !!x);
  return (
    <li>
      <span className={css.crest}><Crest name={p.name} colour={p.colour} /></span>
      <span className={css.who}><b>{p.name}{me && <i> (you)</i>}</b><small>{!p.joined ? "Hasn't signed in yet" : me ? "Here now" : p.seenAt ? `Here ${when.ago(p.seenAt)}` : "Not here yet"}</small></span>
      <span className={css.role}>{own && !alone ? <Pick aria-label={`What ${p.name} may do`} value={role} onValue={(r) => r && void set({ role: r as Role })} options={ROLES} /> : <span>{ROLE_NAMES[p.role]}{!own && p.canApprove && ", may say yes to posts"}</span>}</span>
      <span className={css.yes}>{own && role !== "viewer" && <Check checked={mine.canApprove ?? p.canApprove} onChecked={(v) => void set({ canApprove: v })}>May say yes<span className={css.wide}> to posts</span></Check>}</span>
      <span className={css.more}>{items.length > 0 && <Menu end items={items} button={(b) => <IconButton icon={Ellipsis} label={me ? "More about you here" : `More about ${p.name}`} {...b} />} />}</span>
    </li>
  );
}

interface Made { name: string; token: string; days: number; /** For someone who is already here. */ back?: boolean }
function Invite({ here, onClose, onMade }: { here: Person[]; onClose: () => void; onMade: (m: Made) => void }) {
  const space = useSpace(), known = useBook("people.known", {}), [who, setWho] = useState<{ id: string; name: string } | null>(null), [name, setName] = useState(""), [role, setRole] = useState<Role>("member"), [yes, setYes] = useState(false), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), others = (known.data ?? []).filter((p) => !here.some((h) => h.id === p.id));
  const go = async () => {
    if (!who && !name.trim()) { setWhy("Who is it for?"); return; } setBusy(true); const how = { space: space.id, role, canApprove: yes && role !== "viewer" };
    if (who) { const r = await changeBook("people.add", { ...how, personId: who.id }, { says: `${who.name} is in`, failed: setWhy }); if (r) onClose(); } else { const r = await changeBook("people.invite", { ...how, name: name.trim() }, { failed: setWhy }); if (r) onMade({ name: name.trim(), token: r.token, days: 14 }); } setBusy(false);
  };
  return (
    <Dialog title={`Invite someone to ${space.name}`} onClose={onClose} onSubmit={() => void go()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>{who ? `Add ${who.name}` : "Make the link"}</Button></>}>
      {others.length > 0 && <div><p className={css.lab}>Already in the hub</p><div className="row">{others.map((p) => <Button key={p.id} on={who?.id === p.id} onClick={() => { setWho(who?.id === p.id ? null : p); setWhy(null); }}><span className={css.tiny}><Crest name={p.name} colour={p.colour} />{p.name}</span></Button>)}</div></div>}
      {!who && <Field label={others.length ? "Or someone new: their name" : "Their name"} error={why}><Input autoFocus={!others.length} value={name} onValue={(v) => { setName(v); setWhy(null); }} maxLength={60} placeholder="Sam" bad={!!why} /></Field>}{who && why && <p role="alert" className={css.bad}>{why}</p>}
      <PickOne label="What they may do" value={role} onValue={setRole} options={(["member", "owner", "viewer"] as const).map((r) => ({ value: r, name: ROLE_NAMES[r], says: MEANS[r] }))} />
      {role !== "viewer" && <Check checked={yes} onChecked={setYes}>May say yes to posts, so they go out</Check>}
    </Dialog>
  );
}
/** The link is shown this once. */
function LinkOnce({ name, token, days, back, onClose }: Made & { onClose: () => void }) {
  const link = `${location.origin}/in/${token}`, share = typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;
  return (
    <Dialog title={back ? `A new sign-in link for ${name}` : `A link for ${name}`} onClose={onClose} foot={<Button onClick={onClose}>Done</Button>}>
      <p>Send it to {name} only: whoever opens it first gets in. It works once and runs out in {days} days.</p>
      <CopyLine go text={link} says="Link copied" />{share && <Button icon={Share2} onClick={() => void navigator.share({ url: link }).catch(() => null)}>Send it</Button>}
      <p className="dim s">It isn't shown again. If it gets lost, make a new one.</p>
    </Dialog>
  );
}
