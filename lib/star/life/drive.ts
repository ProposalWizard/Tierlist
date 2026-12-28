/**
 * THE DRIVE — "The drive in" (the-lift, mode "drive"; story world plan 5a, D9).
 *
 * The smallest real version of the drive in docs/research/gym-compound-driving-2026-11-27.md
 * section 4: our own simple car on a drawn road, you steer it, a short road (about a minute),
 * and the talk in the car. Seen from above, the road runs up the phone.
 *  - Hold to drive, let go to brake.
 *  - Two sets of lights: stop for red (over the line on red is a red light run).
 *  - A van parked in your lane: tap ◀ / ▶ to pull out round it and back in. Hit it and it's a bump.
 *  - The kid talks when you let him: a line comes when you are stopped or slow, never at speed.
 * Arrive inside the time with no red light run and no bump = a good drive (won). Every line he got
 * out is the score. Not football: no ball, no engine (drawn as plain page elements).
 */
import { mulberry32 } from "../season";

export const DRIVE = {
  /** Metres from his estate to the training ground gate. */
  length: 620,
  /** ~30 mph, how fast it picks up, how hard it stops (m/s, m/s²). */
  vmax: 13.4, accel: 3.2, brake: 7.5,
  /** "On time": seconds. A steady drive that stops at both lights takes about 62. */
  onTime: 80,
  /** The lights: where the stop line is, and the cycle (green, amber, red) in seconds. */
  lights: [190, 470],
  cycle: { green: 6, amber: 2, red: 6 },
  /** The parked van in your lane: where it starts and how long it is. */
  van: { at: 320, len: 7 },
  /** The car's length (m), and how long a lane change takes (s). */
  car: 4.4, laneSecs: 0.55,
  /** A line from him: at most one every this many seconds, and only when you are under this speed. */
  talkGap: 4.5, talkBelow: 5,
};

export type LightColour = "green" | "amber" | "red";

export interface DriveState {
  t: number;
  d: number;
  v: number;
  /** 0 = your lane (left), 1 = out round the van (right); `x` eases between them. */
  lane: 0 | 1;
  x: number;
  reds: number;
  bumps: number;
  /** Lines he has said (indices into the line list), and when the last one was. */
  said: number[];
  lastLine: number;
  arrived: number | null;
  done: boolean;
  flash: { text: string; at: number; good?: boolean } | null;
  /** Light offsets (s), rolled from the seed so each drive meets them differently. */
  phase: number[];
  /** Lights already passed (so a run is counted once). */
  passed: boolean[];
  /** The van has been hit (once). */
  hitVan: boolean;
}

export function driveStart(seed: number): DriveState {
  const r = mulberry32(seed * 19 + 5);
  const full = DRIVE.cycle.green + DRIVE.cycle.amber + DRIVE.cycle.red;
  // each light goes amber as a steady driver arrives, give or take: you have to read it
  const phase = DRIVE.lights.map((at) => {
    const arrive = at / (DRIVE.vmax * 0.92);
    return ((DRIVE.cycle.green - arrive + (r() - 0.5) * 4) % full + full) % full;
  });
  return { t: 0, d: 0, v: 0, lane: 0, x: 0, reds: 0, bumps: 0, said: [], lastLine: -99, arrived: null, done: false, flash: null, phase, passed: DRIVE.lights.map(() => false), hitVan: false };
}

/** The light's colour at time t. */
export function lightAt(st: DriveState, i: number, t = st.t): LightColour {
  const c = DRIVE.cycle, full = c.green + c.amber + c.red;
  const u = (((t + st.phase[i]) % full) + full) % full;
  return u < c.green ? "green" : u < c.green + c.amber ? "amber" : "red";
}

/** Ease the car between lanes. */
const easeX = (x: number, lane: number, dt: number) => (lane > x ? Math.min(lane, x + dt / DRIVE.laneSecs) : Math.max(lane, x - dt / DRIVE.laneSecs));

/** One step. `go`: the thumb is down. `steer`: a lane-change tap this step (-1 left, +1 right). `lines`: how many lines he has. */
export function driveStep(st: DriveState, dt: number, go: boolean, steer: -1 | 0 | 1, lines: number): DriveState {
  if (st.done) return st;
  const n: DriveState = { ...st, t: st.t + dt, said: st.said, passed: [...st.passed] };
  if (steer) n.lane = steer > 0 ? 1 : 0;
  n.x = easeX(st.x, n.lane, dt);
  n.v = go ? Math.min(DRIVE.vmax, st.v + DRIVE.accel * dt) : Math.max(0, st.v - DRIVE.brake * dt);
  // the van: your lane, from its back to its front; half out (x > 0.6) and you are past it
  const front = st.d + n.v * dt;
  const vanBack = DRIVE.van.at, vanFront = DRIVE.van.at + DRIVE.van.len;
  if (!st.hitVan && n.x < 0.6 && front > vanBack - 0.2 && st.d < vanFront) {
    n.hitVan = true; n.bumps++; n.v = 0; n.d = vanBack - 0.3;
    n.flash = { text: "BUMP", at: n.t, good: false };
  } else if (st.hitVan && n.x < 0.6 && front > vanBack - 0.2 && st.d < vanFront) {
    // still behind it: you can't drive through a van
    n.v = 0; n.d = Math.min(front, vanBack - 0.3);
  } else n.d = front;
  // the lights: crossing a stop line on red
  DRIVE.lights.forEach((at, i) => {
    if (!n.passed[i] && st.d < at && n.d >= at) {
      n.passed[i] = true;
      if (lightAt(n, i) === "red") { n.reds++; n.flash = { text: "RED LIGHT", at: n.t, good: false }; }
    }
  });
  // he talks when you let him
  if (n.v < DRIVE.talkBelow && n.t - st.lastLine > DRIVE.talkGap && n.said.length < lines && n.t > 2) {
    n.said = [...st.said, st.said.length];
    n.lastLine = n.t;
  }
  if (n.d >= DRIVE.length && n.arrived === null) { n.arrived = n.t; n.flash = { text: "ARRIVED", at: n.t, good: true }; }
  n.done = n.arrived !== null && n.t > n.arrived + 1.2 || n.t > DRIVE.onTime * 2;
  return n;
}

export function driveResult(st: DriveState): { won: boolean; onTime: boolean; reds: number; bumps: number; lines: number; time: number | null } {
  const onTime = st.arrived !== null && st.arrived <= DRIVE.onTime;
  return { won: onTime && st.reds === 0 && st.bumps === 0, onTime, reds: st.reds, bumps: st.bumps, lines: st.said.length, time: st.arrived };
}

/** The bot (the tests): stop for amber and red, pull out round the van and back in. */
export function driveBot(st: DriveState): { go: boolean; steer: -1 | 0 | 1 } {
  let go = true;
  DRIVE.lights.forEach((at, i) => {
    const gap = at - st.d;
    if (gap > 0 && gap < st.v * st.v / (2 * DRIVE.brake) + 6 && lightAt(st, i) !== "green") go = false;
  });
  const toVan = DRIVE.van.at - st.d;
  const steer: -1 | 0 | 1 = st.lane === 0 && toVan < 22 && toVan > -DRIVE.van.len ? 1 : st.lane === 1 && st.d > DRIVE.van.at + DRIVE.van.len + DRIVE.car + 2 ? -1 : 0;
  return { go, steer };
}

/** What he says, by the story's topics ("his mum, his digs, his finishing"); a few of each. */
const TOPIC_LINES: Record<string, string[]> = {
  mum: ["Mum's on nights again. She says hiya. She says, are you eating?", "She irons my training kit. She irons the socks. I've told her."],
  digs: ["My landlady does a roast Sundays. You've got to eat all of it. She stands there.", "There's a lad in my digs who snores. He says it's me. How can it be me?"],
  finishing: ["The gaffer says I snatch at it. Do I snatch at it? Don't say if I do.", "I lean back when I shoot. I know I do. I'm leaning back now, look."],
};
const ANY_LINES = ["Can I put the radio on? Is it this? No, that's the wipers.", "D'you still get nervous before games? I don't. I'm just asking.", "It's nice, this. What is it? Is it the expensive one?"];

export function passengerLines(topics: string | undefined): string[] {
  const words = (topics ?? "").toLowerCase();
  // the story's topics take turns, then the odd line about anything
  const byTopic = Object.entries(TOPIC_LINES).filter(([k]) => words.includes(k)).map(([, ls]) => ls);
  const mixed: string[] = [];
  for (let i = 0; i < 2; i++) for (const ls of byTopic) if (ls[i]) mixed.push(ls[i]);
  return [...mixed, ...ANY_LINES].slice(0, 7);
}
