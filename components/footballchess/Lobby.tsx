"use client";
/** Where you meet somebody: find a match, make a table, or come in with a code. */
import { useEffect, useState } from "react";
import type React from "react";
import { CODE_LEN, cleanCode } from "@/lib/party/party";
import { Bust, Icon, hue } from "./Bits";
import { NAME } from "@/lib/footballchess/name";
import type { Table } from "./table";

const LOOKS = 8;
export function Lobby({ t }: { t: Table }) {
  const net = t.net, v = net?.view, [, again] = useState(0);
  useEffect(() => { const i = setInterval(() => again((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  if (!t.canOnline) return <Room t={t}><p className="fc-note">Online games are played on the site. Here you can play the regulars, or a friend beside you.</p><button className="fc-go fc-tall" onClick={() => t.two()}>Two players here</button></Room>;
  if (net?.seeking) return <Looking t={t} />;
  if (v && net && (v.phase === "full" || v.phase === "old")) return <Room t={t}><p className="fc-note"><b>{v.phase === "full" ? "That table is taken." : "One of you has an old page. Open the page again, both of you."}</b></p><button className="fc-go fc-tall" onClick={() => net.open()}>Make a new table</button></Room>;
  return v && net ? <Waiting t={t} /> : <Door t={t} />;
}

/** the two chairs above, what you can do below */
function Room({ t, looking, children }: { t: Table; looking?: boolean; children: React.ReactNode }) { return <div className="fc-list fc-lobby"><Seats t={t} looking={looking} /><div className="fc-do">{children}</div></div>; }

/** who you are, and the three ways in */
function Door({ t }: { t: Table }) {
  const net = t.net, [typed, setTyped] = useState(""), rated = t.rating !== null;
  return <div className="fc-list fc-lobby fc-door">
    <div className="fc-you"><div className="fc-bigface" style={hue(t.save.look)}><Bust t={t} i={t.save.look} />{rated && <p className="fc-elo"><b>{t.rating}</b><span>Your rating</span></p>}</div>
      <input value={t.save.name} maxLength={14} aria-label="Your name" onChange={(e) => t.iAm(e.target.value, t.save.look)} autoComplete="off" spellCheck={false} />
      <div className="fc-pick" role="radiogroup" aria-label="Who are you?">{Array.from({ length: LOOKS }, (_, i) => <button key={i} role="radio" style={hue(i)} aria-checked={t.save.look === i} aria-label={`Face ${i + 1}`} data-on={t.save.look === i || undefined} onClick={() => t.iAm(t.save.name, i)}><Bust t={t} i={i} /></button>)}</div></div>
    <div className="fc-do">{t.couldSignIn && <button className="fc-alt" onClick={() => t.signIn()}>Sign in to get a rating</button>}
      <button className="fc-go fc-tall" onClick={() => net?.seek()}>Find a match<small>{rated ? "Counts for your rating" : "A friendly game"}</small></button><button className="fc-alt fc-tall" onClick={() => net?.open()}>Play a friend</button>
      <form className="fc-join" onSubmit={(e) => { e.preventDefault(); if (typed.length === CODE_LEN) net?.join(typed); }}><input value={typed} placeholder="Friend’s code" aria-label="Friend’s code" onChange={(e) => setTyped(cleanCode(e.target.value))} autoCapitalize="characters" autoComplete="off" spellCheck={false} /><button className="fc-alt" disabled={typed.length !== CODE_LEN}>Join</button></form></div></div>;
}
function Looking({ t }: { t: Table }) {
  const s = Math.floor((Date.now() - (t.net?.seekAt ?? 0)) / 1000), quiet = s >= 10;
  return <Room t={t} looking><p className="fc-note"><b>{quiet ? "Nobody about yet" : "Looking for somebody"}</b>{quiet && " We keep looking while you play."}</p>{quiet && <button className="fc-go fc-tall" onClick={() => t.meet(Math.min(t.save.beat + 1, LOOKS - 1))}>Play a regular for now</button>}<button className="fc-alt fc-tall" onClick={() => t.back()}>Stop looking</button></Room>;
}
/** at a table, with the code to send until somebody comes */
function Waiting({ t }: { t: Table }) {
  const net = t.net!, v = net.view!, him = net.him, [told, setTold] = useState(""), link = `${location.origin}${location.pathname}?join=${v.code}`, say = (s: string) => { setTold(s); setTimeout(() => setTold(""), 1800); };
  const copy = () => { if (!navigator.clipboard) { say("Not allowed here"); return; } void navigator.clipboard.writeText(link).then(() => say("Copied")).catch(() => say("Not allowed here")); }, share = () => { if (navigator.share) void navigator.share({ title: NAME, text: `Play me at ${NAME}. Code ${v.code}`, url: link }).catch(() => undefined); else copy(); };
  return <Room t={t}>{!net.found && !him && <><div className="fc-code" aria-label={`Code ${v.code}`}>{v.code.split("").map((c, i) => <b key={i}>{c}</b>)}</div><div className="fc-two"><button className="fc-alt" onClick={copy}>{told || "Copy link"}</button><button className="fc-alt" onClick={share}><Icon d="share" s={22} /> Share</button></div></>}
    <p className="fc-note">{v.line === "lost" ? <b>Lost the line. Trying again.</b> : !him ? <><b>{net.found ? "Somebody is coming" : "Waiting for your friend"}</b>{!net.found && " Send the link, or read out the code."}</> : him.ready ? <b>{him.name} is ready.</b> : <b>{him.name} is here.</b>}</p>
    <button className="fc-go fc-tall" disabled={!him} data-set={net.ready || undefined} onClick={() => net.setReady(!net.ready)}>{net.ready ? "Ready. Waiting for the other" : "Ready"}</button></Room>;
}
/** the two chairs: you, and whoever is (or is not yet) in the other */
function Seats({ t, looking }: { t: Table; looking?: boolean }) {
  const him = t.net?.him, [n, set] = useState(0); useEffect(() => { if (!looking) return; const i = setInterval(() => set((q) => q + 1), 420); return () => clearInterval(i); }, [looking]);
  return <div className="fc-seats"><div data-on style={hue(t.save.look)}><Bust t={t} i={t.save.look} /><b>{t.save.name || "You"}{looking && t.rating !== null && <small>{t.rating}</small>}</b></div><i>v</i><div data-on={him ? "" : undefined} data-look={!him || undefined} style={hue(him ? him.look : 3)}><Bust t={t} i={him ? him.look % LOOKS : looking ? n % LOOKS : 5} /><b>{him ? him.name : looking ? "Looking" : "Empty chair"}</b></div></div>;
}
