/**
 * SOUND, ASKED ONCE (X34; Harry's N to Z list, 30 Dec 2026: "Ask once on the first run"). Music stays off by default
 * (Mikey, 21 Oct 2026) and most players never found it. A new player is asked one time, before he makes his player; the
 * tap is also what a browser wants before it plays anything. It writes the same two switches as Settings (sfx.ts and
 * gameMusic.ts) and keeps nothing of its own: a device where either has been set is never asked, so an old player, or
 * one who used the menu's music button, does not see it. While music is out of the game (gameMusic.ts MUSIC_IN_GAME) it
 * asks about, and writes, the sound alone. Pure except the reads. Tested in tests/star/soundAsk.mts.
 */
import { MUSIC_KEY } from "./gameMusic";
import { SFX_KEY } from "./sfx";

export interface SoundAskFacts { careers: number; music: string | null; sfx: string | null; driven: boolean }
/** Ask? Only with no career on this device or account, and nothing chosen yet. A driven browser is not asked (its scripts would stop at the card). */
export const soundAskDue = (f: SoundAskFacts): boolean => f.careers === 0 && f.music === null && f.sfx === null && !f.driven;

export function soundAskHere(careers: number): boolean {
  try {
    return soundAskDue({ careers, music: localStorage.getItem(MUSIC_KEY), sfx: localStorage.getItem(SFX_KEY), driven: navigator.webdriver && localStorage.getItem("star-title-force") !== "1" });
  } catch { return false; }
}
