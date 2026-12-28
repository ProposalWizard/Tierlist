"use client";

/**
 * THE SCOUT, AND THE NIGHT HE SAW YOU (Harry, 2 Oct 2026, v0.25 point 9:
 * "a tiny box in the middle, the rest blank — make it full screen").
 *
 * Shared by the trial's closing beat (TrialSequence.tsx) and the scout's
 * offer (ManagerTalk.tsx): the floodlit stadium already used on Home
 * (public/home/tall-night.webp) behind a dark fade, and a scout in a long
 * coat with his notebook. Swap his picture here and both screens get it.
 */

export const SCOUT_BG = "/home/tall-night.webp";

/** The floodlit stand behind the whole screen, faded to dark at the bottom. */
export function ScoutBackdrop({ glow = "#10b981" }: { glow?: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${SCOUT_BG})`, filter: "saturate(1.1)" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(90% 55% at 50% 30%, ${glow}55 0%, transparent 65%), linear-gradient(180deg, rgba(5,7,13,.35) 0%, rgba(5,7,13,.55) 40%, rgba(5,7,13,.93) 72%, #05070d 100%)`,
        }}
      />
    </div>
  );
}

/**
 * The one scout (card G14): a 3D man in a long coat, flat cap and red scarf,
 * with his notebook. He is a still of the game's own 3D people with a clear
 * background, so nothing 3D has to load on these screens. He was made as a
 * story-mode person (lib/star/storyMode/cast.ts): heritage white, head h4,
 * build c2, grey 0.45, full beard, age 54; coat #454c5a, scarf #a51d1d,
 * cap #5a5f68, holding the "notebook" prop. Nobody else in the game wears it.
 */
export const SCOUT_SRC = "/star/scout/scout.webp";

/** His picture in its frame. `close` fills it with his face, for a small one. */
export function ScoutFigure({ className = "h-40 w-32", glow = "#10b981", close = false }: { className?: string; glow?: string; close?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{ background: `radial-gradient(90% 70% at 50% 30%, ${glow}88, transparent 75%), linear-gradient(180deg, #14302b, #070b14)`, boxShadow: `inset 0 0 0 2px ${glow}99, 0 14px 30px -12px rgba(0,0,0,.9)` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SCOUT_SRC}
        alt="The scout, in a long coat with his notebook"
        draggable={false}
        className="absolute bottom-0 max-w-none"
        style={close ? { height: "205%", left: "50%", bottom: "-112%", transform: "translateX(-42%)" } : { height: "94%", left: "50%", transform: "translateX(-48%)" }}
      />
    </div>
  );
}
