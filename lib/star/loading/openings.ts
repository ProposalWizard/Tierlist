/**
 * THE OPENINGS YOU UNLOCK (card B2; Harry: make them rewards). What plays when the game opens:
 *
 *   Icon         the golden ball of the app icon: everyone starts with it
 *   Trophy lift  your first trophy unlocks it
 *   Trophy roar  winning the Golden Ball unlocks it
 *
 * Kept on this device, not in a save: the opening plays before the game knows who you are. A career you have already
 * played counts the moment it is opened, and so does one in the Hall of Fame; what is unlocked stays unlocked, even
 * if that save is deleted. You pick in Settings → Opening (components/star/OpeningPicker.tsx). The page tells you
 * once when you earn one (components/star/OpeningUnlocked.tsx).
 *
 * BootScreen reads the choice in a tiny script before anything is drawn: `openingScript` and `openingToPlay` must
 * agree, and tests/star/openings.mts runs both.
 */
import { useSyncExternalStore } from "react";

export type OpeningId = "boot-icon-motion" | "boot-trophy-lift" | "boot-trophy-roar";

export interface Opening {
  /** The variant it plays (pick.ts LOAD_VARIANTS "first-load"). */
  id: OpeningId;
  name: string;
  /** How you get it, on its card. */
  how: string;
  /** Said once, when you earn it. */
  won?: string;
  /** Its picture on the card and in the message. */
  still: string;
}
export const OPENINGS: readonly Opening[] = [
  { id: "boot-icon-motion", name: "Icon", how: "Everyone starts with this one.", still: "/star/loading/intro-icon.webp" },
  { id: "boot-trophy-lift", name: "Trophy lift", how: "Win your first trophy to unlock.", won: "You have won your first trophy.", still: "/star/loading/intro-lift-card.webp" },
  { id: "boot-trophy-roar", name: "Trophy roar", how: "Win the Golden Ball to unlock.", won: "You have won the Golden Ball.", still: "/star/loading/intro-roar-card.webp" },
];
export const FIRST_OPENING: OpeningId = "boot-icon-motion";
const isOpening = (v: unknown): v is OpeningId => OPENINGS.some((o) => o.id === v);

export const OPENING_KEY = "kib-opening";
export interface OpeningState {
  pick: OpeningId;
  /** Unlocked on this device. */
  got: OpeningId[];
  /** Unlocked and already told. */
  told: OpeningId[];
}
const START: OpeningState = { pick: FIRST_OPENING, got: [], told: [] };

/** What is stored, made safe: nothing stored or a broken note = the first opening, nothing unlocked. */
export function readOpenings(raw: string | null): OpeningState {
  try {
    const m = raw ? (JSON.parse(raw) as Partial<Record<keyof OpeningState, unknown>>) : null;
    if (!m || typeof m !== "object") return START;
    const list = (v: unknown) => (Array.isArray(v) ? v.filter(isOpening) : []);
    return { pick: isOpening(m.pick) ? m.pick : FIRST_OPENING, got: list(m.got), told: list(m.told) };
  } catch { return START; }
}
export const openingUnlocked = (s: OpeningState, id: OpeningId) => id === FIRST_OPENING || s.got.includes(id);
/** The one that plays: your pick while it is unlocked, else the first. */
export const openingToPlay = (s: OpeningState): OpeningId => (openingUnlocked(s, s.pick) ? s.pick : FIRST_OPENING);

/** What a career, or a Hall of Fame entry, has earned. */
export function openingsEarned(c: { trophies: number; goldenBalls: number }): OpeningId[] {
  const out: OpeningId[] = [];
  if (c.trophies > 0) out.push("boot-trophy-lift");
  if (c.goldenBalls > 0) out.push("boot-trophy-roar");
  return out;
}
/** `s` with these unlocked; the same object when nothing is new. */
export function withEarned(s: OpeningState, ids: OpeningId[]): OpeningState {
  const fresh = ids.filter((id, i) => id !== FIRST_OPENING && !s.got.includes(id) && ids.indexOf(id) === i);
  return fresh.length ? { ...s, got: [...s.got, ...fresh] } : s;
}
/** Earned but not yet told, the first one won first. */
export const openingNews = (s: OpeningState): OpeningId | null => s.got.find((id) => !s.told.includes(id)) ?? null;

/** Your club's shirt, for the shirt and the ribbons of the two you win: kept beside the choice, because the opening
 *  plays before the save is read. */
export const OPENING_KIT_KEY = "kib-opening-kit";
const HEX = /^#[0-9a-f]{6}$/i;
/** null: the pictures' own white. */
export function openingKit(): string | null {
  try { const k = localStorage.getItem(OPENING_KIT_KEY); return k && HEX.test(k) ? k : null; } catch { return null; }
}
export function noteOpeningKit(shirt: string | null | undefined): void {
  if (!shirt || !HEX.test(shirt) || shirt === openingKit()) return;
  try { localStorage.setItem(OPENING_KIT_KEY, shirt); } catch { /* white next time */ }
}

/** Run as the page is read (BootScreen): marks the opening that plays, and your club's colour, on the screen's own element,
 *  before it is drawn. */
export const openingScript = `(function(){try{var r=document.currentScript.parentNode,s={};try{s=JSON.parse(localStorage.getItem(${JSON.stringify(OPENING_KEY)})||"{}")||{}}catch(e){}
var ids=${JSON.stringify(OPENINGS.map((o) => o.id))},f=ids[0],p=ids.indexOf(s.pick)>0&&Array.isArray(s.got)&&s.got.indexOf(s.pick)>=0?s.pick:f;r.setAttribute("data-opening",p);
var k=localStorage.getItem(${JSON.stringify(OPENING_KIT_KEY)});if(k&&/^#[0-9a-f]{6}$/i.test(k))r.style.setProperty("--kit",k)}catch(e){}})();`;

// --- this device's copy -----------------------------------------------------
let state: OpeningState | null = null;
const listeners = new Set<() => void>();
function now(): OpeningState {
  if (state) return state;
  try { state = readOpenings(typeof localStorage === "undefined" ? null : localStorage.getItem(OPENING_KEY)); } catch { state = START; }
  return state;
}
function save(next: OpeningState): void {
  if (next === now()) return;
  state = next;
  try { localStorage.setItem(OPENING_KEY, JSON.stringify(next)); } catch { /* this visit still has it */ }
  listeners.forEach((f) => f());
}
/** Unlock what these careers have earned (the open save, the Hall of Fame). Cheap: called on every save. */
export function noteOpenings(...careers: { trophies: number; goldenBalls: number }[]): void {
  save(withEarned(now(), careers.flatMap(openingsEarned)));
}
export function pickOpening(id: OpeningId): void {
  const s = now();
  if (openingUnlocked(s, id)) save({ ...s, pick: id });
}
export function openingTold(id: OpeningId): void {
  const s = now();
  if (!s.told.includes(id)) save({ ...s, told: [...s.told, id] });
}
export const currentOpening = (): OpeningId => openingToPlay(now());
export const useOpenings = (): OpeningState =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, now, () => START);
