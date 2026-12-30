"use client";

/**
 * THE END OF A CAREER — the two screens before the career overview.
 *
 * Leo, 5 Oct 2026: every career lasts CAREER_SEASONS (20) seasons
 * (lib/star/retirement.ts). "Before you choose whether to transfer or to stay
 * at your club, it should have a pop-up saying this is your final season
 * before retirement. End your career in the right way."
 *
 *   FinalSeasonNotice  after the Ballon d'Or night of season 19, before the
 *                      transfer window: next season is the last one.
 *   FinalWhistle       after the Ballon d'Or night of season 20: the career
 *                      is over. "Hang them up" opens the career overview.
 *
 * New UI only. The Old UI keeps its own (frozen) RetirementChoice screen.
 */
import { useMemo } from "react";
import type { CareerState } from "@/lib/star/types";
import { testimonialFor, retiringNow, CAREER_SEASONS } from "@/lib/star/retirement";
import { careerOverview } from "@/lib/star/careerOverview";
import { CLUB_SHORT_NAMES } from "@/lib/star/clubs";
import { kitsOf } from "@/lib/star/kits";
import { formatMoney, MONEY_SIGN } from "@/lib/star/money";
import ClubBadge from "./ClubBadge";
import { ScreenShell, BottomBar, BarButton, clubTheme, rgba } from "./ui";
import { HomePlayerFigure } from "./HomePlayer";
import { useLeoUpdate } from "@/lib/star/leoUpdate";
import { CareerPathButton } from "./life/CareerPathTree";

const short = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "");

/**
 * One square per season of the career, coloured by the club you played it
 * for; the last one white. A career's length, at a glance.
 */
function SeasonTrack({ career, played, endLabel }: { career: CareerState; played: number; endLabel?: string }) {
  // Retired early: the track ends where the career does.
  const cap = retiringNow(career) ? career.season : CAREER_SEASONS ?? Math.max(played + 1, 1);
  const calYears = useLeoUpdate("bugFixes"); // Leo's 24 Oct update: calendar season years
  const o = useMemo(() => careerOverview(career, { calendarYears: calYears }), [career, calYears]);
  const firstAge = o.seasons[0]?.age ?? career.player.age - (career.season - 1);
  return (
    <div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cap}, minmax(0, 1fr))` }}>
        {Array.from({ length: cap }, (_, k) => {
          const season = k + 1;
          const last = season === cap;
          const club = o.seasons[k]?.club;
          const done = season <= played;
          const colour = club ? clubTheme(club).glow : "rgba(255,255,255,.35)";
          return (
            <div
              key={season}
              title={`Season ${season}${club ? ` · ${club}` : ""}`}
                            style={{
                height: last ? 30 : 22,
                alignSelf: "end",
                // The last season is white whether or not it is played yet.
                background: last ? "#f4f6f8" : done ? colour : "rgba(255,255,255,.08)",
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)",
                opacity: done || last ? 1 : 0.6,
              }}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10.5px] font-black tabular-nums text-white/70">
        <span>Age {firstAge}</span>
        <span className="text-white">{endLabel ?? `Last season · age ${firstAge + cap - 1}`}</span>
      </div>
    </div>
  );
}

/** The picture both screens open on: the ground at night, two big words on the
 *  stand and your own player in front of them. The same cover as the news
 *  (BreakingNews.tsx); it replaced light rays and a gold shimmer (Harry,
 *  24 Dec 2026: "this could look less ai"). */
function Cover({ career, top, bottom }: { career: CareerState; top: string; bottom: string }) {
  const kit = kitsOf(career.player.club, career.clubKits?.[career.player.club]).home;
  const H = 330;
  return (
    <div className="relative -mx-4 overflow-hidden" style={{ height: 400 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/star/stadium-domestic.webp" alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 100%", filter: "brightness(1.15)" }} />
      <h1 className="sk-display absolute inset-x-0 top-4 text-center uppercase leading-[0.96] text-[#f4f6f8]" style={{ fontSize: "min(25vw, 104px)" }}>{top}<br />{bottom}</h1>
      <div className="absolute inset-x-0 bottom-0 flex justify-center">
        <HomePlayerFigure career={career} width={190} height={H} where="home" look="A2" kitShirt={kit.shirt} kitTrim={kit.trim} glow={kit.shirt} />
      </div>
    </div>
  );
}

/** After season 19's Ballon d'Or night: the next season is the last. */
export function FinalSeasonNotice({ career, onContinue }: { career: CareerState; onContinue: () => void }) {
  const glow = clubTheme(career.player.club).glow;
  const cap = CAREER_SEASONS ?? career.season + 1;
  return (
    <ScreenShell
      glow={glow}
      title=""
      bare
      tone="calm"
      bottomBar={(
        <BottomBar>
          <BarButton icon="›" label="Continue" onClick={onContinue} primary />
        </BottomBar>
      )}
    >
      <div className="px-1 pb-6" data-final-season-notice>
        <Cover career={career} top="One" bottom="more" />
        <p className="mt-4 text-[20px] font-bold leading-snug text-white">Next season is your last.</p>
        <p className="mt-1 text-[14.5px] font-semibold leading-snug text-white/85" data-final-season-why>
          Every career lasts {cap} seasons. When season {cap} ends, you retire.
        </p>
        <div className="mt-5"><SeasonTrack career={career} played={career.season} /></div>
        <div className="mt-5 flex items-center gap-2.5 text-[14px] font-semibold text-white">
          <ClubBadge club={career.player.club} kit={kitsOf(career.player.club).home} size={26} />
          <span>Stay at {short(career.player.club)}, or choose a club for the last one.</span>
        </div>
      </div>
    </ScreenShell>
  );
}

/** After the last season's Ballon d'Or night: the career is over. */
export function FinalWhistle({ career, onRetire }: { career: CareerState; onRetire: () => void }) {
  const glow = clubTheme(career.player.club).glow;
  const t = testimonialFor(career);
  const s = career.careerStats;
  const n = career.trophies.length;
  return (
    <ScreenShell
      glow={glow}
      title=""
      bare
      tone="calm"
      bottomBar={(
        <BottomBar>
          <BarButton label="Hang them up" onClick={onRetire} primary />
        </BottomBar>
      )}
    >
      <div className="px-1 pb-6" data-final-whistle>
        <Cover career={career} top="Full" bottom="time" />
        <p className="mt-4 text-[20px] font-bold leading-snug text-white">That was your last season.</p>
        {/* The verdict and the score wait for the front page, one tap on. */}
        <p className="mt-1 text-[14.5px] font-semibold leading-snug text-white/85">
          {s.appearances.toLocaleString("en-GB")} games, {s.goals.toLocaleString("en-GB")} goals and {n} troph{n === 1 ? "y" : "ies"} in {career.season} seasons.
        </p>
        <div className="mt-5"><SeasonTrack career={career} played={career.season} endLabel={`Age ${career.player.age}`} /></div>
        {t && (
          <div className="mt-5 flex items-center gap-2.5 px-3 py-2.5" style={{ background: rgba(clubTheme(t.club).glow, 0.3), boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)" }}>
            <ClubBadge club={t.club} kit={kitsOf(t.club).home} size={28} />
            <div className="min-w-0 flex-1 text-[14px] font-semibold text-white">{short(t.club)} put on a testimonial for you</div>
            <div className="sk-num shrink-0 text-[20px] leading-none text-white">{MONEY_SIGN}{formatMoney(t.payout)}</div>
          </div>
        )}
        {/* Job W (rule 6): your career's story path, only at the very end (stories are off in real careers for now). */}
        <CareerPathButton career={career} />
      </div>
    </ScreenShell>
  );
}
