/** App keys: what the hub needs before accounts can be connected. Typed in once, locked away, never shown again. Only for whoever runs the hub. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useSearchParams } from "wouter";
import { META_ASKS } from "../../../../shared/asks";
import type { Platform } from "../../../../shared/lists";
import { Answer, Button, Field, Input, PlatformMark, sure, toast } from "../../kit";
import { call, saying } from "../../lib/api";
import { refreshBook, type HubError } from "../../lib/hub";
import { useWhen } from "../../lib/me";
import { CopyLine, Part } from "./bits";
import css from "./settings.module.css";

type AppId = "google" | "meta" | "service";
interface Set { name: AppId; hint: string | null; at: number }
interface Want { key: string; label: string; secret?: boolean; /** Wrong before it is sent? Say why. */ check: (v: string) => string | null; eg?: string }
interface AppInfo { id: AppId; name: string; marks: Platform[]; does: string; wants: Want[]; /** What they call the thing you make there: you may have one already. */ thing?: string; steps: (back: string) => ReactNode[]; then?: ReactNode }
const A = ({ to, children }: { to: string; children: ReactNode }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>;
const Asks = ({ of, children }: { of: readonly string[]; children: ReactNode }) => <div><p>{children}</p><ul>{of.map((x) => <li key={x}>{x}</li>)}</ul></div>;
const between = (what: string, min: number, max: number) => (v: string) => (/\s/.test(v) ? `The ${what} has no spaces in it. Copy it again.` : v.length < min ? `That is too short for the ${what}. Copy it again.` : v.length > max ? `That is too long for the ${what}. Copy it again.` : null);

const APPS: AppInfo[] = [
  { id: "google", name: "Google", marks: ["youtube"], does: "For YouTube.", thing: "a project",
    wants: [{ key: "clientId", label: "Client ID", check: (v) => between("Client ID", 10, 200)(v) ?? (/\.apps\.googleusercontent\.com$/.test(v) ? null : "A Client ID ends in .apps.googleusercontent.com"), eg: "…apps.googleusercontent.com" }, { key: "clientSecret", label: "Client secret", secret: true, check: between("Client secret", 10, 200) }],
    steps: (back) => [
      <>Open <A to="https://console.cloud.google.com/projectcreate">Google Cloud</A>, name the project <b>Content hub</b> and press <b>Create</b>. From here on, that name has to stand at the top of every page.</>,
      <>Open these three and press <b>Enable</b> on each: <A to="https://console.cloud.google.com/apis/library/youtube.googleapis.com">YouTube Data API v3</A>, <A to="https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com">YouTube Analytics API</A>, <A to="https://console.cloud.google.com/apis/library/youtubereporting.googleapis.com">YouTube Reporting API</A>.</>,
      <>Open <A to="https://console.cloud.google.com/auth/overview">Google Auth Platform</A> and press <b>Get started</b>. The app name is <b>Content hub</b>, both emails are yours, and it is <b>External</b>. Tick that you agree and press <b>Create</b>.</>,
      <>Under <b>Branding</b>, fill in these three, or the button in the next step stays grey. Leave the logo and the terms empty, and press <b>Save</b>.<CopyLine label="Application home page" text="https://knowitball.co.uk" says="Address copied" /><CopyLine label="Application privacy policy link" text="https://knowitball.co.uk/legal" says="Address copied" /><CopyLine label={<>Under <b>Authorised domains</b>, <b>Add domain</b></>} text="knowitball.co.uk" says="Domain copied" /></>,
      <>Under <b>Audience</b>, load the page again, press <b>Publish app</b> and confirm it. Without this, YouTube signs you out every 7 days.</>,
      <>Under <b>Clients</b>, press <b>Create client</b> and pick <b>Web application</b>. Under <b>Authorized redirect URIs</b>, add this address:<CopyLine text={back} says="Address copied" /></>,
      <>Press <b>Create</b>, and paste the two things it shows you in here. The secret is shown only this once.</>,
    ],
    then: <>When you connect YouTube, Google says it hasn't checked this app. That's right, it is your own: press <b>Advanced</b>, then the line that starts with <b>Go to</b>, and allow everything.</> },
  { id: "meta", name: "Meta", marks: ["instagram", "facebook_page"], does: "For Instagram and Facebook Pages.", thing: "an app",
    wants: [{ key: "appId", label: "App ID", check: (v) => (/^\d{8,20}$/.test(v) ? null : "An App ID is only numbers.") }, { key: "appSecret", label: "App secret", secret: true, check: between("App secret", 20, 100) }],
    steps: (back) => [
      <>Make your Instagram a professional account: in its app, under <b>Account type and tools</b>. Link it to your Facebook Page: on the Page, under <b>Settings</b>, <b>Linked accounts</b>.</>,
      <>Open <A to="https://developers.facebook.com/apps/">Meta for Developers</A>, signed in as the person who runs the Page, and press <b>Create app</b>. Under <b>Content management</b>, tick <b>Manage everything on your Page</b> and <b>Manage messaging & content on Instagram</b>.</>,
      <>Under <b>Use cases</b>, press <b>Customize</b> on each of the two, and <b>Add</b> next to these:<div className={css.asks}><Asks of={META_ASKS.page}>The Page</Asks><Asks of={META_ASKS.instagram}>Instagram: <b>API setup with Facebook login</b></Asks></div></>,
      <>Under <b>Facebook Login for Business</b>, <b>Settings</b>, <b>Valid OAuth Redirect URIs</b>, add this address:<CopyLine text={back} says="Address copied" /></>,
      <>Under <b>App settings</b>, <b>Basic</b>, fill in an icon, a category and the privacy policy, and save. The policy is this one:<CopyLine text="https://knowitball.co.uk/legal" says="Address copied" /></>,
      <>Press <b>Publish</b> in the menu. Until you do, nobody else sees what it posts.</>,
      <>Back under <b>App settings</b>, <b>Basic</b>, copy the App ID and the App secret, and paste them in here.</>,
    ],
    then: <>Everyone who connects an account needs a role on this app: add them under <b>App roles</b>. Never press <b>Become a Tech Provider</b>: that can't be undone.</> },
  { id: "service", name: "Posting service", marks: ["tiktok", "x"], does: "For TikTok and X, through a company called Zernio.",
    wants: [{ key: "key", label: "API key", secret: true, check: (v) => between("API key", 16, 300)(v) ?? (/^(sk|zrk)_/.test(v) ? null : "Its key starts with sk_ or zrk_"), eg: "sk_…" }],
    steps: () => [
      <>Make an account at <A to="https://zernio.com">zernio.com</A>. Two connected accounts are free, more cost about $6 each a month.</>,
      <>Set up <b>billing</b> there. Without it, nothing can be posted.</>,
      <>Posts on X are paid from a balance you put in first, from $5. It tops itself up unless you switch that off or set a limit.</>,
      <>Under <b>API keys</b>, make a key that can read and write. Paste it in here.</>,
    ] },
];

export default function Apps() {
  const q = useQuery<Set[], HubError>({ queryKey: ["book", "apps"], queryFn: async () => (await call<Set[]>("/api/hub/apps", {}, { quiet: true })).value }), [params, set] = useSearchParams(), open = params.get("app");
  const go = (id: string | null) => set((p) => { if (id) p.set("app", id); else p.delete("app"); return p; }, { replace: true });
  return (
    <Part title="App keys" sub="The hub needs its own key at each of these before an account there can be connected. You do this once.">
      <Answer of={q} lines={6}>{(all) => <div className={css.apps}>{APPS.map((a) => <One key={a.id} app={a} has={all.find((x) => x.name === a.id) ?? null} open={open === a.id} onOpen={(on) => go(on ? a.id : null)} />)}</div>}</Answer>
    </Part>
  );
}

function One({ app, has, open, onOpen }: { app: AppInfo; has: Set | null; open: boolean; onOpen: (on: boolean) => void }) {
  const when = useWhen(), box = useRef<HTMLElement>(null), first = useRef(open), again = useQueryClient(), at = location.origin;
  // Sent here from the Accounts page: go straight to the right one.
  useEffect(() => { if (first.current) box.current?.scrollIntoView({ block: "start" }); }, []);
  const away = async () => {
    if (!(await sure({ title: `Take the ${app.name === "Posting service" ? "posting service" : app.name} key out?`, text: `Nothing goes out ${app.id === "google" ? "to YouTube" : app.id === "meta" ? "to Instagram and Facebook" : "to TikTok and X"} any more until there is a new one.`, yes: "Take it out", danger: true }))) return; onOpen(false);
    try { await call("/api/hub/app", { name: app.id, value: null }); toast("Taken out"); refreshBook(); await again.invalidateQueries({ queryKey: ["book", "apps"] }); } catch (e) { toast.bad(saying(e)); }
  };
  return (
    <section ref={box} className={css.app}>
      <header><span>{app.marks.map((m) => <PlatformMark key={m} platform={m} size={22} />)}</span><div><h3>{app.name}</h3>{has ? <p className={css.good}><CircleCheck aria-hidden />In place since {when.date(when.dayOf(has.at))}{has.hint && `, ${has.hint}`}</p> : <p className="dim">{app.does}</p>}</div>
        <Button aria-expanded={open} aria-label={`${open ? "Close" : has ? "Change" : "Set up"} ${app.name}`} onClick={() => onOpen(!open)}>{open ? "Close" : has ? "Change" : "Set up"}</Button></header>
      {open && <div className={css.setup}>{app.thing && !has && <p>Already have {app.thing} there? Use it again and skip what is done.</p>}<ol className={css.steps}>{app.steps(`${at}/connect/${app.id}/back`).map((s, i) => <li key={i}>{s}</li>)}</ol><Form app={app} replaces={!!has} onDone={() => onOpen(false)} />{app.then && <p className="dim s">{app.then}</p>}{has && <div><Button text danger onClick={() => void away()}>Take this key out</Button></div>}</div>}
    </section>
  );
}

function Form({ app, replaces, onDone }: { app: AppInfo; replaces: boolean; onDone: () => void }) {
  const [, go] = useLocation(), [v, setV] = useState<Record<string, string>>({}), [why, setWhy] = useState<Record<string, string | null>>({}), [busy, setBusy] = useState(false);
  const save = async () => {
    const all = Object.fromEntries(app.wants.map((w) => [w.key, (v[w.key] ?? "").trim()])), bad = Object.fromEntries(app.wants.map((w) => [w.key, all[w.key] ? w.check(all[w.key]!) : `Paste the ${w.label} in.`])); if (Object.values(bad).some(Boolean)) { setWhy(bad); return; }
    setBusy(true); try { await call("/api/hub/app", { name: app.id, value: all }, { quiet: true }); setV({}); toast(`${app.name} is in place.`, { label: "Connect an account", go: () => go("/accounts") }); refreshBook(); onDone(); } catch (e) { setWhy({ [app.wants.at(-1)!.key]: saying(e) }); } setBusy(false);
  };
  return (
    <form className={css.keys} noValidate autoComplete="off" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {app.wants.map((w) => <Field key={w.key} label={w.label} error={why[w.key]}><Input type={w.secret ? "password" : "text"} autoComplete={w.secret ? "new-password" : "off"} name={`${app.id}-${w.key}`} value={v[w.key] ?? ""} onValue={(x) => { setV({ ...v, [w.key]: x }); setWhy({}); }} placeholder={w.eg} spellCheck={false} autoCapitalize="none" bad={!!why[w.key]} maxLength={400} /></Field>)}
      <div><Button go submit busy={busy}>{replaces ? "Use this one from now on" : "Save"}</Button></div>
      <p className="dim s">It is locked away at once and never shown again.</p>
    </form>
  );
}
