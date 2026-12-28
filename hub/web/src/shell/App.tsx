/** The whole site: who are you, which profile, then the pages. */
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import { Redirect, Route, Switch, useParams } from "wouter";
import { Answer, Button, ButtonLink, Empty, SureHost, Toaster, Wait } from "../kit";
import { Boundary } from "../kit/boundary";
import { call, HubError, onSignedOut } from "../lib/api";
import { cache, useQ } from "../lib/hub";
import { keep, wear } from "../lib/look";
import { MeProvider, SpaceOnly, SpaceProvider, useMe, type Me, type MySpace } from "../lib/me";
import { start } from "../lib/start";
import { setPlace } from "../lib/title";
import { SignIn, Invite } from "./Doors";
import { AppPage, Save, tabIn } from "./screens";
import { NewProfile, Shell, signOut } from "./Shell";
import css from "./shell.module.css";

wear();
export function App() {
  return <QueryClientProvider client={cache}><Boundary of="all"><Switch><Route path="/in/:token">{(p) => <Invite token={p.token} />}</Route><Route path="/app"><Suspense fallback={<Wait />}><AppPage /></Suspense></Route><Route><Gate /></Route></Switch></Boundary><SureHost /><Toaster /></QueryClientProvider>;
}
function Gate() {
  const q = useQuery<Me, HubError>({ queryKey: ["me"], queryFn: async () => (await call<Me>("/api/me", undefined, { quiet: true })).value, staleTime: 60_000, retry: (n, e) => e.code !== "login" && n < 2 }), [out, setOut] = useState(start.out);
  useEffect(() => onSignedOut(() => setOut(true)), []);
  if (out || q.error?.code === "login") return <SignIn />;
  return <Answer of={q} wait={<main className={css.main}><Wait lines={6} /></main>}>{(me) => <MeProvider me={me}><Inside /></MeProvider>}</Answer>;
}
function Inside() {
  const me = useMe(), last = keep.get("space"), first = me.spaces.find((s) => s.handle === last) ?? me.spaces[0];
  if (!first) return <main className={css.main}>{me.person.admin ? <NewProfile /> : <Empty title={`Hi ${me.person.name}`} action={<Button onClick={() => void signOut()}>Sign out</Button>}>You're not in any profile yet. Ask Harry to add you.</Empty>}</main>;
  return (
    <Switch>
      <Route path="/"><Redirect to={`/${first.handle}/${tabIn(location.search)}`} replace /></Route>
      <Route path="/save"><Suspense fallback={<Wait />}><Save /></Suspense></Route>
      <Route path="/:space" nest><Profile /></Route>
    </Switch>
  );
}
function Profile() {
  const { space: handle } = useParams<{ space: string }>(), me = useMe(), space = me.spaces.find((s) => s.handle === handle);
  useEffect(() => { if (space) keep.set("space", space.handle); }, [space?.handle]);
  if (!space) return <main className={css.main}><Empty title="That profile isn't yours to open" action={<ButtonLink go href="~/">Go to your own</ButtonLink>}>It may have been renamed or closed, or nobody has added you to it yet.</Empty></main>;
  return <Open key={space.id} space={space} />;
}
function Open({ space }: { space: MySpace }) {
  setPlace(space.name);
  useEffect(() => { const r = document.documentElement; r.style.setProperty("--tint", space.colour); document.querySelector('meta[name="theme-color"]')?.setAttribute("content", space.colour); return () => { r.style.removeProperty("--tint"); }; }, [space.colour]);
  return <SpaceOnly space={space}><Basics space={space} /></SpaceOnly>;
}
function Basics({ space }: { space: MySpace }) {
  const q = useQ("basics", {});
  return <Answer of={q} wait={<div className={css.app}><nav className={css.side} aria-hidden /><header className={css.topbar} style={{ minHeight: 52 }} aria-hidden /><main className={css.main}><Wait lines={6} /></main></div>}>{(b) => <SpaceProvider space={space} basics={b}><Shell /></SpaceProvider>}</Answer>;
}
