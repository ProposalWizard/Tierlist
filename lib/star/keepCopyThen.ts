/**
 * Before a career is deleted, a copy is kept (Settings → Saves → Backups).
 * If this device is too full to keep one, the account is tried; if that
 * cannot either, the player is told so and asked, instead of the copy being
 * dropped without a word (card D8, 24 Dec 2026). `del` runs at once in the
 * ordinary case, exactly as before.
 */
import type { CareerState } from "./types";
import { askConfirm } from "./askConfirm";
import { WHY_DELETED, backupCareer, backupCareerOnline } from "./storage";

let asking = false;
/** On a bad signal the account may never answer: then it is asked as if it had said no. */
const WAIT_MS = 12_000;
const notInTime = () => new Promise<boolean>((done) => { setTimeout(() => done(false), WAIT_MS); });

export function keepCopyThen(accountScope: string, slot: number, career: CareerState | null | undefined, del: () => void): void {
  if (!career || backupCareer(accountScope, slot, career, WHY_DELETED)) { del(); return; }
  if (asking) return;
  asking = true;
  void Promise.race([backupCareerOnline(accountScope, slot, career, WHY_DELETED), notInTime()])
    .then((kept) => kept || askConfirm("This device is full, so no copy of this career can be kept. If you delete it, it is gone for good.", "Delete anyway"))
    .then((go) => { if (go) del(); })
    .finally(() => { asking = false; });
}
