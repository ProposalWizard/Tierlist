/** Claude and other chats: the one address they all use, who is signed in through it, and a key with its own job for every bot. */
import { useRef, useState } from "react";
import { KEY_JOB_IDS, KEY_JOBS, keyJob, type KeyJobId } from "../../../../shared/jobs";
import { Answer, Button, Check, Dialog, Field, Input, Seg, sure } from "../../kit";
import { changeBook, useBook } from "../../lib/hub";
import { useMe, useSpace, useWhen } from "../../lib/me";
import { CopyLine, Part, PickOne } from "./bits";
import css from "./settings.module.css";

const site = () => location.origin, address = () => `${site()}/mcp`, line = (key?: string) => `claude mcp add --transport http --scope user knowitball ${address()}${key ? ` --header "Authorization: Bearer ${key}"` : ""}`;
const Out = ({ to, children }: { to: string; children: string }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>;

export default function Chats() {
  const space = useSpace(), [make, setMake] = useState(false), [made, setMade] = useState<Made | null>(null), [busy, setBusy] = useState(false), may = space.may.edit;
  const button = async () => { setBusy(true); const r = await changeBook("keys.create", { space: space.id, label: "Browser button", kind: "browser" }); setBusy(false); if (r) setMade({ label: "Browser button", job: "button", secret: r.key }); };
  return (
    <>
      <Part title="Claude and other chats" sub={`Every chat and bot uses this one address to work in ${space.name}.`}>
        <CopyLine go text={address()} says="Address copied" />
        <p className="dim s">In a normal Claude chat, switch the connector off when you don't need it: every connected tool uses a little of your allowance. Claude Code only loads it when it's needed.</p>
      </Part>
      <Part small title="Add it to Claude">
        <ol className={css.steps}>
          <li>On a computer, open <Out to="https://claude.ai/customize/connectors">Connectors in Claude</Out>. Press <b>Add</b>, then <b>Add custom connector</b>.</li>
          <li>Paste the address and press <b>Continue</b>. Leave <b>OAuth</b> as it is and press <b>Add</b>.</li>
          <li>Press <b>Connect</b> and sign in here. In a chat, switch it on under <b>+</b>, then <b>Connectors</b>.</li>
        </ol>
        <p className="dim s">After that it works in the Claude app on your phone too. On a Team plan, an owner adds it once for everybody.</p>
        <CopyLine label={<>In Claude Code, run this once, then type <b>/mcp</b> to sign in</>} text={line()} says="Line copied" />
      </Part>
      <Joined />
      {may && <Part small title="Keys" sub="For Grok and other bots, which can't sign in by themselves. Each gets its own key and its own job." action={<Button onClick={() => setMake(true)}>Make a key</Button>}><Keys /></Part>}
      {may && <Part small title="The browser button" sub={<>Saves the page you are on to the swipe file. It needs a key of its own.</>} action={<Button busy={busy} onClick={() => void button()}>Make its key</Button>} />}
      {make && <MakeKey onClose={() => setMake(false)} onMade={(m) => { setMake(false); setMade(m); }} />}
      {made && <Once {...made} onClose={() => setMade(null)} />}
    </>
  );
}

/** Chats that signed in through the hub's own page. You see and end only your own. */
function Joined() {
  const q = useBook("chats.list", {}), me = useMe(), when = useWhen(); if (!q.data?.length) return null;
  return (
    <Part small title="Signed in from">
      <ul className={css.rows}>{q.data.map((c) => <li key={c.id}><span><b>{c.client}</b><small>{keyJob(c.job).name}{me.spaces.length > 1 && ` in ${c.spaceName}`}{c.mayApprove && <>, <em>may pass on your yes</em></>}</small><small>{c.usedAt ? `Last used ${when.ago(c.usedAt)}` : `Added ${when.ago(c.at)}`}</small></span><Button small onClick={() => void sure({ title: `Sign ${c.client} out?`, text: "It can't open the hub any more until you sign it in again.", yes: "Sign it out" }).then((y) => { if (y) void changeBook("chats.end", { id: c.id }, { says: "Signed out" }); })}>Sign out</Button></li>)}</ul>
    </Part>
  );
}

function Keys() {
  const space = useSpace(), { person } = useMe(), when = useWhen(), q = useBook("keys.list", { space: space.id });
  return (
    <Answer of={q} lines={2}>{(keys) => keys.length === 0 ? <p className="dim">No keys yet.</p> : (
      <ul className={css.rows}>{keys.map((k) => { const mine = k.personId === person.id; return (
        <li key={k.id}><span><b>{k.label}</b><small>{keyJob(k.job).name}{k.mayApprove && <>, <em>may pass on {mine ? "your" : `${k.person}'s`} yes</em></>}</small><small>Made by {mine ? "you" : k.person}, {k.usedAt ? `last used ${when.ago(k.usedAt)}` : "never used"}</small></span>
          <Button small onClick={() => void sure({ title: `Switch off "${k.label}"?`, text: "The key stops working at once, for good. You can make a new one any time.", yes: "Switch it off", danger: true }).then((y) => { if (y) void changeBook("keys.revoke", { id: k.id }, { says: `${k.label} is switched off` }); })}>Switch off</Button></li>); })}</ul>)}</Answer>
  );
}

const NAMES: Partial<Record<KeyJobId, string>> = { helper: "My Claude", social: "Grok in Slack", maker: "Creator bot", game: "Game dev bot", scout: "Scout bot", look: "New bot" };
function MakeKey({ onClose, onMade }: { onClose: () => void; onMade: (m: Made) => void }) {
  const space = useSpace(), [job, setJob] = useState<KeyJobId>("helper"), [label, setLabel] = useState(""), [yes, setYes] = useState(false), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), offer = keyJob(job).yes && space.canApprove;
  const go = async () => { if (!label.trim()) { setWhy("Give it a name, so you know which one it is."); return; } setBusy(true); const r = await changeBook("keys.create", { space: space.id, label: label.trim(), kind: job === "helper" ? "claude" : "bot", job, mayApprove: offer && yes }, { failed: setWhy }); setBusy(false); if (r) onMade({ label: label.trim(), job, secret: r.key }); };
  return (
    <Dialog title="Make a key" onClose={onClose} onSubmit={() => void go()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>Make the key</Button></>}>
      <PickOne label="What is it for?" value={job} onValue={setJob} options={KEY_JOB_IDS.filter((j) => !keyJob(j).hidden).map((j) => ({ value: j, name: KEY_JOBS[j].name, beside: KEY_JOBS[j].who, says: KEY_JOBS[j].says }))} />
      <Field label="Its name" error={why}><Input value={label} onValue={(v) => { setLabel(v); setWhy(null); }} maxLength={60} placeholder={NAMES[job]} bad={!!why} /></Field>
      {offer && <div><Check checked={yes} onChecked={setYes}>May pass on my yes to posts</Check><p className={css.under}>When you tell it yes, the post goes out as your yes. Anyone else who can write to it could do the same, so only tick this for a chat you alone use.</p></div>}
    </Dialog>
  );
}

interface Made { label: string; job: KeyJobId; secret: string }
type Where = "claude" | "grok" | "other";
/** The key itself, this one time, with where to put it. */
function Once({ label, job, secret, onClose }: Made & { onClose: () => void }) {
  const [where, setWhere] = useState<Where>(job === "helper" ? "claude" : "grok"), copied = useRef(false), head = `Bearer ${secret}`;
  const done = async () => { if (copied.current || (await sure({ title: "Close without copying it?", text: "The key isn't shown again. You would have to make a new one.", yes: "Close" }))) onClose(); };
  return (
    <Dialog title={job === "button" ? "The browser button's key" : `The key for ${label}`} onClose={() => void done()} foot={<Button onClick={() => void done()}>Done</Button>}>
      <div onCopy={() => { copied.current = true; }} onClickCapture={(e) => { if ((e.target as HTMLElement).closest("button")?.textContent === "Copy") copied.current = true; }} className={css.once}>
        <p>It is shown this one time. Copy it now, and give it to nobody else.</p>
        {job === "button" ? <>
          <p>Open the button's own settings in your browser and paste these two in.</p>
          <CopyLine label="The hub's address" text={site()} says="Address copied" /><CopyLine go label="The key" text={secret} says="Key copied" />
        </> : <>
          <div><p className={css.lab}>Where does it go?</p><Seg label="Where does it go?" value={where} onValue={setWhere} options={[{ value: "claude", label: "Claude Code" }, { value: "grok", label: "Grok" }, { value: "other", label: "Other" }]} /></div>
          {where === "claude" && <CopyLine go label="Run this once. It has the key in it" text={line(secret)} says="Line copied" />}
          {where === "grok" && <ol className={css.steps}>
            <li>In Grok, open <b>Connect apps</b>, then <b>Add a custom connector</b>.</li>
            <li>Type: <b>Remote HTTPS</b>. As <b>Server URL</b>, paste<CopyLine text={address()} says="Address copied" /></li>
            <li>Under <b>HTTP headers</b>, the name is <b>Authorization</b> and the value is<CopyLine go text={head} says="Key copied" /></li>
            <li>Leave <b>Client ID</b> empty and press <b>Add plugin</b>.</li>
          </ol>}
          {where === "other" && <><CopyLine label="The address" text={address()} says="Address copied" /><CopyLine go label={<>The key, as a header called <b>Authorization</b></>} text={head} says="Key copied" /></>}
        </>}
      </div>
    </Dialog>
  );
}
