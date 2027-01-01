// How a defender falls for your moves. Rebuilt from Leo's finished game.
// Read from the compiled code but NOT tested against the real game (leo-core.mjs was).

// One row per Opponent level: Off, Easy, Normal, Hard, World class
export const DEF = [
  null,
  { react: 0.30, bite: 0.95, acc: 7.5, jockey: 3.4, run: 6.2, poke: 0.45, nut: 0.75 },
  { react: 0.24, bite: 0.75, acc: 9.5, jockey: 4.0, run: 7.0, poke: 1.0, nut: 0.50 },
  { react: 0.17, bite: 0.50, acc: 12.2, jockey: 4.6, run: 7.6, poke: 1.9, nut: 0.32 },
  { react: 0.11, bite: 0.32, acc: 15.5, jockey: 5.1, run: 8.1, poke: 3.0, nut: 0.18 },
];
// One row per Defender style: Balanced, Aggressive, Patient, Passive
export const STY = [
  { gap: 1.8, poke: 1, press: 1, bite: 0 },
  { gap: 1.25, poke: 2.3, press: 1.3, bite: 0.16 },
  { gap: 2.2, poke: 0.45, press: 0.85, bite: -0.13 },
  { gap: 3.1, poke: 0.1, press: 0.6, bite: -0.1 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Chance he buys a fake. q = how convincing the move is (chop 0.95, elastico 1).
// fakes = how many you have already done; combo = the last fake was under 0.9 s ago and went the other way.
export function feintChance({ level, style, dist, q, fakes, combo, shot }) {
  if (dist > 4.6) return 0;
  const bite = DEF[level].bite + STY[style].bite;
  if (shot) return clamp(bite + 0.1, 0.1, 0.97);                      // fake shot
  const base = dist < 3 ? 0.45 + 0.55 * q : 0.2925 + 0.3575 * q;      // works less from further away
  return clamp(base * bite * 0.93 ** Math.max(0, fakes - 2) + (combo ? 0.14 : 0), 0, 0.98);
}
// Once fooled: when he starts going the wrong way, and for how long (seconds).
export function feintTime({ level, combo, shot }) {
  const { react, bite } = DEF[level];
  if (shot) return { delay: 0.8 * react, lasts: 0.42 };
  return combo ? { delay: 0.75 * react, lasts: 0.27 + 0.216 * bite } : { delay: react, lasts: 0.2 + 0.16 * bite };
}
// Chance of a nutmeg. Ball must pass within 0.34 m of him, 0.3 to 3 m ahead.
export function nutmegChance({ level, style, ahead, ballSpeed, defSpeed, fooledOrPoking }) {
  return clamp(DEF[level].nut + (fooledOrPoking ? 0.34 : 0) + Math.min(0.2, 0.05 * defSpeed)
    + (ahead > 2 ? -0.15 : ahead < 0.9 ? -0.12 : 0.05) + (ballSpeed > 5 ? 0.08 : -0.1) + (style === 1 ? 0.1 : 0), 0.04, 0.97);
}
