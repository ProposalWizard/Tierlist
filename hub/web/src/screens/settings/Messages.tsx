/** Messages out: tells Slack, or anything else that takes a web address, what happens in this profile. Only for people who run it. */
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { EVENTS } from "../../../../shared/lists";
import { Answer, Button, Check, cx, Dialog, Empty, Field, IconButton, Input, Menu, Seg, sure, Switch } from "../../kit";
import { change, useQ, type ResultOf } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import { Part, useKeep } from "./bits";
import css from "./settings.module.css";

type Hook = ResultOf<"hooks.list">[number];
/** What can be sent, in groups. Anything new that isn't in a group yet lands in the last one, so nothing is ever left out. */
const GROUPS: { name: string; kinds: string[] }[] = [
  { name: "Posts", kinds: ["post_draft", "post_approved", "post_back", "post_moved", "post_cancelled", "post_out", "post_failed", "post_unsure", "post_missed", "hand_due", "hand_done", "hand_undone", "nothing_today"] },
  { name: "Videos", kinds: ["video_made", "stage", "script_saved", "version_added", "version_approved", "version_unapproved", "note_added", "notes_done"] },
  { name: "Results and ideas", kinds: ["hit", "read_written", "swipe_saved", "swipe_read", "partner_added"] },
  { name: "Accounts, people and Claude", kinds: ["account_added", "account_lost", "person_joined", "ask", "ask_done"] },
];
const rest = Object.keys(EVENTS).filter((k) => !GROUPS.some((g) => g.kinds.includes(k))); if (rest.length) GROUPS.at(-1)!.kinds.push(...rest);
/** Ticked at first: the ones that need a person, and the good news. */
const FIRST = ["post_draft", "post_out", "post_failed", "post_unsure", "post_missed", "hand_due", "account_lost", "hit"];

export default function Messages() {
  const { name } = useSpace(), q = useQ("hooks.list", {}), [edit, setEdit] = useState<Hook | "new" | null>(null);
  return (
    <Part title="Messages out" sub={`Tells Slack or another service what happens in ${name}.`} action={!!q.data?.length && <Button go onClick={() => setEdit("new")}>Add one</Button>}>
      <Answer of={q} lines={3}>{(all) => all.length ? <ul className={css.hooks}>{all.map((h) => <Row key={h.id} of={h} onEdit={() => setEdit(h)} />)}</ul> : <Empty title="Nothing is sent anywhere yet" action={<Button go onClick={() => setEdit("new")}>Send messages to Slack</Button>}>A channel in Slack can hear when a post is waiting for a yes, is out, or has failed.</Empty>}</Answer>
      {edit && <Edit of={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </Part>
  );
}

function Row({ of: h, onEdit }: { of: Hook; onEdit: () => void }) {
  const space = useSpace(), when = useWhen(), keep = useKeep(), [busy, setBusy] = useState(false), good = h.lastState === "Delivered", trying = !!h.lastState?.startsWith("Trying");
  const test = async () => { setBusy(true); await change(space.id, "hook.test", { id: h.id }); setTimeout(() => setBusy(false), 1500); };
  const away = async () => { if (await sure({ title: `Take "${h.name}" away?`, text: "Nothing is sent there any more.", yes: "Take it away", danger: true })) void change(space.id, "hook.remove", { id: h.id }, { says: "Taken away" }); };
  return (
    <li>
      <div><b>{h.name}</b><small>{h.format === "slack" ? "Slack" : h.url}{h.kinds.length === Object.keys(EVENTS).length ? ", everything" : h.kinds.length < 4 ? `: ${h.kinds.map((k) => EVENTS[k] ?? k).join(", ")}` : `, ${many(h.kinds.length, "kind")} of message`}</small>
        {h.lastState && <small className={cx(good ? css.good : trying ? css.warn : css.bad)}>{h.lastState}{h.lastAt && `, ${when.ago(h.lastAt)}`}</small>}</div>
      <Switch checked={h.isOn} label={`Send to ${h.name}`} onChecked={(isOn) => void keep(change(space.id, "hook.save", { id: h.id, name: h.name, kinds: h.kinds, format: h.format, isOn }, { first: (see) => see("hooks.list", (l) => l.map((x) => (x.id === h.id ? { ...x, isOn } : x))) }))} />
      <Button small busy={busy} onClick={() => void test()}>Send a test</Button>
      <Menu end items={[{ label: "Change it", icon: Pencil, onPick: onEdit }, { label: "Take it away", icon: Trash2, danger: true, onPick: () => void away() }]} button={(p) => <IconButton icon={Ellipsis} label={`More about ${h.name}`} {...p} />} />
    </li>
  );
}

function Edit({ of: h, onClose }: { of: Hook | null; onClose: () => void }) {
  const space = useSpace(), [name, setName] = useState(h?.name ?? ""), [format, setFormat] = useState<"slack" | "plain">(h?.format ?? "slack"), [url, setUrl] = useState(""), [fresh, setFresh] = useState(!h), [kinds, setKinds] = useState<string[]>(h?.kinds ?? FIRST), [why, setWhy] = useState<{ name?: string; url?: string; kinds?: string }>({}), [busy, setBusy] = useState(false);
  const flip = (all: string[], on: boolean) => { setKinds(on ? [...new Set([...kinds, ...all])] : kinds.filter((k) => !all.includes(k))); setWhy({}); };
  const save = async () => {
    const u = url.trim(), bad = { name: name.trim() ? undefined : "Give it a name.", url: !fresh ? undefined : !u ? "Paste the address to send to." : !/^https:\/\/[^\s/]+\.[^\s/]+/.test(u) ? "That isn't a web address. It has to start with https://" : format === "slack" && !/^https:\/\/hooks\.slack(-gov)?\.com\//.test(u) ? "A Slack address starts with https://hooks.slack.com/" : undefined, kinds: kinds.length ? undefined : "Tick at least one." };
    if (bad.name || bad.url || bad.kinds) { setWhy(bad); return; } setBusy(true);
    const r = await change(space.id, "hook.save", { id: h?.id, name: name.trim(), url: fresh ? u : undefined, kinds, format, isOn: h?.isOn ?? true }, { says: h ? "Saved" : "Added. Send a test to see it arrive.", failed: (m) => setWhy({ url: m }) }); setBusy(false); if (r) onClose();
  };
  return (
    <Dialog wide title={h ? h.name : "Send messages out"} onClose={onClose} onSubmit={() => void save()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>{h ? "Save" : "Add it"}</Button></>}>
      <div><p className={css.lab}>Where to?</p><Seg label="Where to?" value={format} onValue={(f) => { setFormat(f); setWhy({}); }} options={[{ value: "slack", label: "Slack" }, { value: "plain", label: "Another service" }]} /></div>
      {fresh && (format === "slack" ? <ol className={css.steps}>
        <li>Open <a href="https://api.slack.com/apps" target="_blank" rel="noreferrer">your Slack apps</a>, press <b>Create New App</b>, then <b>From scratch</b>.</li>
        <li>Open <b>Incoming Webhooks</b> and switch it on.</li>
        <li>Press <b>Add New Webhook</b>, pick the channel, and copy the address it gives you.</li>
      </ol> : <p className="dim">For services like Zapier or Make: they give you an address that takes messages, called a webhook.</p>)}
      <Field label="Its name" error={why.name}><Input value={name} onValue={(v) => { setName(v); setWhy({}); }} maxLength={60} placeholder={format === "slack" ? "The posting channel" : "Our Zapier"} bad={!!why.name} /></Field>
      {fresh ? <Field label="The address" error={why.url} help={h ? "The one in place now stops being used." : "It is kept locked away and never shown again."}><Input value={url} onValue={(v) => { setUrl(v); setWhy({}); }} inputMode="url" maxLength={2000} placeholder={format === "slack" ? "https://hooks.slack.com/services/…" : "https://…"} bad={!!why.url} spellCheck={false} autoCapitalize="none" /></Field>
        : <div className={css.line}><p>The address is in place ({h!.url}).</p><Button small onClick={() => setFresh(true)}>Put in another one</Button></div>}
      <fieldset className={css.kinds}><legend>What to send</legend>{why.kinds && <p role="alert" className={css.bad}>{why.kinds}</p>}
        <div>{GROUPS.map((g) => { const on = g.kinds.filter((k) => kinds.includes(k)).length; return <div key={g.name}><Check checked={on === g.kinds.length} some={on > 0} onChecked={(v) => flip(g.kinds, v)}><b>{g.name}</b></Check>{g.kinds.map((k) => <Check key={k} checked={kinds.includes(k)} onChecked={(v) => flip([k], v)}>{EVENTS[k] ?? k}</Check>)}</div>; })}</div>
      </fieldset>
    </Dialog>
  );
}
