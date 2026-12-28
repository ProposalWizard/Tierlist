/**
 * THE MATCH ON A COMPUTER (walkthrough card M3, Harry, Dec 2026): the match on
 * the left, the whole pitch on the right. It began as a test page
 * (Harry, 20 Oct 2026), deleted once this was in the game (M62).
 *
 * This is only what the map hears from the match. It reads, it never writes:
 * the frame the match has just drawn (Match3DLayer hands it on), whose chance
 * it is, and the unseen match's minutes. Kept out of React, so the map never
 * makes the match draw again. No map on the screen: the context is empty and
 * the match does nothing extra.
 */
import { createContext } from "react";
import type { EngineFrame } from "./engineFrame";
import type { RadarTick } from "./hiddenMatch";
import { mechanicDef, mechanicOpen, type Mechanic } from "./mechanics";

/** Wide enough for both, and a mouse: a phone or a tablet keeps the match alone. */
export const PC_MATCH_QUERY = "(min-width: 1000px) and (min-height: 560px) and (hover: hover) and (pointer: fine)";

export interface PcReading {
  trace: ReadonlyMap<number, RadarTick>;
  minute: number;
  label: string;
  stepMs: number;
  /** The commentary is running: no chance on the match screen. */
  feed: boolean;
  us: { short: string; colour: string };
  them: { short: string; colour: string };
}

export class PcMatchStore {
  reading: PcReading | null = null;
  frame: EngineFrame | null = null;
  side: "us" | "them" = "us";
  trail: { x: number; y: number }[] = [];
  /** The 3D picture fills the window (Match3DLayer): the map is a small panel in its corner. */
  corner = false;
  version = 0;

  read(r: PcReading) {
    const p = this.reading;
    this.reading = r;
    if (r.feed && this.frame) { this.frame = null; this.trail = []; this.version++; }
    if (!p || p.label !== r.label || p.minute !== r.minute || p.stepMs !== r.stepMs || p.feed !== r.feed || p.trace !== r.trace) this.version++;
  }
  setCorner(on: boolean) { if (this.corner !== on) { this.corner = on; this.version++; } }
  /** A chance is on: yours, or a kick at your goal. */
  served(side: "us" | "them") { this.side = side; this.frame = null; this.trail = []; this.version++; }
  onFrame(f: EngineFrame) {
    if (f.phase === "feed" || f.phase === "postmatch" || this.reading?.feed) return;
    this.frame = f;
    if (f.ball) {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - f.ball.x, last.y - f.ball.y) > 0.6) this.trail = [...this.trail.slice(-9), { x: f.ball.x, y: f.ball.y }];
    }
    this.version++;
  }
}

export const PcMatchTap = createContext<PcMatchStore | null>(null);

/** The unseen match's minutes the clock has reached, oldest first. */
export function ticksUpTo(trace: ReadonlyMap<number, RadarTick>, minute: number): RadarTick[] {
  const out: RadarTick[] = [];
  for (let m = 0; m <= Math.floor(minute); m++) { const t = trace.get(m); if (t) out.push(t); }
  return out;
}

const KEYS: { key: string; what: string; needs?: Mechanic }[] = [
  { key: "Mouse", what: "Pull back to aim. Click to strike." },
  { key: "W A S D", what: "Steer your run.", needs: "steer" },
  { key: "Shift", what: "Sprint.", needs: "sprint" },
  { key: "Space", what: "Knock the ball past a man.", needs: "dribble" },
  { key: "E", what: "Step-over.", needs: "skillMoves" },
];

/** The keys under the map. A move a new career has not opened yet says when it opens (mechanics.ts). */
export function pcKeys(career: Parameters<typeof mechanicOpen>[0]): { key: string; what: string; opens: string | null }[] {
  return KEYS.map(({ key, what, needs }) => {
    // W A S D also runs with the ball, which can open before steering after a pass.
    const open = !needs || mechanicOpen(career, needs) || (key === "W A S D" && mechanicOpen(career, "dribble"));
    const when = needs ? mechanicDef(key === "W A S D" ? "dribble" : needs).when : "";
    return { key, what, opens: open ? null : `Opens ${/^after/i.test(when) ? when.toLowerCase() : `at ${when}`}` };
  });
}
