"use client";
/** The two huts on the map: pick a pot (one present each), and the pairs game (take turns, two magpies end it, nobody loses what they won). The rules are in lib/mb/map.ts. */
import { useEffect, useRef, useState } from "react";
import { legal, table, type Game, type Prize } from "@/lib/mb/map";
import { Face } from "./art";
export const PRIZE: Record<Prize, string> = { life: "A life", bean: "Grow bean", chilli: "Chilli coat", wing: "Wing coat", pebble: "Nut coat", drops: "20 dewdrops", magpie: "Magpie" };
/* eslint-disable-next-line @next/next/no-img-element */
export const Pic = ({ p, className }: { p: string; className?: string }) => <img className={className} src={`/mb/items/${p}.webp`} alt="" draggable={false} />;
const Pot = ({ i }: { i: number }) => <svg viewBox="0 0 60 60" aria-hidden><path d="M12 22h36l-5 32q-1 4-5 4H22q-4 0-5-4Z" fill={["#d8395f", "#1f7d8f", "#7d4fb0", "#c9701c"][i % 4]} /><path d="M14 36l6-6 7 6 6-6 7 6 6-6" stroke="#fff0cf" strokeWidth="4" fill="none" strokeLinejoin="round" /><rect x="7" y="11" width="46" height="13" rx="5" fill="#fff0cf" /><rect x="7" y="19" width="46" height="5" rx="2.5" fill="#d9bf86" /></svg>;
export default function Huts({ game, players, me, names, sound, onMove, onClose }: { game: Game; players: number; /** who this device plays; -1 = everyone here */ me: number; names: [string, string]; sound: (e: "flip" | "match" | "shut") => void; onMove: (m: number) => void; onClose: (won: [Prize[], Prize[]]) => void }) {
  const t = table(game, players), gift = game.kind === "gift", n = game.moves.length, [hide, setHide] = useState(n), seen = useRef(n), missing = t.miss.length > 0 && hide !== n;
  useEffect(() => { if (n > seen.current) sound(t.miss.length ? "shut" : t.up.length ? "flip" : "match"); seen.current = n; const id = setTimeout(() => setHide(n), 1250); return () => clearTimeout(id); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = !t.over && !missing && (me < 0 || me === t.turn), say = t.over ? (t.magpie ? "Two magpies! That's the end of the game" : gift ? "Yours to keep" : "All matched!") : missing ? "No match" : me < 0 && players > 1 ? `${names[t.turn]}'s turn` : mine ? (gift ? "Pick a pot" : t.up.length ? "Now find its pair" : "Your turn. Turn over two") : `${names[t.turn]} is choosing…`;
  return <div className="mb-page mb-shade mb-center"><div className="mb-card mb-hut"><h2>{gift ? "The gift pot" : "Pairs"}</h2><p className="mb-turnsay" role="status">{say}</p>
    <div className={`mb-pots ${gift ? "gift" : ""}`}>{t.pots.map((p, i) => { const open = t.won[i] >= 0 || t.up.includes(i) || (missing && t.miss.includes(i)) || (t.over && gift); return <button key={i} className={open ? "open" : ""} data-won={t.won[i] >= 0 ? t.won[i] : undefined} disabled={!mine || !legal(t, game.kind, t.turn, i)} aria-label={open ? PRIZE[p] : `Pot ${i + 1}`} onClick={() => onMove(t.turn * 100 + i)}>{open ? <Pic p={p} /> : <Pot i={gift ? i : (i * 7) >> 2} />}</button>; })}</div>
    <div className="mb-won">{Array.from({ length: players }, (_, i) => <div key={i} className={!t.over && t.turn === i ? "now" : ""}><Face who={i as 0 | 1} /><span>{t.prizes[i as 0 | 1].length ? t.prizes[i as 0 | 1].map((p, k) => <Pic key={k} p={p} />) : <small>{names[i]}</small>}</span></div>)}</div>
    {(t.over || !gift) && <button className={`mb-btn ${t.over ? "go" : ""}`} onClick={() => onClose(t.prizes)}>{t.over ? "Take them" : "Stop here and keep these"}</button>}</div></div>;
}
