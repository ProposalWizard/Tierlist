/**
 * NEW CAREER WITH EVERY SAVE IN USE (card E3, 28 Dec 2026): one Replace button per save. Before anything goes, a copy
 * of the old career is kept (Saves → Backups; the account when this device is full). What the account holds online in
 * that slot is copied too when it is not the same career at the same point: another career, the same one played further
 * on another device, or one that will not open. If a copy cannot be kept the answer is false and nothing was touched.
 */
import type { CareerState } from "../types";
import type { OnlineSlot } from "../onlineSlots";
import { WHY_DELETED, backupCareer, backupCareerOnline, fetchOnlineSlots, keepUnopenedOnline, loadCareerFromCloud } from "../storage";

/** The words shown when no copy could be kept. */
export const REPLACE_REFUSED = "No copy of this career could be kept, so nothing was changed. Try again in a moment. If it still says this, this device is full.";

/** The parts that touch storage or the network, so the rule can be tested without either. */
export interface CopyWays {
  here: (c: CareerState) => boolean;
  account: (c: CareerState) => Promise<boolean>;
  /** What the account holds in this slot; null = nothing, or not signed in, or it could not be asked. */
  online: () => Promise<OnlineSlot | null>;
  /** Fetch that one: opened, or "kept" when it will not open and went to Backups as it is; null = it could not be had. */
  onlineCareer: () => Promise<CareerState | "kept" | null>;
}

const nameOf = (c: CareerState) => `${c.player.firstName} ${c.player.lastName}`.trim();
const point = (s: { season?: number; week?: number }) => (s.season ?? 0) * 1000 + (s.week ?? 0);

/** Is the online one already covered by the copy of `career`? */
function sameOrOlder(online: OnlineSlot, career: CareerState | null): boolean {
  return !!career && !online.wontOpen && online.playerName === nameOf(career) && point(online) <= point(career);
}

export async function copyBeforeReplace(career: CareerState | null, w: CopyWays): Promise<boolean> {
  if (career && !w.here(career) && !(await w.account(career))) return false;
  const online = await w.online();
  if (!online || sameOrOlder(online, career)) return true;
  const other = await w.onlineCareer();
  return other === "kept" || (!!other && (w.here(other) || (await w.account(other))));
}

/** On a bad signal the account may never answer: after this long it counts as a no (as in keepCopyThen.ts). */
const WAIT_MS = 12_000;
const inTime = <T,>(p: Promise<T>, no: T) => new Promise<T>((done) => {
  const t = setTimeout(() => done(no), WAIT_MS);
  void p.catch(() => no).then((v) => { clearTimeout(t); done(v); });
});

export function copyWays(accountScope: string, slot: number): CopyWays {
  return {
    here: (c) => backupCareer(accountScope, slot, c, WHY_DELETED),
    account: (c) => inTime(backupCareerOnline(accountScope, slot, c, WHY_DELETED), false),
    online: async () => {
      const a = await fetchOnlineSlots();
      return (a.check === "ok" && a.slots.find((s) => s.slot === slot && (s.live || s.wontOpen))) || null;
    },
    onlineCareer: () => {
      let kept = false;
      const got = loadCareerFromCloud(slot, (saved) => { kept = keepUnopenedOnline(accountScope, slot, saved); });
      return inTime<CareerState | "kept" | null>(got.then((o) => o?.career ?? (kept ? "kept" : null)), null);
    },
  };
}
