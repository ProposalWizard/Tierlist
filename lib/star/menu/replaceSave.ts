/**
 * NEW CAREER WITH EVERY SAVE IN USE (card E3, 28 Dec 2026): one Replace button per save. Before anything goes, a copy
 * of the old career is kept (Saves → Backups; the account when this device is full). A different career the account
 * holds online in that slot is copied too. If a copy cannot be kept the answer is false and nothing has been touched.
 */
import type { CareerState } from "../types";
import { WHY_DELETED, backupCareer, backupCareerOnline, fetchOnlineSlots, loadCareerFromCloud } from "../storage";

/** The words shown when no copy could be kept. */
export const REPLACE_REFUSED = "No copy of this career could be kept, so nothing was changed. Try again in a moment. If it still says this, this device is full.";

/** The parts that touch storage or the network, so the rule can be tested without either. */
export interface CopyWays {
  here: (c: CareerState) => boolean;
  account: (c: CareerState) => Promise<boolean>;
  /** Who the account holds in this slot; null = nobody, or not signed in, or it could not be asked. */
  onlineName: () => Promise<string | null>;
  onlineCareer: () => Promise<CareerState | null>;
}

const nameOf = (c: CareerState) => `${c.player.firstName} ${c.player.lastName}`.trim();

export async function copyBeforeReplace(career: CareerState | null, w: CopyWays): Promise<boolean> {
  if (career && !w.here(career) && !(await w.account(career))) return false;
  const online = await w.onlineName();
  if (!online || (career && online === nameOf(career))) return true;
  const other = await w.onlineCareer();
  return !!other && (w.here(other) || (await w.account(other)));
}

export function copyWays(accountScope: string, slot: number): CopyWays {
  return {
    here: (c) => backupCareer(accountScope, slot, c, WHY_DELETED),
    account: (c) => backupCareerOnline(accountScope, slot, c, WHY_DELETED),
    onlineName: async () => {
      const a = await fetchOnlineSlots();
      const o = a.check === "ok" ? a.slots.find((s) => s.slot === slot && s.live) : undefined;
      return o?.playerName ?? null;
    },
    onlineCareer: async () => (await loadCareerFromCloud(slot))?.career ?? null,
  };
}
