/**
 * The 3D signing scene's words and settings (/star-3d-area-dev/signing, and
 * the career's signing when Settings → Look → "Signing scene" is 3D, the default).
 *
 * The scene itself is live three.js: lib/star/signing3dScene.ts (the office,
 * camera and timeline) and lib/star/signing3dRig.ts (the people). This file
 * is plain data and small pure helpers, so it can be tested and imported
 * anywhere without pulling three.js in.
 */
import { useSyncExternalStore } from "react";
import { ACCESSORIES } from "./store/catalogue";
import { MONEY_SIGN } from "./money";

/** A line across the desk. "talk" = over your shoulder at him; "reply" =
 *  over his shoulder at you. */
export interface SigningLine { who: "boss" | "you"; shot: "talk" | "reply"; text: string }

const WORD_NUM = ["no", "one", "two", "three", "four", "five", "six"];

/** The script (25 Dec 2026, docs/life/HOW_PEOPLE_TALK.md), with the real seasons and shirt number dropped in. */
export function signingLines(t: { seasons?: number | null; number?: number | null; kind?: "trial" | "transfer" } = {}): SigningLine[] {
  const seasons = t.seasons ?? 2;
  const len = seasons >= 1 && seasons < WORD_NUM.length ? WORD_NUM[seasons] : String(seasons);
  const lenWords = `${len[0].toUpperCase()}${len.slice(1)} season${seasons === 1 ? "" : "s"}`;
  const shirt = t.number != null ? `, the number ${t.number} shirt` : "";
  return [
    // A transfer has no trial behind it: he has been watching you play.
    t.kind === "transfer"
      ? { who: "boss", shot: "talk", text: "Sit down. I've been to see you four times. I paid, as well." }
      : { who: "boss", shot: "talk", text: "Sit down. I missed my dinner for that trial." },
    { who: "you", shot: "reply", text: "Was I any good?" },
    { who: "boss", shot: "talk", text: `${lenWords}${shirt}. Don't ask me again.` },
    { who: "you", shot: "reply", text: "Right. Yeah. Where do I sign?" },
    { who: "boss", shot: "talk", text: "Read it first. Nobody ever reads it." },
  ];
}

/** The fixed sample in the test area (Enfield Town, 2 seasons, #39). */
export const SIGNING_LINES = signingLines({ seasons: 2, number: 39 });

export const SAMPLE_TERMS = {
  club: "Enfield Town",
  manager: "Oscar Bianchi",
  playerName: "Sam Carter",
  seasons: 2,
  wage: 35,
  number: 39,
  position: "ST",
};

/** The contract's rows, in the order they are printed. */
export function contractRows(t: { seasons?: number | null; wage?: number | null; number?: number | null; position?: string | null; season?: string | null }): [string, string][] {
  const money = (n: number) => `${MONEY_SIGN}${Math.round(n).toLocaleString("en-GB")}`;
  const rows: [string, string][] = [
    ["Length", t.seasons ? `${t.seasons} season${t.seasons === 1 ? "" : "s"}` : ""],
    ["From", t.season ?? ""],
    ["Wage", t.wage ? `${money(t.wage)} / wk` : ""],
    ["Shirt", t.number != null ? `#${t.number}` : ""],
    ["Position", t.position ?? ""],
  ];
  return rows.filter(([, v]) => v);
}

/** What the scene needs to know about each accessory worn. */
export interface WornAccessory { id: string; slot: string; color: string; color2?: string; stripes?: string[] }

/**
 * The accessories that show in 3D, from the career's equipped slots.
 * Celebrations are moves, not things you wear, so they never show here.
 */
export function wornAccessories(equipped: Record<string, string> | undefined): WornAccessory[] {
  const out: WornAccessory[] = [];
  for (const [slot, id] of Object.entries(equipped ?? {})) {
    const a = ACCESSORIES.find((x) => x.id === id && x.slot === slot);
    if (!a || a.slot === "celebration") continue;
    out.push({ id: a.id, slot: a.slot, color: a.color, color2: a.color2, stripes: a.stripes });
  }
  return out;
}

/** The Star Pass sunglasses that show on your face, when you wear them (lib/star/passThings.ts, wearables.ts `wearing`). */
export const AVIATORS_ITEM = "aviators-pass";

/** Which store accessories have a 3D model in the signing scene, and which don't. */
export const SIGNING3D_ACCESSORY_SLOTS = ["head", "neck", "arms", "wrists", "hands", "boots", "armband"] as const;

// ── The Settings switch: "Signing scene: 3D | Drawn", per device ──
// 3D by default since 3 Oct 2026 (it plays and is fixed); "Drawn" is the
// picture signing exactly as it was. The stored values stay "on"/"off" (3D /
// Drawn), so a phone that already chose keeps its choice.

export const SIGNING_3D_KEY = "star-signing-3d";
let stored: boolean | undefined;
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return typeof localStorage === "undefined" || localStorage.getItem(SIGNING_3D_KEY) !== "off";
  } catch {
    return true;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === SIGNING_3D_KEY) { stored = undefined; listeners.forEach((f) => f()); }
  });
}

export function signing3dOn(): boolean {
  return true; // Decided, no toggle (12 Oct 2026): the stored choice is ignored.
}

export function setSigning3d(on: boolean): void {
  try { localStorage.setItem(SIGNING_3D_KEY, on ? "on" : "off"); } catch { /* in-memory still changes */ }
  stored = on;
  listeners.forEach((f) => f());
}

function subscribe(f: () => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

/** The switch, re-rendering when Settings flips it. (The server can't know: Drawn there.) */
export function useSigning3d(): boolean {
  return useSyncExternalStore(subscribe, signing3dOn, () => false);
}

// ── The Settings switch: "3D shop player: New | Old", per device, New by default ──
// Old is the first CC0 footballer the walk-around shop had, exactly as it was.

export type Shop3dPlayerLook = "new" | "old";
export const SHOP3D_PLAYER_KEY = "star-shop3d-player";
let storedShop: Shop3dPlayerLook | undefined;
const shopListeners = new Set<() => void>();

function readShop(): Shop3dPlayerLook {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(SHOP3D_PLAYER_KEY) === "old" ? "old" : "new";
  } catch {
    return "new";
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === SHOP3D_PLAYER_KEY) { storedShop = undefined; shopListeners.forEach((f) => f()); }
  });
}

export function shop3dPlayerLook(): Shop3dPlayerLook {
  return "new"; // Decided, no toggle (12 Oct 2026): the stored choice is ignored.
}

export function setShop3dPlayerLook(v: Shop3dPlayerLook): void {
  try { localStorage.setItem(SHOP3D_PLAYER_KEY, v); } catch { /* in-memory still changes */ }
  storedShop = v;
  shopListeners.forEach((f) => f());
}

export function useShop3dPlayerLook(): Shop3dPlayerLook {
  return useSyncExternalStore(
    (f) => { shopListeners.add(f); return () => { shopListeners.delete(f); }; },
    shop3dPlayerLook, () => "new" as const,
  );
}
