/** Adds an account: pick where it is, then connect it, keep a card for later, or post there by hand. */
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { HOW_NAMES, PLATFORM, PLATFORMS, type Platform } from "../../../../shared/lists";
import { Button, ButtonLink, Dialog, Field, Input, Notice, PlatformMark, useAccounts } from "../../kit";
import { useAct } from "../../lib/hub";
import { PickOne, type One } from "../settings/bits";
import css from "./accounts.module.css";
import { GroupPick, useDoors, webAddress } from "./parts";

const REAL = PLATFORMS.filter((p) => p !== "practice" && p !== "other").sort((a, b) => PLATFORM[a].name.localeCompare(PLATFORM[b].name)), ALL: Platform[] = [...REAL, "other", "practice"];
type Way = "now" | "later" | "hand";
export function Add({ groupId, onClose, onAdded }: { groupId?: string; onClose: () => void; onAdded: (id: string) => void }) {
  const [at, setAt] = useState<Platform | null>(null), [group, setGroup] = useState<string | null>(groupId ?? null), [picked, setWay] = useState<Way | null>(null), [name, setName] = useState(""), [url, setUrl] = useState(""), [why, setWhy] = useState<{ name?: string; url?: string } | null>(null);
  const doors = useDoors(), { q } = useAccounts(), inGroup = group ?? q.data?.groups[0]?.id ?? null, add = useAct("account.add", { failed: (m) => setWhy(/web address|link/i.test(m) ? { url: m } : { name: m }), done: (a) => onAdded(a.id) });
  if (!at) return (
    <Dialog title="Add an account" onClose={onClose}>
      <ul className={css.tiles}>{ALL.map((p) => <li key={p}><button type="button" onClick={() => { setAt(p); setName(p === "practice" ? "Practice" : ""); }}><PlatformMark platform={p} size={26} /><span><b>{p === "other" ? "Somewhere else" : PLATFORM[p].name}</b><small>{HOW_NAMES[PLATFORM[p].how]}</small></span></button></li>)}</ul>
    </Dialog>
  );
  const p = PLATFORM[at], door = doors.door(at), open = doors.open(at), way: Way = door ? (picked ?? (open ? "now" : "later")) : "hand", called = at === "other" ? "somewhere else" : p.name;
  const send = () => { if (!name.trim()) { setWhy({ name: "Give it a name." }); return; } setWhy(null); void add.run({ groupId: inGroup ?? undefined, platform: at, name: name.trim(), url: webAddress(url) || null, byHand: door && way === "hand" ? true : undefined }); };
  const ways: One<Way>[] = door ? [
    { value: "now", name: "Connect it now", off: !open, says: open === false ? (doors.admin ? <>The hub needs its {door.key} key first. <Link href={`/settings?tab=apps&app=${door.app}`} className={css.link}>Add it</Link></> : `Ask ${doors.ask} to add the ${door.key} key first.`) : `You sign in on ${door.to}'s own page. ${door.warn ?? "After that the hub posts there and reads the numbers."}` },
    { value: "later", name: "Connect it later", says: "It goes on the page now, and you sign in another day." }, { value: "hand", name: "Post there by hand", says: "The hub reminds you, with everything ready to copy." }] : [];
  return (
    <Dialog title={<span className={css.title}><PlatformMark platform={at} size={24} /><span>{at === "practice" ? "Practice account" : `Add ${called}`}</span></span>} onClose={onClose} onSubmit={way === "now" ? undefined : send}
      foot={<><Button icon={ChevronLeft} onClick={() => { setAt(null); setWay(null); setWhy(null); setUrl(""); }}>Back</Button>{way === "now" ? <ButtonLink go target="_self" href={doors.href(at, { group: inGroup })}>Go to {door!.to}</ButtonLink> : <Button go submit busy={add.busy}>Add it</Button>}</>}>
      {at === "practice" && <Notice>Pretend. Nothing goes out, and the numbers are made up.</Notice>}
      {door && <PickOne label="How" hideLabel value={way} onValue={setWay} options={ways} />}
      {way !== "now" && <Field label="Name" error={why?.name}><Input autoFocus={!door} value={name} onValue={(v) => { setName(v); setWhy(null); }} maxLength={80} placeholder="KnowItBall" bad={!!why?.name} /></Field>}
      {way !== "now" && at !== "practice" && <Field label="Link to it (you can add this later)" error={why?.url}><Input inputMode="url" value={url} onValue={(v) => { setUrl(v); setWhy(null); }} maxLength={2000} placeholder={p.home || "https://"} bad={!!why?.url} /></Field>}
      <Field label="Group"><GroupPick value={inGroup} onValue={setGroup} /></Field>
    </Dialog>
  );
}
