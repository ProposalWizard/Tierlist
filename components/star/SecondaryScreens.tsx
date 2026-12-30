"use client";
import { wearsOld } from "@/lib/star/screenLooks";
import AchievementWallOld from "./legacy-ui-2026-12/AchievementWall";
import TrophyImage from "./TrophyImage";
import TrophyCabinet from "./TrophyCabinet";
import { fameOf, fameLevel, nextFameLevel, FAME_LEVELS } from "@/lib/star/fame";
import { reputationLabel, REPUTATION_RECOMMEND_MIN, REPUTATION_PROPOSE_RULES_MIN, REPUTATION_PRESIDENCY_MIN } from "@/lib/star/reputation";
import { useState } from "react";
import { objectiveLabel, sponsorEligible, sponsorFee, sponsorRequirementText } from "@/lib/star/sponsors";
import { clauseSummary, offerClauses, rescaleClauses } from "@/lib/star/contracts";
import { willingToRenegotiate } from "@/lib/star/careerFlow";
import { mulberry32 } from "@/lib/star/season";
import type { CareerState, Trophy } from "@/lib/star/types";
import AchievementWall from "./AchievementWall";

import { formatMoney, formatMoneyPrecise, MONEY_SIGN } from "@/lib/star/money";
import { openingWage, wageAfterCards, renewalTerms, canPushFor, signedThisSeason, CARD_RAISE, CARD_MAX } from "@/lib/star/renewal";
import { Burst, CountUp, FloatText, PressButton, Shine, StatBar, clubTheme, useTrigger } from "./ui";
import { Screen, ScreenHeader, Rays, useLater } from "./ui/Screen";

// ---------- SPONSORS ----------
function ObjectiveRow({ deal }: { deal: import("@/lib/star/types").SponsorDeal }) {
  const o = deal.objective;
  if (!o) return null;
  const pct = Math.min(100, Math.round((o.progress / Math.max(1, o.target)) * 100));
  return (
    <div className="mt-1.5">
      <div className="flex items-center justify-between text-[10px] font-bold">
        <span className={o.done ? "text-emerald-300" : "text-white"}>
          {objectiveLabel(o)}{o.done ? " ✓" : ""}
        </span>
        <span className="text-amber-300">{MONEY_SIGN}{formatMoney(o.bonus)}</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/40">
        <div className={`h-full rounded-full ${o.done ? "bg-emerald-400" : "bg-amber-400"}`} style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
      <div className="mt-0.5 text-[9px] text-white/85">
        {o.kind === "rating" ? (o.progress / 10).toFixed(1) : o.progress} / {o.kind === "rating" ? (o.target / 10).toFixed(1) : o.target}
        {" · "}{o.seasonsLeft} season{o.seasonsLeft === 1 ? "" : "s"} left
      </div>
    </div>
  );
}

export function SponsorsScreen({ career, onBack, onSign }: {
  career: CareerState; onBack: () => void; onSign: (category: string) => void;
}) {
  const total = career.sponsors.reduce((s, sp) => s + (sp.active ? sponsorFee(sp.category, career) : 0), 0);
  const theme = clubTheme(career.player.club, career);
  return (
    <Screen glow={theme.glow}>
      <div className="w-full flex-1">
        <ScreenHeader
          title="Sponsors"
          kicker="Your deals"
          onBack={onBack}
          right={<div className="rounded-full bg-amber-400/15 px-2 py-1 text-[10px] font-black text-amber-300 ring-1 ring-amber-300/30">★ {fameOf(career)} fame · {fameLevel(fameOf(career)).name}</div>}
        />

        <div className="kit-card overflow-hidden">
          {career.sponsors.map((sp, i) => {
            const eligible = !sp.active && sponsorEligible(sp.category, career);
            return (
              <div key={sp.category} className={`kit-rise py-2.5 px-3 border-b border-white/[0.06] ${sp.active ? "bg-amber-400/[0.06]" : ""}`} style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}>
                <div className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="font-black text-white text-sm truncate">{sp.category}</span>
                    {/* Level 1 is the original, un-upgraded deal — not worth a
                        badge. Only shown once an objective has actually
                        raised it, so it reads as "you did this," not as
                        a difficulty label on every deal from day one. */}
                    {(sp.level ?? 1) > 1 && (
                      <span className="shrink-0 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black text-amber-300">
                        Lv.{sp.level}
                      </span>
                    )}
                  </div>
                  {sp.active ? (
                    <div className="flex items-center gap-1 font-black text-yellow-300 text-sm">
                      <StarIcon />{formatMoney(sponsorFee(sp.category, career))}
                      <span className="ml-0.5 text-[9px] font-bold text-white/60">/season</span>
                    </div>
                  ) : eligible ? (
                    <button
                      onClick={() => onSign(sp.category)}
                      className="kit-btn kit-btn-green rounded-lg px-3 py-1 text-[10px]"
                    >
                      Sign — {MONEY_SIGN}{formatMoney(sponsorFee(sp.category, career))}
                    </button>
                  ) : (
                    <div className="text-[10px] text-white/85 uppercase font-black">Locked</div>
                  )}
                </div>
                {!sp.active && (
                  <div className="mt-1 text-[10px] font-semibold text-white">{sponsorRequirementText(sp.category)}</div>
                )}
                {sp.active && (
                  <div className="mt-1 text-[10px] font-bold text-white">
                    {typeof sp.termLeft === "number"
                      ? `Deal ends after ${sp.termLeft === 1 ? "this season" : `${sp.termLeft} seasons`} — then re-earn it`
                      : "Deal ends after this season — then re-earn it"}
                  </div>
                )}
                <ObjectiveRow deal={sp} />
              </div>
            );
          })}
          <div className="relative m-2 flex items-center overflow-hidden rounded-xl px-3 py-2.5" style={{ background: "linear-gradient(180deg,#34d399,#059669 60%,#065f46)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.4)" }}>
            <Shine trigger={1} />
            <div className="font-black text-white text-sm flex-1">Total Per Season</div>
            <div className="flex items-center gap-1 font-black text-white text-sm">
              <StarIcon />{formatMoney(total)}
            </div>
          </div>
        </div>

        <div className="kit-card mt-3 p-3 text-[10px] text-white/80 text-center leading-tight">
          Every brand wants a fame level — plus something that fits them: goals for
          your boot deal, fans for clothing, a trophy for tech, a car or a home of
          your own for the luxury brands. Deals last one season (two for Watch,
          Jewellery and Car), then you have to earn them again. Hit a deal&rsquo;s
          objective and it upgrades, paying more from then on.
        </div>
      </div>
    </Screen>
  );
}

// ---------- ACHIEVEMENTS ----------
//
// Two tabs sharing one screen: Achievements is "did you ever do this at all"
// (a fixed list, checked off for good, see ACHIEVEMENTS). Records is a
// different question — "have you ever done it BETTER THAN THE REAL PREMIER
// LEAGUE EVER HAS" — so it needs a progress bar rather than a checkmark, and
// a source (RECORDS, records.ts) that carries the real number to chase, not
// just a boolean.
/**
 * Every achievement, one list down the page (Mikey, 22 Oct 2026): no box that
 * scrolls on its own (RUL-UI-006), and the rarity only, never the XP. Shown in
 * the Stats page's Achievements tab and on the Achievements screen.
 */
export function AchievementList({ career, top }: { career: CareerState; top?: React.ReactNode }) {
  // The League look, or the frozen wall when lib/star/screenLooks.ts says "old" (1 Dec 2026).
  return wearsOld("stats") ? <AchievementWallOld career={career} top={top} /> : <AchievementWall career={career} top={top} />;
}

export function AchievementsScreen({ career, onBack, top }: { career: CareerState; onBack: () => void; /** Shown above the list — the unlock chain's first steps (UnlockChain.tsx). */ top?: React.ReactNode }) {
  const theme = clubTheme(career.player.club, career);
  return (
    <Screen glow={theme.glow}>
      <div className="w-full flex-1">
        <ScreenHeader title="Achievements" kicker="Your career" onBack={onBack} />
        <AchievementList career={career} top={top} />
      </div>
    </Screen>
  );
}

// ---------- TROPHIES ----------

/** The Trophy Cabinet screen. Its contents are TrophyCabinet.tsx, which Stats
 *  also shows under its "Trophies" chip (navigation round 1). */
export function TrophiesScreen({ trophies, onBack, ballonDors, awards }: {
  trophies: Trophy[]; ballonDors: number; onBack: () => void;
  awards?: { kind: string }[];
}) {
  return (
    <Screen glow="#d4a017">
      <div className="w-full flex-1">
        <ScreenHeader title="Trophy Cabinet" kicker="Your honours" onBack={onBack} />
        <TrophyCabinet trophies={trophies} ballonDors={ballonDors} awards={awards} />
      </div>
    </Screen>
  );
}

// ---------- REPUTATION ----------

/** Same traffic-light bar LifeScreen.tsx's RelationshipRow uses, read-only —
 *  nothing here is a minigame to play. See lib/star/reputation.ts's file
 *  note for what actually moves each of these right now. */
function ReputationRow({ label, value, icon, blurb }: { label: string; value: number; icon: string; blurb: string }) {
  const on = useLater(250);
  return (
    <div className="mb-2 last:mb-0">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg kit-row flex items-center justify-center text-xl">{icon}</div>
        <div className="relative flex-1">
          <StatBar value={on ? value : 0} className="h-9" />
          <div className="absolute inset-0 flex items-center justify-center" style={{ textShadow: "0 1px 3px rgba(0,0,0,.8)" }}>
            <span className="font-black text-white text-sm">{label}</span>
            <span className="ml-2 font-black text-white text-xs bg-black/50 rounded-full px-2 tabular-nums">{value}</span>
          </div>
        </div>
      </div>
      <div className="mt-1 ml-11 text-[9px] font-semibold text-white/90">{blurb}</div>
    </div>
  );
}

export function ReputationScreen({ career, onBack }: { career: CareerState; onBack: () => void }) {
  const rep = career.reputation;
  const fame = fameOf(career);
  const level = fameLevel(fame);
  const next = nextFameLevel(fame);
  const earned = Math.round(career.fame);
  const fromOwned = Math.max(0, fame - earned);
  const repUnlocks: { min: number; text: string }[] = [
    { min: 0, text: "Buy shares in clubs — votes lean your way more as this rises" },
    { min: REPUTATION_RECOMMEND_MIN, text: "Club boards take your recommendations seriously" },
    { min: REPUTATION_PROPOSE_RULES_MIN, text: "Propose Rule Book changes (influence also needed)" },
    { min: REPUTATION_PRESIDENCY_MIN, text: "Stand for president of the FA, UEFA, FIFA or CONMEBOL" },
  ];
  const theme = clubTheme(career.player.club, career);
  return (
    <Screen glow={theme.glow}>
      <div className="w-full flex-1 space-y-3">
        <ScreenHeader title="Fame & Reputation" kicker="Your standing" onBack={onBack} />

        <div className="kit-card kit-rise p-3" style={{ boxShadow: "inset 0 0 0 1px rgba(251,191,36,.35), 0 10px 24px -12px rgba(0,0,0,.8)" }}>
          <ReputationRow label={`Fame · ${level.name}`} value={fame} icon="⭐"
            blurb="How many people know your name. Earned from big moments — promotions, trophies, awards, the Golden Ball — plus what you own. Playing well alone earns none." />
          <div className="mt-2 text-[11px] font-bold text-white">
            {earned} earned + {fromOwned} from what you own
            {next ? ` · ${next.min - fame} to ${next.name}` : " · maxed"}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-[9px] font-black text-white">
            {FAME_LEVELS.map(l => (
              <div key={l.name} className={`rounded-md px-1.5 py-1 text-center ${fame >= l.min ? "bg-gradient-to-b from-yellow-300 to-amber-500 text-gray-950" : "kit-row"}`}>
                {l.name} {l.min}+
              </div>
            ))}
          </div>
        </div>

        <div className="kit-card kit-rise p-3" style={{ animationDelay: "90ms", boxShadow: "inset 0 0 0 1px rgba(52,211,153,.35), 0 10px 24px -12px rgba(0,0,0,.8)" }}>
          <ReputationRow label={`Reputation · ${reputationLabel(rep)}`} value={rep} icon="🤝"
            blurb="Whether the people who run football trust you. Up with trophies, clean seasons and good causes; down with scandals, overruling votes and merging clubs." />
          <div className="mt-2 space-y-1">
            {repUnlocks.map(u => (
              <div key={u.min} className="flex items-center gap-2 text-[11px] font-bold text-white">
                <span className={`w-9 shrink-0 rounded-md text-center text-[10px] font-black ${rep >= u.min ? "bg-gradient-to-b from-emerald-300 to-emerald-500 text-gray-950" : "kit-row text-white"}`}>{u.min}+</span>
                <span>{u.text}</span>
              </div>
            ))}
          </div>
        </div>

        {(career.fameNews?.length ?? 0) > 0 && (
          <div className="kit-card kit-rise p-3" style={{ animationDelay: "180ms" }}>
            <div className="text-[10px] font-black uppercase tracking-widest text-white/70 mb-1.5">Last season</div>
            {career.fameNews!.map((line, i) => (
              <div key={i} className="text-[11px] font-bold text-white">{line}</div>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}

// ---------- CONTRACT RENEWAL (higher-or-lower) ----------
export function ContractRenewal({ career, offerReason, onComplete }: {
  career: CareerState;
  offerReason?: "form" | "star" | "league";
  onComplete: (newContract: CareerState["contract"] | null) => void;
}) {
  const [phase, setPhase] = useState<"intro" | "playing">("intro");
  const [current, setCurrent] = useState(7);
  const [next, setNext] = useState<number | null>(null);
  const [rounds, setRounds] = useState(0);
  const [wins, setWins] = useState(0);
  // Once a guess is wrong, the game is over for real — see `guess` below.
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState("");
  // The juice: a right guess bursts and floats the raise, a wrong one shakes
  // the offer, and signing stamps it before handing it over.
  const [wonAt, fireWon] = useTrigger();
  const [lostAt, fireLost] = useTrigger();
  const [signed, setSigned] = useState(false);
  const theme = clubTheme(career.player.club, career);

  // Requested directly: "it doesn't matter how long you have left on your
  // contract... the club should be more keen to discuss... if you're
  // performing really well... if you haven't improved that much, they'll
  // probably just reject the renewal approach." The old "final year only"
  // gate is gone — you can ask any time — but asking is no longer a free
  // guarantee of a conversation either. A club-initiated offer (offerReason
  // set) is, by definition, already willing; a player-initiated ask has to
  // clear the same real bar `checkForContractOffer`'s own proactive offer
  // does (see careerFlow.ts's `willingToRenegotiate`).
  // A deal that has run out is always talked about: a club that did not want
  // you let you go in the summer window, before this screen (relegationOffers.ts mustMove).
  const runOut = career.contract.seasonsRemaining <= 0;
  const willing = !!offerReason || runOut || willingToRenegotiate(career);

  // Draw a card that is never equal to the current one — a true higher-or-lower has
  // no ties, so a 6 can't be followed by another 6.
  const drawDifferent = (from: number) => {
    let n = 1 + Math.floor(Math.random() * 13);
    while (n === from) n = 1 + Math.floor(Math.random() * 13);
    return n;
  };

  const startCard = () => {
    setPhase("playing");
    setCurrent(3 + Math.floor(Math.random() * 8));
    setNext(null);
    setRounds(0);
    setWins(0);
    setLocked(false);
    setMessage("");
  };

  // The club's first offer comes from your season and its own pay (lib/star/renewal.ts, Everything Left N4). The cards
  // are a small extra on top: every right guess raises it, take it whenever you like. The first wrong one ends the
  // talks on that first offer: never less than it, so never a pay cut. Five right is the most they will go.
  const guess = (higher: boolean) => {
    if (locked) return;
    const n = drawDifferent(current);
    setNext(n);
    setRounds((r) => r + 1);
    const correct = higher ? n > current : n < current;
    setTimeout(() => {
      if (correct) {
        setWins((w) => w + 1);
        fireWon();
        setMessage(wins + 1 >= CARD_MAX ? "✓ Right again. That's the most they'll pay." : "✓ Right. Sign it, or push again.");
      } else {
        setLocked(true);
        fireLost();
        setMessage("✗ Wrong. Back to their first offer.");
      }
      setCurrent(n);
      setNext(null);
    }, 900);
  };

  const first = openingWage(career, !!offerReason);
  const offeredWage = wageAfterCards(career, first, wins, locked);
  const terms = renewalTerms(career, offeredWage);
  const done = locked || wins >= CARD_MAX || !canPushFor(career, offeredWage);
  // The clauses come with the first offer and only grow with the wage: what you read is what you sign.
  const clauses = rescaleClauses(offerClauses(career, first, mulberry32(career.season * 71 + 13)), first, offeredWage);
  const extras = clauseSummary({ ...career.contract, appearanceFee: undefined, loyaltyBonus: undefined, releaseClause: undefined, ...clauses });
  const { goals, assists, appearances, totalRating, ratingCount } = career.seasonStats;
  const yourSeason = !appearances ? "Just starting"
    : goals + assists > 0 ? `${goals} goal${goals === 1 ? "" : "s"}, ${assists} assist${assists === 1 ? "" : "s"} in ${appearances}`
    : `${(totalRating / Math.max(1, ratingCount)).toFixed(1)} average in ${appearances}`;
  const perWeek = (n: number) => `${MONEY_SIGN}${formatMoneyPrecise(n)}`;

  const finalise = () => {
    const newContract: CareerState["contract"] = {
      club: career.contract.club,
      ...terms,
      seasonsRemaining: 3,
      signedSeason: career.season,
      // Signed with a season still to finish: the three years start after it. A deal that ran out is signed in
      // the first week of the new season, so that season is year one (Q12).
      ...(runOut ? {} : { countsAfter: career.season }),
      ...clauses,
    };
    // Signed: straight on to the next screen (Harry, 14 Oct 2026: "If I click
    // on something, it should just go straight in"). It used to hold 1.3 s
    // for a stamp and confetti first.
    if (signed) return;
    setSigned(true);
    onComplete(newContract);
  };

  return (
    <Screen glow={theme.glow} center>
      <div className="relative w-full">
        {signed && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
            <Burst colors={[theme.shirt, theme.trim, "#fde047", "#ffffff"]} count={30} spread={1.4} />
            <div className="kit-stamp rounded-xl border-4 border-emerald-400 bg-emerald-950/85 px-5 py-2 text-3xl font-black uppercase tracking-widest text-emerald-300" style={{ boxShadow: "0 0 40px rgba(52,211,153,.5)" }}>Signed</div>
          </div>
        )}
        <div className="text-center mb-3">
          <div className="text-[10px] font-black uppercase tracking-[0.24em] text-yellow-300">Contract Renewal</div>
          <div className="text-[20px] font-black uppercase text-white">{career.contract.club}</div>
        </div>

        {phase === "intro" && !willing && (
          <div className="kit-card kit-rise p-4 text-center">
            <div className="mb-1 text-[17px] font-black text-white">{signedThisSeason(career) ? "You signed this season" : "Not right now"}</div>
            <div className="mb-4 text-[13px] leading-snug text-white/85">
              {signedThisSeason(career) ? "The club talks money once a season. Ask again next season." : "Have a run of good games, or get your star rating up, and they'll talk."}
            </div>
            <PressButton variant="primary" onClick={() => onComplete(null)} className="w-full">Back</PressButton>
          </div>
        )}

        {phase === "intro" && willing && (
          <div className="kit-card p-4" data-renewal-offer={first}>
            {(offerReason || runOut) && (
              <div className="mb-3 text-center text-[15px] font-black text-emerald-300">{offerReason === "form" ? "You're flying" : offerReason === "star" ? "You've got better" : offerReason === "league" ? "Your pay is behind this league" : "Your contract has run out"}</div>
            )}
            <div className="kit-row grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl px-2 py-4 text-center">
              <div>
                <div className="text-[12px] font-bold text-white/75">You earn</div>
                <div className="sk-num text-[28px] font-black leading-tight text-white">{perWeek(career.contract.wage)}</div>
                <div className="text-[12px] text-white/75">a week</div>
              </div>
              <div aria-hidden className="text-2xl font-black text-white/60">→</div>
              <div>
                <div className="text-[12px] font-bold text-white/75">They offer</div>
                <div className="sk-num text-[40px] font-black leading-none text-emerald-300">{perWeek(first)}</div>
                <div className="text-[12px] text-white/75">a week</div>
              </div>
            </div>
            <div className="kit-row mt-3 space-y-1.5 rounded-xl p-3 text-[13px]">
              <div className="flex justify-between gap-2"><span>Your season</span><span className="font-black text-white">{yourSeason}</span></div>
              <div className="flex justify-between gap-2"><span>For each goal</span><span className="font-black text-yellow-300">{perWeek(terms.goalBonus)}</span></div>
              <div className="flex justify-between gap-2"><span>For each assist</span><span className="font-black text-yellow-300">{perWeek(terms.assistBonus)}</span></div>
              <div className="flex justify-between gap-2"><span>Length</span><span className="font-black text-white">3 seasons</span></div>
              {extras.map((x) => (
                <div key={x.label} className="flex justify-between gap-2"><span>{x.label}</span><span className="font-black text-white">{x.amount}</span></div>
              ))}
            </div>
            <PressButton variant="primary" pulse onClick={finalise} disabled={signed} className="mt-3 w-full normal-case">Sign for {perWeek(first)} →</PressButton>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {/* No deal at all is not a choice: turning talks down on a deal that ran out signs one more season as it was. */}
              <PressButton variant="secondary" onClick={() => onComplete(runOut ? { ...career.contract, seasonsRemaining: 1 } : null)} className="normal-case">
                {runOut ? "1 season, same pay" : offerReason ? "Decline" : "Not now"}
              </PressButton>
              {canPushFor(career, first)
                ? <PressButton variant="secondary" onClick={startCard} className="normal-case">Push for more</PressButton>
                : <div className="grid place-items-center text-center text-[12px] font-bold leading-tight text-white/80">The most they can pay</div>}
            </div>
          </div>
        )}

        {phase === "playing" && (
          <div className="kit-card p-4 text-center">
            <div className="mb-3 text-[13px] font-bold text-white/85">Is the next card higher or lower?</div>
            <div className="flex justify-center gap-3 items-center mb-4">
              <CardBig value={current} />
              <div className="text-xl text-white/60">→</div>
              <CardBig value={next ?? "?"} />
            </div>
            {message && (
              <div key={message + rounds} className={`kit-rise mb-3 font-black text-sm leading-snug ${message.startsWith("✓") ? "text-emerald-300" : "text-red-400"}`}>{message}</div>
            )}

            {/* The live offer, after every guess, so the choice to stop or push is made on the real number. */}
            <div key={lostAt} className={`relative kit-row rounded-xl p-3 mb-3 text-center ${lostAt ? "kit-shake-x" : ""}`}>
              <Burst trigger={wonAt} colors={["#34d399", "#fde047", "#ffffff"]} count={16} spread={0.7} className="left-1/2 top-1/2" round />
              <FloatText trigger={wonAt} text={`+${Math.round(CARD_RAISE * 100)}%`} color="#34d399" className="left-3/4 top-2" size={15} />
              <div className="text-[12px] font-bold text-white/75">{done ? "Their final offer" : "On the table"}</div>
              <div className="sk-num text-[34px] font-black leading-tight text-emerald-300">{perWeek(offeredWage)}</div>
              <div className="text-[12px] text-white/75">a week</div>
              <div className="mt-2 flex justify-center gap-1.5" aria-label={`${wins} right of ${CARD_MAX}`}>
                {Array.from({ length: CARD_MAX }, (_, i) => (
                  <span key={i} className={`grid h-6 w-9 place-items-center rounded text-[10px] font-black ${locked ? "bg-white/10 text-white/45" : i < wins ? "bg-emerald-400 text-emerald-950" : "bg-white/10 text-white/70"}`} style={{ textShadow: "none" }}>+{Math.round(CARD_RAISE * 100)}%</span>
                ))}
              </div>
            </div>

            {!done ? (
              <>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <PressButton variant="danger" onClick={() => guess(false)} disabled={next !== null || signed}>▼ Lower</PressButton>
                  <PressButton variant="primary" onClick={() => guess(true)} disabled={next !== null || signed}>▲ Higher</PressButton>
                </div>
                <PressButton variant="secondary" onClick={finalise} disabled={next !== null || signed} className="w-full normal-case">
                  Sign for {perWeek(offeredWage)} →
                </PressButton>
              </>
            ) : (
              <PressButton variant="primary" pulse onClick={finalise} disabled={signed} className="w-full normal-case">Sign for {perWeek(offeredWage)} →</PressButton>
            )}
          </div>
        )}
      </div>
    </Screen>
  );
}

function CardBig({ value }: { value: number | string }) {
  const isNum = typeof value === "number";
  const display = isNum ? (value === 1 ? "A" : value === 11 ? "J" : value === 12 ? "Q" : value === 13 ? "K" : value) : value;
  return (
    <div
      key={String(value)}
      className={`kit-flip-in w-20 h-28 rounded-xl flex items-center justify-center ${isNum ? "bg-gradient-to-b from-white to-slate-200" : "bg-gradient-to-b from-slate-600 to-slate-800"}`}
      style={{ boxShadow: "inset 0 -3px 0 rgba(0,0,0,.15), inset 0 0 0 2px rgba(255,255,255,.35), 0 10px 20px -8px rgba(0,0,0,.9)" }}
    >
      <div className={`text-4xl font-black ${isNum ? "text-black" : "text-white/75"}`}>{display}</div>
    </div>
  );
}

function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="#fbbf24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
