"use client";

/**
 * TAP A REWARD TO SEE IT (Mikey, 28 Oct 2026: "tap it and see a zoomed-in
 * version that you can spin, and it tells you what it does"). The reward's 3D
 * model on its podium, big, that you drag round; then what it does, the fame it
 * gives and how to get it. One 3D canvas at a time, and only while this is open.
 *
 * Opened from the Star Pass road, and from the Locker for a thing with nothing
 * to switch on (a car, a home, a piece for the trophy room). A claimed reward
 * you wear or play with can be put on, or taken off, right here.
 */
import type { CareerState } from "@/lib/star/types";
import type { CatalogueItem } from "@/lib/star/rewardCatalogue";
import { rewardTier, themeFor } from "@/lib/star/starPassRewards";
import { equipCard, isUsing, showsInGame, stopUsing, useOf } from "@/lib/star/starPassClaim";
import { cardFame, whatCardDoes } from "@/lib/star/passCardText";
import Podium3D from "./Podium3D";
import RewardArt from "./RewardArt";

export default function RewardPreview({ card, level, career, reached, claimed, claimable, onClaim, onCareer, onClose }: {
  card: CatalogueItem;
  /** The level it sits at (null: opened from the Locker, a card that is on no level). */
  level: number | null;
  career: CareerState; reached: boolean; claimed: boolean; claimable: boolean;
  onClaim: () => void; onCareer?: (c: CareerState) => void; onClose: () => void;
}) {
  const vw = typeof window === "undefined" ? 390 : window.innerWidth;
  const w = Math.min(360, vw - 32);
  const h = Math.round(w * 1.08);
  const a = card.art;
  const live = a.live ?? a.spin;
  const k = a.live ? Math.min(w / a.live.w, h / a.live.h) : 1;
  const cfg = live ? (a.live ? { ...a.live, w: Math.round(a.live.w * k), h: Math.round(a.live.h * k) } : { ...live, w, h }) : null;
  const theme = themeFor(level ?? 1);
  const fame = cardFame(card, career);
  const using = claimed && isUsing(career, card);
  const canUse = claimed && !!onCareer && useOf(card) === "on" && showsInGame(card);
  return (
    <div data-reward-preview={level ?? card.id} className="fixed inset-0 z-[80] flex flex-col items-center overflow-y-auto bg-[#05080f]/95 px-4 pb-8 pt-4 text-white" onClick={onClose}>
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {level !== null && <div className="text-[11px] font-black uppercase tracking-[0.2em]" style={{ color: theme.accent }}>Level {level}{rewardTier(level) === "great" ? " · Big reward" : ""}</div>}
            <div className="mt-1 font-display text-[24px] font-black uppercase leading-none tracking-[0.06em]">{card.name}</div>
          </div>
          <button onClick={onClose} aria-label="Close" data-preview-close className="kib-press grid h-[40px] w-[40px] shrink-0 place-items-center text-[18px] font-black" style={{ borderRadius: 4, background: "rgba(255,255,255,.1)" }}>✕</button>
        </div>
        <div className="relative mt-3 grid place-items-center">
          <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[6%] top-[30%]" style={{ background: `radial-gradient(closest-side, ${theme.accent}55, transparent)`, filter: "blur(16px)" }} />
          {/* (above the glow: painted under it, black boots came out teal) */}
          <div className="relative">{cfg ? <Podium3D cfg={cfg} /> : <RewardArt card={card} w={w} h={h} live={false} />}</div>
        </div>
        {cfg && <div className="mt-1 text-center text-[11px] font-black uppercase tracking-[0.18em] text-white/70">Drag to spin it</div>}
        <div className="mt-4 space-y-2 text-[14px] font-bold leading-snug">
          <p data-preview-does>{whatCardDoes(card, career)}{fame && <span className="whitespace-nowrap text-amber-300"> {fame} fame</span>}</p>
          {card.note && <p className="text-white/85">{card.note}</p>}
          {card.comingSoon && <p className="text-amber-300">Coming soon: it can&apos;t be claimed yet.</p>}
        </div>
        <div className="mt-5">
          {canUse ? (
            <button onClick={() => onCareer!(using ? stopUsing(career, card) : equipCard(career, card))} data-preview-use={using ? "off" : "on"} className="kib-press h-[46px] w-full text-[15px] font-black uppercase tracking-[0.18em]" style={using
              ? { borderRadius: 3, color: "#ffffff", background: "rgba(255,255,255,.1)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.35)" }
              : { borderRadius: 3, color: "#030712", background: "linear-gradient(180deg, #fde047, #f59e0b)", boxShadow: "0 0 18px rgba(251,191,36,.6)" }}>{using ? "Stop using it" : "Use it"}</button>
          ) : claimed ? (
            <div className="text-center text-[14px] font-black uppercase tracking-[0.16em] text-green-400">✓ Yours</div>
          ) : claimable ? (
            <button onClick={onClaim} data-preview-claim className="kib-press h-[46px] w-full text-[15px] font-black uppercase tracking-[0.18em] text-gray-950" style={{
              borderRadius: 3, background: "linear-gradient(180deg, #fde047, #f59e0b)", boxShadow: "0 0 18px rgba(251,191,36,.6)",
            }}>Claim</button>
          ) : (
            <div className="text-center text-[13px] font-black uppercase tracking-[0.14em] text-white/85">{reached || level === null ? "Unlocked" : `🔒 Reach Star level ${level} to unlock`}</div>
          )}
        </div>
      </div>
    </div>
  );
}
