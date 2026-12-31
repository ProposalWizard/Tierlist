"use client";
/** Saved worlds and the characters in them (Mikey, 28 Dec 2026: "saved worlds … with almost save profiles of characters"). */
import { useState } from "react";
import { LIVES } from "@/lib/mb/sim"; import { starCount } from "@/lib/mb/map"; import { WORLDS } from "@/lib/mb/worlds";
import type { Kept } from "@/lib/mb/cloud"; import { cleanTitle, type Char, type Save, type Shared } from "@/lib/mb/save";
import { Face, Flag, Icon, Seed } from "./art"; import { Pic } from "./Huts";
import { NAMES as NAME } from "@/lib/mb/who";
const SAY: Record<Kept, string> = { busy: "Saving…", account: "Saved to your account", device: "Saved on this device only" };
const wears = (c: Char) => c.t.p || (c.t.h > 1 ? "bean" : "");
/** One character: their face, their name and everything they have. */
const Row = ({ c, on, off, note, onPick }: { c: Char; on?: boolean; off?: boolean; note?: string; onPick?: () => void }) => <button className="mb-char" data-on={!!on} disabled={off} aria-pressed={on} onClick={onPick}><Face who={c.hero} /><span><strong>{NAME[c.hero]}</strong>{note && <small>{note}</small>}</span>{wears(c) && <Pic p={wears(c)} />}<b>×{c.t.lives || LIVES}</b><b><Flag />{c.t.conts}</b></button>;
export function Worlds({ save, kept, onBack, onOpen, onNew }: { save: Save; kept: Kept; onBack: () => void; onOpen: (w: Shared) => void; onNew: () => void }) {
  return <div className="mb-page mb-shade"><div className="mb-top"><button className="mb-ic" aria-label="Back" onClick={onBack}>{Icon.back}</button><small className="mb-kept" role="status">{SAY[kept]}</small></div><div className="mb-card" style={{ margin: "auto 0" }}><h2 style={{ textAlign: "center", fontSize: 25, marginBottom: 14 }}>Your worlds</h2><div className="mb-worlds">{save.worlds.map((w) => <button key={w.code} onClick={() => onOpen(w)}><u>{w.chars.some((c) => c.n) ? w.chars.filter((c) => c.n).map((c) => <Face key={c.id} who={c.hero} />) : <Face who={0} />}</u><span><strong>{w.name}</strong><small>{w.mine ? "" : "Your friend's. "}World {w.trip.world + 1}: {WORLDS[w.trip.world].name}</small></span><b><Seed on />{starCount(w.trip)}</b></button>)}</div><button className="mb-btn go" onClick={onNew}>New world</button></div></div>;
}
export function WorldPage(o: { world: Shared; big: boolean; kept: Kept; onBack: () => void; onName: (n: string) => void; onMe: (id: string) => void; onAlone: () => void; onFriend: () => void; onTwo: () => void; onDrop: () => void }) {
  const { world: w } = o, [name, setName] = useState(w.name), [sure, setSure] = useState(false), done = () => { const n = cleanTitle(name).trim(); if (n && n !== w.name) o.onName(n); else setName(w.name); };
  return <div className="mb-page mb-shade"><div className="mb-top"><button className="mb-ic" aria-label="Back" onClick={o.onBack}>{Icon.back}</button><small className="mb-kept" role="status">{SAY[o.kept]}</small></div><div className="mb-card mb-world" style={{ margin: "auto 0" }}>
    <div><input value={name} maxLength={20} aria-label="The name of this world" onChange={(e) => setName(cleanTitle(e.target.value))} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /><p className="mb-note">Who are you playing as?</p><div className="mb-cast">{w.chars.map((c) => <Row key={c.id} c={c} on={c.id === w.me} note={c.n ? undefined : "Not played yet"} onPick={() => o.onMe(c.id)} />)}</div></div>
    <div><button className="mb-btn go" onClick={o.onFriend}>Play with friends</button><button className="mb-btn" onClick={o.onAlone}>Play alone</button>{o.big && <button className="mb-btn" onClick={o.onTwo}>Two on this screen</button>}<button className="mb-btn mb-drop" onClick={() => (sure ? o.onDrop() : setSure(true))} onBlur={() => setSure(false)}>{sure ? "Sure? Delete it for good" : "Delete this world"}</button></div>
  </div></div>;
}
/** Somebody has come in and picks who they are. `taken`: who the others are, and their names. Only one of each. */
export const Seats = ({ world: w, taken, onPick }: { world: Shared; taken: { c: Char; name: string }[]; onPick: (c: Char) => void }) => <div className="mb-cast" style={{ marginTop: 14 }}>{w.chars.map((c) => { const his = taken.find((t) => t.c.hero === c.hero); return <Row key={c.id} c={c} off={!!his} note={his ? `${his.name} is playing` : c.n ? undefined : "Not played yet"} onPick={() => onPick(c)} />; })}</div>;
