"use client";
import type { CareerState, Skills } from "@/lib/star/types";
import { actionsLeft } from "@/lib/star/week";
import { formatMoney, formatWallet, MONEY_SIGN } from "@/lib/star/money";
import { leagueNameFor } from "@/lib/star/calendar";
import {
  placementLabel, youthAbility, youthLevelFor, readyForPromotion,
  PROMOTION_AT,
} from "@/lib/star/youth";
import { PressButton, SquareBar, useClubTheme } from "./ui";
import { Screen, ScreenHeader, SectionLabel } from "./ui/Screen";

/**
 * THE YOUTH TEAM.
 *
 * What a week here is made of, on one screen: the first team playing without
 * you, your own youth fixture, the three days of the week you can spend on
 * anything, and — the only thing that actually matters — how close the
 * manager is to taking you up.
 *
 * The meter is deliberately the biggest thing on the page. A youth spell
 * with no visible way out is the free-agent limbo with a better badge on it,
 * which is the exact thing this whole feature replaces.
 *
 * It is not the club dashboard with bits hidden, for the same reason
 * FreeAgentShell is not: the club dashboard is about being in a team, every
 * part of it assumes you are picked, and teaching it to pretend otherwise
 * would put an "unless he is in the youth team" guard on every future
 * feature.
 *
 * In the game's own look since 25 Dec 2026 (card K15).
 */
export default function YouthTeam({
  career, seasonOver, onPlayWeek, onTrain, onPromote, onLeague, onSettings, onHome,
}: {
  career: CareerState;
  /** Every one of the club's fixtures is played — there is no week left to
   *  be left out of, and the button becomes the way into the close season
   *  rather than into another youth match. */
  seasonOver?: boolean;
  /** Play this week's youth match — which also plays the first team's
   *  fixture without you and rolls the week over. */
  onPlayWeek: () => void;
  onTrain: (skill: keyof Skills) => void;
  /** Not shown: rest is automatic (Harry, 24 Dec 2026, RUL-UI-016). Kept so the page needs no change. */
  onRest?: () => void;
  /** Only offered once the meter is full. */
  onPromote: () => void;
  onLeague: () => void;
  onSettings: () => void;
  onHome?: () => void;
}) {
  const { glow } = useClubTheme(career);
  const p = career.placement;
  if (!p) return null;

  const left = actionsLeft(career);
  const ability = youthAbility(career.skills);
  const level = youthLevelFor(p.division);
  const ready = readyForPromotion(career);
  const last = p.last;
  const dropped = p.reason === "form";
  const drill = (label: string, icon: string, go: () => void) => (
    <PressButton key={label} variant="secondary" size="none" disabled={left <= 0} onClick={go}
      className="flex min-h-[48px] items-center gap-2 rounded-xl px-3 text-left text-[13px] font-black">
      <span aria-hidden className="text-[18px]">{icon}</span>{label}
    </PressButton>
  );

  return (
    <Screen glow={glow} className="max-w-sm px-3 py-3">
      <ScreenHeader
        kicker={`${p.club} · ${leagueNameFor(p.division)}`}
        title={placementLabel(career)}
        onBack={onHome}
        backLabel="Home"
        right={(
          <PressButton variant="secondary" size="none" onClick={onSettings} aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-xl text-[18px]">⚙️</PressButton>
        )}
      />

      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Money" value={`${MONEY_SIGN}${formatWallet(career.money)}`} />
        <Stat label="A week" value={`${MONEY_SIGN}${formatMoney(career.contract.wage)}`} />
        <Stat label="Sessions left" value={`${left}`} />
      </div>

      {/* How you got here: only on the way in. */}
      {p.apps === 0 && (
        <div className="kit-card mt-2.5 rounded-2xl p-3.5" style={{ boxShadow: "inset 0 0 0 1.5px rgba(251,191,36,.55)" }}>
          <div className="text-[15px] font-black text-amber-300">{dropped ? "You have been dropped" : "Your way in"}</div>
          <p className="mt-1 text-[13px] font-bold leading-snug text-white">
            {dropped
              ? "Play here every week and the manager'll have you back. It takes weeks, not seasons."
              : `Nobody offered you terms. ${p.club} took you in their youth team instead.`}
          </p>
        </div>
      )}

      {/* The only thing that matters: how close the first team is. */}
      <div className="kit-card mt-2.5 rounded-2xl p-3.5" data-youth-meter>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-black text-white">{dropped ? "Back to the first team" : "Into the first team"}</span>
          <span className="text-[20px] font-black tabular-nums text-emerald-300">{Math.round(p.progress)}%</span>
        </div>
        <div className="mt-2"><SquareBar value={(p.progress / PROMOTION_AT) * 100} colors={["#10b981", "#a3e635"]} className="h-4" animate /></div>
        {ready ? (
          <>
            <p className="mt-2.5 text-[13px] font-bold leading-snug text-white">The manager came down to watch. He didn&apos;t say much. You&apos;re with the first team.</p>
            <PressButton variant="primary" size="lg" pulse onClick={onPromote} className="mt-2.5 w-full">Join the first team</PressButton>
          </>
        ) : (
          <p className="mt-2 text-[13px] font-bold leading-snug text-white/90">
            {dropped ? "Every match moves it. Good ones move it more." : "Play well and it goes up. Play badly and it goes down."}
          </p>
        )}
      </div>

      {last && (
        <div className="kit-card mt-2.5 rounded-2xl p-3.5" data-youth-last>
          <SectionLabel>Last youth match</SectionLabel>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5 text-center">
            <Mini label="Score" value={`${last.scored}-${last.conceded}`} />
            <Mini label="Goals" value={`${last.goals}`} />
            <Mini label="Assists" value={`${last.assists}`} />
            <Mini label="Rating" value={last.rating.toFixed(1)} tone={last.rating >= 7 ? "text-emerald-300" : last.rating < 6 ? "text-red-300" : undefined} />
          </div>
          <p className="mt-2 text-[13px] font-bold leading-snug text-white">
            “{last.verdict}” <span className={last.progressDelta >= 0 ? "text-emerald-300" : "text-red-300"}>{last.progressDelta >= 0 ? "+" : ""}{Math.round(last.progressDelta)}%</span>
          </p>
        </div>
      )}

      <div className="kit-card mt-2.5 rounded-2xl p-3.5">
        <SectionLabel>You against this level</SectionLabel>
        <Gauge label="You" value={ability} colors={["#38bdf8", "#a5f3fc"]} />
        <Gauge label="Youth football here" value={level} colors={["#94a3b8", "#e2e8f0"]} />
      </div>

      <div className="kit-card mt-2.5 rounded-2xl p-3.5">
        <SectionLabel>Your week</SectionLabel>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {drill("Pace", "⚡", () => onTrain("pace"))}
          {drill("Power", "💥", () => onTrain("power"))}
          {drill("Technique", "🎯", () => onTrain("technique"))}
          {drill("Vision", "👁️", () => onTrain("vision"))}
          {drill("Free kicks", "🧱", () => onTrain("freeKick"))}
        </div>
        <PressButton variant="gold" size="lg" pulse={!ready} onClick={onPlayWeek} className="mt-3 w-full" data-youth-play>
          {seasonOver ? "The season is over →" : "Play the youth match →"}
        </PressButton>
        <p className="mt-2 text-center text-[12px] font-bold leading-snug text-white/85">
          {seasonOver ? "Nothing left to play this season." : "The first team play the same week, without you. You play yours."}
        </p>
      </div>

      {p.apps > 0 && (
        <div className="mt-2.5 text-center text-[12px] font-bold text-white/85">
          So far here: {p.apps} game{p.apps === 1 ? "" : "s"}, {p.goals} goal{p.goals === 1 ? "" : "s"}, {p.assists} assist{p.assists === 1 ? "" : "s"}
        </div>
      )}

      <PressButton variant="secondary" size="none" onClick={onLeague} className="mt-2.5 min-h-[48px] w-full rounded-xl text-[13px] font-black">
        How the first team are doing →
      </PressButton>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="kit-card rounded-xl px-2 py-2">
      <div className="text-[16px] font-black tabular-nums text-white">{value}</div>
      <div className="text-[11px] font-bold text-white/85">{label}</div>
    </div>
  );
}

function Mini({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="kit-row rounded-lg px-1 py-1.5">
      <div className={`text-[16px] font-black tabular-nums ${tone}`}>{value}</div>
      <div className="text-[11px] font-bold text-white/80">{label}</div>
    </div>
  );
}

function Gauge({ label, value, colors }: { label: string; value: number; colors: [string, string] }) {
  return (
    <div className="mt-2">
      <div className="mb-1 flex justify-between text-[12px] font-black text-white">
        <span>{label}</span>
        <span className="tabular-nums">{Math.round(value)}</span>
      </div>
      <SquareBar value={value} colors={colors} className="h-2.5" />
    </div>
  );
}
