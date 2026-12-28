"use client";
/**
 * THE FULL-SCREEN FRAME every story game plays in (story world job D2).
 *
 * Harry, 28 Nov 2026, with a screenshot of keep-ups in a half-height box: "big thing — for the 3D
 * training areas, make it FULL SCREEN, I don't know why it's been half a screen all this time."
 *
 * So a game fills the phone edge to edge (fixed, inset 0: the phone frame on the life test page, the
 * whole screen in the game), and the title, the score, Stop and the story's line are laid OVER the
 * picture, never stacked above and below it. Nothing scrolls.
 *
 *  - A 3D game or a drawn game (the gym, the sprint, karting, the drive) fills the whole frame.
 *  - A game on the real match engine (`engine`) covers NOTHING of the pitch (Harry's walkthrough, card
 *    M60, Dec 2026: "the title and score sit on top of the goal"). Stop and the intro are a strip above
 *    the pitch, the title and the score a bar below it, and the match fits its own height between them
 *    (data-pitch-fit, read by CanvasMatch). Its width, which the drag is read against, stays the match's.
 *
 * Look only: nothing here reads or changes the ball, a kick or a result.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import type { BeatLive } from "@/lib/star/life/arcs";
import "./decision.css";

/** Where a game happens, drawn round the pitch (CSS only, no pictures to load). */
export type ModePlace = "training-ground" | "dressing-room" | "ground" | "cage" | "kart-track" | "road" | "gym" | "dark";

/** The grass the match canvas draws (its plain turf), so the backdrop meets it with no seam. */
const TURF = "#2e9a2e";

export const PLACE_BACKDROP: Record<ModePlace, string> = {
  // A training pitch: a grey morning sky, the tree line and the hedge, then the same grass as the pitch.
  "training-ground": `linear-gradient(180deg, #9fb7c9 0%, #c9d6de 9%, #3f5d3a 9.5%, #2b4a2a 13%, #4a6b3a 13.5%, #577a3f 15%, ${TURF} 15.5%, ${TURF} 100%)`,
  // Tiled walls, the pegs and the bench, a lino floor.
  "dressing-room": "linear-gradient(180deg, #e8ecef 0%, #dfe5ea 14%, #7c5a3a 14%, #6b4c30 16%, #cfd8de 16%, #c3cdd4 24%, #3b4652 24%, #2b333c 100%)",
  // Match day at the ground: the stand and its roof, then the pitch.
  ground: `linear-gradient(180deg, #0b1220 0%, #1e293b 4%, #475569 4.5%, #334155 8%, #64748b 8%, #1e293b 15%, ${TURF} 15.5%, ${TURF} 100%)`,
  // A floodlit five-a-side cage at the leisure centre: the night, the green mesh, the plastic grass.
  cage: `repeating-linear-gradient(90deg, rgba(20,83,45,.55) 0 2px, transparent 2px 14px), linear-gradient(180deg, #05080f 0%, #0f1a2a 12%, #14532d 12.5%, #166534 16%, #1f8a3a 16.5%, #1f8a3a 100%)`,
  "kart-track": "linear-gradient(180deg, #1f2937, #111827)",
  road: "linear-gradient(180deg, #8fb3cf, #b9cfdd)",
  gym: "radial-gradient(80% 60% at 50% 30%, #1b2433, #0b0f16)",
  dark: "#06110c",
};

export interface ModeFrameProps {
  /** `data-activity`: which game (the drivers and the tests find it by this). */
  activity: string;
  place: ModePlace;
  title: string;
  sub: string;
  canStop: boolean;
  onStop: () => void;
  allowDice?: boolean;
  onDice?: () => void;
  /** The story's line and the energy it costs, under the title. An engine game passes it only before
   *  the first kick. */
  line?: string;
  energy?: number;
  /** A scoreboard or count, laid over the top of the picture, under the title. */
  board?: ReactNode;
  /** The game's picture. `engine`: the match canvas, between the strip above and the bar below. */
  children?: ReactNode;
  engine?: boolean;
  /** Laid over the bottom of the picture (a hint, a button row). */
  foot?: ReactNode;
  /** The end: shown over the picture (dimmed). */
  result?: ReactNode;
  /** A big word in the middle (SAVED, GO!, POINT). */
  flash?: { text: string; good?: boolean } | null;
  style?: CSSProperties;
}

/** The strip above an engine game's pitch and the bar below it, in px (the phone's own edges come on top). */
const STRIP_H = 48;
const BAR_H = 64;

export default function ModeFrame(p: ModeFrameProps) {
  if (p.engine) return <EngineFrame {...p} />;
  return (
    <div className="dd" data-activity={p.activity} data-mode-stage={p.place}
      style={{ position: "fixed", inset: 0, zIndex: 70, overflow: "hidden", background: PLACE_BACKDROP[p.place], color: "#fff", touchAction: "none", ...p.style }}>
      {/* the picture: edge to edge */}
      <div style={{ position: "absolute", inset: 0 }}>{p.children}</div>
      {/* the title, Stop, the story's line and the score, laid over the top */}
      <div data-mode-hud style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 40, padding: "max(10px, env(safe-area-inset-top)) 12px 18px", background: "linear-gradient(180deg, rgba(3,7,12,.78) 0%, rgba(3,7,12,.5) 65%, rgba(3,7,12,0) 100%)", pointerEvents: "none" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, pointerEvents: "auto" }}>
            <StopAndRoll {...p} h={34} />
          </div>
          <div style={{ textAlign: "right", textShadow: "0 2px 6px rgba(0,0,0,.6)" }}>
            <div className="dd-anton" style={{ fontSize: 21, lineHeight: 1, letterSpacing: ".02em", textTransform: "uppercase" }}>{p.title}</div>
            <div className="dd-kick" style={{ color: "#f5b942", marginTop: 4, letterSpacing: ".14em" }}>{p.sub}</div>
          </div>
        </div>
        {(p.line || p.energy) && !p.result && (
          <div data-mode-line style={{ marginTop: 6, fontSize: 12.5, fontWeight: 700, color: "rgba(255,255,255,.9)", display: "flex", justifyContent: "space-between", gap: 8, textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>
            <span>{p.line}</span>
            {p.energy ? <span style={{ color: "#ff8a80", fontWeight: 900, whiteSpace: "nowrap" }}>Energy {p.energy}</span> : null}
          </div>
        )}
        {p.board && <div style={{ marginTop: 8 }}>{p.board}</div>}
      </div>
      <Flash {...p} />
      {p.foot && !p.result && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 40, padding: "0 12px max(12px, env(safe-area-inset-bottom))" }}>{p.foot}</div>}
      <Result {...p} />
    </div>
  );
}

/** A game on the real match engine: strip, pitch, bar. Nothing lies over the goal. */
function EngineFrame(p: ModeFrameProps) {
  return (
    <div className="dd" data-activity={p.activity} data-mode-stage={p.place}
      style={{ position: "fixed", inset: 0, zIndex: 70, overflow: "hidden", display: "flex", flexDirection: "column", background: PLACE_BACKDROP[p.place], color: "#fff", touchAction: "none", ...p.style }}>
      <div data-mode-strip style={{ flex: "none", minHeight: STRIP_H, display: "flex", alignItems: "center", gap: 10, padding: "max(2px, env(safe-area-inset-top)) 12px 2px" }}>
        <div style={{ display: "flex", gap: 6, flex: "none" }}><StopAndRoll {...p} h={44} /></div>
        {(p.line || p.energy) && !p.result && (
          <div data-mode-line style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.25, fontWeight: 700, padding: "5px 10px", borderRadius: 10, background: "rgba(3,7,12,.72)" }}>
            {p.line}{p.energy ? <span style={{ color: "#ff8a80", fontWeight: 900, whiteSpace: "nowrap" }}> Energy {p.energy}</span> : null}
          </div>
        )}
      </div>
      {/* the match fits its own height into what is left (CanvasMatch reads the mark) */}
      <div data-pitch-fit={BAR_H + 6} style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }}>
        {p.children}
      </div>
      <Flash {...p} />
      <div data-mode-hud style={{ flex: "none", position: "relative", zIndex: 40, padding: "0 12px max(6px, env(safe-area-inset-bottom))" }}>
        {p.foot && !p.result && <div style={{ marginBottom: 6 }}>{p.foot}</div>}
        <div style={{ minHeight: BAR_H - 6, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "6px 12px", borderRadius: 14, background: "rgba(3,14,12,.92)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)" }}>
          <div style={{ minWidth: 0 }}>
            <div className="dd-anton" style={{ fontSize: 20, lineHeight: 1.05, letterSpacing: ".02em", textTransform: "uppercase" }}>{p.title}</div>
            <div className="dd-kick" style={{ color: "#f5b942", marginTop: 3, letterSpacing: ".1em" }}>{p.sub}</div>
          </div>
          {p.board && <div style={{ flex: "none" }}>{p.board}</div>}
        </div>
      </div>
      <Result {...p} />
    </div>
  );
}

function StopAndRoll(p: ModeFrameProps & { h: number }) {
  const pill: CSSProperties = { height: p.h, borderRadius: 999, background: "rgba(0,0,0,.45)" };
  return (
    <>
      {p.canStop && <button type="button" className="dd-ghost" style={{ ...pill, padding: "0 12px", fontSize: 12 }} onClick={p.onStop} data-stop>✕ Stop</button>}
      {p.allowDice && p.canStop && <button type="button" className="dd-ghost" style={{ ...pill, padding: "0 10px", fontSize: 11 }} onClick={p.onDice} data-dice>🎲 Roll</button>}
    </>
  );
}

function Flash(p: ModeFrameProps) {
  if (!p.flash || p.result) return null;
  return (
    <div className="dd-anton" data-mode-flash style={{ position: "absolute", left: 0, right: 0, top: "38%", zIndex: 45, textAlign: "center", fontSize: 34, color: p.flash.good === undefined ? "#fff" : p.flash.good ? "#86efac" : "#fca5a5", textShadow: "0 3px 12px rgba(0,0,0,.8)", pointerEvents: "none" }}>{p.flash.text}</div>
  );
}

function Result(p: ModeFrameProps) {
  if (!p.result) return null;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 50, background: "rgba(3,7,12,.55)", display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>{p.result}</div>
  );
}

/** A score chip pair for the HUD: "YOU 2 · 1 HIM". */
export function ScoreBoard({ left, right, a, b, note }: { left: string; right: string; a: number | string; b: number | string; note?: string }) {
  return (
    <div data-scoreboard style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "5px 12px", borderRadius: 10, background: "rgba(0,0,0,.6)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)" }}>
        <span className="dd-kick" style={{ fontSize: 10, color: "#fde68a", maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{left}</span>
        <span className="dd-anton" data-score-a style={{ fontSize: 24, lineHeight: 1 }}>{a}</span>
        <span style={{ opacity: 0.6 }}>–</span>
        <span className="dd-anton" data-score-b style={{ fontSize: 24, lineHeight: 1 }}>{b}</span>
        <span className="dd-kick" style={{ fontSize: 10, color: "#bfdbfe", maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{right}</span>
      </div>
      {note && <div className="dd-kick" style={{ marginTop: 3, fontSize: 9, color: "rgba(255,255,255,.8)", textShadow: "0 1px 3px #000" }}>{note}</div>}
    </div>
  );
}

/** The end of a game: the big word, the numbers, and Continue (the talk carries on). */
export function ResultCard({ good, big, lines, onContinue }: { good: boolean; big: string; lines: string[]; onContinue: () => void }) {
  return (
    <div className="dd-fade-in" data-mode-result={good ? "won" : "lost"} style={{ margin: "14px 12px", padding: "18px 16px", borderRadius: 16, background: good ? "linear-gradient(180deg,rgba(21,83,45,.95),rgba(6,17,12,.96))" : "linear-gradient(180deg,rgba(127,29,29,.95),rgba(6,17,12,.96))", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12), 0 10px 30px rgba(0,0,0,.5)", textAlign: "center" }}>
      <div className="dd-anton" style={{ fontSize: 34, lineHeight: 1, color: good ? "#86efac" : "#fca5a5", textTransform: "uppercase" }}>{big}</div>
      {lines.map((l, i) => <div key={i} style={{ marginTop: i ? 4 : 10, fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,.9)" }}>{l}</div>)}
      <button type="button" className="dd-main" onClick={onContinue} data-continue style={{ marginTop: 16, width: "100%", height: 46, borderRadius: 12, fontWeight: 900, fontSize: 15 }}>Continue</button>
    </div>
  );
}

/** A plain hint strip at the bottom of the picture. */
export function FootHint({ text }: { text: string }) {
  return <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "#fff", textShadow: "0 1px 4px #000", background: "rgba(0,0,0,.35)", borderRadius: 10, padding: "6px 10px" }}>{text}</div>;
}

// ── shared by every drawn game ─────────────────────────────────────────────

/** One seed per game (season, week, the talk's round). */
export const seedOf = (c: CareerState, live: BeatLive) => c.season * 977 + c.week * 31 + live.round;

/** One thumb: press and hold anywhere on this pad (or Space on a computer). */
export function useHold(active: boolean) {
  const held = useRef(false);
  useEffect(() => {
    if (!active) { held.current = false; return; }
    const down = (e: KeyboardEvent) => { if (e.code === "Space") { held.current = true; e.preventDefault(); } };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") held.current = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [active]);
  const pad = {
    onPointerDown: (e: React.PointerEvent) => { held.current = true; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); },
    onPointerUp: () => { held.current = false; },
    onPointerCancel: () => { held.current = false; },
    onPointerLeave: () => { held.current = false; },
  };
  return { held, pad };
}

/** A frame clock: calls `tick(dt)` every animation frame while `on`. */
export function useFrames(on: boolean, tick: (dt: number) => void) {
  const ref = useRef(tick);
  ref.current = tick;
  useEffect(() => {
    if (!on) return;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ref.current(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}

