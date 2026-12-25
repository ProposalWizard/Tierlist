"use client";
import type { CareerState } from "@/lib/star/types";
import { formatMoney, formatWallet, MONEY_SIGN } from "@/lib/star/money";
import { useLayoutEffect, useRef, useState } from "react";
import { useCountUp } from "./motion";

/**
 * THE TOP BAR — the same on every screen (Harry, 1 Oct 2026: "the pills at
 * the top aren't uniform across every page"). Home button, the player's name,
 * then his age and his money right next to it, a "?" slot and Settings (both
 * 44 points, a thumb's size; a name that does not fit is "C. Montgomery": J5).
 *
 *   <GameBar career={career} onHome={…} atHome={false} onHelp={…} onSettings={…} />
 *
 * Money and age live HERE, not in the HUD under it (his words: "put the money
 * next to the name and the age next to the name at the very top bar"). The
 * "?" slot is always there: with no help for the screen it is an empty
 * spacer, so nothing ever shifts sideways. Rendered by DashboardShell and,
 * through page.tsx's `screenTop`, above every full-screen page.
 */
export default function GameBar({ career, onHelp, onSettings }: {
  career: CareerState;
  onHome: () => void;
  /** On Home itself: the house is dimmed and does nothing (navigation round 1,
   *  21 Oct 2026: "the house icon always means Home"). Elsewhere it lights green. */
  atHome?: boolean;
  onHelp?: () => void;
  onSettings: () => void;
}) {
  const money = useCountUp(career.money, 800);
  return (
    // v0.25 (Harry and Mikey, 2 Oct 2026, P7/P8): the top area is a light grey
    // that blends with the HUD under it, no outline, after New Star Soccer's
    // home screen. Colours are the --sk-top-* tokens in ui/flat.css.
    <div data-game-bar className="sk-bar sk-top flex h-[48px] shrink-0 items-center gap-1.5 px-3" style={{ background: "var(--sk-top-bg)" }}>
      {/* No house here any more (Mikey, 22 Oct 2026, master plan 1): Home is
          the middle button of the bottom bar on every screen. `onHome` and
          `atHome` stay on the props so every caller still compiles. */}
      <PlayerName first={career.player.firstName} last={career.player.lastName} />
      {/* Age and money, next to the name. */}
      <div data-age-chip aria-label={`Age ${career.player.age}`} className="sk-top-chip flex shrink-0 items-baseline gap-1 rounded-[3px] px-1.5 py-1">
        <span className="text-[9px] font-black uppercase leading-none tracking-[0.12em]" style={{ color: "var(--sk-top-soft)" }}>Age</span>
        <span className="sk-num text-[13px] font-black leading-none tabular-nums" style={{ color: "var(--sk-top-ink)" }}>{career.player.age}</span>
      </div>
      <div data-money-chip data-tour="money" aria-label={`Money ${formatWallet(career.money)}`} className="sk-top-chip flex shrink-0 items-center rounded-[3px] px-1.5 py-1">
        {/* "£12.4k" as one word (Harry, 19 Nov 2026: the sign sat apart, "£ 12.4k"). */}
        <span className="sk-num text-[13px] font-black leading-none tabular-nums" style={{ color: "var(--sk-top-ink)" }}><span className="text-amber-500">{MONEY_SIGN}</span>{formatWallet(Math.round(money))}</span>
      </div>
      {onHelp ? (
        <button onClick={onHelp} data-help-button aria-label="Help — show me around" className="kib-press sk-top-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] text-[19px] font-black leading-none" style={{ color: "#b45309" }}>?</button>
      ) : (
        <span aria-hidden className="h-11 w-11 shrink-0" />
      )}
      <button onClick={onSettings} aria-label="Settings" className="kib-press sk-top-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px]">
        <GearIcon />
      </button>
    </div>
  );
}

/** His full name, or "C. Montgomery" when the full one does not fit (J5). An
 *  unseen copy of the full name is measured against the room he really has. */
function PlayerName({ first, last }: { first: string; last: string }) {
  const full = `${first} ${last}`.trim();
  const room = useRef<HTMLDivElement>(null);
  const want = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const box = room.current, text = want.current;
    if (!box || !text) return;
    const read = () => { if (box.clientWidth > 0) setFits(text.offsetWidth <= box.clientWidth); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(box); ro.observe(text); // the text too: its width changes when the font arrives
    return () => ro.disconnect();
  }, [full]);
  const short = first.trim() && last.trim() ? `${first.trim()[0]}. ${last.trim()}` : full;
  return (
    <div ref={room} data-top-name aria-label={full} className="sk-display relative min-w-0 flex-1 overflow-hidden text-[15px] font-black uppercase leading-tight tracking-wide" style={{ color: "var(--sk-top-ink)" }}>
      <span ref={want} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap">{full}</span>
      <span className="block truncate">{fits ? full : short}</span>
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}
