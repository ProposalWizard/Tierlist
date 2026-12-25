/** The way in: signing in, and a private link that makes a sign-in. */
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { Button, Err, Field, IconButton, Input, Notice, Wait } from "../kit";
import { call, saying } from "../lib/api";
import { cache } from "../lib/hub";
import css from "./shell.module.css";

const Card = ({ children, onSubmit }: { children: ReactNode; onSubmit?: () => void }) => <main className={css.door}><form className={css.card} noValidate onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>{children}</form></main>;
function Password({ value, onValue, fresh, bad }: { value: string; onValue: (v: string) => void; fresh?: boolean; bad?: boolean }) {
  const [see, setSee] = useState(false);
  return <span className={css.eye}><Input type={see ? "text" : "password"} value={value} onValue={onValue} bad={bad} autoComplete={fresh ? "new-password" : "current-password"} name="password" /><IconButton icon={see ? EyeOff : Eye} label={see ? "Hide the password" : "Show the password"} onClick={() => setSee(!see)} /></span>;
}

export function SignIn() {
  const [login, setLogin] = useState(""), [password, setPassword] = useState(""), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const go = async () => {
    if (!login.trim() || !password) { setWhy("Type your username and password."); return; }
    setBusy(true); setWhy(null); try { await call("/api/login", { login, password }, { quiet: true }); cache.clear(); await cache.invalidateQueries(); location.reload(); } catch (e) { setWhy(saying(e)); setBusy(false); }
  };
  return (
    <Card onSubmit={() => void go()}>
      <h1>Content hub</h1>
      <Field label="Username"><Input value={login} onValue={setLogin} autoComplete="username" name="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus /></Field>
      <Field label="Password"><Password value={password} onValue={setPassword} /></Field>
      {why && <Err>{why}</Err>}
      <Button go submit busy={busy}>Sign in</Button>
      <p className="s dim">New here, or forgotten your password? Ask Harry for a private link.</p>
    </Card>
  );
}

interface Look { name: string; login: string | null; space: string | null; handle: string | null; by: string; reset: boolean; signedInAs: string | null; alreadyIn: boolean }
export function Invite({ token }: { token: string }) {
  const [look, setLook] = useState<Look | null>(null), [gone, setGone] = useState<string | null>(null), [name, setName] = useState(""), [login, setLogin] = useState(""), [password, setPassword] = useState(""), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), [other, setOther] = useState(false), [, go] = useLocation(), home = look?.handle ? `/${look.handle}/plan` : "/";
  useEffect(() => { call<Look>("/api/invite/look", { token }, { quiet: true }).then(({ value }) => { setLook(value); setName(value.name); setLogin(value.login ?? value.name.toLowerCase().replace(/[^a-z0-9]+/g, "")); }, (e) => setGone(saying(e))); }, [token]);
  const accept = async (asMe: boolean) => {
    setBusy(true); setWhy(null);
    try { await call("/api/invite/accept", asMe ? { token, asMe: true } : { token, name, login, password }, { quiet: true }); cache.clear(); go(home, { replace: true }); location.reload(); } catch (e) { setWhy(saying(e)); setBusy(false); }
  };
  if (gone) return <Card><h1>This link doesn't work</h1><Notice tone="bad">{gone}</Notice><Button onClick={() => go("/", { replace: true })}>Go to sign in</Button></Card>;
  if (!look) return <Card><h1>Content hub</h1><Wait lines={3} /></Card>;
  // Someone is signed in here already: are they the one who was invited?
  if (look.signedInAs && !other) return look.alreadyIn
    ? <Card onSubmit={() => go(home, { replace: true })}><h1>You're already in {look.space}</h1><p>You're signed in as {look.signedInAs}. This link is for {look.name || "someone else"}, and it still works.</p><Button go submit>Go to the hub</Button><Button onClick={() => setOther(true)}>I'm {look.name || "someone else"}</Button></Card>
    : <Card onSubmit={() => void accept(true)}><h1>Join {look.space}</h1><p>{look.by} sent this link to {look.name || "you"}. You're signed in as {look.signedInAs}.</p>{why && <Err>{why}</Err>}<Button go submit busy={busy}>Join as {look.signedInAs}</Button><Button onClick={() => { setOther(true); setWhy(null); }}>I'm not {look.signedInAs}</Button></Card>;
  return (
    <Card onSubmit={() => void accept(false)}>
      <div className="stack"><h1>{look.reset ? "New password" : look.name ? `Hi ${look.name}` : "Welcome"}</h1><p className="dim">{look.reset ? "Pick a new password. Your old one stops working." : `Pick a username and a password for the content hub${look.space ? `. ${look.by} has added you to ${look.space}` : ""}.`}</p></div>
      {!look.name && <Field label="Your name"><Input value={name} onValue={setName} autoComplete="name" /></Field>}
      <Field label="Username"><Input value={login} onValue={setLogin} autoComplete="username" name="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></Field>
      <Field label="Password" help="At least 10 letters. Three random words work well."><Password value={password} onValue={setPassword} fresh /></Field>
      {why && <Err>{why}</Err>}
      <Button go submit busy={busy}>{look.reset ? "Save and go in" : "Go in"}</Button>
    </Card>
  );
}
