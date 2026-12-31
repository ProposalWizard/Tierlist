"use client";
/** The looks (Leo, 27 Dec 2026): a button with the picture of the one you use, and a full page to pick another. The list is lib/mb/packs.ts, so a new look shows up by itself. */
/* eslint-disable @next/next/no-img-element */
import { PACKS, packOf, type PackId } from "@/lib/mb/packs";
const pic = (id: PackId) => `/mb/packs/${id}.webp`;
export const LookRow = ({ id, onOpen }: { id: PackId; onOpen: () => void }) => { const p = packOf(id); return <button className="mb-look" onClick={onOpen}><img src={pic(p.id)} alt="" width={96} height={54} /><span>Look<b>{p.name}</b></span><em aria-hidden>›</em></button>; };
export default function Looks({ id, onPick, onDone }: { id: PackId; onPick: (id: PackId) => void; onDone: () => void }) {
  return <div className="mb-page mb-solid mb-looks" role="dialog" aria-label="Looks"><div className="mb-lhead"><h2>Looks</h2><button className="mb-btn go" onClick={onDone}>Done</button></div>
    <div className="mb-lgrid" role="radiogroup" aria-label="Looks">{PACKS.map((p) => <button key={p.id} role="radio" aria-checked={p.id === id} onClick={() => onPick(p.id)}><img src={pic(p.id)} alt="" width={320} height={180} /><b>{p.name}</b><span>{p.line}</span></button>)}</div></div>;
}
