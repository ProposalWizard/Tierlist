// Kits for the 3D goal films, as close to the real ones as the Style A shirt allows (RUL-KIB-017: long videos may
// look real). `band` and `stripes` are put on by film.mjs (the shirt shader's pattern uniform), the rest is the
// game's own kit plumbing: shirt, shorts (the engine view uses the shorts as the trim). Clubs not listed here fall
// back to their two colours from engine.mjs.
import { CLUBS as UCL_CLUBS } from "../engine.mjs";
// Another war: IMP_KITS = a module exporting { clubs, kits } (club rows like engine.mjs, kits like `real` below). Unset = UCL.
const EXT = process.env.IMP_KITS ? await import(process.env.IMP_KITS) : {};
const CLUBS = EXT.clubs || UCL_CLUBS;

const real = {
  Stuttgart: {
    home: { shirt: "#f4f4f4", shorts: "#f4f4f4", pattern: { kind: "band", colour: "#d71920" } },
    away: { shirt: "#d71920", shorts: "#d71920", pattern: null },
    gk: { shirt: "#16a34a", shorts: "#16a34a" },
  },
  PSV: {
    home: { shirt: "#d71920", shorts: "#141414", pattern: { kind: "stripes", colour: "#f4f4f4" } },
    away: { shirt: "#141414", shorts: "#141414", pattern: null },
    gk: { shirt: "#7c3aed", shorts: "#7c3aed" },
  },
};

export const CODES = { Stuttgart: "STU", PSV: "PSV", "Real Madrid": "RMA", Inter: "INT", Bayern: "BAY", Barcelona: "BAR", Arsenal: "ARS", Liverpool: "LIV", "Man City": "MCI", "Man United": "MUN" };

export function kitFor(club, which) {
  const r = (EXT.kits?.[club] || real[club])?.[which];
  if (r) return r;
  const c = CLUBS.find((x) => x[0] === club);
  const c1 = c?.[4] ?? "#cccccc", c2 = c?.[5] ?? "#222222";
  if (which === "gk") return { shirt: "#ffe81a", shorts: "#ffe81a" };
  return which === "home" ? { shirt: c1, shorts: c1, pattern: null } : { shirt: c2, shorts: c2, pattern: null };
}

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const KITS = {
  /** Two shirts too alike to tell apart on the pitch. */
  clash(a, b) { const p = hex(a.shirt), q = hex(b.shirt); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 90; },
};
