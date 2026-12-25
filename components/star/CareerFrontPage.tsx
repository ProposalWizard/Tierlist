"use client";

/**
 * THE CAREER, AS A NEWSPAPER FRONT PAGE (Harry, 24 Dec 2026, on the glowing
 * score ring and six matching boxes: "this could look less ai").
 *
 * A real football object instead: the paper the morning after you retire. The
 * masthead is in your last club's colour, the photo is your own player at the
 * ground with what you won at your feet, the headline is the verdict and the
 * six numbers are the table every paper prints. No rings, rays, gold shimmer
 * or emoji. Numbers come from careerOverview.ts like the rest of the page.
 */
import { HomePlayerFigure } from "./HomePlayer";
import PlayerAvatar from "./PlayerAvatar";
import OurTrophy from "./menu/OurTrophy";
import ClubBadge from "./ClubBadge";
import { kitsOf } from "@/lib/star/kits";
import { luminance } from "@/lib/star/heroFigure";
import type { CareerState } from "@/lib/star/types";
import type { CareerOverviewData } from "@/lib/star/careerOverview";

const PAPER = "#f2ecdf", INK = "#17130e", RULE = "rgba(23,19,14,.28)";

/** Up to three things to stand beside you: the Golden Ball first, then what you won most (honours are in order of fame). */
function atYourFeet(o: CareerOverviewData): string[] {
  const cups = o.honours.map(h => h.competition).filter(n => n !== "Golden Ball");
  return [...(o.totals.ballonDors > 0 ? ["Golden Ball"] : []), ...cups].slice(0, 3);
}

export default function CareerFrontPage({ career, o, someoneElse = false }: {
  career: CareerState;
  o: CareerOverviewData;
  /** A shared career: never your own 3D player in somebody else's photo. */
  someoneElse?: boolean;
}) {
  const kit = kitsOf(o.finalClub, career.clubKits?.[o.finalClub]).home;
  const l = luminance(kit.shirt);
  const band = l > 0.82 ? (luminance(kit.trim) > 0.82 ? INK : kit.trim) : kit.shirt;
  const bandInk = luminance(band) > 0.45 ? INK : "#ffffff";
  const t = o.totals;
  const won = atYourFeet(o);
  const H = 268;
  const rows: [string, number][] = [
    ["Games", t.apps], ["Trophies", t.trophies],
    ["Goals", t.goals], ["Golden Balls", t.ballonDors],
    ["Assists", t.assists], ["Caps", t.caps],
  ];
  return (
    <article data-career-front-page className="mt-1 overflow-hidden" style={{ background: PAPER, color: INK, boxShadow: "0 14px 30px -12px rgba(0,0,0,.7)" }}>
      {/* the masthead */}
      <div className="flex items-center gap-2.5 px-3 py-2" style={{ background: band, color: bandInk }}>
        <ClubBadge club={o.finalClub} kit={kit} size={30} />
        <div className="sk-display flex-1 text-[25px] uppercase leading-none">Knowitball Sport</div>
        <div className="text-right text-[11px] font-bold leading-tight">{o.retired ? "Final edition" : "If it ended today"}<br />{o.years}</div>
      </div>

      <div className="px-3 pt-3">
        <h1 className="sk-display text-[46px] uppercase leading-[0.98]" style={{ color: INK, textWrap: "balance" }}>{o.verdict.title}</h1>
        <p className="mt-1.5 text-[14.5px] font-semibold leading-snug" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
          {o.name} {o.retired ? `retires at ${o.ageAtEnd}` : `is ${o.ageAtEnd}`}. {o.verdict.summary}
        </p>
      </div>

      {/* the photo */}
      <div className="relative mx-3 mt-3 overflow-hidden" style={{ height: H }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/star/stadium-domestic.webp" alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 100%", filter: "brightness(1.35) saturate(.8)" }} />
        <div className="absolute inset-x-0 bottom-1 flex items-end justify-center">
          <div className="shrink-0">
            {someoneElse
              ? <PlayerAvatar career={career} width={150} height={H - 14} ball={false} />
              : <HomePlayerFigure career={career} width={150} height={H - 14} where="home" look="A2" kitShirt={kit.shirt} kitTrim={kit.trim} glow={kit.shirt} />}
          </div>
          {won.map((n, i) => (
            <div key={n} className={i === 0 ? "-ml-2" : "-ml-1"}><OurTrophy name={n} height={i === 0 ? 92 : 74 - i * 6} /></div>
          ))}
        </div>
      </div>
      <p className="mx-3 mt-1 text-[11.5px] leading-snug" style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", color: "rgba(23,19,14,.8)" }}>
        {o.name}, {o.position}, {o.nation}, after {o.seasonsPlayed} season{o.seasonsPlayed === 1 ? "" : "s"}.
      </p>

      {/* the figures, set like a paper's table, and the score like its rating */}
      <div className="mx-3 mb-3 mt-3 flex gap-3 border-t-[3px] pt-2" style={{ borderColor: INK }}>
        <dl className="grid flex-1 grid-cols-2 gap-x-4">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-1 border-b py-1.5" style={{ borderColor: RULE }}>
              <dt className="whitespace-nowrap text-[12px] font-bold">{k}</dt>
              <dd className="sk-num text-[19px] leading-none tabular-nums">{v.toLocaleString("en-GB")}</dd>
            </div>
          ))}
        </dl>
        <div className="grid w-[74px] shrink-0 place-content-center text-center" style={{ background: INK, color: PAPER }} data-career-score>
          <div className="text-[11px] font-bold leading-none">Career</div>
          <div className="sk-num mt-1 text-[40px] leading-none tabular-nums">{Math.round(o.verdict.score)}</div>
          <div className="mt-1 text-[11px] font-bold leading-none">out of 100</div>
        </div>
      </div>
    </article>
  );
}
