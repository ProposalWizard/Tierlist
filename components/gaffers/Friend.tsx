"use client";
/** Playing a friend: the room (code, link, both teams, Ready) and what you see after. */
import { useEffect, useState } from "react";
import { CARDS, type CardId } from "@/lib/gaffers/cards";
import { CODE_LEN, cleanCode, cleanName, type Room } from "@/lib/gaffers/net/room";
import type { Save } from "@/lib/gaffers/save";
import type { Sound } from "@/lib/gaffers/view/audio";
import { artOf } from "./Sticker";
import type { Final } from "./MatchScreen";
import { nameOf } from "./useFriend";

const Back = ({ go }: { go: () => void }) => <button className="gf-ic" aria-label="Back" onClick={go}><svg viewBox="0 0 24 24"><path d="M14 5 7 12l7 7" stroke="#191c3d" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></button>;
const heroes = (d: CardId[]) => { const p = d.filter((c) => CARDS[c].stats.kind === "player").sort((a, b) => CARDS[b].cost - CARDS[a].cost); return [p[1], p[0], p[2]].filter(Boolean); };
// eslint-disable-next-line @next/next/no-img-element
const Trio = ({ d }: { d: CardId[] }) => <>{heroes(d).map((c) => <img key={c} src={artOf(c)} alt="" draggable={false} />)}</>;

export function Lobby({ room, s, set, sound, ready, code, join, back }: { room: Room; s: Save; set: (s: Save) => void; sound: Sound; ready: number; code: string; join: (c: string) => void; back: () => void }) {
  const [typed, setTyped] = useState(""), [sent, setSent] = useState(""), [name, setName] = useState(nameOf(s)), p = room.peer;
  useEffect(() => { setName((n) => n || nameOf(s)); }, [s]);
  const rename = (v: string) => { setName(v.slice(0, 14)); const n = cleanName(v); set({ ...s, name: n || "You" }); room.set({ name: n }); };
  const link = () => `${location.origin}/gaffers?room=${code}`;
  const send = async () => { sound.ui("tap"); const text = `Play me at Gaffers. Room ${code}`; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: "Gaffers", text, url: link() }); return; } } catch (e) { if ((e as Error).name === "AbortError") return; } try { await navigator.clipboard.writeText(`${text}\n${link()}`); setSent("Link copied"); setTimeout(() => setSent(""), 2200); } catch { setSent("Tell them the code"); } };
  const go = () => { if (typed.length === CODE_LEN) { sound.ui("tap"); setTyped(""); join(typed); } };
  const status = room.full ? "That room already has two players" : room.state === "lost" ? "No signal. Trying again" : room.state === "joining" ? "Opening the room" : "Waiting for your friend";
  return <div className="gf-page gf-open" style={{ display: "flex", padding: 0, justifyContent: "flex-start" }}><div className="gf-lob" data-bubble-clear>
    <div className="gf-lobtop"><Back go={back} /><h1>Play a friend</h1></div>
    {p ? <>
      <div className="gf-vs">
        <div className="gf-side op"><h2>{p.name}</h2><Trio d={p.deck} /><span className={"gf-ok" + (p.ready ? " y" : "")}>{p.ready ? "Ready" : "Picking a team"}</span></div>
        <span className="gf-v">v</span>
        <div className="gf-side me"><h2>{name || "You"}</h2><div className="gf-seg">{[0, 1, 2].map((i) => <button key={i} aria-label={"Team " + (i + 1)} className={i === s.deck ? "on" : ""} onClick={() => { sound.ui("tap"); set({ ...s, deck: i }); room.set({ deck: s.decks[i] }); }}>{i + 1}</button>)}</div><Trio d={s.decks[s.deck]} /><span className={"gf-ok" + (room.ready ? " y" : "")}>{room.ready ? "Ready" : "Not ready"}</span></div>
      </div>
      {p.same ? <button className={"gf-btn big" + (room.ready ? " pap" : "")} disabled={ready < 1} onClick={() => { sound.ui("go"); room.set({ ready: !room.ready }); }}>{ready < 1 ? "Warming up" : room.ready ? `Waiting for ${p.name}` : "Ready"}</button>
        : <button className="gf-btn big sun" onClick={() => location.reload()}>Get the update</button>}
      <span className="gf-small" style={{ color: "#fff", textAlign: "center" }}>{p.same ? "Every sticker plays at the same level." : "One of you has an older version. Both tap this."}</span>
    </> : <>
      <label className="gf-field">Your name<input value={name} maxLength={14} placeholder="Type your name" autoComplete="off" onChange={(e) => rename(e.target.value)} /></label>
      <div className="gf-room"><h2 style={{ fontSize: 22 }}>Your room</h2><div className="gf-code" aria-label={"Room code " + code.split("").join(" ")}>{code.split("").map((c, i) => <b key={i}>{c}</b>)}</div><button className="gf-btn" onClick={send}>{sent || "Send the link"}</button><span className="gf-small" role="status">{status}</span></div>
      <form className="gf-join" onSubmit={(e) => { e.preventDefault(); go(); }}><label className="gf-field">Got their code?<input value={typed} placeholder="5 letters" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} onChange={(e) => setTyped(cleanCode(e.target.value))} /></label><button type="submit" className="gf-btn sun" disabled={typed.length !== CODE_LEN}>Join</button></form>
    </>}
  </div></div>;
}

export function FriendResult({ room, f, s, sound, team, home }: { room: Room; f: Final; s: Save; sound: Sound; team: () => void; home: () => void }) {
  const p = room.peer, [who] = useState(room.lastName || p?.name || "Your friend"), [w, l, d] = room.tally;
  return <div className="gf-page gf-res"><div style={{ position: "absolute", left: 12, top: "calc(8px + env(safe-area-inset-top))" }}><Back go={home} /></div>
    <h1 style={{ color: f.result === "win" ? "#ffd23e" : "#fff" }}>{f.result === "win" ? "You win!" : f.result === "loss" ? "Beaten" : "All square"}</h1>
    <div className="gf-panel"><div className="score"><b style={{ background: "#2f7dff" }}>{f.goals}</b><span style={{ fontSize: 24 }}>v</span><b style={{ background: "#d9530c" }}>{f.against}</b></div><span className="gf-d" style={{ fontSize: 17 }}>{f.how || `v ${who}`}</span>
      <div className="gf-tally"><span>{nameOf(s) || "You"}</span><b>{w} - {l}</b><span>{who}</span></div><span className="gf-small">{d > 0 ? `Matches won, ${d} drawn` : "Matches won"}</span>
      <div className="gf-line"><span>Shots {f.shots}</span><span>Saves {f.saves}</span></div></div>
    <span className="gf-small" role="status" style={{ color: "#fff", minHeight: 19 }}>{!p ? `${who} has left` : p.ready ? `${who} wants a rematch` : room.ready ? `Waiting for ${who}` : ""}</span>
    <div className="gf-row"><button className="gf-btn pap" onClick={team}>Change team</button><button className="gf-btn" disabled={!p} onClick={() => { sound.ui("go"); room.set({ ready: !room.ready }); }}>{room.ready ? "Asked" : "Rematch"}</button></div></div>;
}
