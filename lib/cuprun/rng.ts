/** Seeded chance. Every use has its own named stream, so what you do in a match never changes what the next shop sells. */
export type Dice = Record<string, number>;
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; }
/** 0 to 1. The same seed, stream and turn always give the same number. */
export function roll(seed: string, dice: Dice, stream: string): number { const n = (dice[stream] = (dice[stream] ?? 0) + 1); return hash(`${seed}|${stream}|${n}|${hash(`${n}:${stream}:${seed}`)}`) / 4294967296; }
export function pick<T>(seed: string, dice: Dice, stream: string, from: readonly T[]): T { return from[Math.floor(roll(seed, dice, stream) * from.length)]; }
export function shuffled<T>(seed: string, dice: Dice, stream: string, from: readonly T[]): T[] { const a = [...from]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll(seed, dice, stream) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const daySeed = (d: Date) => `day-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
