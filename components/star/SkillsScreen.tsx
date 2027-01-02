"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import type { CareerState, Skills } from "@/lib/star/types";
import { MAX_STARS, SKILL_TOP, starsOf, totalStars } from "@/lib/star/trainingLevels";
import { trainingLeft, TRAINING_SESSIONS_PER_WEEK } from "@/lib/star/week";
import { getTuning } from "@/lib/star/tuningStore";
import { ClubCard, Glow, Pop, Shine, Shake, Burst, FloatText, rgba, tint, useClubTheme } from "./ui";
import { CardTitle, DeltaBar, useSeen, seenScope } from "./screenKit";
import { mechanicOpen, mechanicDef } from "@/lib/star/mechanics";
import { wearsOld } from "@/lib/star/screenLooks";
import { shownSkill } from "@/lib/star/rating";
import SkillsScreenOld from "./legacy-ui-2026-12/SkillsScreen";
import LunchCard from "./LunchCard";

const MovesPage = dynamic(() => import("./MovesPage"), { ssr: false });

/**
 * TRAINING, IN THE LEAGUE PAGE'S LOOK (Mikey, 1 Dec 2026: "training: concept
 * A"). The flat green pitch backdrop is gone (page.tsx no longer wraps this
 * page in PitchScope): it sits on the same stadium as the League. The week's
 * sessions are a header card like the League's; the six skills are rows of one
 * glass panel, each keeping its colour, bar, number, stars and the reward
 * animation. The drills themselves (the level pages) are not changed and stay
 * green. The page as it was is frozen in legacy-ui-2026-12/SkillsScreen.tsx;
 * lib/star/screenLooks.ts ("training") flips it back.
 *
 * TRAINING — one card per skill.
 *
 * Reskinned 28 Sep 2026 to the home screen's look (Harry: "that can
 * animation is elite, we need stuff like that all over"). Each skill is a
 * card in its own colour with a glossy bar. Training happens on another
 * screen, so when you come back with a skill that went up, its card plays
 * the can's reward: the bar glides up with a shine, "+1" floats off the end
 * of it with a few sparks, the number pops and a sweep crosses the card. The
 * stars do the same ("+★2") when a level earned stars but not yet a point.
 * Every number that was here still is (Harry: never hide numbers).
 */

interface Props {
  career: CareerState;
  onTrain: (skill: keyof Skills) => void;
  /** The 3D gym (components/star/Gym3D.tsx), opened from here while it is tested (Harry, 28 Nov 2026). */
  onGym?: () => void;
  /** The drive to training (only while its setting is on, lib/star/drive3d/careerFlag.ts): the same drive as the garden's gate. */
  onDrive?: () => void;
  /** Lunch (the food hall's phone card, lib/star/life/lunch.ts) changes the career: shown only when given. */
  onCareer?: (c: CareerState) => void;
}

const SKILL_LABELS: [keyof Skills, string, string, string][] = [
  ["pace", "Pace", "⚡", "Faster dribbles, more runs into space, quicker Touch Mode chase"],
  ["power", "Power", "💪", "Long shots and stronger crosses"],
  ["technique", "Technique", "🎯", "Ball control, curl, precise strikes"],
  ["vision", "Vision", "👁️", "More team-mates to pass to in every chance"],
  ["freeKick", "Free Kick", "🎪", "Free kicks, corners and penalties — and how many are yours"],
  ["aerial", "Aerial & Acrobatics", "🤸", "Headers and volleys"],
];

/** Each skill's own colour: the bar, the card's wash, the reward. */
const SKILL_COLOR: Record<keyof Skills, [string, string]> = {
  pace: ["#facc15", "#fef08a"],
  power: ["#f97316", "#fdba74"],
  technique: ["#38bdf8", "#a5f3fc"],
  vision: ["#a78bfa", "#ddd6fe"],
  freeKick: ["#f472b6", "#fbcfe8"],
  aerial: ["#2dd4bf", "#99f6e4"],
};

const ENERGY_COST = getTuning("energy.trainingCost");


/** The page: the League look, or its frozen original when lib/star/screenLooks.ts says "old". */
export default function SkillsScreen(props: Props) {
  return wearsOld("training") ? <SkillsScreenOld {...props} /> : <SkillsScreenNew {...props} />;
}

function SkillsScreenNew({ career, onTrain, onGym, onDrive, onCareer }: Props) {
  const left = trainingLeft(career);
  const { glow } = useClubTheme(career);
  const scope = seenScope(career);
  // Tapping a skill with the week's sessions used up says so, plainly, rather
  // than the card sitting there greyed out (Harry, 30 Sep 2026: "as you click
  // on a training, it should say you have no more sessions this week").
  const [noMore, setNoMore] = useState(false);
  const [moves, setMoves] = useState(false);
  return (
    <div className="mt-2 space-y-2">
      {/* The week's sessions, in the League's header card: charge cells, no "1 of 2" sentence
          (Harry, 30 Sep 2026: "it should be only seen through energy"). The rule is unchanged:
          2 a week, back after Saturday. */}
      <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: rgba(glow, 0.28), boxShadow: `inset 0 0 0 1px ${rgba(glow, 0.7)}` }}>
        <span className="flex items-center gap-2">
          <span className="text-[17px]">⚡</span>
          <span className="text-[15px] font-black text-white">Training</span>
        </span>
        <div data-tour="sessions" className="flex items-center gap-1.5" aria-label={`${left} training session${left === 1 ? "" : "s"} left this week`}>
          {Array.from({ length: TRAINING_SESSIONS_PER_WEEK }, (_, i) => (
            <SessionCell key={i} full={i < left} />
          ))}
        </div>
      </div>
      {left <= 0 && <div className="px-1 text-center text-[12px] font-bold text-white">No more sessions this week</div>}
      {noMore && <NoMoreSessions onClose={() => setNoMore(false)} />}

      {/* The "Set-piece duty" card (penalty and free-kick numbers) is gone
          (Harry, 1 Oct 2026, P4, P78): the manager tells you once, in a
          conversation, when you become the taker (lib/star/setPieceTalk.ts). */}

      <ClubCard glow={glow} className="overflow-hidden">
      {SKILL_LABELS.map(([key, label, icon, desc], n) => {
        // Headers and volleys are out of the game for now (Mikey, 30 Nov
        // 2026), so the Aerial drill is not shown at all.
        if (key === "aerial" && mechanicDef("aerial").paused) return null;
        // A new career's Aerial drill opens with headers and volleys, after
        // game 3 (lib/star/mechanics.ts).
        const shut = key === "aerial" && !mechanicOpen(career, "aerial");
        return (
        <SkillCard
          key={key}
          first={n === 0}
          skill={key}
          label={label}
          icon={icon}
          desc={shut ? `Opens ${mechanicDef("aerial").when.toLowerCase()}` : desc}
          value={shownSkill(career.skills[key])}
          stars={totalStars(starsOf(career, key))}
          canTrain={!shut && career.energy >= ENERGY_COST && career.skills[key] < SKILL_TOP && left > 0}
          // Out of sessions, the row still answers a tap — with the pop-up.
          outOfSessions={left <= 0}
          onTrain={() => (shut ? undefined : left <= 0 ? setNoMore(true) : onTrain(key))}
          scope={scope}
        />
        );
      })}
      </ClubCard>

      {/* The drills come first: they are what the page is for. With the gym and
          a 510 px lunch card above them, only one of the five skills was on the
          first screen (25 Dec 2026). */}
      {mechanicOpen(career, "dribble") && <MovesCard onOpen={() => setMoves(true)} />}
      {moves && <MovesPage technique={career.skills.technique} onClose={() => setMoves(false)} />}
      {onGym && <GymCard onOpen={onGym} />}
      {onDrive && <DriveCard onOpen={onDrive} />}
      {onCareer && <LunchCard career={career} onCareer={onCareer} folded />}
    </div>
  );
}

/** Every skill you can draw while you run with the ball, and the ones still to earn (Harry, 2 Jan 2027: the new dribble is in matches). */
function MovesCard({ onOpen }: { onOpen: () => void }) {
  const c1 = SKILL_COLOR.technique[0];
  return (
    <button
      onClick={onOpen}
      data-moves-card
      className="kib-press relative block w-full overflow-hidden rounded-2xl p-3 text-left"
      style={{
        background: `radial-gradient(120% 140% at 0% 0%, ${rgba(c1, 0.3)} 0%, transparent 55%), var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.92), rgba(12,17,28,.96)))`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px ${rgba(c1, 0.32)}, 0 10px 24px -12px rgba(0,0,0,.8)`,
      }}
    >
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[22px]" style={{ background: rgba(c1, 0.3), boxShadow: `inset 0 0 0 1px ${rgba(c1, 0.5)}` }}>🪄</span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight text-white">Skill moves</div>
          <div className="mt-0.5 text-[11px] font-bold text-white/60">What to draw when you run with the ball</div>
        </div>
        <span className="shrink-0 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 px-3 py-1.5 text-[12px] font-black uppercase tracking-wide text-white">See them ›</span>
      </div>
    </button>
  );
}

/** The gym's door (Harry, 28 Nov 2026: "just make it that you can click into it from the training page"). */
function GymCard({ onOpen }: { onOpen: () => void }) {
  const c1 = "#f472b6";
  return (
    <button
      onClick={onOpen}
      data-tour="gym"
      data-gym-card
      className="kib-press relative block w-full overflow-hidden rounded-2xl p-3 text-left"
      style={{
        background: `radial-gradient(120% 140% at 0% 0%, ${rgba(c1, 0.3)} 0%, transparent 55%), var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.92), rgba(12,17,28,.96)))`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px ${rgba(c1, 0.32)}, 0 10px 24px -12px rgba(0,0,0,.8)`,
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center">
          <Glow color={c1} alpha={0.45} className="inset-0.5 blur-md" />
          <span
            className="relative grid h-11 w-11 place-items-center rounded-xl text-[22px]"
            style={{ background: `linear-gradient(180deg, ${rgba(c1, 0.35)}, ${rgba(tint(c1, -0.4), 0.35)})`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.25), inset 0 0 0 1px ${rgba(c1, 0.5)}` }}
          >
            🏋️
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight text-white">Gym</div>
          <div className="mt-0.5 text-[11px] font-bold text-white/60">Small, slow gains you keep</div>
        </div>
        <span className="shrink-0 rounded-full bg-gradient-to-b from-pink-400 to-pink-600 px-3 py-1.5 text-[12px] font-black uppercase tracking-wide text-white">Go in ›</span>
      </div>
    </button>
  );
}

/** The drive to training (Harry's drive setting on): your car, the street, then the compound. */
function DriveCard({ onOpen }: { onOpen: () => void }) {
  const c1 = "#38bdf8";
  return (
    <button
      onClick={onOpen}
      data-tour="drive"
      data-drive-card
      className="kib-press relative block w-full overflow-hidden rounded-2xl p-3 text-left"
      style={{
        background: `radial-gradient(120% 140% at 0% 0%, ${rgba(c1, 0.3)} 0%, transparent 55%), var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.92), rgba(12,17,28,.96)))`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.10), inset 0 0 0 1px ${rgba(c1, 0.32)}, 0 10px 24px -12px rgba(0,0,0,.8)`,
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center">
          <Glow color={c1} alpha={0.45} className="inset-0.5 blur-md" />
          <span
            className="relative grid h-11 w-11 place-items-center rounded-xl text-[22px]"
            style={{ background: `linear-gradient(180deg, ${rgba(c1, 0.35)}, ${rgba(tint(c1, -0.4), 0.35)})`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.25), inset 0 0 0 1px ${rgba(c1, 0.5)}` }}
          >
            🚗
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight text-white">Drive to training</div>
          <div className="mt-0.5 text-[11px] font-bold text-white/60">3D · your car to the training ground</div>
        </div>
        <span className="shrink-0 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 px-3 py-1.5 text-[12px] font-black uppercase tracking-wide text-white">Drive ›</span>
      </div>
    </button>
  );
}

/** One of the week's sessions: a charged cell with a bolt, or a spent one. */
function SessionCell({ full }: { full: boolean }) {
  return (
    <span
      className={`grid h-8 w-14 place-items-center rounded-lg text-[15px] ${full ? "bg-gradient-to-b from-emerald-300 to-emerald-500" : "bg-black/45"}`}
      style={full
        ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,.55), 0 0 12px rgba(52,211,153,.6)" }
        : { boxShadow: "inset 0 1px 3px rgba(0,0,0,.6), inset 0 0 0 1px rgba(255,255,255,.08)" }}
    >
      <span style={{ filter: full ? "drop-shadow(0 1px 0 rgba(0,0,0,.35))" : "grayscale(1) opacity(.35)" }}>⚡</span>
    </span>
  );
}

/** The pop-up for a tap with no sessions left. Final, one button. */
function NoMoreSessions({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 px-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="No more sessions this week">
      <div
        className="w-full max-w-xs rounded-2xl p-5 text-center"
        style={{ background: "var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.98), rgba(12,17,28,.98)))", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), inset 0 0 0 1px rgba(52,211,153,.35), 0 20px 40px -10px rgba(0,0,0,.9)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center gap-2">
          {Array.from({ length: TRAINING_SESSIONS_PER_WEEK }, (_, i) => <SessionCell key={i} full={false} />)}
        </div>
        <div className="mt-3 text-[19px] font-black leading-tight text-white">No more sessions this week</div>
        <div className="mt-1 text-[12.5px] font-bold text-white/75">You get 2 more after Saturday&apos;s match.</div>
        <button onClick={onClose} className="kib-press mt-4 min-h-[44px] w-full rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-[14px] font-black uppercase tracking-wide text-white">
          OK
        </button>
      </div>
    </div>
  );
}

function SkillCard({ skill, label, icon, desc, value, stars, canTrain, outOfSessions = false, onTrain, scope, first = false }: {
  first?: boolean; skill: keyof Skills; label: string; icon: string; desc: string;
  value: number; stars: number; canTrain: boolean; outOfSessions?: boolean; onTrain: () => void; scope: string;
}) {
  const [c1, c2] = SKILL_COLOR[skill];
  // Both remembered between visits: training happens on another screen.
  const val = useSeen(`${scope}:skill:${skill}`, value);
  const star = useSeen(`${scope}:stars:${skill}`, stars);
  const rose = val.delta > 0 && val.trigger > 0;
  const starsRose = star.delta > 0 && star.trigger > 0;
  // One reward per visit: a point if the skill rose, else the stars.
  const reward = rose ? val.trigger : starsRose ? star.trigger : 0;
  return (
    <button
      disabled={!canTrain && !outOfSessions}
      onClick={onTrain}
      data-tour={`skill-${skill}`}
      className={`kib-press relative block w-full overflow-hidden px-3 py-2.5 text-left disabled:opacity-60 ${first ? "" : "border-t border-white/10"}`}
      style={{ background: canTrain ? `linear-gradient(90deg, ${rgba(c1, 0.16)}, transparent 55%)` : undefined }}
    >
      {reward > 0 && <Shine trigger={reward} />}
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center">
          <Glow color={c1} alpha={canTrain ? 0.45 : 0.2} className="inset-0.5 blur-md" />
          <Shake trigger={reward} className="relative">
          <span
            className="relative grid h-11 w-11 place-items-center rounded-xl text-[22px]"
            style={{ background: `linear-gradient(180deg, ${rgba(c1, 0.35)}, ${rgba(tint(c1, -0.4), 0.35)})`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.25), inset 0 0 0 1px ${rgba(c1, 0.5)}` }}
          >
            {icon}
          </span>
          </Shake>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight text-white">{label}</div>
          {/* The name only; what it does is on the skill's own page (Mikey's playtest, 24 Oct 2026). */}
          <span className="sr-only">{desc}</span>
        </div>
        <div className="relative shrink-0 text-center">
          <div className="text-[24px] font-black leading-none tabular-nums" style={{ color: c2, textShadow: `0 0 12px ${rgba(c1, 0.7)}` }}>
            <Pop value={val.shown}>{val.shown}</Pop>
          </div>
          <div className="mt-0.5 text-[10px] font-black tabular-nums text-amber-300">
            ★ <Pop value={star.shown}>{star.shown}</Pop>/{MAX_STARS}
          </div>
          {!rose && starsRose && (
            <div className="pointer-events-none absolute inset-x-0 top-0">
              <Burst trigger={star.trigger} colors={["#fde047", "#ffffff", c1]} count={12} spread={0.4} round className="left-1/2 top-4" />
              <FloatText trigger={star.trigger} text={`+★${star.delta}`} color="#fde047" size={17} className="left-1/2 -top-4" style={{ color: "#fff", textShadow: "0 0 10px #facc15, 0 2px 4px rgba(0,0,0,.8)" }} />
            </div>
          )}
        </div>
      </div>
      {/* The skill out of 100: glides up on a gain, the can's juice on top. */}
      <div className="mt-2">
        <DeltaBar seen={val} colors={[c1, c2]} className="h-2.5" label={label.toUpperCase()} />
      </div>
    </button>
  );
}

export { ENERGY_COST as TRAINING_ENERGY_COST };
