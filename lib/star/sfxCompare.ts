/**
 * NOW AGAINST NEW — the match sounds, side by side (card M52, Dec 2026).
 *
 * "Compare each one with the sound file we already have, on the sound test
 * page. Swap the ones that win, but keep harder kicks sounding heavier."
 *
 * Data and maths only, for the Sound Lab's first layout. NOTHING HERE IS WIRED
 * INTO THE MATCH: the match keeps lib/star/matchSound.ts until each sound has
 * a yes. "Now" is the match's own sound (the lab's recipe copies); "new" is a
 * file in public/sfx, or its Sound Board replacement.
 */
import { LAB_EVENTS, processFile, renderRecipe, type Recipe, type Tweak } from "./sfxLab";

export interface ComparePair {
  /** What this pair is, when a sound has more than one ("Pass", "Hard shot"). */
  label?: string;
  now: { recipe?: Recipe; file?: string };
  /** Absent: nothing to compare (your header is a proper file already). */
  next?: { file: string; tweak?: Partial<Tweak> };
}
export interface CompareSound {
  id: string;
  label: string;
  emoji: string;
  about: string;
  pairs: ComparePair[];
}

const lab = (id: string): Recipe => {
  for (const e of LAB_EVENTS) for (const c of e.candidates) if (c.id === id && c.recipe) return c.recipe;
  throw new Error(`sfxCompare: no recipe ${id}`);
};

/** matchSound.ts playStrike for a clean strike at this power (0-1), layer for layer. */
export function strikeRecipe(p: number, bass = 0.3 + 0.7 * p, gain = 1): Recipe {
  const layers: Recipe["layers"] = [
    { type: "tone", wave: "sine", f0: 95 + 45 * (1 - bass), f1: 38 + 14 * (1 - bass), dur: 0.1 + 0.12 * p, gain: (0.45 + 0.4 * p) * gain, attack: 0.006 },
  ];
  if (p > 0.45) layers.push({ type: "tone", wave: "sine", f0: 60, f1: 32, dur: 0.16 + 0.08 * p, gain: 0.35 * p * gain, attack: 0.006 });
  layers.push({ type: "noise", filter: "bandpass", freq: 2600 + 1600 * p, dur: 0.035 + 0.03 * p, gain: (0.18 + 0.32 * p) * gain, q: 0.9, attack: 0.002 });
  layers.push({ type: "noise", filter: "lowpass", freq: 900, dur: 0.07, gain: 0.12 * gain, q: 0.7, attack: 0.002 });
  return { layers, room: 0 };
}

/** How a kick FILE is played at this power, so a harder kick still sounds heavier: lower, longer in the body. */
export const kickTweak = (p: number): Partial<Tweak> => ({ pitch: Math.round(3 - 5 * p), body: Math.round((-0.2 + 0.7 * p) * 100) / 100 });

export const COMPARE_SOUNDS: CompareSound[] = [
  {
    id: "kick", label: "Kick", emoji: "⚽", about: "Three strengths. A harder kick must still sound heavier.",
    pairs: [
      { label: "Pass", now: { recipe: strikeRecipe(0.2) }, next: { file: "kick-soft" } },
      { label: "Shot", now: { recipe: strikeRecipe(0.6) }, next: { file: "kick-hard", tweak: kickTweak(0.6) } },
      { label: "Hard shot", now: { recipe: strikeRecipe(1) }, next: { file: "kick-hard", tweak: kickTweak(1) } },
    ],
  },
  { id: "net", label: "Net", emoji: "🥅", about: "The ball hits the net.", pairs: [{ now: { recipe: lab("net/match") }, next: { file: "goal-net" } }] },
  { id: "gloves", label: "Gloves", emoji: "🧤", about: "The keeper saves it.", pairs: [{ now: { recipe: lab("save/match") }, next: { file: "keeper-save" } }] },
  {
    id: "roar", label: "Crowd roar", emoji: "🎉", about: "Your goal, at a small ground and a big one.",
    pairs: [
      { label: "Small ground", now: { recipe: lab("goal/match") }, next: { file: "crowd-cheer-small" } },
      { label: "Big ground", now: { recipe: lab("goal/match") }, next: { file: "crowd-cheer-stadium" } },
    ],
  },
  { id: "groan", label: "Crowd groan", emoji: "😮", about: "A near miss or a save.", pairs: [{ now: { recipe: lab("ooh/match") }, next: { file: "crowd-groan" } }] },
  {
    id: "whistle", label: "Whistle", emoji: "📣", about: "Kick-off, half time and full time. Now they are all the same.",
    pairs: [
      { label: "Kick-off", now: { recipe: lab("whistle/match") }, next: { file: "whistle-start" } },
      { label: "Half time", now: { recipe: lab("whistle/match") }, next: { file: "whistle-half" } },
      { label: "Full time", now: { recipe: lab("whistle/match") }, next: { file: "whistle-full" } },
    ],
  },
  { id: "post", label: "Post", emoji: "🔔", about: "Off the post or bar. The new one was made for this page.", pairs: [{ now: { recipe: lab("post/match") }, next: { file: "match-post" } }] },
  { id: "header", label: "Your header", emoji: "🙂", about: "Already a proper sound file, so it stays.", pairs: [{ now: { file: "match-header" } }] },
];

export type CompareChoice = "now" | "new";
export type CompareChoices = Record<string, CompareChoice>;
/** The sounds that need an answer (the header has nothing to compare). */
export const COMPARE_ASKED = COMPARE_SOUNDS.filter((s) => s.pairs.some((p) => p.next));

/** Loudness of the loudest tenth of a second. */
export function loudestRms(s: Float32Array, sampleRate: number): number {
  const w = Math.max(1, Math.min(s.length, Math.floor(sampleRate * 0.1)));
  let e = 0, best = 0;
  for (let i = 0; i < s.length; i++) {
    e += s[i] * s[i];
    if (i >= w) e -= s[i - w] * s[i - w];
    if (e > best) best = e;
  }
  return Math.sqrt(best / w);
}

/** The new sound played as loud as the one it is compared with, so the louder one does not just win. Never past full scale. */
export function matchLoudness(next: Float32Array, now: Float32Array, sampleRate: number): Float32Array {
  const a = loudestRms(next, sampleRate), b = loudestRms(now, sampleRate);
  if (!(a > 0) || !(b > 0)) return next;
  let peak = 0;
  for (let i = 0; i < next.length; i++) peak = Math.max(peak, Math.abs(next[i]));
  const g = Math.min(b / a, peak > 0 ? 0.98 / peak : 1);
  return next.map((v) => v * g);
}

/** Both sides of a pair, lifted or lowered together so every pair can be heard (the match's groan is
 *  very quiet, the header very loud). Never changes one against the other. */
const forTheEar = (s: Float32Array, nowRms: number): Float32Array => {
  const g = nowRms > 0 ? Math.max(1, 0.06 / nowRms) * Math.min(1, 0.26 / nowRms) : 1;
  return g === 1 ? s : s.map((v) => Math.max(-1, Math.min(1, v * g)));
};

/** Samples for one side of a pair. `loadFile` gives a file's samples (the page), or null. */
export async function compareSamples(pair: ComparePair, side: CompareChoice, sampleRate: number, loadFile: (name: string) => Promise<Float32Array | null>): Promise<Float32Array | null> {
  const now = pair.now.recipe ? renderRecipe(pair.now.recipe, undefined, sampleRate) : pair.now.file ? await loadFile(pair.now.file) : null;
  const rms = now ? loudestRms(now, sampleRate) : 0;
  if (side === "now") return now && forTheEar(now, rms);
  if (!pair.next) return null;
  const raw = await loadFile(pair.next.file);
  if (!raw) return null;
  const out = processFile(raw.slice(), sampleRate, pair.next.tweak);
  return now ? forTheEar(matchLoudness(out, now, sampleRate), rms) : out;
}

/** The answers as text to paste. */
export function exportChoices(c: CompareChoices): string {
  return ["Match sounds, now against new:", ...COMPARE_ASKED.map((s) => `- ${s.label}: ${c[s.id] === "new" ? "use the new one" : c[s.id] === "now" ? "keep the one we have" : "not chosen"}`)].join("\n");
}
