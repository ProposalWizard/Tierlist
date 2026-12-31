"use client";
import { useLayoutEffect, useRef, useState } from "react";
import type { Matchday, SheetPlayer, TeamSheet } from "@/lib/star/teamsheet";
import type { LeagueResult } from "@/lib/star/types";
import { kitsFor, kitLabelOnDark, type Kit } from "@/lib/star/kits";
import { getFlagUrl } from "@/lib/nationalities";
import { shortClub } from "@/lib/star/media/grammar";
import { faceOrFake, DEFAULT_FAKE_FACE } from "@/lib/star/fakeFaces";
import ImageWithFallback from "@/components/ImageWithFallback";
import { PHOTO_FACES } from "@/lib/star/faceStyle";
import DrawnHeadChip from "./DrawnHeadChip";
import { place, across } from "@/lib/star/pitchLayout";
import ClubCrest from "./ClubCrest";
import { loadLineup, managerFor } from "@/lib/star/lineupStore";
import { PressButton, Shine, duelStyle, glowOf } from "./ui";
import { Screen } from "./ui/Screen";

/**
 * THE TEAM SHEETS.
 *
 * Both elevens, in their shapes, on one pitch — the home side at the top and
 * the away side at the bottom. Not the broadcast convention (which usually puts
 * the away side at the top); the club you actually support belongs where you
 * see it first, and you should not have to work out which colour is yours
 * before you can find yourself on the pitch.
 *
 * ── Why one pitch and not two ──
 *
 * Two pitches stacked is a scroll, and a scroll turns "who am I playing" into a
 * comparison you have to hold in your head. On one pitch a flat back four
 * against a back three is a fact you can see rather than something you have to
 * remember from the screen above.
 *
 * ── Kits ──
 *
 * `kitsFor` already decides who changes: the home side wears its own shirt and
 * the away side wears theirs unless the two clash. So the two teams on this
 * pitch are in the same colours they will be in when the match starts, and the
 * one screen where you might confuse them is the one that answers it.
 *
 * ── Asking to play somewhere else ──
 *
 * That choice lives on the dashboard now, not here — see PositionPicker. This
 * screen only draws whichever matchday it is handed; by the time you reach it
 * the decision is already made, which is one more reason it fits on one screen
 * without scrolling.
 */

interface Props {
  matchday: Matchday;
  /** "Sat 15 Aug", from the calendar. */
  date?: string;
  /** "Premier League · Matchday 3", or a cup round. */
  competition: string;
  /** One more line under the header's top row: the first leg's score before a second leg (M55). */
  note?: string;
  /** The day's weather and the home pitch (matchWeather.ts weatherWords), under the date. */
  weather?: { sky: string; pitch: string };
  /** The whole division's results so far, to read recent form off. See recentForm. */
  results?: LeagueResult[];
  /** A real kit a majority owner has actually put in place via the
   *  Boardroom's kit vote (clubPowers.ts) — checked before either side's
   *  real-world default. Optional so a caller with no career in hand (there
   *  is none left in this codebase, but the signature was public) still
   *  shows the real default kits rather than crashing. */
  clubKits?: Record<string, import("@/lib/star/kits").ClubKits>;
  onKickOff: () => void;
  onBack: () => void;
  /** Managers this career knows better than the Lineups page: your own
   *  club's `career.manager`. Home showed him while the team sheet showed the
   *  club sheet's real-world manager (playtest, 22 Oct 2026). */
  managers?: Record<string, string>;
  /** Sits in the top-right corner of the pitch, beside the home keeper: the
   *  line-up's "Play as" picker (LineupIntro.tsx). Harry, 2 Oct 2026, v0.24
   *  P1-51: it sat on top of the VS; "maybe just put it here", his cursor at
   *  the top of the pitch by the keeper. Outside the pitch's clipping box, so
   *  the list it opens can hang down over the pitch. */
  pitchCorner?: React.ReactNode;
  /** The same, in the top-LEFT corner (the boots warning, 5 Oct 2026). */
  pitchCornerLeft?: React.ReactNode;
  /** Small square buttons in the header's top-right corner, mirroring Back
   *  (the line-up's Sim and Settings). They used to float fixed on the
   *  right edge, over the away crest and the Play as pill (22 Oct 2026). */
  headerRight?: React.ReactNode;
}

/**
 * Where a man stands, once his half has been squeezed to half a pitch, and
 * the reflection that turns his side around to face the other way.
 *
 * `place`/`across` themselves — and the insets that decide how much of the
 * pitch box's height a half actually gets — now live in lib/star/pitchLayout.ts,
 * shared with tests/star/formationSpacing.mts. That split exists because
 * eleven rows squeezed into a fraction of the box's height is a real, tight
 * pixel budget: a chip is a face plus a name, both formations.ts's bands and
 * the insets below are tuned against exactly how much room that leaves, and
 * a test can check the two stay honest with each other in a way eyeballing
 * a screenshot can't.
 *
 * `place`'s result never crosses 0.5 for the top side or drops below it for
 * the bottom side — each side is clamped to its own half, which is the whole
 * point: a formation squeezed to fit its half must not spill into the other
 * one, however forward its most advanced man is meant to look. `across`
 * turns a formation around as the rotation about the centre spot it actually
 * is — flipping only y (what a naive mirror does) swaps every slot's left
 * and right instead, which shipped once and was reported as exactly that:
 * "Reinildo is a left back but the way it's showing it is actually showing
 * him as a right back."
 */

/**
 * A crisp black line around white (or amber) text, without a background box.
 *
 * `-webkit-text-stroke` alone is not enough — Firefox's support is recent
 * enough that a stack still running an older build gets no outline at all and
 * unreadable pale text over grass. Layered shadows in the four ordinal
 * directions plus a soft blur reads as a genuine outline everywhere, not just
 * in Chromium.
 */
const TEXT_OUTLINE = {
  textShadow:
    "-1px -1px 1.5px #000, 1px -1px 1.5px #000, -1px 1px 1.5px #000, 1px 1px 1.5px #000, 0 0 3px rgba(0,0,0,0.9)",
};

type Result = "W" | "D" | "L";

/**
 * A club's last five, read straight off the division's own results log.
 *
 * `career.results` is the whole division's history, week by week, so this
 * works identically for your own club and for whoever you are about to play —
 * there is no separate "opponent form" to fake, because the opponent has been
 * playing real, recorded matches all season too.
 *
 * Shortest first, most recent last — the same order the chips read left to
 * right. Fewer than five early in a season is not an error; it is simply how
 * many there have been.
 */
/** How far the Substitutes tab hangs below the pitch box: all of it (28 px
 *  button + its 1 px borders), so it never covers the bottom keeper. */
const SUBS_TAB_BELOW = 30;

function recentForm(club: string, results: LeagueResult[]): Result[] {
  return results
    .filter(r => r.home === club || r.away === club)
    .sort((a, b) => a.week - b.week)
    .slice(-5)
    .map((r): Result => {
      const home = r.home === club;
      const gf = home ? r.hs : r.as;
      const ga = home ? r.as : r.hs;
      return gf > ga ? "W" : gf === ga ? "D" : "L";
    });
}

const FORM_BG: Record<Result, string> = { W: "#16a34a", D: "#b98a1f", L: "#b91c1c" };

/** Enough of an XI to actually draw — see teamsheet.ts's sheetReady, the
 *  same bar this screen used to require of BOTH sides before showing itself
 *  at all. Checked per side now instead. */
function scouted(s: TeamSheet): boolean {
  return s.xi.length >= 9;
}

export default function VersusScreen({ matchday, date, weather, competition, note, results, clubKits, managers, onKickOff, onBack, pitchCorner, pitchCornerLeft, headerRight }: Props) {
  const { home, away } = matchday;
  const kits = kitsFor(home.club, away.club, clubKits?.[home.club], clubKits?.[away.club]);
  const [showSubs, setShowSubs] = useState(false);
  const yours = home.yours ? home : away;
  const homeScouted = scouted(home);
  const awayScouted = scouted(away);

  // "Premier League · Matchday 3" reads as two different pieces of information
  // — the competition, and where in it this fixture falls — so the second half
  // gets its own colour rather than running on in one flat line.
  const [compHead, ...compTailParts] = competition.split(" · ");
  const compTail = compTailParts.join(" · ");

  // ── The whole pitch fits above Kick Off (Harry, 2 Oct 2026) ──
  // The pitch box is a fixed 3 : 4.9 at the full width, about 598 px tall on
  // a 390 px phone. Under the header that ran past the Kick Off bar, which
  // sat on our own keeper (390x844: pitch bottom 812, button top 788). Now
  // the box keeps its shape but narrows until its bottom, and the
  // Substitutes tab hanging 16 px under it, end above the button.
  const pitchWrapRef = useRef<HTMLDivElement>(null);
  const kickRef = useRef<HTMLDivElement>(null);
  const [fitted, setFitted] = useState<{ w: number; full: number } | null>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const wrap = pitchWrapRef.current, kick = kickRef.current;
      const full = wrap?.parentElement?.clientWidth;
      if (!wrap || !kick || !full) return;
      const scrollTop = window.scrollY || 0;
      const top = wrap.getBoundingClientRect().top + scrollTop;
      const roomH = kick.getBoundingClientRect().top - top - SUBS_TAB_BELOW - 6;
      const w = Math.floor(Math.max(200, roomH * 3 / 4.9));
      setFitted(w < full ? { w, full } : null);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const pitchW = fitted?.w ?? null;
  // A narrower pitch packs its rows closer, so the faces shrink with it a
  // little (never below 78%); at near full width they stay the 34 px they
  // always were.
  const ratio = fitted ? fitted.w / fitted.full : 1;
  const chip = ratio >= 0.9 ? 34 : Math.round(34 * Math.max(0.78, ratio));

  return (
    <Screen glow={glowOf(kits.home.shirt, kits.home.trim)} tone={glowOf(kits.away.shirt, kits.away.trim)} className="max-w-md px-3 py-3">
      <div className="w-full">

        {/* ── The header ──
            Plain gradient panel, deliberately no glow/beam effects at all.
            Two earlier attempts at a floodlight look here (a wide gradient
            blob, then a thinner "corner streak" version) were BOTH reported
            directly as a stray white circle/oval behind the crests that
            "needs to go" — the second attempt still had this issue even
            after being verified against a render at one specific viewport
            width, meaning the effect wasn't robust across real device
            widths. Rather than guess at a third variant, the decorative
            glow is removed outright — a flat gradient can't produce a
            stray shape. Each team's own formation still sits directly
            under its own crest so the two can never drift out of line
            with each other. */}
        {/* The home screen's next-match card look: each side's colour
            washing in from its own edge (never a shape behind a crest — see
            the note above). */}
        <div
          className="kit-rise relative overflow-hidden rounded-t-2xl px-3 py-3"
          style={duelStyle(glowOf(kits.home.shirt, kits.home.trim), glowOf(kits.away.shirt, kits.away.trim))}
        >
          {/* Back sits in the header's corner, not on a row of its own above
              it: that row was 44 px the pitch needs to fit above Kick Off. */}
          <PressButton
            variant="secondary"
            size="sm"
            data-reach
            onClick={onBack}
            className="absolute left-2 top-2 z-10 normal-case tracking-normal"
          >
            ← Back
          </PressButton>
          {/* Never under Back. "National League South · Matchday 12" ran
              about 60 px under the button on a 390 px phone. The chip sits in
              the room to the right of Back and, when it is too long for one
              line, breaks between the competition and the round (two lines
              at most, never mid-name). */}
          {headerRight && <div data-header-right className="absolute right-2 top-2 z-10 flex gap-1">{headerRight}</div>}
          <div className={headerRight ? "px-[68px]" : "pl-[68px]"}>
            <div className={`relative mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-md border border-white/20 bg-white/[0.08] ${headerRight ? "px-2" : "px-3"} py-1 shadow-[0_2px_8px_rgba(0,0,0,0.35)]`}>
              {!headerRight && <BallIcon />}
              {/* Tighter beside the corner buttons, so most titles stay on one line and nothing below moves. */}
              <div className={`min-w-0 text-center text-[10px] font-black uppercase ${headerRight ? "tracking-[0.04em]" : "tracking-[0.18em]"} text-white/80`}>
                <span className="whitespace-nowrap">{compHead}</span>
                {compTail && <> <span className="whitespace-nowrap"><span className="text-white/30">·</span> <span className="text-amber-300">{compTail}</span></span></>}
              </div>
            </div>
          </div>

          {note && <div data-first-leg className="relative mt-2 text-center text-[13px] font-black leading-tight text-amber-300">{note}</div>}

          <div className="relative mt-2.5 grid grid-cols-[1fr_auto_1fr] items-start gap-2">
            <TeamHeader club={home.club} manager={managers?.[home.club]} kit={kits.home} formation={home.formation.name}
              form={recentForm(home.club, results ?? [])} scouted={homeScouted} />
            <div className="flex flex-col items-center gap-1 pt-3">
              <div
                className="kit-slam bg-gradient-to-b from-white to-white/50 bg-clip-text pr-0.5 text-[28px] font-black italic leading-none tracking-tighter text-transparent"
                style={{ animationDelay: "250ms", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.8))" }}
              >
                VS
              </div>
              {date && (
                <div className="flex items-center gap-1 whitespace-nowrap text-[10px] font-bold text-white/75">
                  <CalendarIcon />
                  {date}
                </div>
              )}
              {weather && (
                <div data-lineup-weather className="mt-1 whitespace-nowrap text-center leading-tight text-white">
                  <div className="text-[15px] font-black">{weather.sky}</div>
                  <div className="text-[12px] font-bold">{weather.pitch}</div>
                </div>
              )}
            </div>
            <TeamHeader club={away.club} manager={managers?.[away.club]} kit={kits.away} formation={away.formation.name}
              form={recentForm(away.club, results ?? [])} scouted={awayScouted} />
          </div>
        </div>

        {/* ── The pitch ──
            Home at the top, away at the bottom — see the file note on why.
            A side with no real squad behind it yet — a club this career has
            no full roster for — draws nothing here rather than a scattering
            of holes; UnscoutedHalf covers its half instead. Reported
            directly: "if you play against someone who doesn't have a team
            sheet... it should show something that says Unable to scout
            opponent's team" — this used to mean skipping the team-sheet
            screen entirely, for BOTH sides, the moment either one fell
            short.

            aspect-[3/4.9] and the chip's 34px face (below, in <Man>) are
            the same numbers this screen shipped with originally, restored —
            reported directly, twice, with before/after screenshots: first
            that an overlap fix had grown the box and shrunk the chip (25px
            face, aspect-[3/5]), needing a scroll to reach Kick Off; then,
            after a first attempt only split the difference (26px,
            aspect-[3/4.7]), that it still wasn't the original size and
            still didn't fit. The real fix was never the box or the chip —
            it was formations.ts's own bands, several of which had a back
            three's centre-back, a lone CDM, or a lone CAM sitting on the
            EXACT SAME x as the goalkeeper or the row above/below, turning
            a real diagonal gap into a pure vertical squeeze with nowhere
            to give. Spreading those specific slots off that shared
            centre-line (back3()'s own note, and the individual formations'
            comments below it) bought most of the clearance at the ORIGINAL
            chip size — the rest came from HALFWAY_INSET (pitchLayout.ts),
            once restoring the full chip exposed a squeeze this screen
            never had before: a lone, centred striker from each side,
            mirrored across the halfway line, close enough to collide with
            EACH OTHER once the chip grew back to size — invisible with the
            25/26px chip, and only found by actually rendering the fix and
            comparing it against a real opposing formation, not just
            re-running the existing same-side test. The header panel, the
            substitutes bar and Kick Off's own margins are still trimmed
            from the earlier pass too. */}
        <div className="relative">
        {/* Pinned to the full-width row, not the (maybe narrowed) pitch, so it
            never lands on the keeper's name when the pitch shrinks. */}
        {pitchCorner && <div data-pitch-corner className={`absolute z-20 ${fitted ? "-top-1 right-0" : "right-1.5 top-1.5"}`}>{pitchCorner}</div>}
        {pitchCornerLeft && <div data-pitch-corner-left className={`pointer-events-none absolute z-20 ${fitted ? "-top-1 left-0" : "left-1.5 top-1.5"}`}>{pitchCornerLeft}</div>}
        <div ref={pitchWrapRef} className="relative mx-auto" style={pitchW ? { width: pitchW } : undefined}>
          <div className="sk-versus-pitch relative aspect-[3/4.9] overflow-hidden rounded-b-xl border-x border-b border-white/15 bg-gradient-to-b from-[#1f7a3a] to-[#14552a]" style={{ boxShadow: "inset 0 0 50px rgba(0,0,0,.45)" }}>
            {/* Mown stripes as real alternating bands (not a near-invisible
                0.025-opacity tint) plus a soft center-lit vignette, so the
                grass itself reads as turf under floodlights rather than a
                flat fill. */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to bottom, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.05) 12.5%, rgba(0,0,0,0.05) 12.5%, rgba(0,0,0,0.05) 25%)",
              }}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: "radial-gradient(ellipse 70% 55% at 50% 50%, rgba(255,255,255,0.05), rgba(0,0,0,0.18) 100%)" }}
            />
            <PitchMarkings />

            {homeScouted
              ? home.xi.map((p, i) => <Man key={`h-${p.id}`} p={p} kit={kits.home} keeper={kits.keeper} bottom={false} index={i} chip={chip} />)
              : <UnscoutedHalf bottom={false} />}
            {awayScouted
              ? away.xi.map((p, i) => <Man key={`a-${p.id}`} p={p} kit={kits.away} keeper={kits.keeper} bottom index={i + 11} chip={chip} />)
              : <UnscoutedHalf bottom />}
          </div>

          {/* ── Substitutes ──
              A drawer docked to the pitch's own bottom edge rather than a
              panel that pushes Kick Off further down the page: pressing the
              button slides it up OVER the lower part of the pitch (bottom
              anchored, height growing) instead of adding height below it,
              and pressing it again collapses it straight back down to just
              the tab. */}
          {/* The tab hangs wholly BELOW the pitch (it used to overlap the
              bottom 13 px, over our own keeper); open, it still grows up
              over the pitch. */}
          <div style={{ bottom: -SUBS_TAB_BELOW }} className="absolute inset-x-0 z-10 overflow-hidden rounded-b-xl border border-white/15 bg-gray-950/95 shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.5)] backdrop-blur-sm">
            <button
              onClick={() => setShowSubs(s => !s)}
              className="flex h-[28px] w-full items-center justify-center gap-1.5 px-3 text-[11px] font-black uppercase tracking-widest text-white/80"
            >
              <span className={`text-white/40 ${showSubs ? "rotate-90" : ""}`}>›</span>
              Substitutes
              <span className="text-amber-300">+{yours.bench.length}</span>
            </button>
            <div
              className="grid grid-cols-2 gap-px overflow-y-auto border-t border-white/10 bg-white/10"
              style={{ maxHeight: showSubs ? "60vh" : "0px" }}
            >
              {homeScouted ? <Bench sheet={home} kit={kits.home} /> : <UnscoutedBench club={home.club} />}
              {awayScouted ? <Bench sheet={away} kit={kits.away} /> : <UnscoutedBench club={away.club} />}
            </div>
          </div>
        </div>
        </div>

        {/* The substitutes bar above is `position: absolute`, so it takes up
            no space of its own in this flow — the "Substitutes +9" tab
            (always visible, even collapsed) actually sits `-bottom-4` below
            the pitch, and a small `mt` here read as if that space were empty
            and sat Kick Off right on top of the tab. Reported directly, with
            a screenshot: the tab and the button were overlapping, both
            partly unpressable — fixed with `mt-12`. That overshot: the tab's
            OWN height doesn't add to the gap the way it first looked (the
            tab is bottom-anchored, so its already-visible bottom edge is
            just `-bottom-4` below the pitch, not its height further down
            again) — so `mt-12` cleared it by about 32px of dead space.
            Reported again, with a screenshot: "quite a big gap... we just
            need the whole kick off button available to click with nothing
            on top of it." `mt-6` clears the tab's actual bottom edge with a
            few pixels to spare and nothing more. */}
        {/* Always on screen (Harry, 1 Oct 2026, 14:43: "the kickoff should
            always be visible"): fixed to the bottom of the window while the
            pitch scrolls under it (position: sticky is switched off on this
            page by the global overflow-x rule, so it is fixed), so no phone size ever has to scroll for it.
            Before: 138 px of scrolling on a 390x844 phone, 291 on a 375x667. */}
        {/* Kept as a gap in the page so the pitch scrolls clear of the bar. */}
        <div aria-hidden className="h-[76px]" />
        <div
          className="fixed inset-x-0 bottom-0 z-30 pt-2"
          style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))", background: "linear-gradient(to top, #05070d 62%, rgba(5,7,13,0))" }}
        >
          <div ref={kickRef} className="mx-auto w-full max-w-md px-3">
            <PressButton
              variant="primary"
              size="none"
              pulse
              onClick={onKickOff}
              className="relative w-full overflow-hidden rounded-xl py-2.5 text-base font-black uppercase tracking-widest"
            >
              <Shine loop every={3.5} />
              Kick Off
            </PressButton>
          </div>
        </div>
      </div>
    </Screen>
  );
}

/**
 * One team's whole header column: crest, name, last five, formation — stacked
 * in a single flex column, so the formation label is centred under exactly the
 * same width the crest and name are centred under. Two independently-centred
 * rows above and below each other can drift apart the instant either row's
 * neighbouring content changes width; one column can't.
 */
function TeamHeader({ club, manager: known, kit, formation, form, scouted }: {
  club: string; manager?: string; kit: Kit; formation: string; form: Result[]; scouted: boolean;
}) {
  // Requested directly, 14 Sep 2026 — asked as one clarifying question
  // ("where should this actually show?") rather than guessed at: the
  // pre-match team sheet, right under the formation, is exactly where
  // you'd look to size up whoever's picking the other side. Reads the
  // same real manager record every other screen shows (loadLineup's own
  // `.manager`, kept current by the Boardroom's appoint-a-manager action).
  const manager = known || managerFor(club) || undefined;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      {/* Reported directly, repeatedly: no ring, no circle, no oval around
          the crest — plain, exactly like every other screen that uses
          ClubBadge/Crest. A previous pass added this wrapper specifically
          to give this one screen a ring the shared component doesn't draw
          itself; that wrapper's own background is the same class of bug
          ClubBadge.tsx's own crest fix already existed to prevent, just
          reintroduced one level up. Deleted outright, not reshaped again. */}
      <Crest club={club} kit={kit} size={44} />
      <FormRow form={form} />
      <div
        className="truncate text-[9px] font-black uppercase tracking-wider"
        style={{ color: scouted ? kitLabelOnDark(kit.shirt, kit.trim) : "rgba(255,255,255,0.4)" }}
      >
        {scouted ? formation : "Unscouted"}
      </div>
      {manager && <div className="truncate text-[8px] font-bold text-white/60">{manager}</div>}
    </div>
  );
}

/** Last five results, oldest to most recent, left to right. */
function FormRow({ form }: { form: Result[] }) {
  if (form.length === 0) return <div className="h-[13px]" />; // holds the header's height steady in week one
  return (
    <div className="flex items-center gap-[3px]">
      {form.map((r, i) => (
        <span
          key={i}
          className="grid h-[13px] w-[13px] place-items-center rounded text-[8px] font-black text-white"
          style={{ background: FORM_BG[r] }}
        >
          {r}
        </span>
      ))}
    </div>
  );
}

/** See components/star/ClubCrest.tsx — shared with the match-day header now. */
const Crest = ClubCrest;

/**
 * The full set of pitch markings, drawn once as an SVG rather than a stack
 * of CSS boxes/rounded-borders — the previous CSS-only attempt at a D-arc
 * and corner arcs (border-radius tricks) was reported directly as "irregular
 * circles". Real `<path>` arcs read as a real pitch instead.
 *
 * viewBox is 300×490 to match the pitch box's own aspect-[3/4.9] exactly, so
 * a shape drawn with equal x/y radii lands on screen as a true circle rather
 * than a squashed ellipse. Every number below is a real pitch measurement
 * (68m wide, 105m long, standard box/arc/spot distances) mapped onto that
 * viewBox — not eyeballed percentages.
 */
function PitchMarkings() {
  const stroke = "rgba(255,255,255,0.34)";
  const sw = 1.4;
  return (
    <svg viewBox="0 0 300 490" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
      {/* outer boundary, inset slightly off the box edge */}
      <rect x={2} y={2} width={296} height={486} fill="none" stroke={stroke} strokeWidth={sw} />
      {/* halfway line + centre circle + spot */}
      <line x1={2} y1={245} x2={298} y2={245} stroke={stroke} strokeWidth={sw} />
      <ellipse cx={150} cy={245} rx={40.4} ry={42.7} fill="none" stroke={stroke} strokeWidth={sw} />
      <circle cx={150} cy={245} r={1.6} fill={stroke} />
      {/* top penalty box, 6-yard box, spot and D */}
      <rect x={61} y={2} width={178} height={75} fill="none" stroke={stroke} strokeWidth={sw} />
      <rect x={109.6} y={2} width={80.8} height={25.7} fill="none" stroke={stroke} strokeWidth={sw} />
      <circle cx={150} cy={53.3} r={1.6} fill={stroke} />
      <path d="M 117.7 77 A 40.4 42.7 0 0 0 182.3 77" fill="none" stroke={stroke} strokeWidth={sw} />
      {/* bottom penalty box, 6-yard box, spot and D — mirrored */}
      <rect x={61} y={413} width={178} height={75} fill="none" stroke={stroke} strokeWidth={sw} />
      <rect x={109.6} y={461.7} width={80.8} height={25.7} fill="none" stroke={stroke} strokeWidth={sw} />
      <circle cx={150} cy={436.7} r={1.6} fill={stroke} />
      <path d="M 117.7 413 A 40.4 42.7 0 0 1 182.3 413" fill="none" stroke={stroke} strokeWidth={sw} />
      {/* corner arcs */}
      <path d="M 6.5 2 A 4.5 4.7 0 0 1 2 8.7" fill="none" stroke={stroke} strokeWidth={sw} />
      <path d="M 298 8.7 A 4.5 4.7 0 0 1 293.5 2" fill="none" stroke={stroke} strokeWidth={sw} />
      <path d="M 2 481.3 A 4.5 4.7 0 0 1 6.5 488" fill="none" stroke={stroke} strokeWidth={sw} />
      <path d="M 293.5 488 A 4.5 4.7 0 0 1 298 481.3" fill="none" stroke={stroke} strokeWidth={sw} />
    </svg>
  );
}

/** The competition badge's own mark — a plain ball, so the badge reads as
 *  "this is a match" before a single word of it is read. */
function BallIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-2.5 w-2.5 shrink-0">
      <circle cx="10" cy="10" r="8.5" fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth="0.75" />
      <path
        d="M10 5.2 13.6 7.8 12.3 12 7.7 12 6.4 7.8Z M10 5.2 10 2.3 M13.6 7.8 16.4 6.6 M12.3 12 14.2 15.2 M7.7 12 5.8 15.2 M6.4 7.8 3.6 6.6"
        fill="rgba(0,0,0,0.85)"
        stroke="rgba(0,0,0,0.85)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A calendar page, for the fixture date — the one piece of the header that
 *  is a plain fact rather than either club's own colour or crest. */
function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-2.5 w-2.5 shrink-0 opacity-80">
      <rect x="2.5" y="4" width="15" height="14" rx="1.5" fill="none" stroke="white" strokeWidth="1.3" />
      <line x1="2.5" y1="8" x2="17.5" y2="8" stroke="white" strokeWidth="1.3" />
      <line x1="6" y1="2.3" x2="6" y2="5.5" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="14" y1="2.3" x2="14" y2="5.5" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The gold star over your own head.
 *
 * Not a highlighted circle and not a "YOU" pill — both said the same thing
 * twice, over a man who is already the one figure on this screen you actually
 * came to find. A star above him is the same device the match itself uses
 * (see CanvasMatch's footballer renderer): one mark, unambiguous, and it does
 * not change what he's wearing or how his name reads next to the other ten.
 *
 * Always above the face now that the name is always below it (see Man) — it
 * has exactly one place left that isn't the name.
 */
function YouStar() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="pointer-events-none absolute left-1/2 -top-[13px] h-3 w-3 -translate-x-1/2"
    >
      <polygon
        points="10,1 12.5,7 19,7.5 14,11.8 15.5,18 10,14.5 4.5,18 6,11.8 1,7.5 7.5,7"
        fill="#fbbf24"
        stroke="rgba(0,0,0,0.55)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Man({ p, kit, keeper, bottom, index = 0, chip = 34 }: {
  p: SheetPlayer; kit: Kit; keeper: Kit; bottom: boolean; index?: number;
  /** The face's size in px (smaller on a pitch narrowed to fit a short phone). */
  chip?: number;
}) {
  const worn = p.role === "GK" ? keeper : kit;
  const flag = getFlagUrl(p.nation);
  return (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      style={{ left: `${across(p.x, bottom) * 100}%`, top: `${place(p.y, bottom) * 100}%`, width: "22%" }}
      title={`${p.name} — ${p.slot}`}
    >
      {/* Each man walks out a beat after the last. The rise sits on an inner
          box so it never fights the outer box's centring transform. */}
      <div className="kit-rise flex w-full flex-col items-center" style={{ animationDelay: `${300 + index * 45}ms` }}>
      {/* The star has to live OUTSIDE the circle's own overflow-hidden — that
          clip exists to keep a face photo inside a round frame, and it was
          clipping the star along with everything else that strayed past its
          edge. This wrapper gives the star a positioning parent that doesn't
          also clip it. */}
      <div className="relative order-2" style={{ width: chip, height: chip }}>
        {p.isYou && <YouStar />}
        <div
          className="h-full w-full overflow-hidden rounded-full border-2 border-white/60"
          style={{ backgroundColor: worn.shirt }}
        >
          {/* A player with no photo gets his own fake face — the same one the
              match draws on him — never a silhouette (Harry, v0.15 item 37).
              `fallbackSrc` covers a real URL that has gone dead. You, with no
              photo of your own, get the default fake face the match uses. */}
          {/* Photo faces are off (Harry, 12 Oct 2026): the drawn head the
              match draws on him. The photo path stays for the revamp. */}
          {PHOTO_FACES ? (
            <ImageWithFallback
              src={p.isYou && !p.face ? DEFAULT_FAKE_FACE : faceOrFake(p.face, p.id)}
              fallbackSrc={p.isYou ? DEFAULT_FAKE_FACE : faceOrFake(null, p.id)}
              alt=""
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <DrawnHeadChip id={p.id} shirt={worn.shirt} shorts={worn.trim} trim={worn.trim} size={chip - 4} />
          )}
        </div>
      </div>
      {/* No background pill — the outline is what keeps this legible over
          grass of any shade, in either theme this game has (there is only
          the one, but the point stands): a box was a second colour to clash
          with the kit, an outline is just ink.

          Always below the face, on both sides. The home side used to have it
          ABOVE — orienting each side's name away from the halfway line, so
          the two forward lines' names could never meet in the middle. Reported
          as inconsistent rather than as a collision risk ("names... above
          their player face instead of below"), and there is room for it:
          even with both forward lines now facing the same way, the nearest
          face and the name below it clear the opposing face by ~35px at a
          typical phone width, nowhere near enough to touch. */}
      <div className="order-3 flex w-full items-center justify-center gap-0.5 px-0.5">
        <span data-pitch-name className="truncate text-[9px] font-black leading-tight text-white" style={TEXT_OUTLINE}>
          {p.short}
        </span>
        {flag && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={flag} alt="" className="h-[7px] w-[10px] shrink-0 rounded-[1px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.6)]" />
        )}
      </div>
      </div>
    </div>
  );
}

/**
 * Half a pitch with nobody drawn on it, and the reason why.
 *
 * Not a wall of silhouettes standing in formation slots — that would be
 * inventing a team sheet this career genuinely does not have, which is the
 * opposite of what "unable to scout" is supposed to mean. One honest line,
 * centred in the half it belongs to.
 */
function UnscoutedHalf({ bottom }: { bottom: boolean }) {
  return (
    <div
      className={`absolute inset-x-0 flex items-center justify-center px-6 text-center ${
        bottom ? "bottom-0 top-1/2" : "top-0 bottom-1/2"}`}
    >
      <div className="rounded-lg bg-black/35 px-3 py-2 text-[11px] font-black uppercase tracking-wide text-white/70">
        Unable to scout opponent&rsquo;s team
      </div>
    </div>
  );
}

function UnscoutedBench({ club }: { club: string }) {
  return (
    <div className="bg-gray-900/90 px-2 py-1.5">
      <div className="mb-1 flex items-center gap-1">
        <span className="truncate text-[9px] font-black uppercase tracking-wider text-white/50">
          {shortClub(club)}
        </span>
      </div>
      <div className="py-1 text-[9px] font-bold text-white/50">Unable to scout opponent&rsquo;s team</div>
    </div>
  );
}

function Bench({ sheet, kit }: { sheet: TeamSheet; kit: Kit }) {
  return (
    <div className="bg-gray-900/90 px-2 py-1.5">
      {/* The club colour as a SWATCH, never as the text colour. Newcastle's
          black and Fulham's white are both real kits, and "MAN UTD" set in
          #17181A on a dark panel is invisible — which is exactly what it did. */}
      <div className="mb-1 flex items-center gap-1">
        <span
          className="h-2 w-2 shrink-0 rounded-full border border-white/40"
          style={{ backgroundColor: kit.shirt }}
        />
        <span className="truncate text-[9px] font-black uppercase tracking-wider text-white">
          {shortClub(sheet.club)}
        </span>
      </div>
      {sheet.bench.map(p => {
        const flag = getFlagUrl(p.nation);
        return (
          <div key={p.id} className="flex items-center gap-1 py-px">
            {p.isYou && (
              <svg viewBox="0 0 20 20" className="h-2.5 w-2.5 shrink-0">
                <polygon
                  points="10,1 12.5,7 19,7.5 14,11.8 15.5,18 10,14.5 4.5,18 6,11.8 1,7.5 7.5,7"
                  fill="#fbbf24" stroke="rgba(0,0,0,0.5)" strokeWidth="1.2" strokeLinejoin="round"
                />
              </svg>
            )}
            <span className="truncate text-[9px] font-bold text-white/85">
              {p.short}
            </span>
            {flag && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={flag} alt="" className="h-[6px] w-[9px] shrink-0 rounded-[1px] object-cover" />
            )}
            <span className="ml-auto shrink-0 text-[8px] font-black text-white/50">{p.slot}</span>
          </div>
        );
      })}
      {sheet.bench.length === 0 && (
        <div className="py-1 text-[9px] font-bold text-white/50">No bench listed</div>
      )}
    </div>
  );
}
