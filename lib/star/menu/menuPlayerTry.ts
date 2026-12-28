/**
 * THE MENU PLAYER'S PICTURE ON A WEAK PHONE (card E1, 28 Dec 2026): every phone makes the picture once now, Low
 * quality too. Making it is the heaviest thing the menu does, so a phone whose page dies half way through is
 * noticed: the look being made is written down first and rubbed out at the end. Found still written down twice,
 * that look is not tried again and the drawn player stands there instead.
 */
const KEY = "star-menu-player-try";
/** Half-finished tries before a look is left to the drawn player. */
export const MENU_PLAYER_TRIES = 2;
/** The drawn player stands in after this long while the picture is still being made (a slow phone). */
export const STAND_IN_MS = 6000;

type Try = { key: string; n: number };
function read(): Try | null {
  try { const t = JSON.parse(localStorage.getItem(KEY) ?? "null") as Try | null; return t && typeof t.key === "string" ? t : null; } catch { return null; }
}

/** May the picture for this look be made? */
export function mayMakeMenuPlayer(key: string): boolean {
  const t = read();
  return !(t && t.key === key && t.n >= MENU_PLAYER_TRIES);
}
/** The look this page has already written down: opening the menu again while it is being made is the same try. */
let mine: string | null = null;
export function startMenuPlayerTry(key: string): void {
  if (mine === key) return;
  mine = key;
  const t = read();
  try { localStorage.setItem(KEY, JSON.stringify({ key, n: t && t.key === key ? t.n + 1 : 1 })); } catch { /* full or private: no memory of it */ }
  // the player shut or left the page himself (a crash never gets to say this): not a failed try
  if (typeof window !== "undefined") window.addEventListener("pagehide", endMenuPlayerTry, { once: true });
}
export function endMenuPlayerTry(): void {
  mine = null;
  try { localStorage.removeItem(KEY); } catch { /* fine */ }
}
