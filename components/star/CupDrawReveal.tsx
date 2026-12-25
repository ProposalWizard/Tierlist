"use client";
import { useEffect, useRef, useState } from "react";
import { kitsFor, type Kit } from "@/lib/star/kits";
import { shortClub } from "@/lib/star/media/grammar";
import ClubBadge from "./ClubBadge";
import { Burst, PressButton, Shine } from "./ui";
import { Screen, Dots } from "./ui/Screen";
import { prefersReducedMotion } from "./ui/motion";

/** The wait between the home ball and the away ball: a real draw pauses
 *  between the two names. None for a phone set to reduce motion. */
const AWAY_BALL_MS = 700;

/**
 * Deliberately just strings, not CupRound/CupTie from lib/star/cups.ts —
 * this reveal now also plays a Champions/Europa League tie draw, which comes
 * from a different state shape (EuroTie, one tie rather than a round of
 * many). Both call sites hand it the same two fields either way.
 */
export interface DrawTie {
  home: string;
  away: string;
}
export interface DrawRound {
  name: string;
  ties: DrawTie[];
}

interface Props {
  /** Shown in the header, e.g. "FA Cup" or "Champions League". */
  competition: string;
  round: DrawRound;
  /** Whichever tie has this club in it gets picked out — it is the one you care about. */
  yourClub: string;
  onContinue: () => void;
}

const POP_MS = 550;      // one name popping in
const TIE_GAP_MS = 950;  // pause after a tie completes, before the next one starts

/**
 * The ceremony, not just the result.
 *
 * Both cups already redraw the whole round from a hat the instant your tie is
 * settled — the pairings exist in career.cupState the moment PostMatch shows.
 * What did not exist was ever SHOWING that draw happening: the round just
 * appeared, fully formed, wherever your next fixture turned up. Reported: "any
 * knockout round should have an actual draw... it'll be like Chelsea versus
 * Manchester United, and it will pop up with Chelsea and then Manchester
 * United, and then we'll go into the next fixture until it's done."
 *
 * So this is a REPLAY of a draw that already happened, not a second draw —
 * pressing the button does not re-roll anything, it starts revealing the
 * result one name at a time. A skip button jumps straight to the end for
 * anyone who has seen enough draws for one afternoon.
 *
 * ── The broadcast-graphics redesign ──
 *
 * Requested directly, with two reference mockups: a proper "cup competition"
 * look — a dark stadium-light card, a trophy-and-ticket hero before the draw
 * starts, lightning-bolt accents on the call to action, and a team-badge on
 * each side of every tie once it's drawn, with the tie that has YOUR club in
 * it glowing gold.
 *
 * One deliberate departure from the reference, for a reason already settled
 * elsewhere in this codebase: no real club crest images. ClubCrest.tsx's own
 * header is explicit about why: "There are no crest files, and a wrong crest
 * is worse than none." `TeamBadge` below is the same device that component
 * already uses everywhere a club needs to read as more than a name — the
 * club's own kit colour with its initials on it — just laid out for a
 * horizontal row instead of ClubCrest's badge-over-name stack (which would
 * have doubled the club name up: once tiny under the badge, once again next
 * to it). Unchanged by everything below — better tools don't make a wrong
 * crest less wrong.
 *
 * ── Real photography, via the Adobe connector ──
 *
 * The first pass of this redesign built the trophy and the confetti scatter
 * out of an emoji and CSS-drawn flecks — deliberately, matching how every
 * other big moment in this game (the Ballon d'Or ceremony, the pro-contract
 * banner) builds its hero art, since this codebase had no way to produce
 * real imagery. With the Adobe Creative Cloud connector now available for
 * this session, that's no longer true here: `public/star/cup-draw/` holds
 * three licensed Adobe Stock photos — trophy, gold confetti, stadium
 * floodlights — found and processed through the connector (the trophy
 * tightly cropped to its subject via Photoshop API's subject-aware crop).
 * All three were deliberately picked for a TRUE BLACK background rather
 * than cut out to alpha transparency, so they composite here with plain CSS
 * `mix-blend-mode: screen` (screen(black, x) = x — the black contributes
 * nothing, only the bright subject shows through) instead of needing a real
 * masking pipeline. `ConfettiOverlay`/`StadiumGlow` below are that trick.
 * The trophy photo went on 25 Dec 2026 (its box showed, and it was not one of
 * our own trophies): the bowl of balls (`Pot`, big) stands there now.
 */
export default function CupDrawReveal({ competition, round, yourClub, onContinue }: Props) {
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [homeShown, setHomeShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const total = round.ties.length;
  const done = revealed >= total;

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (!started || done) return;
    // Home name is already visible the instant this tie becomes current (see
    // render below); this just times the away name's pop-in, then the pause
    // before moving on to the next tie.
    timer.current = setTimeout(() => setHomeShown(true), prefersReducedMotion() ? 60 : AWAY_BALL_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [started, revealed, done]);

  const advance = () => {
    if (!homeShown) return; // let the current tie's away name land first
    setHomeShown(false);
    setRevealed((n) => n + 1);
  };

  useEffect(() => {
    if (!started || done || !homeShown) return;
    timer.current = setTimeout(advance, POP_MS + TIE_GAP_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, homeShown, done]);

  const skip = () => {
    if (timer.current) clearTimeout(timer.current);
    setStarted(true);
    setHomeShown(false);
    setRevealed(total);
  };

  const run = () => {
    setStarted(true);
    setRevealed(0);
    setHomeShown(false);
  };

  return (
    <Screen glow="#2563eb" center className="max-w-sm px-3 py-4">
      <div className="w-full">
        <div
          className="kit-card relative overflow-hidden"
          style={{ ["--kit-glow" as string]: "#3b82f6" } as React.CSSProperties}
        >
          <StadiumGlow />
          {started && <ConfettiOverlay opacity={0.5} />}

          {/* ── Header ── */}
          <div className="relative z-10 text-center pt-5 pb-3 px-4">
            <div className="text-[10px] uppercase tracking-[0.35em] font-black text-sky-300/70">
              {competition} Draw
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-3">
              <span className="h-px flex-1 max-w-10 bg-gradient-to-r from-transparent to-white/25" />
              <h2 className="text-xl font-black uppercase tracking-tight text-white" style={{ textShadow: "0 2px 8px rgba(0,0,0,.6)" }}>{round.name}</h2>
              <span className="h-px flex-1 max-w-10 bg-gradient-to-l from-transparent to-white/25" />
            </div>
          </div>

          {/* ── Body ── */}
          <div className="relative z-10 px-3 pb-3 min-h-[280px]">
            {!started && (
              <div className="flex flex-col items-center gap-4 py-6">
                <div
                  className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl w-full py-8"
                  style={{
                    background: "radial-gradient(65% 90% at 50% 15%, rgba(56,132,255,0.28), transparent 70%)",
                  }}
                >
                  <ConfettiOverlay opacity={0.65} />
                  {/* The bowl itself, full of balls. A stock photo of a cup stood here, in a visible box
                      and not one of our own trophies (Everything Left N2). */}
                  <Pot left={Math.max(8, total * 2)} big />
                </div>

                <div className="text-sm font-bold text-white/80 text-center px-4">
                  <span className="text-rose-400">{total}</span> {total === 1 ? "tie" : "ties"} to be drawn for the{" "}
                  <span className="text-rose-400">{round.name}</span>.
                </div>

                <div className="relative flex items-center gap-2">
                  <Bolt />
                  <PressButton variant="primary" pulse onClick={run} className="relative overflow-hidden px-7 py-3">
                    <Shine loop every={3} />
                    Run the Draw
                  </PressButton>
                  <Bolt flip />
                </div>
              </div>
            )}

            {started && (
              <div className="space-y-2 pt-2">
                {/* The pot: the balls still in it jiggle while the draw runs,
                    one fewer for every name that comes out. */}
                {!done && <Pot left={Math.max(0, total * 2 - revealed * 2 - (homeShown ? 2 : 1))} />}
                {/* Every tie has its row from the start (empty until drawn), so
                    the card opens at full size instead of growing a row at a
                    time (Mikey's playtest, 21 Oct 2026). */}
                {round.ties.map((tie, i) => {
                  if (!done && i > revealed) {
                    return (
                      <div key={`slot-${i}`} aria-hidden className="relative flex items-center gap-1.5 rounded-xl border border-white/5 bg-black/30 px-2.5 py-2">
                        <div className="invisible flex flex-1 items-center gap-2"><TeamBadge club={tie.home} kit={kitsFor(tie.home, tie.away).home} /><span className="text-sm font-bold">-</span></div>
                      </div>
                    );
                  }
                  const isCurrent = !done && i === revealed;
                  const isYours = tie.home === yourClub || tie.away === yourClub;
                  const showAway = !isCurrent || homeShown;
                  const kits = kitsFor(tie.home, tie.away);
                  return (
                    <div
                      key={`${tie.home}-${tie.away}-${i}`}
                      // A real dark backdrop behind every tie, not just a
                      // near-transparent wash — reported directly: the
                      // stadium-floodlight background (StadiumGlow, above)
                      // is bright enough in places that white team names
                      // sitting on 3% white / 6-12% amber weren't reliably
                      // readable over it. `bg-black/55` (and a stronger
                      // amber base for your own tie) sits UNDER the same
                      // colour wash as before, so the highlight itself is
                      // unchanged — it just no longer depends on however
                      // bright the photo behind it happens to be at that
                      // exact spot on the card.
                      className={`relative flex items-center gap-1.5 overflow-visible rounded-xl border px-2.5 py-2 transition-colors ${
                        isYours
                          ? "border-amber-400/70 bg-amber-950/70 bg-gradient-to-r from-amber-400/[0.16] via-amber-400/[0.08] to-amber-400/[0.16] shadow-[0_0_16px_rgba(251,191,36,0.28)]"
                          : "border-white/10 bg-black/55"
                      }`}
                    >
                      {isYours && isCurrent && homeShown && <Burst colors={["#fde047", "#fbbf24", "#ffffff"]} count={22} className="left-1/2 top-1/2" />}
                      {isYours && showAway && <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"><Shine trigger={1} /></span>}
                      <div className="flex flex-1 min-w-0 items-center gap-2">
                        <span className={isCurrent ? "kit-ball-drop" : ""}><TeamBadge club={tie.home} kit={kits.home} /></span>
                        <span
                          className={`truncate text-sm font-bold ${isYours ? "text-amber-300" : "text-white"} ${
                            isCurrent ? "kit-unfold" : ""
                          }`}
                          style={isCurrent ? { animationDelay: "300ms" } : undefined}
                        >
                          {shortClub(tie.home)}
                        </span>
                      </div>

                      <span className="text-white/30 text-[10px] font-bold px-1 shrink-0">v</span>

                      <div className="flex flex-1 min-w-0 items-center justify-end gap-2">
                        {showAway ? (
                          <>
                            <span
                              className={`truncate text-right text-sm font-bold ${isYours ? "text-amber-300" : "text-white"} ${
                                isCurrent ? "kit-unfold" : ""
                              }`}
                              style={isCurrent ? { animationDelay: "300ms" } : undefined}
                            >
                              {shortClub(tie.away)}
                            </span>
                            <span className={isCurrent ? "kit-ball-drop" : ""}><TeamBadge club={tie.away} kit={kits.away} /></span>
                          </>
                        ) : (
                          <span className="text-right text-white/50 text-xs shrink-0 pr-1">drawing <Dots /></span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {!done && (
                  <div className="pt-2 text-center">
                    <button
                      onClick={skip}
                      className="text-[11px] font-black uppercase tracking-widest text-white/50 hover:text-white/80 transition"
                    >
                      Skip ›
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="relative z-10 border-t border-white/10 p-3">
            {done && <div className="kit-slam mb-2 text-center text-[10px] font-black uppercase tracking-[0.3em] text-sky-300">Draw complete</div>}
            <PressButton
              variant="primary"
              pulse={done}
              onClick={onContinue}
              disabled={!done}
              className="w-full py-3"
            >
              Continue
            </PressButton>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes draw-pop {
          0% { opacity: 0; transform: scale(0.7) translateY(4px); }
          60% { opacity: 1; transform: scale(1.06); }
          100% { opacity: 1; transform: scale(1); }
        }
        .cup-confetti-pulse {
          animation: cup-confetti-shimmer 3.2s ease-in-out infinite;
        }
        @keyframes cup-confetti-shimmer {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.35); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes draw-pop { from { opacity: 1; } to { opacity: 1; } }
          .cup-confetti-pulse { animation: none; }
        }
      `}</style>
    </Screen>
  );
}

/** The pot the balls come out of: a glass bowl of little numbered balls that
 *  jiggle while the draw runs. CSS only; still for reduced motion. `big` is
 *  the bowl before the draw starts, large enough to read the numbers. */
function Pot({ left, big = false }: { left: number; big?: boolean }) {
  const n = Math.min(big ? 22 : 14, left);
  // The big bowl's balls lie in rows, narrow at the bottom where the glass is.
  const rows = [4, 6, 7, 5];
  const seat = (i: number) => { let r = 0, k = i; while (r < rows.length - 1 && k >= rows[r]) k -= rows[r++]; const w = 13.2; return { left: 50 - (rows[r] * w) / 2 + k * w + (r % 2 ? 0.8 : -0.8), bottom: 4 + r * 17.5 + ((i * 53) % 5) }; };
  return (
    <div className={`relative mx-auto ${big ? "h-[150px] w-[236px]" : "mb-1 h-16 w-40"}`} data-draw-bowl={big ? "big" : "small"}>
      <div
        className={`absolute inset-x-0 bottom-0 overflow-hidden rounded-t-lg ${big ? "h-[140px] rounded-b-[46%]" : "h-14 rounded-b-[48%]"}`}
        style={{ background: "radial-gradient(120% 90% at 50% 10%, rgba(255,255,255,.14), rgba(147,197,253,.05) 60%, rgba(0,0,0,.25))", boxShadow: "inset 0 0 0 1.5px rgba(191,219,254,.35), inset 0 -8px 16px rgba(0,0,0,.35), 0 8px 18px -8px rgba(0,0,0,.8)" }}
      >
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={`kit-pot-jiggle absolute grid place-items-center rounded-full font-black tabular-nums text-slate-800 ${big ? "h-[30px] w-[30px] text-[12px]" : "h-4 w-4"}`}
            style={{
              left: `${big ? seat(i).left : 10 + ((i * 37) % 76)}%`,
              bottom: `${big ? seat(i).bottom : 6 + ((i * 53) % 34)}%`,
              background: "radial-gradient(circle at 35% 30%, #ffffff, #e2e8f0 50%, #94a3b8 82%, #64748b)",
              boxShadow: "0 1px 2px rgba(0,0,0,.5)",
              animationDelay: `${(i % 5) * 90}ms`,
              animationDuration: big ? "2400ms" : undefined, // lying in the bowl, not being stirred yet
            }}
          >
            {big ? ((i * (n % 7 ? 7 : 5)) % n) + 1 : null}
          </span>
        ))}
        {big && <span className="absolute left-[9%] top-[10%] h-[62%] w-[7%] rotate-[9deg] rounded-full bg-gradient-to-b from-white/45 to-white/0" />}
      </div>
      <div className={`absolute top-0 rounded-full bg-gradient-to-b from-sky-200/40 to-sky-300/10 ${big ? "inset-x-0 h-4 ring-1 ring-sky-100/40" : "inset-x-3 h-2"}`} />
    </div>
  );
}

/** A club, as a badge, laid out for a single horizontal row rather than
 *  ClubCrest.tsx's badge-over-name stack — see the file header on why this
 *  is a separate small component instead of reusing ClubCrest directly
 *  (it would have printed the club's name twice). Just `ClubBadge` — the
 *  real crest when one exists, its kit-colour-and-initials fallback
 *  otherwise. */
function TeamBadge({ club, kit }: { club: string; kit: Kit }) {
  return <ClubBadge club={club} kit={kit} size={26} />;
}

const CONFETTI_SRC = "/star/cup-draw/confetti.webp";
const STADIUM_SRC = "/star/cup-draw/stadium-lights.webp";

/** Real gold confetti/glitter, shot on true black — see the file header on
 *  why `mix-blend-mode: screen` is enough to drop that black without any
 *  cutout. A gentle brightness pulse stands in for the old per-fleck drift
 *  animation (a static photo has no individual pieces to animate). */
function ConfettiOverlay({ opacity = 0.55 }: { opacity?: number }) {
  return (
    <img
      src={CONFETTI_SRC}
      alt=""
      aria-hidden
      className="cup-confetti-pulse pointer-events-none absolute inset-0 h-full w-full object-cover"
      style={{ mixBlendMode: "screen", opacity }}
    />
  );
}

/** A real stadium-floodlight photo, screen-blended in at low, constant
 *  opacity as ambience behind the whole card — the same true-black trick as
 *  ConfettiOverlay, just static and much fainter. Replaces the flat radial
 *  glow that used to be the only thing giving the card any depth. */
function StadiumGlow() {
  return (
    <img
      src={STADIUM_SRC}
      alt=""
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      style={{ mixBlendMode: "screen", opacity: 0.32, objectPosition: "85% 15%" }}
    />
  );
}

/** A small lightning-bolt accent flanking the "Run the Draw" button. */
function Bolt({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="14" height="22" viewBox="0 0 14 22" fill="none"
      className={flip ? "scale-x-[-1]" : ""}
      style={{ filter: "drop-shadow(0 0 6px rgba(52,211,153,0.65))" }}
    >
      <path d="M8 0L0 13H5.5L4 22L14 8H8.5L8 0Z" fill="#6EE7B7" />
    </svg>
  );
}
