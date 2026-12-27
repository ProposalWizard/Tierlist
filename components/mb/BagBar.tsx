"use client";
/** The things you kept, on the map: one press puts one on before you go in (Mikey, 27 Dec 2026: "easily access, like just by pressing a button"). Keys 1 to 4; Barry on a shared keyboard has 7 to 0. */
import { useEffect, useRef } from "react";
import { KEPT, type Bag, type Kept } from "@/lib/mb/map";
import type { Hero } from "@/lib/mb/who";
import { Face } from "./art";
import { Pic, PRIZE } from "./Huts";
import { Key } from "./Roam";
const NUM = [["Digit1", "Digit2", "Digit3", "Digit4"], ["Digit7", "Digit8", "Digit9", "Digit0"]];
export default function BagBar({ bag, who, side, big, still, onUse }: { bag: Bag; /** whose it is, when there are two here */ who: Hero | null; side: 0 | 1; big: boolean; still: boolean; onUse: (k: Kept) => void }) {
  const use = useRef(onUse); use.current = onUse; const off = useRef(still); off.current = still; const has = useRef(bag); has.current = bag;
  useEffect(() => { const f = (e: KeyboardEvent) => { const l = KEPT.filter((k) => has.current[k] > 0), i = NUM[side].indexOf(e.code); if (i < 0 || !l[i] || e.repeat || off.current || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return; e.preventDefault(); use.current(l[i]); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [side]);
  if (!KEPT.some((k) => bag[k])) return null; // numbered as they stand there
  return <div className="mb-bag" data-side={side} role="group" aria-label="Your bag">{who !== null && <Face who={who} />}{KEPT.filter((k) => bag[k] > 0).map((k, i) => <button key={k} disabled={still} aria-label={`Put on: ${PRIZE[k]}, ${bag[k]} left`} title={PRIZE[k]} onClick={(e) => { e.currentTarget.blur(); onUse(k); }}><Pic p={k} /><b>×{bag[k]}</b>{big && <Key>{NUM[side][i].slice(5)}</Key>}</button>)}</div>;
}
