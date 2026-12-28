/**
 * The hub as an app, on this phone or computer and on the other one. It is a window inside the hub, and a page of its own at /app that opens
 * without signing in: an app on an iPhone starts with a sign-in of its own, so nobody has to do that twice.
 */
import { CircleCheck, Ellipsis, EllipsisVertical, Laptop, Share, Smartphone, SquarePlus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Breaks, Button, ButtonLink, CopyButton, Dialog } from "../../kit";
import { inApp, install, useHasApp, useInApp } from "../../lib/install";
import { useTitle } from "../../lib/title";
import { Code } from "./code";
import { deviceNow, type Device } from "./way";
import css from "./app.module.css";

const address = () => `${location.origin}/app`;
const Address = () => <span className={css.address}><code><Breaks text={address().replace(/^https?:\/\//, "")} /></code><CopyButton text={address()} small /></span>;
const Steps = ({ children }: { children: ReactNode }) => <ol className={css.steps}>{children}</ol>;

/** What to press, for a browser that has no window for it. */
function ByHand({ d }: { d: Device }) {
  if (d.on === "iphone") return <Steps><li>Tap <b>Share</b> <Share aria-hidden /><small>Not there? It's behind <Ellipsis aria-label="the three dots" /></small></li><li>Tap <b>Add to Home Screen</b> <SquarePlus aria-hidden /></li><li>Tap <b>Add</b></li></Steps>;
  if (d.on === "android") return <Steps><li>Tap <EllipsisVertical aria-label="the three dots" /> at the top</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b></li><li>Tap <b>Install</b></li></Steps>;
  if (d.browser === "edge") return <Steps><li>Press <Ellipsis aria-label="the three dots" /> at the top right</li><li>Open <b>More tools</b>, then <b>Apps</b></li><li>Press <b>Install this site as an app</b></li></Steps>;
  if (d.browser === "safari") return <Steps><li>In the bar at the top of your screen, open <b>File</b></li><li>Press <b>Add to Dock</b></li></Steps>;
  return <Steps><li>Press <EllipsisVertical aria-label="the three dots" /> at the top right</li><li>Open <b>Cast, save and share</b></li><li>Press <b>Install</b></li></Steps>;
}
/** Where to look for it afterwards. */
const PLACE: Record<Device["system"], string> = { iPhone: "It's on your home screen.", iPad: "It's on your home screen.", Android: "It's on your home screen.", Windows: "It's in your Start menu. Right-click its icon to keep it on the taskbar.", Mac: "It's with your other apps.", other: "It's with your other apps." };

/** On the phone or computer in your hand. */
function Here({ d }: { d: Device }) {
  const has = useHasApp(), inside = useInApp(), [hand, setHand] = useState(false), [busy, setBusy] = useState(false), it = d.on === "computer" ? "computer" : "phone";
  const go = async () => { setBusy(true); const r = await install().catch(() => "hand" as const); setBusy(false); setHand(r === "hand"); };
  if (inside) return <p className={css.done}><CircleCheck aria-hidden />You're in it.</p>;
  if (d.way === "other") return <><p>Open this page in <b>{d.on === "iphone" ? "Safari" : d.on === "android" ? "Chrome" : "Chrome or Edge"}</b>.</p><Address /></>;
  if (d.way === "hand") return <><ByHand d={d} />{d.on === "iphone" && <p>Then open it from your home screen and sign in there once.</p>}</>;
  return (
    <>
      {has && <p className={css.done}><CircleCheck aria-hidden />{PLACE[d.system]}</p>}
      <Button go={!has} busy={busy} onClick={() => void go()}>{has ? "Not there? Install it again" : `Install on this ${it}`}</Button>
      {hand && <><p>This browser wants it done by hand:</p><ByHand d={d} /></>}
    </>
  );
}
function Both() {
  const [d] = useState(deviceNow), pc = d.on === "computer";
  return (
    <div className={css.both}>
      <section><h3>{pc ? <Laptop aria-hidden /> : <Smartphone aria-hidden />}{pc ? "This computer" : `This ${d.system === "iPad" ? "iPad" : "phone"}`}</h3>{pc && <span className={css.icon}><img src="/icon.svg" alt="" width={96} height={96} /></span>}<Here d={d} /></section>
      <section><h3>{pc ? <Smartphone aria-hidden /> : <Laptop aria-hidden />}{pc ? "Your phone" : "Your computer"}</h3>{pc ? <><Code text={address()} label={`Opens ${address()}`} className={css.code} /><p>Point your phone's camera at it.</p></> : <><p>Open this there:</p><Address /></>}</section>
    </div>
  );
}

/** The window inside the hub. */
export function GetApp({ onClose }: { onClose: () => void }) {
  const app = useInApp(), [was] = useState(inApp);
  // Installed from here, and the browser carried this window over into the app: then this is done.
  useEffect(() => { if (app && !was) onClose(); }, [app, was, onClose]);
  return <Dialog wide title="Get the app" onClose={onClose}><Both /></Dialog>;
}
/** The page at /app, for anybody with the address. */
export default function AppPage() {
  useTitle("Get the app"); const app = useInApp();
  // In the app itself there is nothing left to get: on to the hub.
  useEffect(() => { if (app) location.replace("/"); }, [app]);
  return <main className={css.page}><div className={css.card}><header><img src="/icon.svg" alt="" width={56} height={56} /><h1>Get the app</h1></header><Both /><footer><ButtonLink href="/">Open it in the browser</ButtonLink></footer></div></main>;
}
