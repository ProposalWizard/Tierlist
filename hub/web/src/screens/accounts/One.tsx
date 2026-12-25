/** One account: its name, link, group, how much and when it posts, and the words on every caption. Everything saves by itself. */
import { Archive, Ellipsis, ExternalLink, Plug, RotateCw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { goalsWith, isPublic, timesWith } from "../../../../shared/account";
import { PLATFORM, type Kind } from "../../../../shared/lists";
import { readTags } from "../../../../shared/words";
import { Button, ClockInput, Dialog, Field, Menu, sure, Switch } from "../../kit";
import { change, useAct, type ArgsOf } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { AutoText, Keeping, News, reason, Step, useKeep, useSaved } from "../settings/bits";
import css from "./accounts.module.css";
import { Connect, Face, GroupPick, KeysFirst, kindsFor, useDoors, type Doors, type View, webAddress } from "./parts";

type Changes = Omit<ArgsOf<"account.update">, "id">;
/** Saves one thing about this account. Shows it at once; `why` gets the reason when it fails. */
function useChange(a: View) {
  const { id } = useSpace(), keep = useKeep();
  const shown = (x: View, set: Changes): View => ({ ...x, ...("groupId" in set && { groupId: set.groupId! }), ...(set.target !== undefined && { target: goalsWith(x.target, set.target) }), ...((set.addTime || set.dropTime) && { times: timesWith(x.times, set.addTime, set.dropTime) }), ...("byHand" in set && { how: set.byHand ? ("hand" as const) : PLATFORM[a.platform].how }) });
  const run = (set: Changes, failed?: (why: string) => void) => change(id, "account.update", { id: a.id, ...set }, { failed, first: (see) => see("accounts.list", (l) => ({ ...l, accounts: l.accounts.map((x) => (x.id === a.id ? shown(x, set) : x)) })) });
  return { /** For fields that save themselves: gives back why it failed. */ words: (set: Changes) => reason((failed) => run(set, failed)), now: (set: Changes) => keep(run(set)) };
}

const NAMES: Record<Kind, string> = { short: "Shorts", long: "Long videos", static: "Statics" };
export function One({ account: a, onClose }: { account: View; onClose: () => void }) {
  const { keep, mark } = useSaved(), { may } = useSpace(), doors = useDoors(), away = useAct("account.archive", { says: `${a.name} is put away`, done: onClose });
  const canJoin = !!doors.door(a.platform) && a.how !== "hand" && doors.open(a.platform);
  return (
    <Dialog wide title={<span className={css.title}><Face platform={a.platform} picture={a.picture} size={36} /><span>{a.name}</span></span>} onClose={onClose} foot={<div className={css.foot}>
      <Menu items={[
        !!a.url && { label: `Open it on ${PLATFORM[a.platform].name}`, icon: ExternalLink, href: a.url }, canJoin && a.state === "ok" && { label: "Connect it again", note: "After a new password, or to give it more rights", icon: Plug, onPick: () => location.assign(doors.href(a.platform, { account: a.id })) },
        may.own && { label: "Put it away", note: "Its results stay", icon: Archive, danger: true, onPick: () => void sure({ title: `Put ${a.name} away?`, text: "It leaves the hub and its sign-in is deleted. Its results stay, and you can bring it back later.", yes: "Put it away", danger: true }).then((y) => { if (y) void away.run({ id: a.id, on: true }); }) },
      ]} button={(p) => <Button bare icon={Ellipsis} {...p}>More</Button>} />{mark}<Button go onClick={onClose}>Done</Button></div>}>
      <Keeping keep={keep}><State of={a} doors={doors} /><Parts of={a} /></Keeping>
    </Dialog>
  );
}

function State({ of: a, doors }: { of: View; doors: Doors }) {
  const when = useWhen(), read = useAct("account.sync", { says: "Reading the numbers. This can take a minute." }), p = PLATFORM[a.platform], again = <Button small icon={RotateCw} busy={read.busy} onClick={() => void read.run({ id: a.id })}>Read the numbers now</Button>;
  if (a.how === "practice") return <News action={again}>Pretend. Nothing goes out, and the numbers are made up.</News>;
  if (a.how === "hand") return <News>You post here by hand. The hub reminds you, with everything ready to copy.</News>;
  // Nobody is signed in, but this channel shows its newest videos to everyone.
  const open = isPublic(a) && <p>{a.syncNote ?? `Until then the views of its newest videos come from YouTube's public list${a.syncedAt ? `, read ${when.ago(a.syncedAt)}` : ""}.`}</p>;
  if (a.state !== "ok" && doors.open(a.platform) === false) return <><KeysFirst platforms={[a.platform]} doors={doors} />{open && <div className="dim s">{open}</div>}</>;
  if (a.state === "lost") return <News tone="bad" action={<Connect of={a} doors={doors} go small>Connect again</Connect>}><b>Needs reconnecting.</b> {a.stateNote}{open}</News>;
  if (a.state === "off") return <News action={doors.open(a.platform) && <Connect of={a} doors={doors} go small />}>Not connected yet. You sign in on {doors.door(a.platform)?.to ?? p.name}'s own page. {doors.door(a.platform)?.warn ?? "The hub never sees your password."}{open}</News>;
  return <News tone={a.syncNote ? "warn" : "good"} action={again}>Connected. {a.syncNote ?? (a.syncedAt ? `Numbers read ${when.ago(a.syncedAt)}.` : "No numbers read yet.")}</News>;
}

const tagWords = (ts: string[] | undefined) => (ts ?? []).map((t) => `#${t.replace(/^#/, "")}`).join(" ");
function Parts({ of: a }: { of: View }) {
  const save = useChange(a), hand = PLATFORM[a.platform].how;
  return (
    <div className={css.cols}>
      <div className={css.col}>
        <AutoText label="Name" value={a.name} maxLength={80} check={(v) => (v ? null : "Give it a name.")} onSave={(name) => save.words({ name })} />
        <AutoText label="Link" value={a.url ?? ""} inputMode="url" maxLength={2000} placeholder={PLATFORM[a.platform].home || "https://"} onSave={(url) => save.words({ url: webAddress(url) || null })} />
        <Field label="Group"><GroupPick value={a.groupId} onValue={(groupId) => void save.now({ groupId })} /></Field>
        {(hand === "own" || hand === "service") && <div><Switch checked={a.how === "hand"} onChecked={(byHand) => void save.now({ byHand })}>Post here by hand</Switch>{a.how !== "hand" && <p className="dim s">Turn this on and the hub only reminds you.</p>}</div>}
      </div>
      <div className={css.col}>
        <Targets of={a} onSave={(target) => void save.now({ target })} />
        <Times of={a} onAdd={(addTime) => void save.now({ addTime })} onDrop={(dropTime) => void save.now({ dropTime })} />
        <AutoText label="Hashtags on every caption" value={tagWords(a.words?.hashtags)} maxLength={400} placeholder="#football #premierleague" onSave={(v) => save.words({ words: { hashtags: readTags(v).map((t) => t.replace(/^#/, "")).slice(0, 30) } })} />
        <AutoText area label="Last line on every caption" value={a.words?.footer ?? ""} maxLength={1500} placeholder="Follow for a new one every day" onSave={(footer) => save.words({ words: { footer } })} />
      </div>
    </div>
  );
}

type Goals = Partial<Record<Kind, number>>;
/** Pressing + five times is saved once, and only the goals you touched are sent. */
function Targets({ of: a, onSave }: { of: View; onSave: (t: Goals) => void }) {
  const [mine, setMine] = useState<Goals>({}), t = useRef(0), out = useRef<Goals>({}), go = useRef(onSave); go.current = onSave;
  const send = () => { clearTimeout(t.current); t.current = 0; const v = out.current; out.current = {}; if (Object.keys(v).length) go.current(v); };
  useEffect(() => { if (!t.current) setMine({}); }, [JSON.stringify(a.target)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (t.current) send(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: Kind, n: number) => { setMine((m) => ({ ...m, [k]: n })); out.current[k] = n; clearTimeout(t.current); t.current = window.setTimeout(send, 600); };
  return <div role="group" aria-label="Posts a week"><p className={css.lab}>Posts a week</p>{kindsFor(a).map((k) => <Step key={k} label={NAMES[k]} value={mine[k] ?? a.target?.[k] ?? 0} onValue={(n) => set(k, n)} />)}</div>;
}

function Times({ of: a, onAdd, onDrop }: { of: View; onAdd: (t: string) => void; onDrop: (t: string) => void }) {
  const [at, setAt] = useState<string | null>(null), all = a.times ?? [];
  return (
    <div className="stack">
      <p className={css.lab}>Usual times to post{a.platform !== "practice" && a.platform !== "other" && <Link href={`/settings?tab=rulebooks&of=${a.platform}`}>What works there?</Link>}</p>
      {all.length > 0 && <ul className="row">{all.map((t) => <li key={t} className={css.time}><span className="nums">{t}</span><button type="button" aria-label={`Take out ${t}`} title="Take it out" onClick={() => onDrop(t)}><X aria-hidden /></button></li>)}</ul>}
      {all.length < 12 && <form className={css.addTime} onSubmit={(e) => { e.preventDefault(); if (at) { onAdd(at); setAt(null); } }}><ClockInput aria-label="A time to add" value={at} onValue={setAt} /><Button submit disabled={!at}>Add a time</Button></form>}
    </div>
  );
}
