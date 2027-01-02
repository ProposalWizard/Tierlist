/** The frame of a profile: side bar on a computer, top and bottom bars on a phone. */
import { Check, ChevronsUpDown, Ellipsis, LogOut, MonitorSmartphone, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, UserRound } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from "react";
import { Link, Redirect, Route, Switch, useLocation } from "wouter";
import { COLOURS } from "../../../shared/lists";
import { Button, cx, Dialog, Empty, Field, Input, Menu, sure, toast, Wait, type MenuItem } from "../kit";
import { Boundary } from "../kit/boundary";
import { call } from "../lib/api";
import { cache, changeBook, useQ, warm } from "../lib/hub";
import { useHasApp } from "../lib/install";
import { startLive } from "../lib/live";
import { keep } from "../lib/look";
import { useMe, useSpace, useWhen } from "../lib/me";
import { takeNewer, watchVersion } from "../lib/newer";
import { addDays, dayOf, weekStart } from "../../../shared/time";
import { AppWindow } from "../screens/app/open";
import { Find } from "./Find";
import { isOn, PAGES, ready, TABS } from "./screens";
import css from "./shell.module.css";
import { Tray } from "./Tray";

const KitPage = lazy(async (): Promise<{ default: ComponentType }> => (import.meta.env.DEV ? import("../screens/Kit") : { default: () => null }));

export const signOut = async () => { try { await call("/api/logout", {}, { quiet: true }); } catch { /* signed out anyway */ } cache.clear(); location.href = "/"; };

export function Shell() {
  const space = useSpace(), me = useMe(), when = useWhen(), [at, go] = useLocation(), [folded, setFolded] = useState(() => keep.get("folded") === "1"), [find, setFind] = useState(false), [fresh, setFresh] = useState(false), [app, setApp] = useState(false), has = useHasApp(), main = useRef<HTMLElement>(null), popped = useRef(false);
  // A number in the menu is something that waits for a person, and it stands on the page where that is done.
  const today = useQ("today", {}).data, waits: Record<string, [number, string]> = today ? { "/plan": [space.may.edit ? today.failed.length + (today.takeOff?.length ?? 0) + today.byHand.length + today.lost.length : 0, "to put right"], "/edits": [today.toReview.length, "to look at"], "/ready": [space.may.edit ? today.needYes.length : 0, "to say yes to"] } : {};
  const count = (path: string) => { const [n, what] = waits[path] ?? [0, ""]; return n > 0 && <i title={`${n} ${what}`}>{n}</i>; };

  useEffect(() => startLive(space.id, (why) => { toast.bad(why === "put away" ? `${space.name} was put away.` : `You're no longer in ${space.name}.`); void cache.invalidateQueries({ queryKey: ["me"] }); }, () => dayOf(Date.now(), space.tz)), [space.id, space.name, space.tz]);
  // The first answer of every tab is fetched early, so a tap shows a full page at once.
  useEffect(() => { ready(); const t = setTimeout(() => { const from = weekStart(when.today); void warm(space.id, "videos.list", {}); void warm(space.id, "accounts.list", {}); void warm(space.id, "swipes.list", {}); void warm(space.id, "library.list", { edits: true }); void warm(space.id, "library.list", { stage: "ready", newest: true }); void warm(space.id, "library.list", {}); void warm(space.id, "calendar.range", { from, to: addDays(from, 6) }); }, 400); return () => clearTimeout(t); }, [space.id]); // eslint-disable-line
  useEffect(() => { const back = () => { popped.current = true; }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, []);
  useEffect(() => { if (popped.current) popped.current = false; else scrollTo(0, 0); takeNewer(); }, [at]); useEffect(watchVersion, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); setFind(true); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);

  const tabPath = TABS.find((t) => at === t.path)?.path ?? "/plan", others = [...me.spaces].sort((a, b) => a.name.localeCompare(b.name));
  const items: MenuItem[] = [
    { heading: "Profiles" }, ...others.map((s): MenuItem => ({ label: s.name, mark: <span className={css.mark} style={{ background: s.colour, color: "#fff" }} aria-hidden>{s.name[0]}</span>, on: s.id === space.id, href: s.id === space.id ? undefined : `~/${s.handle}${tabPath}` })),
    me.person.admin && { label: "New profile", icon: Plus, onPick: () => setFresh(true) }, "line",
    { label: "Settings", note: `People, keys and lists for ${space.name}`, icon: Settings, href: "/settings" }, { label: "Your account", note: "Password, colours, the app, phone messages", icon: UserRound, href: "/settings?tab=you" }, "line",
    { label: "Sign out", icon: LogOut, onPick: () => void sure({ title: "Sign out?", yes: "Sign out" }).then((y) => { if (y) void signOut(); }) },
  ];
  const mark = <span className={css.mark} aria-hidden>{space.name[0]}</span>;
  const more = TABS.filter((t) => t.more), inMore = more.some((t) => isOn(t, at));
  return (
    <div className={cx(css.app, folded && css.folded)}>
      <a className={css.skip} href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
      <nav className={css.side} aria-label="Main">
        <div className={css.head}>
          <Menu items={items} button={(p) => <button type="button" className={css.prof} title={folded ? space.name : undefined} aria-label={`Profile: ${space.name}. Change it`} {...p}>{mark}<span>{space.name}</span><ChevronsUpDown aria-hidden /></button>} />
          <button type="button" className={css.fold} title={folded ? "Open the menu" : "Fold the menu"} aria-label={folded ? "Open the menu" : "Fold the menu"} aria-expanded={!folded} onClick={() => { keep.set("folded", folded ? null : "1"); setFolded(!folded); }}>{folded ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}</button>
        </div>
        <button type="button" className={css.link} title={folded ? "Find anything" : undefined} onClick={() => setFind(true)}><Search aria-hidden /><span>Find</span></button>
        {TABS.map((t) => <span key={t.path} style={{ display: "contents" }}>{t.low && <span className={css.gap} />}<Link href={t.path} className={css.link} title={folded ? t.label : undefined} aria-current={isOn(t, at) ? "page" : undefined}><t.icon aria-hidden /><span>{t.label}</span>{count(t.path)}</Link></span>)}
        {/* Only until it is on this computer. After that it is under Your account, for the next phone. */}
        {!has && <button type="button" className={css.link} title={folded ? "Get the app" : undefined} onClick={() => setApp(true)}><MonitorSmartphone aria-hidden /><span>Get the app</span></button>}
      </nav>
      <header className={css.topbar}>
        <Menu items={items} button={(p) => <button type="button" className={css.prof} aria-label={`Profile: ${space.name}. Change it`} {...p}>{mark}<span>{space.name}</span><ChevronsUpDown aria-hidden /></button>} />
        <button type="button" aria-label="Find anything" title="Find anything" onClick={() => setFind(true)}><Search aria-hidden /></button>
      </header>
      <main id="main" ref={main} className={css.main} tabIndex={-1}>
        <Boundary of={at}>
          <Suspense fallback={<Wait lines={6} />}>
            <Switch>
              <Route path="/plan"><PAGES.plan /></Route>
              <Route path="/video/:id"><PAGES.video /></Route>
              <Route path="/page/:id"><PAGES.doc /></Route>
              <Route path="/board/:id"><PAGES.board /></Route>
              <Route path="/edits"><PAGES.edits /></Route>
              <Route path="/ready"><PAGES.ready /></Route>
              <Route path="/series"><PAGES.series /></Route>
              <Route path="/swipe"><PAGES.swipe /></Route>
              <Route path="/calendar"><PAGES.calendar /></Route>
              <Route path="/office"><PAGES.office /></Route>
              <Route path="/library"><PAGES.library /></Route>
              <Route path="/results"><PAGES.results /></Route>
              <Route path="/accounts"><PAGES.accounts /></Route>
              <Route path="/settings"><PAGES.settings /></Route>
              {import.meta.env.DEV && <Route path="/kit"><KitPage /></Route>}
              <Route path="/"><Redirect to="/plan" replace /></Route>
              <Route><Empty title="There is nothing at this address" action={<Button go onClick={() => go("/plan")}>Go to the plan</Button>}>The link may be old, or it may belong to another profile.</Empty></Route>
            </Switch>
          </Suspense>
        </Boundary>
      </main>
      <nav className={css.foot} aria-label="Main">
        {TABS.filter((t) => !t.more).map((t) => <Link key={t.path} href={t.path} aria-current={isOn(t, at) ? "page" : undefined}><t.icon aria-hidden />{t.short ?? t.label}{count(t.path)}</Link>)}
        <Menu end items={[...more.map((t): MenuItem => ({ label: t.label, icon: t.icon, on: isOn(t, at), href: t.path })), !has && { label: "Get the app", icon: MonitorSmartphone, onPick: () => setApp(true) }]} button={(p) => <button type="button" aria-current={inMore ? "page" : undefined} {...p}><Ellipsis aria-hidden />More</button>} />
      </nav>
      <Tray />
      {find && <Find onClose={() => setFind(false)} />}
      {fresh && <NewProfile onClose={() => setFresh(false)} />}
      {app && <AppWindow onClose={() => setApp(false)} />}
    </div>
  );
}

export function NewProfile({ onClose }: { onClose?: () => void }) {
  const [name, setName] = useState(""), [colour, setColour] = useState<string>(COLOURS[1]), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), [, go] = useLocation();
  const make = async () => { if (!name.trim()) { setWhy("Give it a name."); return; } setBusy(true); const s = await changeBook("space.create", { name, colour }, { failed: setWhy }); setBusy(false); if (s) { await cache.refetchQueries({ queryKey: ["me"] }); onClose?.(); go(`~/${s.handle}/accounts`); } };
  const body = <><Field label="Name" error={why} help="Its videos, accounts, numbers and people are kept apart from your other profiles."><Input value={name} onValue={(v) => { setName(v); setWhy(null); }} autoFocus maxLength={40} /></Field><ColourPick value={colour} onValue={setColour} /></>;
  return <Dialog title="New profile" onClose={onClose ?? (() => {})} onSubmit={() => void make()} foot={<>{onClose && <Button onClick={onClose}>Cancel</Button>}<Button go submit busy={busy}>Make the profile</Button></>}>{body}</Dialog>;
}
export function ColourPick({ value, onValue, label = "Colour" }: { value: string; onValue: (c: string) => void; label?: string }) {
  return <div role="radiogroup" aria-label={label} className="row">{COLOURS.map((c, i) => <button type="button" key={c} role="radio" aria-checked={c === value} aria-label={["Green", "Blue", "Red", "Brown", "Purple", "Teal"][i]} title={["Green", "Blue", "Red", "Brown", "Purple", "Teal"][i]} onClick={() => onValue(c)} className={css.dot} style={{ background: c }}>{c === value && <Check aria-hidden />}</button>)}</div>;
}
