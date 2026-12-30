"use client";

/**
 * YOUR CONTRACT, IN THE LEAGUE PAGE'S LOOK (Mikey, 1 Dec 2026: "for contract,
 * switch to the concept"). It was the cream paper sheet you signed at the desk
 * (22 Oct 2026); the paper is frozen in legacy-ui-2026-12/ContractPaper.tsx
 * (lib/star/screenLooks.ts brings the whole Stats page back to it).
 *
 * Now: glass panels like the League's tables. Every term is a row (Seasons
 * left is the lit one), the clauses are a panel, both signatures stay at the
 * bottom, and the same "Propose renewal" button is under it.
 */
import type { CareerState } from "@/lib/star/types";
import { clauseSummary } from "@/lib/star/contracts";
import { divisionOf, leagueNameFor } from "@/lib/star/calendar";
import { kitsOf } from "@/lib/star/kits";
import { formatMoney, MONEY_SIGN } from "@/lib/star/money";
import { askConfirm } from "@/lib/star/askConfirm";
import { canChooseToRetire, retiringNow } from "@/lib/star/retirement";
import ClubBadge from "./ClubBadge";
import { ClubCard, PressButton, useClubTheme } from "./ui";
import { CardTitle, youRowStyle } from "./screenKit";
import { SIGNATURE_D } from "./TrialReward";

export default function ContractPaper({ career, onRenew, onRetireAfter }: {
  career: CareerState; onRenew: () => void;
  /** From 33: say this season is your last, or take it back (null). */
  onRetireAfter?: (season: number | null) => void;
}) {
  const retiring = retiringNow(career);
  const askRetire = async () => {
    if (await askConfirm("Retire when this season ends? Your career will be over.", "Retire")) onRetireAfter?.(career.season);
  };
  const { glow } = useClubTheme(career);
  const c = career.contract;
  const kit = kitsOf(c.club).home;
  const clauses = clauseSummary(c);
  const playerName = `${career.player.firstName} ${career.player.lastName}`.trim();
  const terms: [string, string][] = [
    ["League", leagueNameFor(divisionOf(career))],
    ["Position", career.player.position],
    ["Shirt", career.squadNumber ? `No. ${career.squadNumber}` : "—"],
    ["Seasons left", String(c.seasonsRemaining)],
    ["Wage", `${MONEY_SIGN}${formatMoney(c.wage)} / week`],
    ["Goal bonus", `${MONEY_SIGN}${formatMoney(c.goalBonus)}`],
    ["Assist bonus", `${MONEY_SIGN}${formatMoney(c.assistBonus)}`],
  ];
  return (
    <div data-contract-paper className="space-y-2">
      <ClubCard glow={glow} className="overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-white/10 bg-black/20 px-3 py-2.5">
          <ClubBadge club={c.club} kit={kit} size={34} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-black leading-tight text-white">{c.club}</div>
            <div className="truncate text-[10.5px] font-bold text-white/65">Professional contract · {playerName}</div>
          </div>
        </div>
        {terms.map(([label, value], i) => {
          const lit = label === "Seasons left";
          return (
            <div key={label} className={`flex items-center justify-between gap-2 px-3 py-2 ${lit ? "rounded-md" : i % 2 === 0 ? "bg-white/[0.035]" : ""}`} style={lit ? youRowStyle(glow) : undefined}>
              <span className="text-[10px] font-black uppercase tracking-wider text-white/65">{label}</span>
              <span className={`truncate text-[14px] font-black tabular-nums ${value.startsWith(MONEY_SIGN) ? "text-yellow-200" : "text-white"}`}>{value}</span>
            </div>
          );
        })}
      </ClubCard>

      <ClubCard glow={glow} className="p-2.5">
        <CardTitle tone="text-amber-300" className="mb-1.5">Clauses</CardTitle>
        {clauses.length > 0 ? (
          <ol className="space-y-1.5">
            {clauses.map((cl, i) => (
              <li key={cl.label} className="text-[12px] leading-snug text-white/90">
                <span className="font-black text-white">{i + 1}. {cl.label}.</span> {cl.detail}
              </li>
            ))}
          </ol>
        ) : (
          <div className="text-[12px] font-bold text-white/75">No clauses in this one. Ask for some at the next renewal.</div>
        )}
      </ClubCard>

      {/* Both signatures: the club's in blue ink, yours in white. */}
      <ClubCard glow={glow} className="grid grid-cols-2 gap-4 p-2.5">
        <div>
          <svg viewBox="0 0 300 60" className="h-[26px] w-full" aria-hidden>
            <path d="M10 40 C 30 10, 50 50, 70 26 S 110 18, 130 36 S 170 44, 200 22 S 250 30, 290 26" fill="none" stroke="#93c5fd" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <div className="truncate border-t border-white/30 pt-0.5 text-[8.5px] font-black uppercase tracking-wide text-white/65">For {c.club}</div>
        </div>
        <div>
          <svg viewBox="0 0 300 60" className="h-[26px] w-full" aria-hidden>
            <path d={SIGNATURE_D} fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="truncate border-t border-white/30 pt-0.5 text-[8.5px] font-black uppercase tracking-wide text-white/65">{playerName}</div>
        </div>
      </ClubCard>
      <PressButton variant="primary" onClick={onRenew} className="mt-1 w-full">Propose renewal</PressButton>
      {onRetireAfter && canChooseToRetire(career) && (retiring ? (
        <ClubCard glow={glow} className="flex items-center gap-3 p-2.5" data-retiring>
          <span className="min-w-0 flex-1 text-[14px] font-black text-white">This is your last season</span>
          <PressButton variant="secondary" size="sm" onClick={() => onRetireAfter(null)}>Play on</PressButton>
        </ClubCard>
      ) : (
        <PressButton variant="secondary" onClick={askRetire} className="w-full" data-retire-early>Retire after this season</PressButton>
      ))}
    </div>
  );
}
