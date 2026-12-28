/** You: your name and colour, how the hub looks here, the app, messages on this phone, your password and where you are signed in. */
import { Eye, EyeOff, Laptop, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { PERSON_COLOURS } from "../../../../shared/lists";
import { Answer, Button, Crest, Dialog, Field, IconButton, Input, Notice, Seg, sure, toast } from "../../kit";
import { changeBook, useBook } from "../../lib/hub";
import { lookNow, setLook, type Look } from "../../lib/look";
import { inApp } from "../../lib/install";
import { useMe, useWhen } from "../../lib/me";
import { pushState, turnOffPush, turnOnPush, type PushState } from "../../lib/push";
import { signOut } from "../../shell/Shell";
import { AppButton } from "../app/open";
import { AutoText, Part, reason, useKeep } from "./bits";
import css from "./settings.module.css";

export function You() { return <><Part title="You"><Me /></Part><Part small title="Look"><LookPick /></Part><Part small title="The app"><div className={css.line}><p>{inApp() ? "You're in it. Get it on your other phone or computer too." : "The hub in a window of its own, on your phone and your computer."}</p><AppButton /></div></Part><Phone /><SignIn /></>; }

const NAMES = ["Green", "Blue", "Purple", "Orange", "Pink", "Teal"];
function Me() {
  const { person } = useMe(), keep = useKeep(), [picked, setPicked] = useState<string | null>(null), colour = picked ?? person.colour; useEffect(() => setPicked(null), [person.colour]);
  return (
    <>
      <AutoText label="Name" value={person.name} maxLength={60} check={(v) => (v ? null : "Give yourself a name.")} onSave={(name) => reason((failed) => changeBook("me.update", { name }, { failed }))} className={css.narrow} />
      <div><p className={css.lab}>Your colour</p><div role="radiogroup" aria-label="Your colour" className={css.crests}>{PERSON_COLOURS.map((c, i) => <button type="button" key={c} role="radio" aria-checked={c === colour} aria-label={NAMES[i]} title={NAMES[i]} onClick={() => { setPicked(c); void keep(changeBook("me.update", { colour: c })).then((r) => { if (r === null) setPicked(null); }); }}><Crest name={person.name} colour={c} /></button>)}</div></div>
    </>
  );
}
function LookPick() { const [look, set] = useState<Look>(lookNow); return <div><Seg label="Look" value={look} onValue={(l) => { set(l); setLook(l); }} options={[{ value: "auto", label: "Auto" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} /><p className={css.help}>{look === "auto" ? "Light or dark, the same as this device." : `Always ${look} on this device.`}</p></div>; }

/** Where this browser keeps the switch for one site's messages. */
function whereToAllow(): ReactNode {
  const u = navigator.userAgent, home = onHome();
  if (apple()) return <>On this {/iPad|Macintosh/.test(u) ? "iPad" : "iPhone"}, open <b>Settings</b>, then <b>Notifications</b>, then <b>Content hub</b>, and switch them on.</>;
  if (/Android/.test(u)) return home ? <>Hold the hub's icon on your home screen, then open <b>App info</b> and <b>Notifications</b>, and switch them on.</> : <>Press the icon to the left of the address, then <b>Permissions</b>, and switch <b>Notifications</b> on.</>;
  if (/Firefox\//.test(u)) return <>Press the icon to the left of the address and clear the block beside <b>Send notifications</b>.</>;
  if (/Safari\//.test(u) && !/Chrom(e|ium)\//.test(u)) return <>In the menu bar at the top, open <b>Safari</b>, then <b>Settings</b>, <b>Websites</b> and <b>Notifications</b>, and choose <b>Allow</b> beside this site.</>;
  if (/Edg\//.test(u)) return <>Press the icon to the left of the address, then <b>Permissions for this site</b>, and set <b>Notifications</b> to <b>Allow</b>.</>;
  return <>Press the icon to the left of the address and switch <b>Notifications</b> on.</>;
}
/** The person, or the browser by itself, said no to messages from this site. That is not the same as a browser that can't. */
const said = () => typeof Notification !== "undefined" && Notification.permission === "denied";
const stateNow = async (): Promise<PushState> => { const s = await pushState().catch((): PushState => "cant"); return s !== "on" && said() ? "blocked" : s; };

const apple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), onHome = inApp;
const Thing = ({ name }: { name: string | null }) => { const I = /iPhone|iPad|Android/.test(name ?? "") ? Smartphone : Laptop; return <I aria-hidden />; };
function Phone() {
  const [state, setState] = useState<PushState | null>(null), [busy, setBusy] = useState(false), q = useBook("phones.list", {}), others = q.data?.filter((p) => !p.here), when = useWhen(), here = /iPhone|iPad|Android/.test(navigator.userAgent) || apple() ? "phone" : "computer", look = useCallback(() => { void stateNow().then(setState); }, []);
  // Switched on in the browser's own settings? Then this page knows at once, without a reload.
  useEffect(() => { let p: PermissionStatus | null = null, gone = false; look(); addEventListener("focus", look); void navigator.permissions?.query({ name: "notifications" }).then((x) => { if (gone) return; p = x; p.addEventListener("change", look); }, () => null); return () => { gone = true; removeEventListener("focus", look); p?.removeEventListener("change", look); }; }, [look]);
  // The browser only lets us ask straight after a tap, so nothing may come before these two calls.
  const flip = async (go: () => Promise<PushState>, says: string) => { setBusy(true); try { const r = await go(), s = r !== "on" && said() ? "blocked" : r; setState(s); if (s === (go === turnOnPush ? "on" : "off")) toast(says); void q.refetch(); } catch { toast.bad("That didn't work. Try again in a moment."); } setBusy(false); };
  return (
    <Part small title={`Messages on this ${here}`}>
      {state === "on" && <div className={css.line}><p>On. The hub tells this {here} when something needs a person.</p><Button busy={busy} onClick={() => void flip(turnOffPush, "Messages are off here")}>Turn them off</Button></div>}
      {state === "off" && <div className={css.line}><p>Get a message when a post waits for you, has to be made by hand, or failed.</p><Button go busy={busy} onClick={() => void flip(turnOnPush, "Messages are on here")}>Turn them on</Button></div>}
      {state === "blocked" && <Notice><b>{onHome() ? `Messages from the hub are switched off on this ${here}.` : "Messages are switched off for this site in your browser."}</b><p>{whereToAllow()}</p></Notice>}
      {state === "cant" && (apple() && !onHome() ? <div className={css.line}><p>First get the app. Then open it from your home screen, and turn them on there.</p><AppButton /></div> : <p className="dim">This browser can't show messages. Open the hub in a normal Chrome, Edge or Safari window.</p>)}
      {!!others?.length && <div><p className={css.lab}>Your other phones and computers</p><ul className={css.rows}>{others.map((p) => <li key={p.id}><Thing name={p.name} /><span><b>{p.name || "A phone or computer"}</b><small>{p.okAt ? `Last message ${when.ago(p.okAt)}` : `Added ${when.ago(p.at)}`}</small></span><Button small onClick={() => void changeBook("phones.remove", { id: p.id }, { says: "Taken out" }).then(look)}>Take out</Button></li>)}</ul></div>}
    </Part>
  );
}

function SignIn() {
  const { person } = useMe(), when = useWhen(), q = useBook("me.devices", {}), [change, setChange] = useState(false), [every, setEvery] = useState(false);
  return (
    <Part small title="Signing in">
      <div className={css.line}><p>You sign in as <b>{person.login}</b>.</p><Button onClick={() => setChange(true)}>Change your password</Button></div>
      <Answer of={q} lines={2}>{(all) => (
        <>
          <ul className={css.rows}>{all.slice(0, every || all.length <= 5 ? undefined : 4).map((d) => <li key={d.id}><Thing name={d.device} /><span><b>{d.device || "A device"}</b><small>{d.here ? "This one" : `Used ${when.ago(d.seenAt)}`}</small></span>{d.here ? <Button small onClick={() => void sure({ title: "Sign out?", yes: "Sign out" }).then((y) => { if (y) void signOut(); })}>Sign out</Button> : <Button small onClick={() => void changeBook("me.signOutDevice", { id: d.id }, { says: "Signed out there" })}>Sign out</Button>}</li>)}</ul>
          {all.length > 2 && <div className="row">{!every && all.length > 5 && <Button onClick={() => setEvery(true)}>Show all {all.length}</Button>}<Button onClick={() => void sure({ title: "Sign out everywhere else?", text: "You stay signed in here.", yes: "Sign them out" }).then((y) => { if (y) void changeBook("me.signOutOthers", {}, { says: "Signed out everywhere else" }); })}>Sign out everywhere else</Button></div>}
        </>)}</Answer>
      {change && <Password onClose={() => setChange(false)} />}
    </Part>
  );
}

function Password({ onClose }: { onClose: () => void }) {
  const [old, setOld] = useState(""), [next, setNext] = useState(""), [show, setShow] = useState(false), [why, setWhy] = useState<{ old?: string; next?: string }>({}), [busy, setBusy] = useState(false), kind = show ? "text" : "password";
  const save = async () => { if (!old) { setWhy({ old: "Type the one you use now." }); return; } if (next.length < 10) { setWhy({ next: "It needs at least 10 letters. Three random words work well." }); return; } setBusy(true); const r = await changeBook("me.password", { old, next }, { says: "Password changed. Your other devices and chats are signed out.", failed: (m) => setWhy(/old password|wrong tries/i.test(m) ? { old: m } : { next: m }) }); setBusy(false); if (r) onClose(); };
  return (
    <Dialog title="Change your password" onClose={onClose} onSubmit={() => void save()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>Change it</Button></>}>
      <Field label="The password you use now" error={why.old}><Input autoFocus type={kind} autoComplete="current-password" value={old} onValue={(v) => { setOld(v); setWhy({}); }} bad={!!why.old} /></Field>
      <div className={css.eye}><Field label="New password" error={why.next} help="Three random words work well."><Input type={kind} autoComplete="new-password" value={next} onValue={(v) => { setNext(v); setWhy({}); }} bad={!!why.next} maxLength={200} /></Field><IconButton icon={show ? EyeOff : Eye} label={show ? "Hide the passwords" : "Show the passwords"} onClick={() => setShow(!show)} /></div>
    </Dialog>
  );
}
