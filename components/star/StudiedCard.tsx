/** After your penalty: what the keeper knew about you (lib/star/penaltyMemory.ts, card M54). */
import type { StudiedCard as Card } from "@/lib/star/penaltyMemory";

const WORD = { left: "Left", centre: "Middle", right: "Right" } as const;

export default function StudiedCard({ card }: { card: Card }) {
  return (
    <div data-studied-card className="pointer-events-none absolute inset-x-3 top-[36%] z-40 mx-auto max-w-[420px] rounded-xl px-4 py-3 text-left text-white"
      style={{ background: "rgba(5,8,15,.9)", boxShadow: "inset 0 0 0 2px #fbbf24, 0 8px 20px -8px rgba(0,0,0,.9)" }}>
      <div className="text-[13px] font-black uppercase tracking-wide text-amber-300">{card.title}</div>
      <div className="mt-0.5 text-[18px] font-black leading-tight">{card.line}</div>
      <div className="mt-2 flex gap-1.5">
        {card.kicks.map((k, i) => (
          <span key={i} className="min-w-0 flex-1 rounded-md py-1.5 text-center text-[12px] font-black uppercase"
            style={{ background: k === card.side ? "#b91c1c" : "#334155" }}>{WORD[k]}</span>
        ))}
      </div>
      <div className="mt-2 text-[14px] font-bold text-white/90">{card.tip}</div>
    </div>
  );
}
