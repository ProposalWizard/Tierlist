/**
 * lib/guest/bringIn.ts: A GUEST SIGNED IN, AND THE CAREERS COME TOO (card C1). Harry's rule for it: they keep the
 * career they were playing, every time, also when the account already has saves.
 *
 *  1. Every career played signed out in this browser (and, with guest accounts on, those of the guest account they
 *     came from) goes into a slot that is empty here AND online. The one being played goes first, and is the one open.
 *  2. A career leaves its old place only after the new copy has been read back and is the same one.
 *  3. No free slot: nothing is touched. The career waits here, still playable, and the player picks a save to put away
 *     (components/guest/SavesFull.tsx; that one is copied to Backups first).
 *  4. The account can't be asked (no signal): a slot empty here is used, the last one first, where another device's
 *     save is least likely. If one is there after all, the server refuses to write over it and the game's own "which
 *     save do you keep?" screen asks. Both copies exist until then.
 *
 * Their Hall of Fame, Backups and Knowitball XP come too.
 */
import type { CareerState } from "@/lib/star/types";
import {
  ANON_SCOPE, MAX_SAVE_SLOTS, clearCareer, clearCareerFromCloud, fetchOnlineSlots, guestSavesAreMovedByTheGame, loadActiveSlot, loadCareer,
  loadCareerSavedAt, loadStarPhase, moveBackupsInto, peekSlotCareer, saveActiveSlot, saveCareer, saveCareerToCloud, slotScope, summariseSave, takeOutCareer, unopenedSave,
  writeMovedSave, type OnlineSlotsAnswer, type SaveSlotSummary,
} from "@/lib/star/storage";
import { loadHall, mergeHall, saveHall } from "@/lib/star/hallOfFame";
import { copyBeforeReplace, copyWays, type CopyWays } from "@/lib/star/menu/replaceSave";
import { progressFingerprint } from "@/lib/star/saveClash";
import { endDeviceGuest } from "./deviceGuest";
import { guestIdToMove, forgetGuestToMove } from "./moveSaves";
import { moveXpBank } from "./xpBank";

/** The welcome gift: energy cans, in the career they signed in with, once an account. */
export const SIGN_IN_CANS = 2;
const GIFT_KEY = "kib-sign-in-gift-v1";

export interface BroughtIn {
  /** Slots the careers landed in, the one being played first. */
  moved: number[];
  /** His name, for the card. */
  name: string | null;
  cans: number;
  /** Knowitball XP that came along. */
  xp: number;
  /** Careers still waiting for a slot. */
  waiting: number;
  /** The player has seen the card for it (app/star-dev/page.tsx). */
  told?: boolean;
}
const NOTHING: BroughtIn = { moved: [], name: null, cans: 0, xp: 0, waiting: 0 };

interface Source { scope: string; slot: number; career: CareerState }
const nameOf = (c: CareerState) => `${c.player.firstName} ${c.player.lastName}`.trim();
/** Exactly the same save (already copied once). */
const twins = (a: CareerState | null, b: CareerState) => !!a && nameOf(a) === nameOf(b) && progressFingerprint(a) === progressFingerprint(b);
/** Read back after a write: the same man, at the same point, with the same record. */
const arrived = (a: CareerState | null, b: CareerState) => !!a && nameOf(a) === nameOf(b) && a.season === b.season && a.week === b.week
  && JSON.stringify(a.careerStats) === JSON.stringify(b.careerStats) && JSON.stringify(a.trial?.results) === JSON.stringify(b.trial?.results);

/** The careers to bring, the one being played first, then the last played. */
function careersOf(scope: string): Source[] {
  const active = loadActiveSlot(scope), out: Source[] = [];
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    const career = peekSlotCareer(scope, slot);
    if (career) out.push({ scope, slot, career });
  }
  const at = (s: Source) => (s.slot === active ? Infinity : loadCareerSavedAt(slotScope(s.scope, s.slot)));
  return out.sort((a, b) => at(b) - at(a));
}
function allSources(userId: string): Source[] {
  const guest = guestIdToMove();
  return [...careersOf(ANON_SCOPE), ...(guest && guest !== userId ? careersOf(guest) : [])];
}

/** How many careers are waiting to come into this account, and whose is first. */
export function guestCareersWaiting(userId: string): { count: number; first: SaveSlotSummary | null } {
  const all = allSources(userId);
  return { count: all.length, first: all[0] ? summariseSave(all[0].slot, all[0].career) : null };
}

/** Which slots are free, best first. */
export function freeSlots(userId: string, online: OnlineSlotsAnswer): number[] {
  const free: number[] = [];
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    if (peekSlotCareer(userId, slot) || unopenedSave(userId, slot)) continue;
    if (online.check === "ok" && online.slots.some((s) => s.slot === slot && (s.live || s.wontOpen))) continue;
    free.push(slot);
  }
  return online.check === "ok" ? free : free.reverse();
}

function giftOnce(userId: string): boolean {
  try {
    const given = JSON.parse(localStorage.getItem(GIFT_KEY) ?? "{}") as Record<string, 1>;
    if (given[userId]) return false;
    localStorage.setItem(GIFT_KEY, JSON.stringify({ ...given, [userId]: 1 }));
    return true;
  } catch { return false; }
}
const withGift = (c: CareerState): CareerState =>
  ({ ...c, signInGift: true, kibCans: { ...c.kibCans, basic: (c.kibCans?.basic ?? 0) + SIGN_IN_CANS } });

/** Copy, read back, and only then take the old one away. False: it is still exactly where it was. */
function moveOne(from: Source, userId: string, target: number): boolean {
  const oldScope = slotScope(from.scope, from.slot);
  const phase = loadStarPhase(oldScope);
  const landed = () => arrived(peekSlotCareer(userId, target), from.career);
  if (writeMovedSave(userId, target, from.career, phase) && landed()) { clearCareer(oldScope); return true; }
  // The device has no room for two copies at once: take it out, put it in the account, and put it back if that fails.
  clearCareer(slotScope(userId, target));
  const putBack = takeOutCareer(oldScope);
  if (writeMovedSave(userId, target, from.career, phase) && landed()) return true;
  clearCareer(slotScope(userId, target));
  putBack();
  return false;
}

/** What goes along with the careers: the Hall of Fame, Backups and XP. */
function bringTheRest(userId: string): number {
  for (const from of [ANON_SCOPE, guestIdToMove()]) {
    if (!from || from === userId) continue;
    moveBackupsInto(from, userId);
    const theirs = loadHall(from);
    if (theirs.entries.length && saveHall(userId, mergeHall(loadHall(userId), theirs))) saveHall(from, { entries: [], removed: [] });
  }
  return moveXpBank(userId);
}

/** Give the gift to the career in this slot; it is put in after the move, so a failed write only loses the gift. */
function giveGift(userId: string, slot: number): number {
  const c = peekSlotCareer(userId, slot);
  if (!c || c.retired || c.signInGift || !giftOnce(userId)) return 0;
  return saveCareer(withGift(c), slotScope(userId, slot)) ? SIGN_IN_CANS : 0;
}

function finish(userId: string, moved: number[], xp: number): BroughtIn {
  const cans = moved.length ? giveGift(userId, moved[0]) : 0;
  if (moved.length) saveActiveSlot(userId, moved[0]);
  const waiting = allSources(userId).length;
  if (!waiting) { endDeviceGuest(); forgetGuestToMove(); }
  const first = moved.length ? peekSlotCareer(userId, moved[0]) : null;
  return { moved, name: first ? nameOf(first) : null, cans, xp, waiting };
}

/**
 * Call it once the game knows who is signed in, before it reads the account's saves. Quick and silent when there is
 * nothing to bring. Uploads what it moved, except the first: the game opens that one and sends it itself.
 */
export async function bringGuestCareersIn(userId: string, askOnline: () => Promise<OnlineSlotsAnswer> = fetchOnlineSlots): Promise<BroughtIn> {
  guestSavesAreMovedByTheGame();
  loadCareer(userId); // a save from before accounts takes its place in Save 1 first, as it always has
  if (guestIdToMove() === userId) forgetGuestToMove(); // the guest account itself became the real one: nothing to move
  if (!allSources(userId).length) { const xp = bringTheRest(userId); endDeviceGuest(); return { ...NOTHING, xp }; }
  let online = await askOnline();
  if (online.check === "failed") online = await askOnline();

  // From here to the end nothing waits, so two tabs or a second run can never both move the same one.
  const free = freeSlots(userId, online), moved: number[] = [];
  for (const src of allSources(userId)) {
    // Copied before, and the page was closed before the old one went: it is there already.
    let twin = 0;
    for (let s = 1; s <= MAX_SAVE_SLOTS && !twin; s++) if (twins(peekSlotCareer(userId, s), src.career)) twin = s;
    if (twin) { clearCareer(slotScope(src.scope, src.slot)); moved.push(twin); continue; }
    const target = free[0];
    if (target === undefined) break;
    if (moveOne(src, userId, target)) { free.shift(); moved.push(target); }
  }
  const out = finish(userId, moved, bringTheRest(userId));
  for (const slot of moved.slice(1)) upload(userId, slot);
  return out;
}

function upload(userId: string, slot: number): void {
  const c = peekSlotCareer(userId, slot);
  if (c) void saveCareerToCloud(c, slot, { scope: slotScope(userId, slot) });
}

/**
 * Every save was full and the player picked one to put away. It is copied to Backups first (the copy online too);
 * no copy = null and nothing has changed. Then the waiting career takes its place.
 */
export async function bringInOver(userId: string, slot: number, ways: CopyWays = copyWays(userId, slot)): Promise<BroughtIn | null> {
  const old = peekSlotCareer(userId, slot);
  if (!(await copyBeforeReplace(old, ways))) return null;
  const src = allSources(userId)[0];
  if (!src) return null;
  const putBack = takeOutCareer(slotScope(userId, slot)); // one that would not open moves to Backups here
  if (peekSlotCareer(userId, slot) || unopenedSave(userId, slot)) return null;
  if (!moveOne(src, userId, slot)) { if (old) putBack(); return null; }
  const out = finish(userId, [slot], bringTheRest(userId));
  await clearCareerFromCloud(slot);
  upload(userId, slot);
  return out;
}
