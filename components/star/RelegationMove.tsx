"use client";
import type { CareerState } from "@/lib/star/types";
import type { TransferOffer } from "@/lib/star/transfers";
import { MOVE_RESET } from "@/lib/star/transfers";
import { clauseSummary } from "@/lib/star/contracts";
import { mustMove } from "@/lib/star/relegationOffers";
import { divisionOf, divisionRank, leagueNameFor } from "@/lib/star/calendar";
import ClubBadge from "./ClubBadge";
import { Glow, clubTheme } from "./ui";
import { Screen, Kicker } from "./ui/Screen";
import { MONEY_SIGN } from "@/lib/star/money";

/**
 * THE OLD CLUB IS GONE. WHO NEXT?
 *
 * Reached when your club finishes in the bottom four of National League
 * North or South: they drop to Step 3, which has no fixtures (Mikey, 2 Oct
 * 2026) — every other boundary is a real division, so the ordinary transfer
 * window (TransferHub.tsx) handles it.
 * Also when your contract ran out, your club will not renew it and no club is
 * left in the summer window (mustMove, relegationOffers.ts).
 * Otherwise built the same way: real offers, priced off the same reputation
 * and the same move-cost numbers, so a relegation does not feel like a
 * different game from a normal transfer.
 */

interface Props {
  career: CareerState;
  offers: TransferOffer[];
  onAccept: (offer: TransferOffer) => void;
}

export default function RelegationMove({ career, offers, onAccept }: Props) {
  const released = mustMove(career) === "contract";

  return (
    <Screen glow="#dc2626" className="max-w-sm px-3 py-5">
      <div className="w-full">
        <div className="text-center">
          <Kicker color="#fca5a5">{released ? "Contract over" : "Relegated"}</Kicker>
          <h1 className="kit-shake-x mt-2 text-2xl font-black uppercase leading-tight" style={{ textShadow: "0 2px 8px rgba(0,0,0,.6)" }}>
            {released ? `${career.player.club} are letting you go.` : `${career.player.club} are down. You need a new club.`}
          </h1>
          <p data-why-move className="mt-1 text-[13px] font-bold leading-snug text-white">
            {released
              ? "Your contract is up and they did not offer a new one, so pick one of these clubs to play on."
              : `They finished in the bottom four and drop to a league this game does not play, so you must join a new club to play on.`}
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {offers.map((o, i) => {
            const offerDivision = o.division ?? divisionOf(career);
            const stepUp = divisionRank(offerDivision) < divisionRank(divisionOf(career));
            const glow = clubTheme(o.club).glow;
            return (
              <div key={o.club} className="kit-card kit-rise p-4" style={{ ["--kit-glow" as string]: glow, animationDelay: `${300 + i * 110}ms` } as React.CSSProperties}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="relative shrink-0"><Glow color={glow} alpha={0.5} className="inset-0 blur-md" /><span className="relative block"><ClubBadge club={o.club} size={32} /></span></span>
                    <span className="truncate text-lg font-black text-white">{o.club}</span>
                  </span>
                  <span className={`shrink-0 text-[10px] font-black uppercase tracking-widest ${
                    stepUp ? "text-emerald-300" : "text-white"}`}
                  >
                    {leagueNameFor(offerDivision)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-white">{o.pitch}</p>

                <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
                  <Cell label="Wage" value={`${MONEY_SIGN}${o.wage}`} highlight={o.wage > career.contract.wage} />
                  <Cell label="Goal" value={`${MONEY_SIGN}${o.goalBonus}`} highlight={o.goalBonus > career.contract.goalBonus} />
                  <Cell label="Signing" value={`${MONEY_SIGN}${o.signingFee}`} highlight />
                  <Cell label="Years" value={`${o.seasons}`} />
                </div>

                {(() => {
                  const clauses = clauseSummary({ ...career.contract, ...o.clauses });
                  return clauses.length > 0 ? (
                    <div className="mt-2 space-y-0.5">
                      {clauses.map(c => (
                        <div key={c.label} className="text-[10px] text-white">
                          <span className="font-black text-white">{c.label}</span> — {c.detail}
                        </div>
                      ))}
                    </div>
                  ) : null;
                })()}

                <button
                  onClick={() => onAccept(o)}
                  className="kit-btn kit-btn-green mt-3 w-full rounded-xl py-2.5"
                >
                  Sign for {o.club}
                </button>
              </div>
            );
          })}
        </div>

        <div className="kit-card mt-4 p-3">
          <div className="text-[10px] font-black uppercase tracking-widest text-white">What a move costs</div>
          <p className="mt-1 text-[11px] text-white">
            A new dressing room does not know you and a new manager has not picked you before.
            Team-mates start at {MOVE_RESET.team}, the manager at {MOVE_RESET.boss}, and you lose a
            little sharpness settling in. Your place in the side is earned again.
          </p>
        </div>
      </div>
    </Screen>
  );
}

function Cell({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="kit-row rounded-lg py-1.5">
      <div className="text-[9px] font-bold uppercase tracking-wider text-white/85">{label}</div>
      <div className={`text-sm font-black ${highlight ? "text-emerald-300" : "text-white"}`}>{value}</div>
    </div>
  );
}
