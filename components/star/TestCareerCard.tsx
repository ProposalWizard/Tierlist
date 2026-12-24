"use client";
/**
 * "Test career — everything unlocked" on the Saves card (Harry, 28 Nov 2026). Admins only (useIsAdmin, the
 * project's one admin check; everyone in `next dev`). Opens the test career in its own slot
 * (lib/star/testCareer.ts): made on first open, never overwrites a real save, never goes to the cloud.
 */
import { useIsAdmin } from "@/lib/useIsAdmin";
import { TEST_SLOT } from "@/lib/star/testCareerFlag";
import { PressButton } from "./ui";

export default function TestCareerCard({ activeSlot, onOpen }: { activeSlot: number; onOpen: (slot: number) => void }) {
  const admin = useIsAdmin();
  if (!admin) return null;
  const on = activeSlot === TEST_SLOT;
  return (
    <div
      data-test-career-card
      className="mt-1.5 flex items-center gap-2 rounded-xl p-2"
      style={{ background: "linear-gradient(90deg, rgba(168,85,247,.22), rgba(168,85,247,.06))", boxShadow: "inset 0 0 0 1px rgba(192,132,252,.55)" }}
    >
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[14px]" style={{ background: "rgba(3,7,18,.6)" }}>🔓</div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-black uppercase tracking-widest text-white">Test career — everything unlocked</div>
        <div className="text-[10.5px] font-bold leading-snug text-white/80">Admins only · its own save · never online</div>
      </div>
      {on ? (
        <span className="rounded-full bg-emerald-400/25 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-emerald-200">Playing</span>
      ) : (
        <PressButton data-test-career-open variant="primary" size="none" onClick={() => onOpen(TEST_SLOT)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-black">
          Open
        </PressButton>
      )}
    </div>
  );
}
