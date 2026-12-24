"use client";
/** One Gaffers sticker, any size: everything inside is sized from its own width (container units). */
import { CARDS, type CardId } from "@/lib/gaffers/cards";
import "./gaffers.css";

const ROOT = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";
export const artOf = (c: CardId) => `${ROOT}/gaffers/cards/${c}.webp`;
export const SHORT: Partial<Record<CardId, string>> = { whippet: "Whippet", engine: "Engine", hatchet: "Hatchet", bigunit: "Big Unit", nippers: "Nippers", metronome: "Metronome", screamer: "Screamer", poacher: "Poacher", magician: "Magician", skipper: "Skipper", physio: "Physio", twins: "Twins", invader: "Invader", dummies: "The Wall", ballmachine: "Ball Machine", bottles: "Water", flare: "Smoke", booking: "Yellow Card", roar: "Crowd Roar", hoof: "Hoof It!", crunch: "Two-Footer" };
export function Tempo({ n, className = "" }: { n: number | string; className?: string }) {
  return <span className={"gf-cost " + className}><svg viewBox="0 0 40 44" aria-hidden><path d="M20 2 36 11v20L20 42 4 31V11z" /></svg><b>{n}</b></span>;
}
export default function Sticker({ card, level, cost = true, name = true, missing = false, className = "" }: { card: CardId; level?: number; cost?: boolean; name?: boolean; missing?: boolean; className?: string }) {
  const c = CARDS[card];
  return (
    <span className={`gf-stk gf-${c.rarity} ${c.stats.kind === "tactic" ? "gf-tac" : ""} ${missing ? "gf-miss" : ""} ${className}`}>
      <span className="gf-stk-in">
        <span className="gf-stk-bg" />{c.no > 0 && !missing && <i className="gf-no">{c.no}</i>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={artOf(card)} alt="" draggable={false} />
        {name && <span className="gf-name">{missing ? "?" : SHORT[card] ?? c.name}</span>}
        <span className="gf-gloss" />
      </span>
      {cost && <Tempo n={c.cost} />}{level ? <span className="gf-lv">{level}</span> : null}
    </span>
  );
}
