/**
 * UNSAVEABLE: the players and the questions.
 *
 * public/unsaveable/players.txt holds everyone people have heard of, deep.txt
 * everyone else (made by tools/unsaveable/build.py). One line a player:
 *   name <tab> birth year (2) fame (1) then 2 letters for every condition
 *   they meet <tab> other names people type
 * Everything runs in the browser: no server call, no database.
 */
import raw from "./conditions.json";

export type CondKind = "club" | "nation" | "list" | "pos" | "body" | "born" | "name" | "age";
export interface Condition {
  /** its number in the player file */
  n: number;
  id: string;
  kind: CondKind;
  /** "played for" */
  small: string;
  /** "Arsenal" */
  big: string;
  /** "never played for Arsenal" */
  no: string;
  /** clubs: "EF0107 FFFFFF sleeves"; nations: the flag code */
  look: string;
  /** the whole sentence, where the label is a shortened one */
  full?: string;
}

export const CONDITIONS: Condition[] = (raw as string[][]).map((c, n) => ({
  n, id: c[0], kind: c[1] as CondKind, small: c[2], big: c[3], no: c[4], look: c[5] ?? "", full: c[6],
}));
const BY_ID = new Map(CONDITIONS.map((c) => [c.id, c]));
export function condition(id: string): Condition {
  const c = BY_ID.get(id);
  if (!c) throw new Error(`Unsaveable has no condition called ${id}`);
  return c;
}

/** A heading only one of our own boards uses. Who fits is written on that board, not in the player file. */
export function addCondition(id: string, small: string, big: string, full: string) {
  if (!BY_ID.has(id)) BY_ID.set(id, { n: -1, id, kind: "list", small, big, no: "", look: "", full });
}

export interface Player {
  i: number;
  name: string;
  /** 0 = not known */
  born: number;
  /** everyday page views, worked back from the file's log scale */
  fame: number;
  codes: string;
  /** name without accents, lower case, then the other names people type */
  keys: string[];
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const DIGIT = new Uint8Array(128);
for (let i = 0; i < 64; i++) DIGIT[B64.charCodeAt(i)] = i;
const pair = (s: string, at: number) => DIGIT[s.charCodeAt(at)] * 64 + DIGIT[s.charCodeAt(at + 1)];

const ODD: Record<string, string> = { ø: "o", đ: "d", ł: "l", ß: "ss", æ: "ae", ı: "i", ð: "d", þ: "th", œ: "oe", ə: "e", "’": "'" };
/** "Sørloth" and "sorloth" are the same name. */
export function fold(s: string): string {
  const low = s.toLowerCase();
  if (/^[a-z' .-]*$/.test(low)) return low;
  return low.replace(/[øđłßæıðþœə’]/g, (c) => ODD[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function parsePlayers(text: string, from = 0): Player[] {
  const out: Player[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [name, code, also] = line.split("\t");
    out.push({
      i: from + out.length,
      name,
      born: code.startsWith("--") ? 0 : 1850 + pair(code, 0),
      fame: 2 ** (DIGIT[code.charCodeAt(2)] / 4.1) - 1,
      codes: code.slice(3),
      keys: also ? [fold(name), ...also.split(",")] : [fold(name)],
    });
  }
  return out;
}

/** Conditions worked out here, not stored in the player file. */
const LPL = condition("Lpl").n;
const CALC = new Map<number, (p: Player) => boolean>([
  [condition("nop").n, (p) => meets(p, LPL) < 0],
  [condition("one").n, (p) => !p.name.includes(" ")],
  [condition("hyp").n, (p) => p.name.includes("-")],
  [condition("ini").n, (p) => { const w = p.keys[0].split(" "); return w.length > 1 && w[0][0] === w[w.length - 1][0]; }],
  [condition("yng").n, (p) => p.born >= 2005],
  [condition("old").n, (p) => p.born > 0 && p.born < 1960],
]);
/** How strongly a player meets a condition: 0 (just) to 3 (a lot), or -1 = does not. */
export function meets(p: Player, cond: number): number {
  const calc = CALC.get(cond);
  if (calc) return calc(p) ? 3 : -1;
  const c = p.codes;
  for (let i = 0; i < c.length; i += 2) {
    const v = pair(c, i);
    if (v >> 2 === cond) return v & 3;
  }
  return -1;
}
/** Safe to show as an answer. A club he hardly played for, or was only on the books of, still counts if you type him. */
export const sure = (p: Player, id: string) => { const c = condition(id); return meets(p, c.n) >= (c.kind === "club" ? 1 : 0); };

/** A short name for a player that stays the same when the file is rebuilt (for links and saves). */
export function playerKey(p: { name: string; born: number }): string {
  let h = 2166136261 ^ p.born, g = 5381;
  for (let i = 0; i < p.name.length; i++) {
    const c = p.name.charCodeAt(i);
    h = Math.imul(h ^ c, 16777619);
    g = (Math.imul(g, 33) + c) | 0;
  }
  const v = (h ^ (g << 7) ^ (g >>> 9)) >>> 0;
  return B64[v & 63] + B64[(v >>> 6) & 63] + B64[(v >>> 12) & 63] + B64[(v >>> 18) & 63] + B64[(v >>> 24) & 63];
}
