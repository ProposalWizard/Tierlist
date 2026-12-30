"use client";

/** "New opening" (card B2): said once on Home, when a career has just unlocked one (lib/star/loading/openings.ts). */
import { useEffect } from "react";
import { OPENINGS, type OpeningId } from "@/lib/star/loading/openings";
import { sfx } from "@/lib/star/sfx";
import { PressButton } from "./ui";

export default function OpeningUnlocked({ id, onUse, onClose }: { id: OpeningId; onUse: () => void; onClose: () => void }) {
  useEffect(() => { sfx("achievement-pop"); }, []);
  const o = OPENINGS.find((x) => x.id === id) ?? OPENINGS[0];
  return (
    <div className="fixed inset-0 grid place-items-center bg-black/80 p-5" style={{ zIndex: 95 }} data-opening-unlocked={id}>
      <div role="dialog" aria-modal="true" aria-label={`New opening: ${o.name}`} className="kit-rise w-full max-w-[340px] rounded-3xl p-4 text-center text-white"
        style={{ /* a solid floor: the skins' cards are see-through, and Home's words showed behind this one's */ background: "var(--sk-card, linear-gradient(180deg, #1f2937, #0b1220)), #0b1626", boxShadow: "inset 0 0 0 1.5px #fbbf24, 0 20px 50px -10px rgba(0,0,0,.9)" }}>
        <div className="text-[12px] font-black uppercase tracking-[0.18em] text-white/85">New opening</div>
        <div className="mt-1 text-[24px] font-black uppercase leading-tight text-amber-300">{o.name}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={o.still} alt="" className="mx-auto mt-3 h-[250px] w-[150px] rounded-2xl object-cover" style={{ boxShadow: "0 0 0 1.5px rgba(251,191,36,.6), 0 14px 30px -10px rgba(0,0,0,.9)" }} />
        <p className="mt-3 text-[15px] font-bold leading-snug">{o.won} This can play when you open the game.</p>
        <PressButton variant="primary" size="none" pulse onClick={onUse} className="mt-3 min-h-[48px] w-full rounded-2xl text-[15px] font-black uppercase">Use it</PressButton>
        <button type="button" onClick={onClose} className="kib-press mt-1 min-h-[44px] w-full text-[14px] font-bold text-white underline underline-offset-4">Not now</button>
        <p className="text-[12px] font-semibold text-white">Change it any time in Settings, under Graphics.</p>
      </div>
    </div>
  );
}
