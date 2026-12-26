"use client";

/** PRO CAREER ONLINE: finding somebody to play, one man each on opposite sides. The rooms: lib/star/live/online.ts. */
import { useEffect, useRef, useState } from "react";
import { cleanCode, cleanName, Lobby, newCode, type Link, type Open } from "@/lib/star/live/online";
import type { Save } from "@/lib/star/live/progress";

export default function Online({ save, put, link, first, onOpen, onLeave }: { save: Save; put: (f: (s: Save) => Save) => void; link: Link | null; /** A code from a friend's link. */ first: string; onOpen: (code: string, host: boolean, name: string) => void; onLeave: () => void }) {
  const [list, setList] = useState<Open[]>([]), [code, setCode] = useState(first), [quick, setQuick] = useState(false), [said, setSaid] = useState(""), lobby = useRef<Lobby | null>(null), looking = useRef(false), name = save.nick || save.pro?.name || "", go = useRef(onOpen); go.current = onOpen;
  const [slow, setSlow] = useState(false); const st = link?.state, nick = cleanName(name);
  useEffect(() => { const l = new Lobby(); lobby.current = l; l.onChange = () => setList([...l.list]); l.onMeet = (c) => { if (looking.current) { looking.current = false; l.wait(null); go.current(c, false, ""); } }; return () => { l.close(); lobby.current = null; }; }, []);
  useEffect(() => { setSlow(false); if (st !== "joining") return; const t = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(t); }, [st]);
  // somebody came, or you stopped waiting: take your name off the list
  useEffect(() => { if (st !== "waiting" && st !== "joining") { looking.current = false; lobby.current?.wait(null); } }, [st]);
  const find = () => { const other = lobby.current?.list[0]; setQuick(true); if (other) { onOpen(other.code, false, nick); return; } const c = newCode(); looking.current = true; onOpen(c, true, nick); lobby.current?.wait({ code: c, name: nick }); }, leave = () => { looking.current = false; lobby.current?.wait(null); setSaid(""); onLeave(); };
  const send = async () => { const url = `${location.origin}/pro-career?join=${link!.code}`, text = `Play me at Pro Career. Room ${link!.code}`; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(url); setSaid("Copied. Send it to them."); } } catch { setSaid("Couldn't copy it. Read them the code instead."); } };
  if (link) return <section className="lmo">
    {st === "joining" ? slow ? <><h2>Can&apos;t connect</h2><p role="status">Check your internet. It keeps trying, or press Stop and play your career instead.</p></> : <><h2>Connecting</h2><p>One moment.</p></>
      : st === "waiting" ? link.host ? quick ? <><h2>Looking for somebody</h2><p>You&apos;ll start as soon as anyone else presses Find a match. You can send a friend the link while you wait.</p><strong>{link.code}</strong></> : <><h2>Your room</h2><p>Send a friend the link, or read them this code. The match starts when they come in.</p><strong>{link.code}</strong></> : <><h2>Looking for room {link.code}</h2><p>If nothing happens, check the code, and that your friend still has the room open.</p></>
      : st === "together" ? <><h2>{link.pal?.name} is here</h2><p>{link.ready ? "Off to the ground." : "Say when you're ready."}</p></>
      : st === "old" ? <><h2>Different versions</h2><p>One of you has an older page open. Both refresh, then try again.</p></>
      : st === "full" ? <><h2>That room is full</h2><p>Somebody got there first.</p></> : <><h2>They&apos;ve gone</h2><p>Open a new room, or find somebody else.</p></>}
    <div className="lmo-b">{st === "waiting" && link.host && <button type="button" className="lms-go" onClick={() => void send()}>Send the link</button>}<button type="button" className="lms-o" onClick={leave}><b>{st === "waiting" || st === "joining" ? "Stop" : "Back"}</b></button></div>{said && <p role="status">{said}</p>}
  </section>;
  const [w, l] = save.online ?? [0, 0];
  return <>
    <div className="lms-hero"><div><small>One against one, live</small><h2>Play somebody</h2><p>You each play one man, on opposite sides. The teams are exactly as good as each other, about 4 minutes, and somebody has to win. Your career isn&apos;t touched.</p></div><button type="button" className="lms-go" onClick={find}>Find a match</button>{w + l > 0 && <p>Won {w}, lost {l}{(save.streakOn ?? 0) > 1 ? `. ${save.streakOn} wins in a row` : ""}</p>}</div>
    <section><h3>Your name</h3><input className="lmc-in" value={name} maxLength={14} placeholder="Type a name" aria-label="Your name online" autoComplete="off" onChange={(e) => { const v = e.target.value; put((s) => ({ ...s, nick: v })); }} /></section>
    <section><h3>Waiting now</h3>{list.length ? <div className="lms-modes">{list.map((o) => <button key={o.code} type="button" className="lms-o" onClick={() => { setQuick(true); onOpen(o.code, false, nick); }}><b>{o.name}</b><span>Play them</span></button>)}</div> : <p className="lmo-n">Nobody just now. Press Find a match to be first, or play a friend.</p>}</section>
    <section><h3>Play a friend</h3><div className="lmo-f"><button type="button" className="lms-o" onClick={() => { setQuick(false); onOpen(newCode(), true, nick); }}><b>Open a room</b><span>You get a link and a code to send.</span></button><form onSubmit={(e) => { e.preventDefault(); if (code.length === 5) { setQuick(false); onOpen(code, false, nick); } }}><input className="lmc-in" value={code} placeholder="Their code" aria-label="Your friend's room code" autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setCode(cleanCode(e.target.value))} /><button type="submit" className="lms-go sm" disabled={code.length !== 5}>Join</button></form></div></section>
  </>;
}
